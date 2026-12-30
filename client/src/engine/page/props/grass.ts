import { vectorLength } from '../../shared/math/vector-length.ts';
import type { PropShape } from '../../shared/geometry/prop-shape.ts';
import type { roadsNear as findRoadsNear } from '../city/ground-height.ts';
import type { Player } from '../player/placement.ts';
import type { EngineMesh } from '../render/draw-batching.ts';
import type { DetailTile } from '../tiles/tile-assembly/kit.ts';
import type { BufferAttribute } from 'three';

export const grassVertex = `
in vec3 position,normal;in vec4 color;in vec4 iA;in vec4 iB;uniform mat4 modelMatrix,uVP;uniform float uR;
out vec3 vP,vN;out vec4 vK;flat out float vS;flat out float vG;
float gust(vec2 b){float u=dot(b,vec2(.86,-.51)),v=dot(b,vec2(-.51,-.86)),k=clamp(.62*sin(u*.052-uTime*.46+sin(v*.021+uTime*.11)*1.7)+.55*sin(u*.021-uTime*.173+v*.013+1.3)+.05,0.,1.);return .3+.75*k;}
void main(){vec3 p=position;float r=iB.w,y=p.y;if(color.w>.5&&(r<.955||iB.z<.5))p*=0.;
 p.xz*=iB.x;p.y*=iB.y*(.75+.75*r*r);float c=cos(iA.w),s=sin(iA.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);vec3 n=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c),b=iA.xyz+modelMatrix[3].xyz;
 float d=length(b.xz-uCam.xz),k=smoothstep(uR,uR*.6,d);float w=sin(uTime*1.7+b.x*.35+b.z*.22)*.5+sin(uTime*3.1+b.x*1.3-b.z*.9)*.22;float g=dot(b.xz,vec2(.86,-.51))*.42-uTime*2.1+1.6*sin(dot(b.xz,vec2(-.11,.19))+uTime*.13);vG=smoothstep(.25,1.,sin(g))*(gust(b.xz)-.15)*(1.+.4*uWet);p.xz+=vec2(.86,-.51)*(w*.16+.05+.75*max(vG,0.))*y*y*max(iB.y,.12);p.y*=1.-.22*max(vG,0.)*y;p.y*=k;
 // \u043F\u043E\u0434 \u043D\u043E\u0433\u0430\u043C\u0438 \u043F\u0440\u0438\u043C\u0438\u043D\u0430\u0435\u0442\u0441\u044F
 float f=smoothstep(.55,.1,d);p.y*=1.-.75*f;if(uWinter>.5||k<.01)p*=0.;
 vP=p+b;vN=n;vK=vec4(color.rgb,color.w>.5?2.:y);vS=r;gl_Position=uVP*vec4(vP,1);}`;

export const grassFragment = `
in vec3 vP,vN;in vec4 vK;flat in float vS;flat in float vG;out vec4 O;
void main(){if((vP.y-uClip)<0.)discard;vec3 V=normalize(uCam-vP),N=normalize(vec3(0,1,0)+vN*.45),c;
 if(vK.w>1.5){c=fract(vS*613.)<.6?vec3(.8,.58,.03):vK.r>.5?vec3(.78,.77,.72):vec3(.8,.58,.03);O=vec4(fog(lit(c,N,vP,1.,1.),vP),1);return;}
 float a=fbm(vP.xz*.21),d=smoothstep(.55,.8,fbm(vP.xz*.083+3.)),y=vK.w;c=mix(vec3(.05,.076,.021),vec3(.092,.112,.036),a);c=mix(c,vec3(.125,.115,.05),d*.45);c*=(.62+.8*y)*(.82+.4*fract(vS*37.));if(fract(vS*91.)>.93)c=mix(c,vec3(.2,.17,.075),.6*y);
 c=mix(c,vec3(.13,.125,.035)*(.5+.8*y),uAut*(.12+.2*y));vec3 q=lit(c,N,vP,.55+.45*y,1.);q*=1.+.45*max(vG,0.)*y;q+=c*uSunC*pow(max(dot(-V,uSun),0.),4.)*.7*y;O=vec4(fog(q,vP),1);}`;

/** пучок из листьев травы и цветок на стебле */
export function buildGrassTuft(mesh: PropShape, isLite: boolean) {
  let seed = 5;
  const bladeCount = 11;
  const widthScale = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let blade = 0; blade < bladeCount; blade++) {
    const angle = blade * 2.4 + random();
    const spread = 0.03 + random() * 0.24;
    const rootX = Math.cos(angle) * spread;
    const rootZ = Math.sin(angle) * spread;
    const bladeHeight = 0.55 + random() * 0.45;
    const halfWidth = (0.013 + random() * 0.012) * widthScale;
    const leanAngle = angle + (random() - 0.5) * 1.6;
    const lean = 0.05 + random() * 0.13;
    const sideX = -Math.sin(leanAngle);
    const sideZ = Math.cos(leanAngle);
    const normal = [Math.cos(leanAngle), 0.2, Math.sin(leanAngle)];
    const bladePoint = (along: number, across: number) => [
      rootX + Math.cos(leanAngle) * lean * along * along + sideX * halfWidth * across,
      bladeHeight * along,
      rootZ + Math.sin(leanAngle) * lean * along * along + sideZ * halfWidth * across,
    ];
    const bladeColor = [0, 0, 0, 0];
    const vertices = [bladePoint(0, -1), bladePoint(0, 1), bladePoint(0.55, 0.8), bladePoint(0.55, -0.8), bladePoint(1, 0)].map((point) =>
      mesh.addVertex(point, normal, bladeColor),
    );
    mesh.indices.push(vertices[0], vertices[1], vertices[2], vertices[0], vertices[2], vertices[3], vertices[3], vertices[2], vertices[4]);
  }
  const flowerColor = [1, 1, 1, 1];
  const flowerCenter = mesh.addVertex([0, 1.3, 0], [0, 1, 0], flowerColor);
  const petals: number[] = [];
  for (let petal = 0; petal < 6; petal++) {
    petals.push(mesh.addVertex([Math.cos(petal * 1.047) * 0.024, 1.2, Math.sin(petal * 1.047) * 0.024], [0, 1, 0], flowerColor));
  }
  for (let triangle = 0; triangle < 6; triangle++) {
    mesh.indices.push(flowerCenter, petals[triangle], petals[(triangle + 1) % 6]);
  }
}

interface GrassParts {
  detailTiles: Map<number, DetailTile>;
  tileOf: (x: number, y: number) => number;
  tileSize: number;
  roadsNear: typeof findRoadsNear;
  player: Player;
}

/** окно ячеек травы вокруг игрока только на газонах */
export function createGrassField({ detailTiles, tileOf: tileKeyAt, tileSize, roadsNear, player }: GrassParts) {
  /** ячейка x, y, её номер в окне и расстояние до игрока */
  let pendingCells: number[][] = [];
  let gridSize = 0;
  let slotByCell: Int32Array = null!;
  let cellBySlot: number[] = [];
  let usedSlots = 0;
  let instanceA: Float32Array;
  let instanceB: Float32Array;
  let cellKeys: Float64Array;
  let originX = 1000000000;
  let originY = 1000000000;
  let windowX = 1000000000;
  let windowY = 1000000000;
  /** начало, направление, квадрат длины и квадрат полуширины дороги */
  let roadSegments: number[][] = [];
  let roadsAtX = 1000000000;
  let roadsAtY = 1000000000;
  let tilesSignature = '';
  const hash2 = (x: number, y: number) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  function isLawn(x: number, y: number) {
    const tileKey = tileKeyAt(x, y);
    const tile = detailTiles.get(tileKey);
    if (!tile || !tile.grassMask) {
      return 0;
    }
    const pixelX = Math.floor(((x - tile.originX) * 1024) / tileSize);
    const pixelY = Math.floor(((tileSize - (y - tile.originY)) * 1024) / tileSize);
    if (pixelX < 0 || pixelY < 0 || pixelX > 1023 || pixelY > 1023) {
      return 0;
    }
    const bit = pixelY * 1024 + pixelX;
    return (tile.grassMask[bit >> 3] >> (bit & 7)) & 1;
  }
  function isOnRoad(x: number, y: number, segments: number[][]) {
    for (const segment of segments) {
      const along = Math.max(0, Math.min(1, ((x - segment[0]) * segment[2] + (y - segment[1]) * segment[3]) / segment[4]));
      const dx = segment[0] + segment[2] * along - x;
      const dy = segment[1] + segment[3] * along - y;
      if (dx * dx + dy * dy < segment[5]) {
        return true;
      }
    }
    return false;
  }
  const tuftsPerSide = 10;
  const cellSize = 0.4 * tuftsPerSide;
  function fillCell(cellX: number, cellY: number, offset: number) {
    const centerX = (cellX + 0.5) * cellSize;
    const centerY = (cellY + 0.5) * cellSize;
    const nearSegments = roadSegments.filter((segment2) => {
      const along2 = Math.max(
        0,
        Math.min(1, ((centerX - segment2[0]) * segment2[2] + (centerY - segment2[1]) * segment2[3]) / segment2[4]),
      );
      return (
        vectorLength(segment2[0] + segment2[2] * along2 - centerX, segment2[1] + segment2[3] * along2 - centerY) <
        Math.sqrt(segment2[5]) + 3.2
      );
    });
    const farness = Math.min(1, Math.max(0, (vectorLength(centerX, centerY) - 3200) / 2200));
    let placed = 0;
    for (let row = 0; row < tuftsPerSide; row++) {
      for (let column = 0; column < tuftsPerSide; column++, offset += 4) {
        const gridX = cellX * tuftsPerSide + column;
        const gridY = cellY * tuftsPerSide + row;
        const jitter = hash2(gridX, gridY);
        const tuftX = (gridX + 0.15 + 0.7 * jitter) * 0.4;
        const tuftY = (gridY + 0.15 + 0.7 * hash2(gridX + 9, gridY - 5)) * 0.4;
        if (!(
          isLawn(tuftX, tuftY) &&
          isLawn(tuftX + 0.5, tuftY) &&
          isLawn(tuftX - 0.5, tuftY) &&
          isLawn(tuftX, tuftY + 0.5) &&
          isLawn(tuftX, tuftY - 0.5) &&
          !isOnRoad(tuftX, tuftY, nearSegments)
        )) {
          instanceB[offset] = instanceB[offset + 1] = 0;
          instanceA[offset] = centerX - originX;
          instanceA[offset + 1] = -50;
          instanceA[offset + 2] = originY - centerY;
          continue;
        }
        placed++;
        const patch = hash2(Math.floor(gridX / 9), Math.floor(gridY / 9));
        const patchSize = hash2(gridX * 3, gridY * 7);
        instanceA[offset] = tuftX - originX;
        instanceA[offset + 1] = 0.14;
        instanceA[offset + 2] = -(tuftY - originY);
        instanceA[offset + 3] = jitter * 6.283;
        instanceB[offset] = 0.9 + 0.5 * patchSize;
        instanceB[offset + 1] = (0.085 + 0.06 * patchSize) * (1 + farness * (0.7 + 1.1 * patch * patch));
        instanceB[offset + 2] = patch > 0.45 ? 1 : 0;
        instanceB[offset + 3] = hash2(gridX + 77, gridY + 31);
      }
    }
    return placed;
  }
  function updateGrass(grassMesh: EngineMesh, wantedSize: number) {
    const geometry = grassMesh.geometry;
    const attributeA = geometry.attributes.iA as BufferAttribute;
    const attributeB = geometry.attributes.iB as BufferAttribute;
    let needsFullUpload = false;
    if (wantedSize != gridSize) {
      gridSize = wantedSize;
      cellKeys = new Float64Array(gridSize * gridSize).fill(NaN);
      slotByCell = new Int32Array(gridSize * gridSize).fill(-1);
      cellBySlot = [];
      usedSlots = 0;
      instanceA = attributeA.array as Float32Array;
      instanceB = attributeB.array as Float32Array;
      for (let i = 0; i < instanceA.length; i += 4) {
        instanceA[i + 1] = -50;
        instanceB[i] = instanceB[i + 1] = 0;
      }
      grassMesh.userData.mainMaterial.uniforms.uR.value = (gridSize * 0.5 - 0.6) * cellSize;
      needsFullUpload = true;
    }
    let signature = '';
    for (const [probeX, probeY] of [
      [-25, -25],
      [25, -25],
      [-25, 25],
      [25, 25],
    ]) {
      const probeTile = detailTiles.get(tileKeyAt(player.x + probeX, player.y + probeY));
      signature += probeTile ? probeTile.tileIndex + ',' : '-';
    }
    if (signature != tilesSignature) {
      tilesSignature = signature;
      cellKeys.fill(NaN);
      roadsAtX = 1000000000;
    }
    if (Math.abs(player.x - originX) > 250 || Math.abs(player.y - originY) > 250) {
      const nextOriginX = Math.round(player.x / 50) * 50;
      const nextOriginY = Math.round(player.y / 50) * 50;
      const shiftX = Math.max(-1000000, Math.min(1000000, originX - nextOriginX));
      const shiftY = Math.max(-1000000, Math.min(1000000, originY - nextOriginY));
      for (let i2 = 0; i2 < instanceA.length; i2 += 4) {
        instanceA[i2] += shiftX;
        instanceA[i2 + 2] -= shiftY;
      }
      originX = nextOriginX;
      originY = nextOriginY;
      grassMesh.userData.originUniform.value.set(originX, 0, -originY);
      needsFullUpload = true;
    }
    const startX = Math.round(player.x / cellSize) - (gridSize >> 1);
    const startY = Math.round(player.y / cellSize) - (gridSize >> 1);
    if (needsFullUpload || startX != windowX || startY != windowY || pendingCells.length || roadsAtX == 1000000000) {
      if (startX != windowX || startY != windowY || roadsAtX == 1000000000 || needsFullUpload) {
        windowX = startX;
        windowY = startY;
        pendingCells = [];
        for (let row2 = 0; row2 < gridSize; row2++) {
          for (let column2 = 0; column2 < gridSize; column2++) {
            const wantedX = startX + column2;
            const wantedY = startY + row2;
            const cell = (((wantedY % gridSize) + gridSize) % gridSize) * gridSize + (((wantedX % gridSize) + gridSize) % gridSize);
            if (cellKeys[cell] !== wantedX * 1000000 + wantedY) {
              pendingCells.push([
                wantedX,
                wantedY,
                cell,
                vectorLength((wantedX + 0.5) * cellSize - player.x, (wantedY + 0.5) * cellSize - player.y),
              ]);
            }
          }
        }
        pendingCells.sort((a, b) => b[3] - a[3]);
      }
      if (vectorLength(player.x - roadsAtX, player.y - roadsAtY) > 18) {
        roadsAtX = player.x;
        roadsAtY = player.y;
        roadSegments = [];
        const reach = gridSize * cellSize * 0.72 + 30;
        for (const road of roadsNear(player.x, player.y, 1)) {
          if (road.z && road.z.some((level: number) => level > 1)) {
            continue;
          }
          const points = road.points;
          const halfRoad = road.w / 2 + 0.45;
          for (let point = 0; point < points.length - 2; point += 2) {
            const segmentX = points[point + 2] - points[point];
            const segmentY = points[point + 3] - points[point + 1];
            const segmentLengthSq = segmentX * segmentX + segmentY * segmentY + 0.000001;
            const nearest = Math.max(
              0,
              Math.min(1, ((player.x - points[point]) * segmentX + (player.y - points[point + 1]) * segmentY) / segmentLengthSq),
            );
            if (
              vectorLength(points[point] + segmentX * nearest - player.x, points[point + 1] + segmentY * nearest - player.y) <
              reach + halfRoad
            ) {
              roadSegments.push([points[point], points[point + 1], segmentX, segmentY, segmentLengthSq, halfRoad * halfRoad]);
            }
          }
        }
      }
      for (let budget = 0; budget < 4 && pendingCells.length; budget++) {
        const [nextX, nextY, nextCell] = pendingCells.pop()!;
        const slotSize = tuftsPerSide * tuftsPerSide * 4;
        cellKeys[nextCell] = nextX * 1000000 + nextY;
        let slot = slotByCell[nextCell];
        const count = fillCell(nextX, nextY, (slot < 0 ? usedSlots : slot) * slotSize);
        if (count && slot < 0) {
          slot = slotByCell[nextCell] = usedSlots;
          cellBySlot[usedSlots++] = nextCell;
        } else if (!count) {
          if (slot < 0) {
            continue;
          }
          const lastSlot = --usedSlots;
          slotByCell[nextCell] = -1;
          if (slot == lastSlot) {
            continue;
          }
          instanceA.copyWithin(slot * slotSize, lastSlot * slotSize, lastSlot * slotSize + slotSize);
          instanceB.copyWithin(slot * slotSize, lastSlot * slotSize, lastSlot * slotSize + slotSize);
          slotByCell[(cellBySlot[slot] = cellBySlot[lastSlot])] = slot;
        }
        if (!needsFullUpload) {
          attributeA.addUpdateRange(slot * slotSize, slotSize);
          attributeB.addUpdateRange(slot * slotSize, slotSize);
        }
        attributeA.needsUpdate = attributeB.needsUpdate = true;
      }
      geometry.instanceCount = usedSlots * tuftsPerSide * tuftsPerSide;
      if (needsFullUpload) {
        attributeA.clearUpdateRanges();
        attributeB.clearUpdateRanges();
        attributeA.needsUpdate = attributeB.needsUpdate = true;
      }
    }
    return usedSlots > 0 || pendingCells.length > 0;
  }
  return {
    update: updateGrass,
    lawn: isLawn,
  };
}
