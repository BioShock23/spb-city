import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  FloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix3,
  Matrix4,
  Quaternion,
  RGBAFormat,
  Sphere,
  Vector3,
} from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { quality } from '../boot/quality.js';
import { releaseBuffer } from '../../shared/geometry/mesh-unpack.js';
import { deviceModeFlags } from '../ui/graphics-settings.js';
import { DEG_TO_RAD } from '../../shared/people/pose.js';
import { toLinearRgb } from '../people/pose.js';
import { personFragment, personVertex } from '../people/shader.js';
import { POSE_BONE_COUNT } from '../people/arm-reach.js';
import { PosedPerson, eulerScratch, handGripPoints, makePersonModel, pointScratch } from '../people/figure.js';
import { distanceToSightline, getSpotViewpoint, makeSightlineBlocker, zeroQuad } from '../tour/sightlines.js';
import { lerp } from '../../shared/math/scalar.js';

/** движок сценок: ленивая сборка, анимация, реплики, находки, коллизии */
export function createSceneManager({
  lite: isLite = () => false,
  job: claimJob = () => true,
  list: sceneDefs,
  add: addMesh,
  proto: prepareProto,
  P: protos,
  pl: player,
  ground: groundAt,
  see_: unusedSee,
  fov: getFov = () => 60,
  weak: isWeak = () => false,
  store: storageKey = 'spbm',
  sfx,
  time: getSeason,
  wx: getWeather = () => 'clear',
  push: unusedPush,
  go: motionSlot,
}) {
  let foundScenes = {};
  try {
    foundScenes = JSON.parse(localStorage.getItem(storageKey) || '{}');
  } catch {}
  if (!foundScenes || typeof foundScenes != 'object' || Array.isArray(foundScenes)) {
    foundScenes = {};
  }
  const entries = sceneDefs.map((def) => ({
    d: def,
    on: false,
    S: null,
    t: -1,
    away: 0,
    seen: 0,
  }));
  let current = null;
  const unusedZero = 0;
  let pinned = null;
  const isNearApproach = makeSightlineBlocker(sceneDefs);
  const clearDefs = sceneDefs.filter((def) => def.clear);
  const clearCount = clearDefs.length;
  const clearCircles = Float64Array.from(clearDefs.flatMap((def) => [def.x, def.y, def.clear]));
  function createSceneBuilder(entry) {
    const def = entry.d;
    const yawRad = (def.yaw || 0) * DEG_TO_RAD;
    const cosYaw = Math.cos(Math.PI - yawRad);
    const sinYaw = Math.sin(Math.PI - yawRad);
    const baseZ = def.z ?? Math.max(0, groundAt(def.x, def.y, def.level ?? 0) ?? 0);
    const positions = [];
    const normals = [];
    const colors = [];
    const boneAttr = [];
    const uvs = [];
    const indices = [];
    const airIndices = [];
    const bones = [new Matrix4()];
    const solids = [];
    const buildSteps = [];
    let atlasCanvas = null;
    let atlasContext = null;
    let atlasX = 0;
    let atlasY = 0;
    let rowHeight = 0;
    const appendGeometry = (geometry, skinVertex, matrix, boneShift, tintColor, targetIndices = indices) => {
      const srcPositions = geometry.attributes.position.array;
      const srcNormals = geometry.attributes.normal.array;
      const srcColors = geometry.attributes.color.array;
      const baseVertex = positions.length / 3;
      const vertex = new Vector3();
      const normalMatrix = matrix && new Matrix3().getNormalMatrix(matrix);
      for (let i = 0; i < srcPositions.length; i += 3) {
        const skin = skinVertex([srcPositions[i], srcPositions[i + 1], srcPositions[i + 2]]);
        vertex.set(srcPositions[i], srcPositions[i + 1], srcPositions[i + 2]);
        if (matrix) {
          vertex.applyMatrix4(matrix);
        }
        positions.push(vertex.x, vertex.y, vertex.z);
        vertex.set(srcNormals[i], srcNormals[i + 1], srcNormals[i + 2]);
        if (normalMatrix) {
          vertex.applyMatrix3(normalMatrix).normalize();
        }
        normals.push(vertex.x, vertex.y, vertex.z);
        const colorOffset = (i / 3) * 4;
        const isTintable =
          tintColor && srcColors[colorOffset + 3] < 0.2 && srcColors[colorOffset] > 0.98 && srcColors[colorOffset + 1] > 0.98;
        colors.push(
          ...(isTintable
            ? [...tintColor, 0.1]
            : [srcColors[colorOffset], srcColors[colorOffset + 1], srcColors[colorOffset + 2], srcColors[colorOffset + 3]]),
        );
        boneAttr.push(skin[0] + boneShift, skin[1] + boneShift, skin[2]);
        uvs.push(-1, -1);
      }
      for (const index of geometry.index.array) {
        targetIndices.push(index + baseVertex);
      }
    };
    const quaternion = new Quaternion();
    const scaleVector = new Vector3();
    const composeTransform = (spec = {}, target = new Matrix4()) =>
      target.compose(
        pointScratch.set(spec.x || 0, spec.y || 0, spec.z || 0),
        quaternion.setFromEuler(
          eulerScratch.set((spec.rx || 0) * DEG_TO_RAD, -(spec.a || 0) * DEG_TO_RAD, (spec.rz || 0) * DEG_TO_RAD, 'YXZ'),
        ),
        Array.isArray(spec.s) ? scaleVector.set(...spec.s) : scaleVector.setScalar(spec.s || 1),
      );
    const stage = {
      d: def,
      t: -1,
      mats: bones,
      dirty: true,
      men: [],
      sgs: [],
      bbs: [],
      bub(bubble, x, y, z, scale, boardWidth, boardHeight) {
        if (!bubble.r) {
          bubble.r = [0, 0, 0, 0, 0];
          stage.bbs.push(bubble);
        }
        if (scale < 0.02) {
          bubble.on = 0;
          return null;
        }
        const [camX, camZ] = stage.at(player.x, player.y);
        const camY = player.y3 - baseZ;
        const dx = x - camX;
        const dz = z - camZ;
        const distance = vectorLength(dx, dz) || 1;
        if (scale > (bubble.pk || 1)) {
          bubble.pk = scale;
        } else {
          bubble.pk ||= 1;
        }
        const isPortrait = innerWidth < innerHeight * 0.8;
        const distanceScale = lerp(1, 2.1, Math.max(0, Math.min(1, (distance / ((isPortrait ? 6.5 : 9.5) * bubble.pk) - 1) / 1.1)));
        if (distance < 2 || distance > 70) {
          return {
            x,
            y,
            z,
            s: scale * distanceScale,
          };
        }
        const awayX = dx / distance;
        const awayZ = dz / distance;
        const sideX = -awayZ;
        const sideZ = awayX;
        if (!bubble.on || vectorLength(camX - bubble.u, camZ - bubble.q) > 1.5 || vectorLength(x - bubble.x, z - bubble.z) > 0.9) {
          const blockers = [];
          const halfAngle = (boardWidth * distanceScale * bubble.pk) / 2 / distance;
          const tallAngle = (boardHeight * distanceScale * bubble.pk) / distance;
          const baseElevation = (y - camY) / distance;
          const addBlocker = (x, y, z, halfWidth, bottomOffset, topOffset, weight) => {
            const depth = (x - camX) * awayX + (z - camZ) * awayZ;
            if (depth < 0.8 || depth > 60) {
              return;
            }
            const lateral = ((x - camX) * sideX + (z - camZ) * sideZ) / depth;
            blockers.push([
              lateral - halfWidth / depth,
              lateral + halfWidth / depth,
              (y + bottomOffset - camY) / depth,
              (y + topOffset - camY) / depth,
              weight,
            ]);
          };
          for (const sign of stage.sgs) {
            let center;
            if (sign.b) {
              center = pointScratch
                .set(0, sign.h / 2, 0)
                .applyMatrix4(sign.M)
                .applyMatrix4(bones[sign.b.i]);
              if (bones[sign.b.i].elements[0] ** 2 + bones[sign.b.i].elements[2] ** 2 < 0.04) {
                continue;
              }
            } else {
              center = pointScratch.set(0, sign.h / 2, 0).applyMatrix4(sign.M);
            }
            addBlocker(center.x, center.y, center.z, (sign.w / 2) * sign.c, -sign.h / 2, sign.h / 2, 2);
          }
          for (const man of stage.men) {
            const headPos = man.head();
            addBlocker(headPos.x, headPos.y, headPos.z, 0.17, -0.2, 0.12, 0.8);
          }
          for (const otherBubble of stage.bbs) {
            if (otherBubble != bubble && otherBubble.on) {
              addBlocker(otherBubble.r[0], otherBubble.r[1], otherBubble.r[2], otherBubble.r[3], 0, otherBubble.r[4], 3);
            }
          }
          const tanHalfFov = Math.tan((getFov() * DEG_TO_RAD) / 2);
          const worldPoint = stage.world(x, z);
          let bearing = Math.atan2(worldPoint[0] - player.x, worldPoint[1] - player.y) - player.yaw;
          bearing = Math.atan2(Math.sin(bearing), Math.cos(bearing));
          const isInView = Math.abs(bearing) < 0.95;
          const tanBearing = Math.tan(isInView ? bearing : 0);
          const limitX = ((tanHalfFov * innerWidth) / innerHeight) * 0.96;
          const limitTop = tanHalfFov * (isPortrait ? 0.6 : 0.68);
          let bestCost = 1000000000;
          let bestShiftSide = 0;
          let bestShiftUp = 0;
          for (let j = -1; j < 8; j++) {
            for (let k = -6; k < 7; k++) {
              const shiftSide = k * 0.3 * distanceScale;
              const shiftUp = j * 0.28 * distanceScale;
              const u = shiftSide / distance;
              const v = baseElevation + shiftUp / distance;
              let cost =
                0.16 * Math.abs(shiftSide) +
                (j < 0 ? 0.5 : 0.13) * Math.abs(shiftUp) +
                (bubble.on ? 0.1 * (Math.abs(shiftSide - bubble.ox) + Math.abs(shiftUp - bubble.oy)) : 0);
              for (const blocker of blockers) {
                const overlapX = Math.min(u + halfAngle, blocker[1]) - Math.max(u - halfAngle, blocker[0]);
                const overlapY = Math.min(v + tallAngle, blocker[3]) - Math.max(v, blocker[2]);
                if (overlapX > 0 && overlapY > 0) {
                  cost +=
                    blocker[4] *
                    (0.12 +
                      (overlapX * overlapY) / Math.min((blocker[1] - blocker[0]) * (blocker[3] - blocker[2]), 4 * halfAngle * tallAngle));
                }
              }
              if (isInView) {
                cost +=
                  (5 * (Math.max(0, tanBearing + u + halfAngle - limitX) + Math.max(0, halfAngle - tanBearing - u - limitX))) / halfAngle;
                cost += (3 * Math.max(0, Math.tan(Math.atan(v + tallAngle) - player.pitch) - limitTop)) / tallAngle;
              }
              if (cost < bestCost) {
                bestCost = cost;
                bestShiftSide = shiftSide;
                bestShiftUp = shiftUp;
              }
            }
          }
          if (!bubble.on) {
            bubble.cx = bestShiftSide;
            bubble.cy = bestShiftUp;
          }
          bubble.on = 1;
          bubble.ox = bestShiftSide;
          bubble.oy = bestShiftUp;
          {
            const rect = bubble.r;
            rect[0] = x + sideX * bestShiftSide;
            rect[1] = y + bestShiftUp;
            rect[2] = z + sideZ * bestShiftSide;
            rect[3] = halfAngle * distance;
            rect[4] = tallAngle * distance;
          }
          bubble.u = camX;
          bubble.q = camZ;
          bubble.x = x;
          bubble.z = z;
        }
        bubble.cx += (bubble.ox - bubble.cx) * 0.07;
        bubble.cy += (bubble.oy - bubble.cy) * 0.07;
        return {
          x: x + sideX * bubble.cx,
          y: y + bubble.cy,
          z: z + sideZ * bubble.cx,
          s: scale * distanceScale,
        };
      },
      at(worldX, worldY) {
        const dx = worldX - def.x;
        const dz = -(worldY - def.y);
        return [dx * cosYaw - dz * sinYaw, dx * sinYaw + dz * cosYaw];
      },
      world(x, z) {
        return [def.x + x * cosYaw + z * sinYaw, def.y - (-x * sinYaw + z * cosYaw)];
      },
      ground(x, z, level) {
        const worldPoint = stage.world(x, z);
        return (groundAt(worldPoint[0], worldPoint[1], (level ?? 0) + baseZ) ?? baseZ) - baseZ;
      },
      color: toLinearRgb,
      bone(spec = {}) {
        const boneIndex = bones.length;
        const matrix = composeTransform(spec);
        bones.push(matrix);
        return {
          i: boneIndex,
          set(pose) {
            bones[boneIndex] = pose.isMatrix4 ? pose : composeTransform(pose, matrix);
            stage.dirty = true;
            return this;
          },
        };
      },
      mesh(spec, proto) {
        let boneIndex = spec.bone ? spec.bone.i : 0;
        let matrix = composeTransform(spec);
        if (spec.man) {
          const hold = spec.hold || 'R';
          boneIndex = spec.man.k0 + (hold == 'L' ? 13 : hold == 'R' ? 14 : hold == 'head' ? 2 : hold == 'hip' ? 0 : 1);
          const gripPoint =
            hold == 'L'
              ? handGripPoints.L
              : hold == 'R'
                ? handGripPoints.R
                : hold == 'head'
                  ? [0, 1.7, 0]
                  : hold == 'hip'
                    ? [0, 1, 0]
                    : [0, 1.3, -0.13];
          matrix = new Matrix4().makeTranslation(...gripPoint).multiply(matrix);
        }
        const tintColor = spec.tint && toLinearRgb(spec.tint);
        buildSteps.push(() =>
          appendGeometry(
            typeof proto == 'function' ? prepareProto(proto) : proto,
            spec.skin || (() => [boneIndex, boneIndex, 0]),
            matrix,
            0,
            tintColor,
            spec.air ? airIndices : indices,
          ),
        );
        return stage;
      },
      put(protoName, spec) {
        return stage.mesh(spec, Array.isArray(protos[protoName]) ? protos[protoName][spec.v || 0] : protos[protoName]);
      },
      man(spec = {}) {
        const firstBone = bones.length;
        for (let i = 0; i < POSE_BONE_COUNT; i++) {
          bones.push(new Matrix4());
        }
        const feetY = spec.y ?? (spec.pose && spec.pose.free ? 0 : stage.ground(spec.x || 0, spec.z || 0, spec.level));
        const person = new PosedPerson(
          {
            set: (boneSlot, matrix) => {
              bones[firstBone + boneSlot] = matrix;
              stage.dirty = true;
            },
          },
          {
            ...spec,
            y: feetY,
          },
        );
        person.k0 = firstBone;
        {
          const bodySpec = {
            ...spec,
          };
          let unusedSlot;
          const buildBody = () => {
            const [body, palette, styleCode] = makePersonModel(bodySpec);
            const baseVertex = positions.length / 3;
            const vertexCount = body.p.length / 3;
            for (let i = 0; i < vertexCount; i++) {
              const i3 = i * 3;
              const i4 = i * 4;
              const rgb = palette[body.h[i4]] || [0, 0, 0];
              positions.push(body.p[i3], body.p[i3 + 1], body.p[i3 + 2]);
              normals.push(body.n[i3], body.n[i3 + 1], body.n[i3 + 2]);
              if (bodySpec.cast) {
                const shade = 0.4 + 0.6 * body.h[i4 + 2];
                colors.push(rgb[0] * shade, rgb[1] * shade, rgb[2] * shade, 0.12);
              } else {
                colors.push(rgb[0], rgb[1], rgb[2], body.h[i4 + 2]);
              }
              boneAttr.push(
                (body.b[i3] > 19 ? body.b[i3] - 7 : body.b[i3]) + firstBone,
                (body.b[i3 + 1] > 19 ? body.b[i3 + 1] - 7 : body.b[i3 + 1]) + firstBone,
                body.b[i3 + 2],
              );
              if (bodySpec.cast) {
                uvs.push(-1, -1);
              } else {
                uvs.push(-2 - body.h[i4 + 1], styleCode);
              }
            }
            for (const index of body.ix) {
              indices.push(index + baseVertex);
            }
          };
          buildSteps.push(buildBody);
        }
        stage.men.push(person);
        if (spec.solid !== false) {
          stage.solid(() => [person.x, person.z, 0.32]);
        }
        return person;
      },
      tex(texWidth, texHeight, paint) {
        if (!atlasCanvas) {
          atlasCanvas = new OffscreenCanvas(1024, 1024);
          atlasContext = atlasCanvas.getContext('2d', {
            willReadFrequently: true,
          });
        }
        if (atlasX + texWidth > 1024) {
          atlasX = 0;
          atlasY += rowHeight + 4;
          rowHeight = 0;
        }
        if (atlasY + texHeight > 1024) {
          throw 'сцена ' + def.id + ': текстура полна';
        }
        const slotX = atlasX;
        const slotY = atlasY;
        buildSteps.push(() => {
          atlasContext.save();
          atlasContext.beginPath();
          atlasContext.rect(slotX, slotY, texWidth, texHeight);
          atlasContext.clip();
          atlasContext.translate(slotX, slotY);
          paint(atlasContext, texWidth, texHeight);
          atlasContext.restore();
        });
        const uvRect = [atlasX / 1024, atlasY / 1024, (atlasX + texWidth) / 1024, (atlasY + texHeight) / 1024];
        atlasX += texWidth + 4;
        rowHeight = Math.max(rowHeight, texHeight);
        return uvRect;
      },
      panel(spec, width, height, uvRect) {
        const matrix = composeTransform(spec);
        const boneIndex = spec.bone ? spec.bone.i : 0;
        const glow = spec.glow || 0;
        if (uvRect && glow < 1.5 && width > 0.55) {
          stage.sgs.push({
            M: matrix,
            b: spec.bone,
            w: width,
            h: height,
            c: Math.max(0.25, Math.abs(Math.cos((spec.a || 0) * DEG_TO_RAD))),
          });
        }
        const rgb = spec.c ? toLinearRgb(spec.c) : [1, 1, 1];
        const addSide = (side) => {
          const baseVertex = positions.length / 3;
          const normal = new Vector3(0, 0, side).transformDirection(matrix);
          for (const [cornerX, cornerY] of [
            [-1, 0],
            [1, 0],
            [1, 1],
            [-1, 1],
          ]) {
            const corner = new Vector3(((cornerX * width) / 2) * side, cornerY * height, side < 0 ? -0.004 : 0).applyMatrix4(matrix);
            positions.push(corner.x, corner.y, corner.z);
            normals.push(normal.x, normal.y, normal.z);
            colors.push(...rgb, glow);
            boneAttr.push(boneIndex, boneIndex, 0);
            const uFraction = (cornerX + 1) / 2;
            uvs.push(uvRect ? lerp(uvRect[0], uvRect[2], uFraction) : -1, uvRect ? lerp(uvRect[3], uvRect[1], cornerY) : -1);
          }
          indices.push(baseVertex, baseVertex + 1, baseVertex + 2, baseVertex, baseVertex + 2, baseVertex + 3);
        };
        addSide(1);
        if (spec.two) {
          addSide(-1);
        }
        return stage;
      },
      solid(xOrGetter, z, radius) {
        solids.push(typeof xOrGetter == 'function' ? xOrGetter : () => [xOrGetter, z, radius]);
        return stage;
      },
      sol: solids,
      sfx,
      time: getSeason,
      wx: getWeather,
      pl: player,
    };
    stage.act = def.build(stage) || {};
    stage.mats = bones;
    let texture = null;
    return () => {
      if (stage.hold && !stage.hold()) {
        return;
      }
      if (buildSteps.length) {
        for (
          const startTime = performance.now(), budgetMs = isLite() ? 1 : 3;
          buildSteps.length && performance.now() - startTime < budgetMs;
        ) {
          buildSteps.shift()();
        }
        return;
      }
      const atlasHeight = atlasCanvas ? Math.min(1024, Math.ceil((atlasY + rowHeight + 2) / 64) * 64) : 1;
      if (!texture) {
        if (atlasCanvas) {
          texture = new DataTexture(
            new Uint8Array(atlasContext.getImageData(0, 0, 1024, atlasHeight).data.buffer),
            1024,
            atlasHeight,
            RGBAFormat,
          );
          texture.onUpdate = () => {
            releaseBuffer(texture.image.data?.buffer);
            texture.image.data = null;
          };
          texture.magFilter = LinearFilter;
          texture.minFilter = LinearMipmapLinearFilter;
          texture.generateMipmaps = true;
          texture.anisotropy = 8;
          texture.needsUpdate = true;
          return;
        }
        texture = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
        texture.needsUpdate = true;
      }
      if (atlasCanvas) {
        atlasCanvas.width = atlasCanvas.height = 1;
      }
      if (atlasHeight < 1024) {
        for (let i = 1; i < uvs.length; i += 2) {
          if (uvs[i] >= 0 && uvs[i - 1] >= 0) {
            uvs[i] *= 1024 / atlasHeight;
          }
        }
      }
      const geometry = new BufferGeometry();
      const releaseAfterUpload = (attribute) => {
        attribute.onUpload(function () {
          this.array = new this.array.constructor(0);
        });
        return attribute;
      };
      const setFloatAttribute = (attributeName, source, itemSize) =>
        geometry.setAttribute(attributeName, releaseAfterUpload(new BufferAttribute(new Float32Array(source), itemSize)));
      setFloatAttribute('position', positions, 3);
      setFloatAttribute('normal', normals, 3);
      setFloatAttribute('color', colors, 4);
      setFloatAttribute('aB', boneAttr, 3);
      setFloatAttribute('aT', uvs, 2);
      const solidIndexCount = indices.length;
      const airGeometry = airIndices.length ? new BufferGeometry() : null;
      if (airGeometry) {
        for (const attributeName in geometry.attributes) {
          airGeometry.setAttribute(attributeName, geometry.attributes[attributeName]);
        }
        airGeometry.setIndex(releaseAfterUpload(new BufferAttribute(new Uint32Array(airIndices), 1)));
      }
      geometry.setIndex(releaseAfterUpload(new BufferAttribute(new Uint32Array(indices), 1)));
      for (const buffer of [positions, normals, colors, boneAttr, uvs, indices, airIndices]) {
        buffer.length = 0;
      }
      geometry.boundingSphere = new Sphere(new Vector3(def.x, baseZ + 4, -def.y), def.size || 30);
      const boneCount = bones.length;
      const boneData = new Float32Array(boneCount * 16);
      const boneTexture = new DataTexture(boneData, 4, boneCount, RGBAFormat, FloatType);
      boneTexture.needsUpdate = true;
      const uniforms = {
        uW: {
          value: new Matrix4().makeTranslation(def.x, baseZ, -def.y).multiply(new Matrix4().makeRotationY(Math.PI - yawRad)),
        },
        uBn: {
          value: boneTexture,
        },
        uAt: {
          value: texture,
        },
        uSn: {
          value: def.level || (def.z || 0) < -1 ? 0 : 1,
        },
      };
      const mesh = addMesh(geometry, personVertex, personFragment, uniforms, '', {
        refl: !!def.refl,
      });
      mesh.userData.sh = def.sh ?? 1;
      mesh.material.userData.ok?.want(3);
      stage.m2 = null;
      if (airGeometry) {
        airGeometry.boundingSphere = geometry.boundingSphere;
        stage.m2 = addMesh(
          airGeometry,
          personVertex,
          personFragment,
          uniforms,
          `#define AIR
`,
          {
            refl: false,
            noShadow: true,
            transparent: true,
            depthWrite: false,
            ro: 3,
          },
        );
      }
      const assignMotion = (target, firstBone, boneSpan, x, y, z) => {
        const worldPoint = stage.world(x, z);
        const slot = motionSlot(target, worldPoint[0], worldPoint[1], baseZ + y);
        if (slot) {
          stage.nu = 1;
          for (let i = 0; i < boneSpan; i++) {
            boneData[(firstBone + i) * 16 + 7] = slot;
          }
        }
      };
      stage.flush = () => {
        if (!stage.dirty) {
          if (stage.nu) {
            stage.nu = 0;
            for (let i = 0; i < boneCount; i++) {
              boneData[i * 16 + 7] = 0;
            }
            boneTexture.needsUpdate = true;
          }
          return;
        }
        stage.dirty = false;
        for (let i = 0; i < boneCount; i++) {
          boneData.set(bones[i].elements, i * 16);
        }
        stage.nu = 0;
        if (motionSlot) {
          const [camX, camZ] = stage.at(player.x, player.y);
          for (const bubble of stage.bbs) {
            if (bubble.b) {
              const elements = bones[bubble.b.i].elements;
              if (Math.abs(elements[12] - camX) < 24 && Math.abs(elements[14] - camZ) < 24) {
                assignMotion(bubble, bubble.b.i, 1, elements[12], elements[13], elements[14]);
              }
            }
          }
          for (const man of stage.men) {
            const elements = bones[man.k0].elements;
            if (Math.abs(elements[12] - camX) < 12 && Math.abs(elements[14] - camZ) < 12) {
              assignMotion(man, man.k0, POSE_BONE_COUNT, elements[12], elements[13], elements[14]);
            }
          }
        }
        boneTexture.needsUpdate = true;
      };
      stage.me = mesh;
      stage.tris = solidIndexCount / 3;
      stage.free = () => {
        boneTexture.dispose();
        texture.dispose();
      };
      stage.act.tick?.(-1, 0, stage);
      stage.flush();
      return stage;
    };
  }
  const seasonIndex = () => {
    const season = getSeason();
    return season == 'winter' || season == 'frost' ? 1 : 0;
  };
  const scenes = {
    L: entries,
    warm() {
      const seasonNow = seasonIndex();
      for (const entry of entries) {
        const def = entry.d;
        if (!(
          entry.S ||
          (def.win !== undefined && def.win != 2 && def.win != seasonNow) ||
          vectorLength(def.x - player.x, def.y - player.y) >= (isWeak() ? 60 : def.see || 220) * 0.9
        )) {
          try {
            if (entry.B) {
              const built = entry.B();
              if (built) {
                entry.S = built;
                entry.B = null;
                built.me.userData.on = false;
                if (built.m2) {
                  built.m2.userData.on = false;
                }
              }
            } else {
              if (def.win == 2) {
                entry.w = seasonNow;
              }
              entry.B = createSceneBuilder(entry);
            }
          } catch (error) {
            console.error('сцена ' + def.id, error);
            entry.S = {
              bad: 1,
            };
          }
          return;
        }
      }
      return true;
    },
    on: (def) => def.win === undefined || def.win == 2 || def.win == seasonIndex(),
    get found() {
      return foundScenes;
    },
    get cur() {
      return current;
    },
    n: sceneDefs.filter((def) => !def.hidden).length,
    step(dt, removeMesh) {
      const isHighUp = player.y3 > 14;
      const seasonNow = seasonIndex();
      let hasBuiltThisFrame = 0;
      for (const entry of entries) {
        const def = entry.d;
        if (scenes.mute) {
          if (entry.S && !entry.S.bad) {
            entry.S.me.userData.on = false;
            if (entry.S.m2) {
              entry.S.m2.userData.on = false;
            }
          }
          continue;
        }
        if (def.win !== undefined) {
          const isSeasonal = def.win == 2;
          if (
            (isSeasonal ? entry.w !== undefined && entry.w != seasonNow : def.win != seasonNow) &&
            ((entry.B = null),
            current == entry && (current = null),
            entry.S && (entry.S.bad || (removeMesh(entry.S.me), removeMesh(entry.S.m2), entry.S.free()), (entry.S = null)),
            (entry.t = -1),
            (entry.away = 0),
            (entry.w = undefined),
            !isSeasonal)
          ) {
            continue;
          }
          if (entry.S || entry.B) {
            entry.w = seasonNow;
          }
        }
        const dx = def.x - player.x;
        const dy = def.y - player.y;
        const heightAbove = player.y3 - (def.z || 0) - 1.7;
        const distance = vectorLength(dx, dy, heightAbove > 2 ? heightAbove : 0);
        const loadRadius = isWeak()
          ? 60
          : ((player.y3 < 14 && def.seeg) || def.see || ((isLite() || deviceModeFlags.lite()) && player.y3 > 30 ? 130 : 220)) *
            (scenes.lean ? 0.4 : quality.mid ? 0.65 : 1);
        if (!entry.S) {
          if (entry.B && distance > loadRadius * 1.4) {
            entry.B = null;
          }
          if ((entry.B || distance < loadRadius) && !hasBuiltThisFrame) {
            hasBuiltThisFrame = 1;
            if (!claimJob('scn')) {
              continue;
            }
            try {
              if (entry.B) {
                const built = entry.B();
                if (built) {
                  entry.S = built;
                  entry.B = null;
                }
              } else {
                entry.B = createSceneBuilder(entry);
              }
            } catch (error) {
              console.error('сцена ' + def.id, error);
              entry.S = {
                bad: 1,
              };
            }
          }
          continue;
        }
        if (entry.S.bad) {
          continue;
        }
        if (distance > loadRadius * 1.4) {
          if (current == entry) {
            current = null;
          }
          removeMesh(entry.S.me);
          removeMesh(entry.S.m2);
          entry.S.free();
          entry.S = null;
          entry.t = -1;
          if (current == entry) {
            current = null;
          }
          continue;
        }
        const scene = entry.S;
        scene.me.userData.on = distance < loadRadius * 1.15;
        if (scene.m2) {
          scene.m2.userData.on = scene.me.userData.on;
        }
        const nearRadius = def.near || (isHighUp ? 90 : 45);
        const flatDistance = vectorLength(dx, dy) || 1;
        const isFacing = flatDistance < 6 || (dx * Math.sin(player.yaw) + dy * Math.cos(player.yaw)) / flatDistance > 0.45;
        const isShaderReady = distance >= nearRadius || (scene.me.material.userData.ok?.v ?? 1);
        const canStart = distance < nearRadius && isFacing && isShaderReady;
        if (entry.t < 0) {
          if (canStart && (!def.when || def.when(getSeason()))) {
            entry.t = 0;
            scene.dirty = true;
          }
        } else {
          entry.t += dt;
          if (distance > nearRadius * 1.9 || (entry.t > (def.len || 24) && ((!isFacing && flatDistance > 6) || distance > nearRadius))) {
            if ((entry.away += dt) > (distance > nearRadius * 1.9 ? 5 : 2.5)) {
              entry.t = -1;
              entry.away = 0;
              scene.act.reset?.(scene);
              scene.act.tick?.(-1, 0, scene);
            }
          } else {
            entry.away = 0;
          }
        }
        scene.t = entry.t;
        if (entry.t >= 0 || def.loop) {
          const edgeDistance = distance - (def.size || 0) * 0.4;
          const tickEvery = edgeDistance > 70 ? 4 : edgeDistance > 38 || (!isFacing && edgeDistance > 9) ? 2 : 1;
          entry.lg = (entry.lg || 0) + dt;
          if (tickEvery == 1 || (entry.fr = (entry.fr || 0) + 1) % tickEvery == 0) {
            scene.act.tick?.(entry.t, Math.min(entry.lg, 0.12), scene);
            entry.lg = 0;
          }
        }
        scene.flush();
        const noteRadius = def.r || 28;
        if (
          (!def.hidden || def.note) &&
          isShaderReady &&
          distance < noteRadius * (current == entry ? 1.5 : 1) &&
          (isFacing || current == entry)
        ) {
          if (current != entry && (!current || distance < current.q)) {
            current = entry;
          }
          entry.q = distance;
          if (!def.hidden && !foundScenes[def.id]) {
            foundScenes[def.id] = 1;
            entry.neu = performance.now();
            try {
              localStorage.setItem(storageKey, JSON.stringify(foundScenes));
            } catch {}
          }
        } else if (current == entry) {
          current = null;
        }
      }
      if (pinned) {
        const pinnedEntry = pinned;
        const distance = vectorLength(pinnedEntry.d.x - player.x, pinnedEntry.d.y - player.y);
        if ((player.y3 > 30 && !pinnedEntry.d.z) || distance > pinned.pq) {
          pinned = null;
        } else if (
          pinnedEntry.S &&
          !pinnedEntry.S.bad &&
          (pinnedEntry.d.note || !pinnedEntry.d.hidden) &&
          (current != pinnedEntry && ((current = pinnedEntry), (pinnedEntry.q = distance)),
          !pinnedEntry.d.hidden && !foundScenes[pinnedEntry.d.id])
        ) {
          foundScenes[pinnedEntry.d.id] = 1;
          pinnedEntry.neu = performance.now();
          try {
            localStorage.setItem(storageKey, JSON.stringify(foundScenes));
          } catch {}
        }
      }
    },
    pin(def) {
      pinned = entries.find((entry) => entry.d == def) || null;
      if (pinned) {
        const approach = getSpotViewpoint(def);
        pinned.pq = Math.max((def.r || 28) * 1.3, vectorLength(approach[0] - def.x, approach[1] - def.y) * 1.6 + 6);
      }
    },
    get pinned() {
      return pinned && current == pinned;
    },
    again(sceneId) {
      const entry = entries.find((entry) => entry.d.id == sceneId);
      if (!(!entry || entry.t < 0)) {
        entry.t = -1;
        entry.away = 0;
        if (entry.S && !entry.S.bad) {
          entry.S.act.reset?.(entry.S);
          entry.S.act.tick?.(-1, 0, entry.S);
        }
      }
    },
    note() {
      if (!current) {
        return null;
      }
      const def = current.d;
      const foundCount = entries.filter((entry) => !entry.d.hidden && foundScenes[entry.d.id]).length;
      return [
        def.id,
        /[.!?…]$/.test(def.note) ? def.note : def.note + '.',
        `${foundCount} \u0438\u0437 ${scenes.n}`,
        current.neu && performance.now() - current.neu < 9000,
        foundCount == scenes.n,
      ];
    },
    push(x, y) {
      for (const entry of entries) {
        if (!(!entry.S || entry.S.bad || vectorLength(entry.d.x - x, entry.d.y - y) > 60)) {
          for (const solid of entry.S.sol) {
            const [localX, localZ, radius] = solid();
            const worldPoint = entry.S.world(localX, localZ);
            const dx = x - worldPoint[0];
            const dy = y - worldPoint[1];
            const distance = vectorLength(dx, dy);
            const minDistance = radius + 0.3;
            if (distance < minDistance && distance > 0.0001) {
              x = worldPoint[0] + (dx / distance) * minDistance;
              y = worldPoint[1] + (dy / distance) * minDistance;
            }
          }
        }
      }
      return [x, y];
    },
    sols(x, y, reach, visit) {
      for (const entry of entries) {
        if (!(!entry.S || entry.S.bad || vectorLength(entry.d.x - x, entry.d.y - y) > 60)) {
          for (const solid of entry.S.sol) {
            const [localX, localZ, radius] = solid();
            const worldPoint = entry.S.world(localX, localZ);
            if (Math.abs(worldPoint[0] - x) < reach + radius && Math.abs(worldPoint[1] - y) < reach + radius) {
              visit(worldPoint[0], worldPoint[1], radius);
            }
          }
          for (const man of entry.S.men) {
            const elements = entry.S.mats[man.k0].elements;
            if (elements[13] > 1.2) {
              continue;
            }
            const worldPoint = entry.S.world(elements[12], elements[14]);
            if (Math.abs(worldPoint[0] - x) < reach + 1 && Math.abs(worldPoint[1] - y) < reach + 1) {
              visit(worldPoint[0], worldPoint[1], 0.3);
            }
          }
        }
      }
    },
    into(x, y, dx, dy) {
      if (current && current.t >= 0 && player.y3 < 14 && current.q < 26) {
        const segment = zeroQuad;
        segment[0] = player.x;
        segment[1] = player.y;
        segment[2] = current.d.x;
        segment[3] = current.d.y;
        const distanceBefore = distanceToSightline(x, y, segment);
        const distanceAfter = distanceToSightline(x + dx, y + dy, segment);
        if (
          distanceAfter < distanceBefore &&
          (distanceAfter < 1.3 || (distanceAfter < 3 && vectorLength(x + dx - player.x, y + dy - player.y) < 3))
        ) {
          return current.d;
        }
      }
      for (let i = 0; i < clearCount; i++) {
        const dx2 = clearCircles[i * 3] - x;
        const dy2 = clearCircles[i * 3 + 1] - y;
        if (dx2 > 20 || dx2 < -20 || dy2 > 20 || dy2 < -20) {
          continue;
        }
        const def = clearDefs[i];
        if (scenes.on(def) && (def.x - x) * dx + (def.y - y) * dy > 0 && vectorLength(def.x - x - dx, def.y - y - dy) < def.clear) {
          return def;
        }
      }
      return null;
    },
    busy(x, y, margin = 0) {
      if (isNearApproach(x, y, 1.2, 3)) {
        return true;
      }
      for (let i = 0; i < clearCount; i++) {
        const dx = clearCircles[i * 3] - x;
        const dy = clearCircles[i * 3 + 1] - y;
        const radius = clearCircles[i * 3 + 2] + margin;
        if (dx < radius && dx > -radius && dy < radius && dy > -radius && dx * dx + dy * dy < radius * radius && scenes.on(clearDefs[i])) {
          return true;
        }
      }
      return false;
    },
  };
  return scenes;
}
