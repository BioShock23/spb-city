import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Camera,
  CustomBlending,
  DataTexture,
  DoubleSide,
  DynamicDrawUsage,
  GLSL3,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  MaxEquation,
  Mesh,
  OneFactor,
  PerspectiveCamera,
  RawShaderMaterial,
  RepeatWrapping,
  Scene,
  UnsignedByteType,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE, tileIndexAt } from '../../shared/city/grid.js';
import { SEA_MAP_HEIGHT, SEA_MAP_WIDTH, sea } from './waves.js';
import {
  rippleTextureFragment,
  shoreMapFragment,
  shoreMapVertex,
  verticalBlurFragment,
  wakeFieldFragment,
  wakeFieldVertex,
} from './shaders.js';
import { applyObliqueClipPlane, clipState } from '../render/reflection.js';

/** берега, кильватер, рябь, панорама отражений, меш воды */
export function createWaterEffects({
  isMobile,
  useObliqueClip,
  rate: getPanoInterval,
  renderer,
  sharedUniforms: globalUniforms,
  city,
  makeUniform,
  createColorTarget: makeTarget,
  createScreenMaterial: makeScreenMaterial,
  pass: runPass,
  player,
  mustCompileInSequence: isSyncCompile,
  wet: waterObstacles,
  isWaterBlocked: floatingBoxes,
  water: isWater,
}) {
  const Vector42 = Vector4;
  const uniforms = {
    uRip: globalUniforms.uRip,
    uShr: makeUniform(null),
    uWk: makeUniform(null),
    uReB: makeUniform(null),
    uRefl: makeUniform(null),
    uShO: makeUniform(new Vector42()),
    uWkO: makeUniform(new Vector42()),
    uPn: makeUniform([0, 1, 2, 3].map(() => new Vector42())),
    uPw: makeUniform(new Vector42()),
    uMVP: makeUniform(new Matrix4()),
    uPx: globalUniforms.uPx,
  };
  const makePixelTexture = (r, g, b, a) => {
    const texture = new DataTexture(new Uint8Array([r, g, b, a]), 1, 1);
    texture.needsUpdate = true;
    return texture;
  };
  const flatRippleTexture = makePixelTexture(128, 128, 128, 0);
  const emptyTexture = makePixelTexture(0, 0, 0, 0);
  uniforms.uRip.value = flatRippleTexture;
  uniforms.uShr.value = uniforms.uWk.value = emptyTexture;
  uniforms.uReB.value = uniforms.uRefl.value = emptyTexture;
  const makeMaterial = (vertexShader, fragmentShader, materialUniforms, overrides = {}) =>
    new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader,
      fragmentShader,
      uniforms: materialUniforms,
      depthTest: false,
      depthWrite: false,
      side: DoubleSide,
      ...overrides,
    });
  const maxBlending = {
    blending: CustomBlending,
    blendEquation: MaxEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    transparent: true,
  };
  const rippleBakeMaterial = makeScreenMaterial(rippleTextureFragment, {});
  const shoreMaterial = makeMaterial(
    shoreMapVertex,
    shoreMapFragment,
    {
      uO: uniforms.uShO,
    },
    maxBlending,
  );
  const wakeMaterial = makeMaterial(
    wakeFieldVertex,
    wakeFieldFragment,
    {
      uO: uniforms.uWkO,
      uT: globalUniforms.uTime,
      uRip: uniforms.uRip,
    },
    {
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      transparent: true,
    },
  );
  const blurMaterial = makeScreenMaterial(verticalBlurFragment, {
    tA: makeUniform(null),
    uS: makeUniform(0.1),
  });
  const passCamera = new Camera();
  const makeSingleMeshScene = (material) => {
    const scene = new Scene();
    const mesh = new Mesh(new BufferGeometry(), material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return [scene, mesh];
  };
  const [shoreScene, shoreMesh] = makeSingleMeshScene(shoreMaterial);
  const [wakeScene, wakeMesh] = makeSingleMeshScene(wakeMaterial);
  let isReady = false;
  let rippleTarget = null;
  if (!isSyncCompile) {
    const warmupScene = new Scene();
    for (const material of [rippleBakeMaterial, shoreMaterial, wakeMaterial, blurMaterial]) {
      warmupScene.add(new Mesh(new BufferGeometry(), material));
    }
    renderer.compileAsync(warmupScene, passCamera).then(() => (isReady = true));
  }
  const makeByteTarget = (width, height, options = {}) =>
    new WebGLRenderTarget(width, height, {
      depthBuffer: false,
      type: UnsignedByteType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      ...options,
    });
  const clearTarget = (target) => {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
  };
  const buildSeaGeometry = (segments) => {
    const positions = [0, 0.4, 0];
    const indices = [];
    const radii = [0.5];
    for (; radii[radii.length - 1] < 900;) {
      radii.push(radii[radii.length - 1] + Math.max(0.45, (radii[radii.length - 1] * 6.2832) / segments));
    }
    radii.push(1500, 3000, 7000, 16000, 42000);
    radii.forEach((radius, ringIndex) => {
      const spacing = Math.max(0.45, (radius * 6.2832) / segments);
      for (let i = 0; i < segments; i++) {
        const angle = ((i + (ringIndex & 1) * 0.5) / segments) * 6.2832;
        positions.push(Math.cos(angle) * radius, spacing, Math.sin(angle) * radius);
      }
    });
    for (let i = 0; i < segments; i++) {
      indices.push(0, 1 + ((i + 1) % segments), 1 + i);
    }
    for (let ring = 0; ring < radii.length - 1; ring++) {
      for (let i = 0; i < segments; i++) {
        const a = 1 + ring * segments + i;
        const b = 1 + ring * segments + ((i + 1) % segments);
        const c = a + segments;
        const d = b + segments;
        if (ring & 1) {
          indices.push(a, b, d, a, d, c);
        } else {
          indices.push(a, b, c, b, d, c);
        }
      }
    }
    return new BufferGeometry()
      .setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
      .setIndex(positions.length > 196000 ? new BufferAttribute(new Uint32Array(indices), 1) : indices);
  };
  let geometryLevel = -1;
  const SEGMENTS_BY_LEVEL = [isMobile ? 52 : 72, 128, 220];
  const setGeometryLevel = (seaMesh, level) => {
    if (geometryLevel == level) {
      return;
    }
    geometryLevel = level;
    const geometry = buildSeaGeometry(SEGMENTS_BY_LEVEL[level]);
    const oldGeometry = seaMesh.geometry;
    seaMesh.geometry = geometry;
    oldGeometry.dispose();
  };
  let shoreTarget = null;
  let shoreCenter = null;
  const SHORE_SPAN = 1024;
  function updateShoreMap() {
    const isFlooded = sea.floodAmount > 0.02;
    if (
      ((shoreCenter ? vectorLength(player.x - shoreCenter[0], player.y - shoreCenter[1]) : 1000000000) < (isFlooded ? 90 : 180) &&
        shoreCenter[2] == isFlooded) ||
      player.eyeHeight > 900
    ) {
      return;
    }
    shoreTarget ??= makeByteTarget(1024, 1024);
    const centerX = Math.round(player.x);
    const centerY = Math.round(player.y);
    shoreCenter = [centerX, centerY, isFlooded];
    const positions = [];
    const segmentAttr = [];
    const kindAttr = [];
    const indices = [];
    const SHORE_WIDTH = 16;
    const addQuad = (unusedA, unusedB, unusedC, unusedD, kind, corners, segment) => {
      const baseVertex = positions.length / 3;
      for (const [x, y] of corners) {
        positions.push(x, y, 0);
        segmentAttr.push(...segment);
        kindAttr.push(kind[0], kind[1], 0, 0);
      }
      indices.push(baseVertex, baseVertex + 1, baseVertex + 2, baseVertex, baseVertex + 2, baseVertex + 3);
    };
    const halfSpan = SHORE_SPAN / 2 + SHORE_WIDTH;
    const addShoreSegment = (ax, ay, bx, by, kind) => {
      if (
        Math.min(ax, bx) > centerX + halfSpan ||
        Math.max(ax, bx) < centerX - halfSpan ||
        Math.min(ay, by) > centerY + halfSpan ||
        Math.max(ay, by) < centerY - halfSpan
      ) {
        return;
      }
      let dx = bx - ax;
      let dy = by - ay;
      const segmentLength = vectorLength(dx, dy);
      if (!(segmentLength < 0.05)) {
        dx *= SHORE_WIDTH / segmentLength;
        dy *= SHORE_WIDTH / segmentLength;
        addQuad(
          0,
          0,
          0,
          0,
          [kind, 0],
          [
            [ax - dx - dy, ay - dy + dx],
            [bx + dx - dy, by + dy + dx],
            [bx + dx + dy, by + dy - dx],
            [ax - dx + dy, ay - dy - dx],
          ],
          [ax, ay, bx, by],
        );
      }
    };
    const tileKeys = new Set();
    for (let j = -2; j < 3; j++) {
      for (let i = -2; i < 3; i++) {
        tileKeys.add(tileIndexAt(centerX + i * 260, centerY + j * 260));
      }
    }
    for (const tileKey of tileKeys) {
      const tileX = CITY_MIN_X + (tileKey % TILE_COLUMNS) * TILE_SIZE;
      const tileY = CITY_MIN_Y + ((tileKey / TILE_COLUMNS) | 0) * TILE_SIZE;
      const isOnTileEdge = (a, b, edge) => Math.abs(a - edge) < 0.35 && Math.abs(b - edge) < 0.35;
      for (const waterPolygon of city.waterByTile.get(tileKey) || []) {
        const points = waterPolygon.outline;
        const coordCount = points.length;
        for (let i = 0; i < coordCount; i += 2) {
          const next = (i + 2) % coordCount;
          const ax = points[i];
          const ay = points[i + 1];
          const bx = points[next];
          const by = points[next + 1];
          if (!(
            isOnTileEdge(ax, bx, tileX) ||
            isOnTileEdge(ax, bx, tileX + TILE_SIZE) ||
            isOnTileEdge(ay, by, tileY) ||
            isOnTileEdge(ay, by, tileY + TILE_SIZE)
          )) {
            addShoreSegment(ax, ay, bx, by, 0);
          }
        }
      }
      for (const box of floatingBoxes.list(tileKey)) {
        if (!box[6]) {
          addBoxOutline(box);
        }
      }
    }
    function addBoxOutline([x, y, cosA, sinA, halfLength, halfWidth]) {
      const corners = [
        [halfLength, halfWidth],
        [halfLength, -halfWidth],
        [-halfLength, -halfWidth],
        [-halfLength, halfWidth],
      ].map(([sx, sy]) => [x + cosA * sx - sinA * sy, y + sinA * sx + cosA * sy]);
      for (let i = 0; i < 4; i++) {
        addShoreSegment(...corners[i], ...corners[(i + 1) % 4], 0);
      }
    }
    pierWakes.length = 0;
    for (const pier of waterObstacles.all) {
      const [x, y, axisX, axisY, halfA, halfB] = pier;
      if (Math.abs(x - centerX) > halfSpan || Math.abs(y - centerY) > halfSpan) {
        continue;
      }
      addBoxOutline(pier);
      const flow = flowAt(x, y);
      if (!flow) {
        continue;
      }
      const isBLonger = halfB >= halfA;
      const halfLong = isBLonger ? halfB : halfA;
      const halfShort = isBLonger ? halfA : halfB;
      let dirX = isBLonger ? -axisY : axisX;
      let dirY = isBLonger ? axisX : axisY;
      if (dirX * flow[0] + dirY * flow[1] < 0) {
        dirX = -dirX;
        dirY = -dirY;
      }
      const startX = x - dirX * halfLong;
      const startY = y - dirY * halfLong;
      const toWorld = (along, across) => [startX + dirX * along - dirY * across, startY + dirY * along + dirX * across];
      const spread = halfShort + 14;
      const tailLength = halfLong * 2 + 46;
      pierWakes.push([startX, startY, dirX, dirY, halfShort]);
      addQuad(
        0,
        0,
        0,
        0,
        [2, halfShort + 0.3],
        [toWorld(-4, spread), toWorld(tailLength, spread), toWorld(tailLength, -spread), toWorld(-4, -spread)],
        [startX, startY, dirX, dirY],
      );
    }
    if (isFlooded) {
      const buildings = city.buildings;
      const BUILDING_RADIUS = 330;
      for (const tileKey of tileKeys) {
        const firstBuilding = buildings.firstInTile[tileKey];
        if (firstBuilding >= 0) {
          for (let b = firstBuilding; b < firstBuilding + buildings.countInTile[tileKey]; b++) {
            if (!(buildings.baseHeightQuarters[b] > 8)) {
              for (let r = buildings.firstRing[b]; r < buildings.firstRing[b + 1]; r++) {
                const ringStart = buildings.ring[r];
                const ringEnd = buildings.ring[r + 1];
                if (!(
                  Math.abs(buildings.pointX[ringStart] - centerX) > BUILDING_RADIUS ||
                  Math.abs(buildings.pointY[ringStart] - centerY) > BUILDING_RADIUS
                )) {
                  for (let i = ringStart, j = ringEnd - 1; i < ringEnd; j = i++) {
                    addShoreSegment(buildings.pointX[j], buildings.pointY[j], buildings.pointX[i], buildings.pointY[i], 1);
                  }
                }
              }
            }
          }
        }
      }
    }
    const geometry = new BufferGeometry()
      .setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
      .setAttribute('aA', new BufferAttribute(new Float32Array(segmentAttr), 4))
      .setAttribute('aB', new BufferAttribute(new Float32Array(kindAttr), 4));
    geometry.setIndex(new BufferAttribute(new Uint32Array(indices), 1));
    shoreMesh.geometry.dispose();
    shoreMesh.geometry = geometry;
    uniforms.uShO.value.set(centerX, centerY, 1 / SHORE_SPAN, 1 / 1024);
    clearTarget(shoreTarget);
    if (indices.length) {
      renderer.render(shoreScene, passCamera);
    }
    geometry.dispose();
    uniforms.uShr.value = shoreTarget.texture;
  }
  const pierWakes = [];
  const flowAt = (x, y) => {
    const flowMap = sea.flowMap;
    if (!flowMap) {
      return null;
    }
    const cellX = Math.floor((x - CITY_MIN_X) / 50);
    const cellY = Math.floor((CITY_MIN_Y + TILE_ROWS * TILE_SIZE - y) / 50);
    if (cellX < 0 || cellY < 0 || cellX >= SEA_MAP_WIDTH || cellY >= SEA_MAP_HEIGHT) {
      return null;
    }
    const offset = (cellY * SEA_MAP_WIDTH + cellX) * 4;
    const flowX = flowMap[offset + 1] / 127.5 - 1;
    const flowY = flowMap[offset + 2] / 127.5 - 1;
    return flowX * flowX + flowY * flowY < 0.05 ? null : [flowX, flowY];
  };
  const WAKE_POINTS = 44;
  const wakeTrails = new Map();
  const splashRings = [];
  const WAKE_MAX_VERTICES = 14 * WAKE_POINTS * 2 + 192;
  const wakePositions = new Float32Array(WAKE_MAX_VERTICES * 3);
  const wakeShapeData = new Float32Array(WAKE_MAX_VERTICES * 4);
  const wakeShipData = new Float32Array(WAKE_MAX_VERTICES * 4);
  const wakeIndices = new Uint16Array(14 * (WAKE_POINTS - 1) * 6 + 288);
  const wakeGeometry = wakeMesh.geometry;
  for (const [attributeName, array, itemSize] of [
    ['position', wakePositions, 3],
    ['aD', wakeShapeData, 4],
    ['aE', wakeShipData, 4],
  ]) {
    wakeGeometry.setAttribute(attributeName, new BufferAttribute(array, itemSize).setUsage(DynamicDrawUsage));
  }
  wakeGeometry.setIndex(new BufferAttribute(wakeIndices, 1).setUsage(DynamicDrawUsage));
  let wakeTarget = null;
  let wakeFrame = 0;
  function trackShip(shipId, x, y, heading, halfWidth, shipLength, speed) {
    if (Math.abs(x - player.x) > 190 || Math.abs(y - player.y) > 190) {
      return;
    }
    let trail = wakeTrails.get(shipId);
    const bowX = x + Math.sin(heading) * shipLength * 0.46;
    const bowY = y + Math.cos(heading) * shipLength * 0.46;
    if (!trail) {
      if (wakeTrails.size > 13) {
        return;
      }
      wakeTrails.set(
        shipId,
        (trail = {
          pointsX: new Float32Array(WAKE_POINTS),
          pointsY: new Float32Array(WAKE_POINTS),
          pointTimes: new Float32Array(WAKE_POINTS),
          pointCount: 0,
          halfWidth,
          shipLength,
          speed: 0,
        }),
      );
      for (let i = 0; i < 3; i++) {
        trail.pointsX[i] = bowX - Math.sin(heading) * i * shipLength * 0.5;
        trail.pointsY[i] = bowY - Math.cos(heading) * i * shipLength * 0.5;
        trail.pointTimes[i] = sea.time - i;
        trail.pointCount++;
      }
    }
    trail.lastSeenFrame = wakeFrame;
    trail.speed += (Math.abs(speed) - trail.speed) * 0.1;
    trail.bowX = bowX;
    trail.by = bowY;
    trail.heading = heading;
    if (vectorLength(bowX - trail.pointsX[0], bowY - trail.pointsY[0]) > 1.4 + shipLength * 0.05) {
      trail.pointsX.copyWithin(1, 0);
      trail.pointsY.copyWithin(1, 0);
      trail.pointTimes.copyWithin(1, 0);
      trail.pointsX[0] = bowX;
      trail.pointsY[0] = bowY;
      trail.pointTimes[0] = sea.time;
      trail.pointCount = Math.min(WAKE_POINTS, trail.pointCount + 1);
    }
  }
  function addSplashRing(x, y, strength = 1) {
    if (splashRings.length > 47) {
      splashRings.shift();
    }
    splashRings.push([x, y, sea.time, strength]);
  }
  const WAKE_SPAN = 300;
  let frameCounter = 0;
  function renderWakes() {
    if (isMobile && ++frameCounter % (player.eyeHeight > 30 ? 4 : 2)) {
      return;
    }
    wakeFrame++;
    for (const [shipId, trail] of wakeTrails) {
      if (trail.lastSeenFrame < wakeFrame - 1) {
        trail.speed *= 0.97;
        if (trail.lastSeenFrame < wakeFrame - 400) {
          wakeTrails.delete(shipId);
        }
      }
    }
    for (let i = splashRings.length; i--;) {
      if (sea.time - splashRings[i][2] > 3.5 || sea.time < splashRings[i][2]) {
        splashRings.splice(i, 1);
      }
    }
    let vertexCount = 0;
    let indexCount = 0;
    const pushVertex = (x, y, side, distance, spread, strength, halfWidth, shipLength, speed, age) => {
      wakePositions[vertexCount * 3] = x;
      wakePositions[vertexCount * 3 + 1] = y;
      wakeShapeData[vertexCount * 4] = side;
      wakeShapeData[vertexCount * 4 + 1] = distance;
      wakeShapeData[vertexCount * 4 + 2] = spread;
      wakeShapeData[vertexCount * 4 + 3] = strength;
      wakeShipData[vertexCount * 4] = halfWidth;
      wakeShipData[vertexCount * 4 + 1] = shipLength;
      wakeShipData[vertexCount * 4 + 2] = speed;
      wakeShipData[vertexCount * 4 + 3] = age;
      vertexCount++;
    };
    for (const trail of wakeTrails.values()) {
      if (trail.speed < 0.35 || trail.pointCount < 3) {
        continue;
      }
      let distance = 0;
      let prevX = trail.bowX + Math.sin(trail.heading) * 1.2;
      let prevY = trail.by + Math.cos(trail.heading) * 1.2;
      let normalX = Math.cos(trail.heading);
      let normalY = -Math.sin(trail.heading);
      const firstVertex = vertexCount;
      const strength = Math.min(1.6, 0.35 + trail.speed * 0.16) * (trail.shipLength > 30 ? 1.3 : 1);
      for (let i = -1; i < trail.pointCount; i++) {
        const x = i < 0 ? prevX : trail.pointsX[i];
        const y = i < 0 ? prevY : trail.pointsY[i];
        const dx = prevX - x;
        const dy = prevY - y;
        const segmentLength = vectorLength(dx, dy);
        if (i >= 0 && segmentLength < 0.05) {
          continue;
        }
        distance += segmentLength;
        if (segmentLength > 0.05) {
          normalX = normalX * 0.5 + (dy / segmentLength) * 0.5;
          normalY = normalY * 0.5 - (dx / segmentLength) * 0.5;
          const normalLength = vectorLength(normalX, normalY) || 1;
          normalX /= normalLength;
          normalY /= normalLength;
        }
        const spread = trail.halfWidth + 3 + distance * 0.42;
        const fade = strength * (1 - Math.max(0, i) / (trail.pointCount - 1)) ** 0.6;
        for (const side of [1, -1]) {
          pushVertex(
            x + normalX * spread * side,
            y + normalY * spread * side,
            side,
            distance - 1.2,
            spread,
            fade,
            trail.halfWidth,
            trail.shipLength,
            trail.speed,
            i < 0 ? 0 : Math.max(0, sea.time - trail.pointTimes[i]),
          );
        }
        if (vertexCount - firstVertex > 2) {
          const quadStart = vertexCount - 4;
          wakeIndices[indexCount++] = quadStart;
          wakeIndices[indexCount++] = quadStart + 1;
          wakeIndices[indexCount++] = quadStart + 2;
          wakeIndices[indexCount++] = quadStart + 1;
          wakeIndices[indexCount++] = quadStart + 3;
          wakeIndices[indexCount++] = quadStart + 2;
        }
        prevX = x;
        prevY = y;
      }
    }
    for (const [x, y, startTime, strength] of splashRings) {
      const age = sea.time - startTime;
      const firstVertex = vertexCount;
      const RING_RADIUS = 9;
      for (const [cornerX, cornerY] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        pushVertex(x + cornerX * RING_RADIUS, y + cornerY * RING_RADIUS, cornerX, cornerY, RING_RADIUS, strength, -1, 0, 0, age);
      }
      wakeIndices[indexCount++] = firstVertex;
      wakeIndices[indexCount++] = firstVertex + 1;
      wakeIndices[indexCount++] = firstVertex + 2;
      wakeIndices[indexCount++] = firstVertex;
      wakeIndices[indexCount++] = firstVertex + 2;
      wakeIndices[indexCount++] = firstVertex + 3;
    }
    if (!indexCount) {
      uniforms.uWkO.value.w = 0;
      return;
    }
    wakeTarget ??= makeByteTarget(512, 512);
    const texelSize = WAKE_SPAN / 512;
    uniforms.uWkO.value.set(
      Math.round(player.x / texelSize) * texelSize,
      Math.round(player.y / texelSize) * texelSize,
      1 / WAKE_SPAN,
      1 / 512,
    );
    wakeGeometry.drawRange.count = indexCount;
    const uploadRange = (attribute, count) => {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count);
      attribute.needsUpdate = true;
    };
    for (const attributeName in wakeGeometry.attributes) {
      uploadRange(wakeGeometry.attributes[attributeName], vertexCount * wakeGeometry.attributes[attributeName].itemSize);
    }
    uploadRange(wakeGeometry.index, indexCount);
    clearTarget(wakeTarget);
    renderer.render(wakeScene, passCamera);
    uniforms.uWk.value = wakeTarget.texture;
  }
  const FACE_WIDTH = 512;
  const FACE_HEIGHT = 256;
  const HORIZON_OFFSET = -0.015;
  let panoTarget = null;
  let panoBlurTarget = null;
  let isWaterNearby = false;
  let waterCheckCountdown = 0;
  let lastPanoTime = 0;
  const unusedString = '';
  const panoFaces = [0, 1, 2, 3].map(() => ({
    x: 1000000000,
    y: 0,
    z: 0,
    topSlope: 0.5,
    a: -1000000000,
    lightKey: '',
    w: 0,
  }));
  const mirrorCamera = new PerspectiveCamera(90, 1, 0.5, 3500);
  mirrorCamera.rotation.order = 'YXZ';
  mirrorCamera.matrixAutoUpdate = false;
  function updatePanorama(cameraPos, waterLevel, renderScene, now, viewHeight, conditions) {
    const heightAboveWater = cameraPos.y - waterLevel;
    if (--waterCheckCountdown < 0) {
      waterCheckCountdown = 12;
      isWaterNearby = sea.floodAmount > 0.3;
      for (let i = 0; i < 7 && !isWaterNearby; i++) {
        for (const distance of [6, 18, 45, 90, 170, 320]) {
          const angle = player.yaw + (i - 3) * 0.26;
          if (isWater(player.x + Math.sin(angle) * distance, player.y + Math.cos(angle) * distance)) {
            isWaterNearby = true;
            break;
          }
        }
      }
    }
    const isActive = isWaterNearby && heightAboveWater < 95;
    const lightKey = [
      (conditions.sun[0] * 4) | 0,
      (conditions.horizon[0] * 24) | 0,
      (conditions.zenith[2] * 24) | 0,
      (conditions.night * 8) | 0,
      (conditions.win * 4) | 0,
      (conditions.wet * 6) | 0,
    ].join();
    if (isActive) {
      let stalestFace = -1;
      let stalestScore = 1;
      const tolerance = 1.1 + heightAboveWater * 0.05;
      for (let i = 0; i < 4; i++) {
        const face = panoFaces[i];
        const movedScore =
          vectorLength(cameraPos.x - face.x, (2 * waterLevel - cameraPos.y - face.y) * 1.5, cameraPos.z - face.z) / tolerance;
        const facing = Math.cos(player.yaw - i * 1.5708);
        const weight = facing > 0.1 ? 1 : facing > -0.45 ? 0.45 : 0.06;
        let score = movedScore * weight;
        if (now - face.a > 100000000) {
          score = 1000000 * weight;
        } else {
          if (face.lightKey != lightKey) {
            score = Math.max(score, weight * 4);
          }
          if (now - face.a > 420) {
            score = Math.max(score, weight * 1.5);
          }
        }
        if (score > stalestScore) {
          stalestScore = score;
          stalestFace = i;
        }
      }
      if (
        stalestFace >= 0 &&
        (now - lastPanoTime > (isMobile ? (heightAboveWater > 25 ? 20 : 14) : getPanoInterval()) || stalestScore >= 10000)
      ) {
        lastPanoTime = now;
        panoTarget ??= makeTarget(FACE_WIDTH * 4, FACE_HEIGHT, {
          depthBuffer: true,
        });
        panoBlurTarget ??= makeTarget(FACE_WIDTH * 2, FACE_HEIGHT >> 1);
        const face = panoFaces[stalestFace];
        const mirrorY = 2 * waterLevel - cameraPos.y;
        const faceYaw = (stalestFace * Math.PI) / 2;
        face.x = cameraPos.x;
        face.y = mirrorY;
        face.z = cameraPos.z;
        face.a = now;
        face.lightKey = lightKey;
        face.topSlope = Math.min(1.3, 0.42 + heightAboveWater * 0.012 + (sea.floodAmount > 0.3 ? 0.5 : 0));
        mirrorCamera.position.set(cameraPos.x, mirrorY, cameraPos.z);
        mirrorCamera.rotation.set(0, -faceYaw, 0);
        mirrorCamera.updateMatrix();
        mirrorCamera.matrixWorld.copy(mirrorCamera.matrix);
        mirrorCamera.matrixWorldInverse.copy(mirrorCamera.matrix).invert();
        const halfSize = 0.5;
        mirrorCamera.projectionMatrix.makePerspective(
          -halfSize,
          halfSize,
          face.topSlope * halfSize,
          HORIZON_OFFSET * halfSize,
          halfSize,
          3500,
        );
        mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
        mirrorCamera.fov = (Math.atan((0.005 * viewHeight) / 1.2) * 360) / Math.PI;
        globalUniforms.uVP.value.multiplyMatrices(mirrorCamera.projectionMatrix, mirrorCamera.matrixWorldInverse);
        globalUniforms.uIVP.value.copy(globalUniforms.uVP.value).invert();
        globalUniforms.uCam.value.copy(mirrorCamera.position);
        globalUniforms.uClip.value = 9 + waterLevel + 0.15;
        if (useObliqueClip) {
          applyObliqueClipPlane(globalUniforms.uVP.value, mirrorCamera, waterLevel + 0.15);
        }
        const previousFast = globalUniforms.uFast.value;
        globalUniforms.uFast.value = 1;
        panoTarget.viewport.set(stalestFace * FACE_WIDTH, 0, FACE_WIDTH, FACE_HEIGHT);
        panoTarget.scissor.set(stalestFace * FACE_WIDTH, 0, FACE_WIDTH, FACE_HEIGHT);
        panoTarget.scissorTest = true;
        renderer.setRenderTarget(panoTarget);
        renderer.setClearColor(16777215, 1);
        renderer.clear();
        if (renderScene('r', mirrorCamera)) {
          face.lightKey = '';
        }
        globalUniforms.uFast.value = previousFast;
        globalUniforms.uClip.value = 0;
        clipState.on = 0;
        globalUniforms.uCam.value.copy(cameraPos);
        blurMaterial.uniforms.tA.value = panoTarget.texture;
        blurMaterial.uniforms.uS.value = 0.13;
        runPass(blurMaterial, panoBlurTarget);
      }
    }
    for (let i = 0; i < 4; i++) {
      const face = panoFaces[i];
      const drift = vectorLength(cameraPos.x - face.x, cameraPos.z - face.z, (2 * waterLevel - cameraPos.y - face.y) * 2);
      const targetWeight = now - face.a > 100000000 ? 0 : Math.max(0, Math.min(1, (26 + heightAboveWater - drift) / 14));
      uniforms.uPw.value.setComponent(i, (face.w = face.w + (targetWeight - face.w) * 0.12 || 0));
      uniforms.uPn.value[i].set(face.x, face.y, face.z, face.topSlope);
    }
    if (panoTarget) {
      uniforms.uRefl.value = panoTarget.texture;
      uniforms.uReB.value = panoBlurTarget.texture;
    }
  }
  let mirrorBlurTarget = null;
  const blurMirror = (source, width, height) => {
    const blurWidth = Math.max(2, width >> 2);
    const blurHeight = Math.max(2, height >> 2);
    if (!mirrorBlurTarget || mirrorBlurTarget.width != blurWidth || mirrorBlurTarget.height != blurHeight) {
      mirrorBlurTarget?.dispose();
      mirrorBlurTarget = makeTarget(blurWidth, blurHeight);
    }
    blurMaterial.uniforms.tA.value = source.texture;
    blurMaterial.uniforms.uS.value = 0.13;
    runPass(blurMaterial, mirrorBlurTarget);
    uniforms.uRefl.value = source.texture;
    uniforms.uReB.value = mirrorBlurTarget.texture;
  };
  return {
    uniforms,
    pierWakes,
    geometry: buildSeaGeometry(SEGMENTS_BY_LEVEL[0]),
    ship: trackShip,
    splash: addSplashRing,
    pano: updatePanorama,
    mirror: blurMirror,
    get isReady() {
      return isReady;
    },
    flowAt,
    makeByteTarget,
    prepareShore() {
      if (isReady) {
        updateShoreMap();
      }
      return isReady;
    },
    frame(seaMesh, level, isForced, fov, viewHeight, isLowDetail) {
      if (!isReady) {
        if (!isSyncCompile || !isForced) {
          return;
        }
        isReady = true;
      }
      setGeometryLevel(seaMesh, isLowDetail ? 0 : level);
      uniforms.uPx.value = (2 * Math.tan((fov * Math.PI) / 360)) / viewHeight;
      if (!rippleTarget) {
        rippleTarget = makeByteTarget(512, 512, {
          wrapS: RepeatWrapping,
          wrapT: RepeatWrapping,
          minFilter: LinearMipmapLinearFilter,
          generateMipmaps: true,
          anisotropy: 4,
        });
        runPass(rippleBakeMaterial, rippleTarget);
        uniforms.uRip.value = rippleTarget.texture;
        return;
      }
      updateShoreMap();
      renderWakes();
    },
  };
}
