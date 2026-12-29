import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DataTexture,
  DynamicDrawUsage,
  FloatType,
  LinearMipmapLinearFilter,
  Matrix4,
  RGBAFormat,
  Sphere,
  Vector3,
} from 'three';
import { vectorLength } from '../../shared/math/vector-length.js';
import { personFragment, personVertex } from '../people/shader.js';
import { clamp } from '../../shared/math/scalar.js';

const clothAtlasRects = {
  b0: [0, 136, 1024, 112],
  b1: [0, 252, 1024, 112],
  b2: [0, 368, 1024, 112],
  shirt: [400, 0, 128, 128],
  jeans: [532, 0, 96, 128],
  sheet: [632, 0, 128, 128],
  towel: [764, 0, 90, 128],
  sock: [858, 0, 120, 128],
};

/** генератор: рисует атлас растяжек с лозунгами и белья */
const paintClothAtlas = function* () {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d', {
    willReadFrequently: true,
  });
  const fillBox = (color, x, y, w, h) => {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  };
  yield;
  const drawBanner = (key, text, background, ink) => {
    const [x, y, w, h] = clothAtlasRects[key];
    fillBox(background, x, y, w, h);
    context.fillStyle = ink;
    context.font = '800 74px Unbounded,"Arial Black",Arial,sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, x + w / 2, y + h / 2 + 4, w - 60);
  };
  drawBanner('b0', 'С НОВЫМ ГОДОМ, ПЕТЕРБУРГ!', '#1f5a4a', '#fff4dc');
  yield;
  drawBanner('b1', 'БЕЛЫЕ НОЧИ — СПАТЬ НЕКОГДА', '#24508f', '#ffffff');
  yield;
  drawBanner('b2', 'ВЕТЕР СЕГОДНЯ БЕСПЛАТНО', '#e8b23a', '#23201c');
  yield;
  context.lineWidth = 1;
  context.fillStyle = '#e9e4da';
  context.beginPath();
  for (const point of [
    [435, 4],
    [405, 22],
    [414, 52],
    [430, 46],
    [430, 124],
    [498, 124],
    [498, 46],
    [514, 52],
    [523, 22],
    [493, 4],
    [478, 14],
    [450, 14],
  ]) {
    context.lineTo(...point);
  }
  context.fill();
  fillBox('#cc3c34', 430, 60, 68, 14);
  fillBox('#cc3c34', 430, 84, 68, 14);
  yield;
  context.fillStyle = '#35527f';
  context.beginPath();
  for (const point of [
    [540, 2],
    [620, 2],
    [626, 126],
    [590, 126],
    [580, 44],
    [570, 126],
    [534, 126],
  ]) {
    context.lineTo(...point);
  }
  context.fill();
  fillBox('#c58b3b', 540, 10, 80, 3);
  fillBox('#eef0f4', 632, 0, 128, 128);
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      fillBox((i + j) % 2 ? '#9db7dd' : '#dfe6f2', 636 + i * 25, 4 + j * 25, 20, 20);
    }
  }
  fillBox('#e58a3c', 764, 0, 90, 128);
  for (const stripeY of [14, 28, 96, 110]) {
    fillBox('#fff1dd', 764, stripeY, 90, 7);
  }
  yield;
  for (const [sockX, sockColor] of [
    [866, '#7a4ea8'],
    [924, '#7a4ea8'],
  ]) {
    context.fillStyle = sockColor;
    context.beginPath();
    for (const point of [
      [sockX, 4],
      [sockX + 26, 4],
      [sockX + 27, 72],
      [sockX + 46, 92],
      [sockX + 38, 108],
      [sockX + 4, 92],
    ]) {
      context.lineTo(...point);
    }
    context.fill();
    fillBox('#f0d24a', sockX, 20, 26, 8);
    fillBox('#f0d24a', sockX, 38, 26, 8);
  }
  yield;
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
};

/** физика белья, растяжек и зонтов на ветру */
export function createClothSim(context) {
  const {
    add: addMesh,
    pl: player,
    det: detailTiles,
    tiles,
    segs: getWallSegments,
    tileOf,
    C: city,
    cur: getConditions,
    mode: getMode,
    W: wind,
    units: walkers,
    ph: unusedPh,
  } = context;
  const sampleWind = context.wind;
  const sheets = [];
  const colors = [];
  const unusedList = [];
  const uvs = [];
  const indices = [];
  let vertexCount = 0;
  const addVertex = (rgba, u = -1, v = -1) => {
    colors.push(...rgba);
    uvs.push(u, v);
    return vertexCount++;
  };
  const createSheet = (columns, rows, isLite, kind) => {
    const sheet = {
      k: kind,
      nx: columns,
      ny: rows,
      n: columns * rows,
      v0: vertexCount,
      on: false,
      lite: isLite,
      X: new Float32Array(columns * rows * 3),
      L: new Float32Array(columns * rows * 3),
      pin: new Uint8Array(columns * rows),
      P: new Float32Array(columns * rows * 3),
      rx: 0,
      ry: 0,
      i0: indices.length,
      sleep: 0,
    };
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        addVertex([1, 1, 1, 0], 0, 0);
      }
    }
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < columns - 1; i++) {
        const corner = sheet.v0 + j * columns + i;
        indices.push(corner, corner + columns, corner + 1, corner + 1, corner + columns, corner + columns + 1);
      }
    }
    sheet.i1 = indices.length;
    sheets.push(sheet);
    return sheet;
  };
  const setSheetArt = (sheet, artKey, isMirrored) => {
    const [x, y, w, h] = clothAtlasRects[artKey];
    const uvAttribute = geometry.attributes.aT;
    for (let j = 0; j < sheet.ny; j++) {
      for (let i = 0; i < sheet.nx; i++) {
        uvAttribute.setXY(
          sheet.v0 + j * sheet.nx + i,
          (x + 1 + (w - 2) * (isMirrored ? 1 - i / (sheet.nx - 1) : i / (sheet.nx - 1))) / 1024,
          (y + 1 + ((h - 2) * j) / (sheet.ny - 1)) / 512,
        );
      }
    }
    uvAttribute.needsUpdate = true;
  };
  const rods = [];
  const createRod = (pointCount, color, isLite) => {
    const rod = {
      v0: vertexCount,
      m: pointCount,
      i0: indices.length,
      on: false,
      lite: isLite,
    };
    for (let i = 0; i < pointCount; i++) {
      for (let k = 0; k < 4; k++) {
        addVertex(color);
      }
    }
    for (let i = 0; i < pointCount - 1; i++) {
      for (let k = 0; k < 4; k++) {
        const a = rod.v0 + i * 4 + k;
        const b = rod.v0 + i * 4 + ((k + 1) % 4);
        indices.push(a, b, a + 4, b, b + 4, a + 4);
      }
    }
    rod.i1 = indices.length;
    rods.push(rod);
    return rod;
  };
  const installations = [];
  const ropeColor = [0.35, 0.22, 0.1, 0.06];
  const poleColor = [0.5, 0.47, 0.4, 0];
  const createSlots = (isLite) => {
    for (let i = 0; i < 1; i++) {
      installations.push({
        k: 11,
        lite: isLite,
        s: [
          createSheet(6, 6, isLite, 11),
          createSheet(5, 5, isLite, 11),
          createSheet(4, 6, isLite, 11),
          createSheet(4, 5, isLite, 11),
          createSheet(4, 4, isLite, 11),
        ],
        r: [createRod(2, ropeColor, isLite), createRod(2, ropeColor, isLite), createRod(9, poleColor, isLite)],
        e: null,
      });
    }
    for (let i = 0; i < (isLite ? 1 : 2); i++) {
      installations.push({
        k: 12,
        lite: isLite,
        s: [createSheet(15, 4, isLite, 12)],
        r: [
          createRod(3, poleColor, isLite),
          createRod(3, poleColor, isLite),
          createRod(2, poleColor, isLite),
          createRod(2, poleColor, isLite),
        ],
        e: null,
      });
    }
  };
  const umbrellas = [];
  const umbrellaColors = [
    [0.62, 0.05, 0.05],
    [0.05, 0.2, 0.32],
    [0.66, 0.4, 0.04],
    [0.06, 0.25, 0.1],
  ];
  const createUmbrella = (isLite, colorIndex) => {
    const umbrella = {
      v0: vertexCount,
      i0: indices.length,
      on: false,
      lite: isLite,
      q: colorIndex,
      f: 1,
      vf: 0,
      t: 0,
      sw: 0,
      vs: 0,
      tx: 0,
      tz: 0,
    };
    for (let sector = 0; sector < 8; sector++) {
      const color = sector & 1 ? [0.78, 0.76, 0.7, 0] : [...umbrellaColors[colorIndex % 4], 0];
      const apex = addVertex(color);
      let previousRing = null;
      for (let ring = 1; ring < 4; ring++) {
        const ringVertices = [addVertex(color), addVertex(color), addVertex(color)];
        for (let i = 0; i < 2; i++) {
          if (previousRing) {
            indices.push(previousRing[i], ringVertices[i], previousRing[i + 1], previousRing[i + 1], ringVertices[i], ringVertices[i + 1]);
          } else {
            indices.push(apex, ringVertices[i], ringVertices[i + 1]);
          }
        }
        previousRing = ringVertices;
      }
    }
    umbrella.i1 = indices.length;
    umbrellas.push(umbrella);
  };
  createSlots(1);
  for (let i = 0; i < 4; i++) {
    createUmbrella(1, i);
  }
  createSlots(0);
  for (let i = 4; i < 10; i++) {
    createUmbrella(0, i);
  }
  const geometry = new BufferGeometry();
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const positionAttribute = new BufferAttribute(positions, 3);
  const normalAttribute = new BufferAttribute(normals, 3);
  positionAttribute.setUsage(DynamicDrawUsage);
  normalAttribute.setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', positionAttribute);
  geometry.setAttribute('normal', normalAttribute);
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 4));
  geometry.setAttribute('aB', new BufferAttribute(new Float32Array(vertexCount * 3), 3));
  geometry.setAttribute('aT', new BufferAttribute(new Float32Array(uvs), 2));
  const allIndices = new Uint16Array(indices);
  const drawIndices = new Uint16Array(allIndices.length);
  const indexAttribute = new BufferAttribute(drawIndices, 1);
  indexAttribute.setUsage(DynamicDrawUsage);
  geometry.setIndex(indexAttribute);
  geometry.setDrawRange(0, 0);
  geometry.boundingSphere = new Sphere(new Vector3(), 150);
  const boneTexture = new DataTexture(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), 4, 1, RGBAFormat, FloatType);
  boneTexture.needsUpdate = true;
  const worldMatrix = new Matrix4();
  let mesh = null;
  let originX = 0;
  let originZ = 0;
  let triangleCount = 0;
  let needsReindex = true;
  let minVertex = 0;
  let maxVertex = 0;
  const raycastWalls = (x, y, dirX, dirY, maxDistance) => {
    let hitDistance = maxDistance;
    const hitNormal = [0, 0];
    for (const tileKey of new Set([tileOf(x, y), tileOf(x + dirX * maxDistance, y + dirY * maxDistance)])) {
      for (const segment of getWallSegments(tileKey)) {
        if (
          Math.min(segment[0], segment[2]) > x + maxDistance ||
          Math.max(segment[0], segment[2]) < x - maxDistance ||
          Math.min(segment[1], segment[3]) > y + maxDistance ||
          Math.max(segment[1], segment[3]) < y - maxDistance
        ) {
          continue;
        }
        const ex = segment[2] - segment[0];
        const ey = segment[3] - segment[1];
        const denominator = dirX * ey - dirY * ex;
        if (Math.abs(denominator) < 0.000001) {
          continue;
        }
        const rayT = ((segment[0] - x) * ey - (segment[1] - y) * ex) / denominator;
        const segmentT = ((segment[0] - x) * dirY - (segment[1] - y) * dirX) / denominator;
        if (rayT > 0.05 && rayT < hitDistance && segmentT > 0.02 && segmentT < 0.98) {
          hitDistance = rayT;
          const segmentLength = vectorLength(ex, ey);
          hitNormal[0] = -ey / segmentLength;
          hitNormal[1] = ex / segmentLength;
        }
      }
    }
    if (hitDistance >= maxDistance) {
      return null;
    }
    if (hitNormal[0] * dirX + hitNormal[1] * dirY > 0) {
      hitNormal[0] *= -1;
      hitNormal[1] *= -1;
    }
    return [hitDistance, hitNormal[0], hitNormal[1]];
  };
  const buildingHeightAt = (x, y) => {
    const buildings = city.B;
    const tileKey = tileOf(x, y);
    const firstBuilding = buildings.t0[tileKey];
    if (!(firstBuilding >= 0)) {
      return 0;
    }
    for (let b = firstBuilding; b < firstBuilding + buildings.tn[tileKey]; b++) {
      if (buildings.mh[b] > 1) {
        continue;
      }
      const ringStart = buildings.ring[buildings.r0[b]];
      const ringEnd = buildings.ring[buildings.r0[b] + 1];
      if (Math.abs(buildings.px[ringStart] - x) > 150 || Math.abs(buildings.py[ringStart] - y) > 150) {
        continue;
      }
      let isInside = false;
      for (let i = ringStart, j = ringEnd - 1; i < ringEnd; j = i++) {
        if (
          buildings.py[i] > y != buildings.py[j] > y &&
          x < ((buildings.px[j] - buildings.px[i]) * (y - buildings.py[i])) / (buildings.py[j] - buildings.py[i]) + buildings.px[i]
        ) {
          isInside = !isInside;
        }
      }
      if (isInside) {
        return buildings.h[b] / 4;
      }
    }
    return 0;
  };
  const findMount = (kind, x, y, angle, unusedSeed) => {
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    if (kind == 11) {
      return [x, y, angle];
    }
    const hitAhead = raycastWalls(x, y, cosA, -sinA, 17);
    const hitBehind = raycastWalls(x, y, -cosA, sinA, 17);
    if (!hitAhead || !hitBehind || hitAhead[0] + hitBehind[0] > 30 || hitAhead[0] + hitBehind[0] < 9) {
      return null;
    }
    const endA = [x + cosA * hitAhead[0], y - sinA * hitAhead[0]];
    const endB = [x - cosA * hitBehind[0], y + sinA * hitBehind[0]];
    return Math.min(
      buildingHeightAt(endA[0] + cosA * 0.6, endA[1] - sinA * 0.6),
      buildingHeightAt(endB[0] - cosA * 0.6, endB[1] + sinA * 0.6),
    ) < 9
      ? null
      : [endA[0], endA[1], endB[0], endB[1], 7.4];
  };
  const laundryKinds = ['shirt', 'jeans', 'towel', 'sock'];
  const layoutSheet = (sheet, x, y, z, ux, uy, uz, width, vx, vy, vz, height) => {
    sheet.rx = width / (sheet.nx - 1);
    sheet.ry = height / (sheet.ny - 1);
    for (let j = 0; j < sheet.ny; j++) {
      for (let i = 0; i < sheet.nx; i++) {
        const i3 = (j * sheet.nx + i) * 3;
        const alongU = sheet.rx * i;
        const alongV = sheet.ry * j;
        sheet.X[i3] = sheet.L[i3] = sheet.P[i3] = x + ux * alongU + vx * alongV;
        sheet.X[i3 + 1] = sheet.L[i3 + 1] = sheet.P[i3 + 1] = y + uy * alongU + vy * alongV;
        sheet.X[i3 + 2] = sheet.L[i3 + 2] = sheet.P[i3 + 2] = z + uz * alongU + vz * alongV;
      }
    }
    sheet.pin.fill(0);
  };
  const setRodRing = (rod, pointIndex, x, y, z, radius) => {
    for (let k = 0; k < 4; k++) {
      const angle = (k * Math.PI) / 2 + Math.PI / 4;
      const i3 = (rod.v0 + pointIndex * 4 + k) * 3;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      if (rod.h) {
        positions[i3] = x - originX;
        positions[i3 + 1] = y + cosA * radius;
        positions[i3 + 2] = z - originZ + sinA * radius;
        normals[i3] = 0;
        normals[i3 + 1] = cosA;
        normals[i3 + 2] = sinA;
      } else {
        positions[i3] = x - originX + cosA * radius;
        positions[i3 + 1] = y;
        positions[i3 + 2] = z - originZ + sinA * radius;
        normals[i3] = cosA;
        normals[i3 + 1] = 0;
        normals[i3 + 2] = sinA;
      }
    }
  };
  function activateInstallation(installation, mount, seed) {
    const clothSheets = installation.s;
    installation.m = mount;
    for (const sheet of clothSheets) {
      sheet.on = true;
    }
    for (const rod of installation.r) {
      rod.on = true;
      rod.h = installation.k == 12;
    }
    needsReindex = true;
    if (installation.k == 11) {
      const [x, y, heading] = mount;
      const sinH = Math.sin(heading);
      const cosH = Math.cos(heading);
      let offset = -2.15;
      clothSheets.forEach((sheet, i) => {
        const width = [1.25, 0.72, 0.5, 0.5, 0.44][i];
        const height = [1.2, 0.72, 0.95, 0.8, 0.42][i];
        layoutSheet(sheet, x + sinH * offset, 1.95, -(y + cosH * offset), sinH, 0, -cosH, width, 0, -1, 0, height);
        for (let i2 = 0; i2 < sheet.nx; i2++) {
          sheet.pin[i2] = i == 1 || i == 4 || i2 == 0 || i2 == sheet.nx - 1 || (i == 0 && i2 % 2 == 0) ? 1 : 0;
        }
        offset += width + 0.2;
        setSheetArt(sheet, i ? laundryKinds[i - 1] : 'sheet');
      });
    } else {
      const [x0, y0, x1, y1, hangHeight] = mount;
      const span = vectorLength(x1 - x0, y1 - y0);
      const bannerWidth = Math.min(9.5, span - 3.2);
      const dirX = (x1 - x0) / span;
      const dirY = (y1 - y0) / span;
      const margin = (span - bannerWidth) / 2;
      layoutSheet(
        clothSheets[0],
        x0 + dirX * margin,
        hangHeight,
        -(y0 + dirY * margin),
        dirX,
        0,
        -dirY,
        bannerWidth,
        0,
        -1,
        0,
        bannerWidth * 0.109,
      );
      const columns = clothSheets[0].nx;
      const rows = clothSheets[0].ny;
      for (let i = 0; i < columns; i++) {
        clothSheets[0].pin[i] = 1;
      }
      clothSheets[0].pin[(rows - 1) * columns] = clothSheets[0].pin[rows * columns - 1] = 2;
      installation.art = getConditions().win > 0.5 ? 'b0' : (seed * 53) % 1 < 0.5 ? 'b1' : 'b2';
      installation.sd = 2;
    }
  }
  const releaseInstallation = (installation) => {
    installation.e = null;
    for (const sheet of installation.s) {
      sheet.on = false;
    }
    for (const rod of installation.r) {
      rod.on = false;
    }
    needsReindex = true;
  };
  const colliders = [];
  const MAX_COLLIDERS = 10;
  for (let i = 0; i < MAX_COLLIDERS; i++) {
    colliders.push([0, 0, 0, 0]);
  }
  let colliderCount = 0;
  const satisfyLink = (points, pins, a, b, restLength) => {
    const ia = a * 3;
    const ib = b * 3;
    const dx = points[ib] - points[ia];
    const dy = points[ib + 1] - points[ia + 1];
    const dz = points[ib + 2] - points[ia + 2];
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.000001;
    const isPinnedA = pins[a] == 1;
    const isPinnedB = pins[b] == 1;
    if (isPinnedA && isPinnedB) {
      return;
    }
    const correction = ((distance - restLength) / distance) * (isPinnedA || isPinnedB ? 1 : 0.5);
    if (!isPinnedA) {
      points[ia] += dx * correction;
      points[ia + 1] += dy * correction;
      points[ia + 2] += dz * correction;
    }
    if (!isPinnedB) {
      points[ib] -= dx * correction;
      points[ib + 1] -= dy * correction;
      points[ib + 2] -= dz * correction;
    }
  };
  function simulateSheet(sheet, installation, time) {
    const { X: positions, L: previous, P: rest, pin: pins, nx: columns, ny: rows } = sheet;
    const STEP = 1 / 60;
    const wetness = getConditions().wet;
    const originX = sheet.X[0];
    const originZ = sheet.X[2];
    sampleWind(originX, -originZ, time);
    const windX = wind.x;
    const windZ = -wind.y;
    const gust = wind.k;
    const dragCoefficient = installation.k == 12 ? 0.1 : 0.17;
    const response = dragCoefficient / (1 + wetness * 0.5);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const index = j * columns + i;
        const i3 = index * 3;
        if (pins[index] == 1) {
          let offsetX = 0;
          let offsetY = 0;
          let offsetZ = 0;
          if (installation.k == 11) {
            const alongRope =
              ((positions[i3] - installation.m[0]) * Math.sin(installation.m[2]) -
                (positions[i3 + 2] + installation.m[1]) * Math.cos(installation.m[2])) /
              2.5;
            const sag = Math.max(0, 1 - alongRope * alongRope);
            offsetY = -0.16 * sag;
            const sway = Math.sin(time * 2.3 + alongRope) * 0.03 * (1 + gust * 3) + wind.sp * 0.006;
            offsetX = Math.cos(installation.m[2]) * sway * sag * 0.6 + windX * 0.008 * sag;
            offsetZ = Math.sin(installation.m[2]) * sway * sag * 0.6 + windZ * 0.008 * sag;
          } else if (installation.k == 12) {
            const s = (i / (columns - 1)) * 2 - 1;
            offsetY = -0.12 * (1 - s * s);
          }
          positions[i3] = rest[i3] + offsetX;
          positions[i3 + 1] = rest[i3 + 1] + offsetY;
          positions[i3 + 2] = rest[i3 + 2] + offsetZ;
          previous[i3] = positions[i3];
          previous[i3 + 1] = positions[i3 + 1];
          previous[i3 + 2] = positions[i3 + 2];
          continue;
        }
        const left = i ? i3 - 3 : i3;
        const right = i < columns - 1 ? i3 + 3 : i3;
        const up = j ? i3 - columns * 3 : i3;
        const down = j < rows - 1 ? i3 + columns * 3 : i3;
        const tx = positions[right] - positions[left];
        const ty = positions[right + 1] - positions[left + 1];
        const tz = positions[right + 2] - positions[left + 2];
        const sx = positions[down] - positions[up];
        const sy = positions[down + 1] - positions[up + 1];
        const sz = positions[down + 2] - positions[up + 2];
        let nx = ty * sz - tz * sy;
        let ny = tz * sx - tx * sz;
        let nz = tx * sy - ty * sx;
        const normalLength = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9;
        nx /= normalLength;
        ny /= normalLength;
        nz /= normalLength;
        const velX = (positions[i3] - previous[i3]) / STEP;
        const velY = (positions[i3 + 1] - previous[i3 + 1]) / STEP;
        const velZ = (positions[i3 + 2] - previous[i3 + 2]) / STEP;
        const flutter =
          Math.sin(time * 7.3 + positions[i3] * 2.1 + positions[i3 + 2] * 1.7 + j * 0.5) * 0.33 +
          Math.sin(time * 12.1 - i * 1.1 + positions[i3 + 1] * 3) * 0.2 +
          Math.sin(time * 5.7 - j * 1.5 + i * 1.9) * 0.55;
        const relX = windX * (1 + flutter * 0.5) + windZ * flutter * 0.55 - velX;
        const relY = wind.sp * flutter * 0.35 - velY;
        const relZ = windZ * (1 + flutter * 0.5) - windX * flutter * 0.55 - velZ;
        const normalFlow = relX * nx + relY * ny + relZ * nz;
        const pressure = ((clamp(normalFlow * Math.abs(normalFlow) * 0.62, -260, 260) * response) / 0.1) * 1.15;
        const x = positions[i3];
        const y = positions[i3 + 1];
        const z = positions[i3 + 2];
        const damping = 0.988;
        positions[i3] += (x - previous[i3]) * damping + (pressure * nx + relX * 0.55) * STEP * STEP;
        positions[i3 + 1] += (y - previous[i3 + 1]) * damping + (pressure * ny - 9.8) * STEP * STEP;
        positions[i3 + 2] += (z - previous[i3 + 2]) * damping + (pressure * nz + relZ * 0.55) * STEP * STEP;
        previous[i3] = x;
        previous[i3 + 1] = y;
        previous[i3 + 2] = z;
        if (pins[index] == 2) {
          positions[i3] += (rest[i3] - positions[i3]) * 0.5;
          positions[i3 + 1] += (rest[i3 + 1] - positions[i3 + 1]) * 0.5;
          positions[i3 + 2] += (rest[i3 + 2] - positions[i3 + 2]) * 0.5;
        }
      }
    }
    const diagonal = Math.sqrt(sheet.rx * sheet.rx + sheet.ry * sheet.ry);
    for (let iteration = 0; iteration < 5; iteration++) {
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < columns; i++) {
          const index = j * columns + i;
          if (i < columns - 1) {
            satisfyLink(positions, pins, index, index + 1, sheet.rx);
          }
          if (j < rows - 1) {
            satisfyLink(positions, pins, index, index + columns, sheet.ry);
          }
          if (iteration & 1 && i < columns - 1 && j < rows - 1) {
            satisfyLink(positions, pins, index, index + columns + 1, diagonal);
            satisfyLink(positions, pins, index + 1, index + columns, diagonal);
          }
        }
      }
      for (let k = 0; k < colliderCount; k++) {
        const collider = colliders[k];
        if (Math.abs(collider[0] - originX) > 4 || Math.abs(collider[2] - originZ) > 4) {
          continue;
        }
        const radius = collider[3];
        for (let p = 0; p < sheet.n; p++) {
          if (pins[p] == 1) {
            continue;
          }
          const i3 = p * 3;
          const dx = positions[i3] - collider[0];
          const dy = positions[i3 + 1] - collider[1];
          const dz = positions[i3 + 2] - collider[2];
          const distanceSq = dx * dx + dy * dy + dz * dz;
          if (distanceSq < radius * radius && distanceSq > 0.000001) {
            const pushOut = radius / Math.sqrt(distanceSq) - 1;
            positions[i3] += dx * pushOut;
            positions[i3 + 1] += dy * pushOut;
            positions[i3 + 2] += dz * pushOut;
          }
        }
      }
    }
  }
  function writeSheetMesh(sheet) {
    const { X: points, nx: columns, ny: rows } = sheet;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const source = (j * columns + i) * 3;
        const target = sheet.v0 * 3 + source;
        const left = i ? source - 3 : source;
        const right = i < columns - 1 ? source + 3 : source;
        const up = j ? source - columns * 3 : source;
        const down = j < rows - 1 ? source + columns * 3 : source;
        const ax = points[right] - points[left];
        const ay = points[right + 1] - points[left + 1];
        const az = points[right + 2] - points[left + 2];
        const bx = points[down] - points[up];
        const by = points[down + 1] - points[up + 1];
        const bz = points[down + 2] - points[up + 2];
        positions[target] = points[source] - originX;
        positions[target + 1] = points[source + 1];
        positions[target + 2] = points[source + 2] - originZ;
        normals[target] = ay * bz - az * by;
        normals[target + 1] = az * bx - ax * bz;
        normals[target + 2] = ax * by - ay * bx;
      }
    }
  }
  function writeRods(installation) {
    const rodList = installation.r;
    const sheet = installation.s[0];
    const mount = installation.m;
    if (installation.k == 11) {
      const sinH = Math.sin(mount[2]);
      const cosH = Math.cos(mount[2]);
      for (const end of [0, 1]) {
        const offset = end ? 2.5 : -2.5;
        setRodRing(rodList[end], 0, mount[0] + sinH * offset, 0.1, -(mount[1] + cosH * offset), 0.035);
        setRodRing(rodList[end], 1, mount[0] + sinH * offset, 2.02, -(mount[1] + cosH * offset), 0.03);
      }
      for (let i = 0; i < 9; i++) {
        const s = i / 4 - 1;
        const sag = 1 - s * s;
        setRodRing(
          rodList[2],
          i,
          mount[0] + sinH * s * 2.5 + wind.x * 0.008 * sag,
          1.96 - 0.16 * sag,
          -(mount[1] + cosH * s * 2.5) - wind.y * 0.008 * sag,
          0.006,
        );
      }
    } else {
      const points = sheet.X;
      const columns = sheet.nx;
      const lastRowStart = (sheet.ny - 1) * columns;
      const cornerIndices = [0, columns - 1, lastRowStart, lastRowStart + columns - 1];
      for (let i = 0; i < 4; i++) {
        const i3 = cornerIndices[i] * 3;
        const endOffset = i & 1 ? 2 : 0;
        const anchorHeight = mount[4] + (i < 2 ? 0.5 : -0.7);
        const rod = rodList[i];
        setRodRing(rod, 0, mount[endOffset], anchorHeight, -mount[endOffset + 1], 0.011);
        if (i < 2) {
          setRodRing(
            rod,
            1,
            (points[i3] + mount[endOffset]) / 2,
            (points[i3 + 1] + anchorHeight) / 2 - 0.03,
            (points[i3 + 2] - mount[endOffset + 1]) / 2,
            0.011,
          );
        }
        setRodRing(rod, i < 2 ? 2 : 1, points[i3], points[i3 + 1], points[i3 + 2], 0.011);
      }
    }
  }
  const domeDrop = [0, -0.09, -0.23, -0.44];
  const invertedRise = [0, 0.06, 0.24, 0.52];
  const domeRadii = [0, 0.42, 0.84, 1.22];
  const invertedRadii = [0, 0.42, 0.8, 1.06];
  function animateUmbrella(umbrella, carrier, dt, time) {
    sampleWind(carrier.x, -carrier.z, time);
    const isUpright = carrier.R[4] > 0.7;
    umbrella.t -= dt;
    if (isUpright) {
      const windSpeed = wind.k * wind.sp;
      if (umbrella.f > 0.4 && windSpeed > 5.6 && umbrella.t < 0 && Math.random() < dt * (0.35 + getConditions().wet * 1.2)) {
        umbrella.vf = -9;
        umbrella.t = 5 + Math.random() * 5;
        context.flap(carrier, 1);
      } else if (umbrella.f < -0.4 && umbrella.t < 0 && windSpeed < 4.5) {
        umbrella.vf = 9;
        umbrella.t = 6;
        context.flap(carrier, 0.7);
      }
    } else {
      umbrella.f += 0;
    }
    umbrella.vf += (34 * (umbrella.f - umbrella.f * umbrella.f * umbrella.f) - umbrella.vf * 4.5) * dt;
    umbrella.f = clamp(umbrella.f + umbrella.vf * dt, -1.35, 1.35);
    const tiltTargetX = isUpright ? -wind.x * 0.016 * (1 + wind.k) : 0;
    const tiltTargetZ = isUpright ? wind.y * 0.016 * (1 + wind.k) : 0;
    umbrella.vs += ((tiltTargetX - umbrella.tx) * 60 - umbrella.vs * 5) * dt;
    umbrella.tx += umbrella.vs * dt;
    umbrella.tz += (tiltTargetZ - umbrella.tz) * Math.min(1, dt * 4);
    const rotation = carrier.R;
    const openness = umbrella.f * 0.5 + 0.5;
    const shaftHeight = 2.09;
    let offset = umbrella.v0 * 3;
    const writeVertex = (x, y, z, nx, ny, nz) => {
      const bentX = x + umbrella.tx * (y - 1.1) * -1;
      const bentZ = z + umbrella.tz * (y - 1.1) * -1;
      positions[offset] = rotation[0] * bentX + rotation[1] * y + rotation[2] * bentZ + carrier.x - originX;
      positions[offset + 1] = rotation[3] * bentX + rotation[4] * y + rotation[5] * bentZ + carrier.y;
      positions[offset + 2] = rotation[6] * bentX + rotation[7] * y + rotation[8] * bentZ + carrier.z - originZ;
      normals[offset] = rotation[0] * nx + rotation[1] * ny + rotation[2] * nz;
      normals[offset + 1] = rotation[3] * nx + rotation[4] * ny + rotation[5] * nz;
      normals[offset + 2] = rotation[6] * nx + rotation[7] * ny + rotation[8] * nz;
      offset += 3;
    };
    const normalTilt = (invertedRise[2] + (domeDrop[2] - invertedRise[2]) * openness) / 0.8;
    for (let sector = 0; sector < 8; sector++) {
      const sectorAngle = (sector * Math.PI) / 4;
      writeVertex(0, shaftHeight, 0, 0, 1, 0);
      for (let ring = 1; ring < 4; ring++) {
        for (let k = 0; k < 3; k++) {
          const angle = sectorAngle + (k * Math.PI) / 8;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);
          const isMidPanel = k == 1;
          const flutter = Math.sin(time * (9 + wind.k * 6) + sector * 2.3 + ring) * 0.012 * ring * (0.3 + wind.k);
          const radius = (invertedRadii[ring] + (domeRadii[ring] - invertedRadii[ring]) * openness) * (isMidPanel ? 0.955 : 1);
          const height =
            shaftHeight +
            invertedRise[ring] +
            (domeDrop[ring] - invertedRise[ring]) * openness +
            (isMidPanel ? -0.02 * ring * umbrella.f + flutter : 0);
          writeVertex(cosA * radius, height, sinA * radius, -cosA * normalTilt, 1, -sinA * normalTilt);
        }
      }
    }
  }
  let atlasJob = null;
  let rescanTimer = 0;
  let accumulator = 0;
  let lastScanX = 1000000000;
  let lastScanY = 0;
  let lastScanRich = -1;
  let lastScanWinter = -1;
  function refreshInstallations(isRich, isWinter) {
    for (const installation of installations) {
      if (installation.e) {
        const dx = installation.x - player.x;
        const dy = installation.y - player.y;
        if (
          dx * dx + dy * dy > (installation.k == 12 ? 12000 : 7200) ||
          detailTiles.get(installation.e.t) !== installation.e ||
          (!isRich && !installation.lite) ||
          isWinter != lastScanWinter ||
          (installation.k == 11 && isWinter)
        ) {
          releaseInstallation(installation);
        }
      }
    }
    for (const scanRadius of [38, BANNER_SCAN_RADIUS]) {
      for (const tile of detailTiles.values()) {
        const spots = tile.loose;
        if (!(!spots || Math.abs(tile.ox + 250 - player.x) > 340 || Math.abs(tile.oy + 250 - player.y) > 340)) {
          for (let i = 0; i < spots.length; i += 5) {
            const kind = spots[i];
            if (kind < 11 || (kind == 11 && isWinter)) {
              continue;
            }
            const x = spots[i + 1];
            const y = spots[i + 2];
            const reach = kind == 12 ? scanRadius * 1.4 : scanRadius;
            if (
              (x - player.x) ** 2 + (y - player.y) ** 2 > reach * reach ||
              installations.some((other) => other.e === tile && other.i == i)
            ) {
              continue;
            }
            const slot = installations.find((slot) => slot.k == kind && !slot.e && (isRich || slot.lite));
            if (!slot) {
              continue;
            }
            const mounts = tile.mnt || (tile.mnt = new Map());
            let mount = mounts.get(i);
            if (mount === undefined) {
              mount = findMount(kind, x, y, spots[i + 3], spots[i + 4]);
              mounts.set(i, mount);
            }
            if (mount) {
              slot.e = tile;
              slot.i = i;
              slot.x = x;
              slot.y = y;
              activateInstallation(slot, mount, spots[i + 4]);
            }
          }
        }
      }
    }
    lastScanWinter = isWinter;
  }
  const BANNER_SCAN_RADIUS = 72;
  const cloth = {
    G: installations,
    U: umbrellas,
    get tris() {
      return triangleCount;
    },
    step(dt, time) {
      const isRich = context.lq() > 0;
      if (!(getMode() != 'sub' && getMode() != 'intro' && player.y3 < 70)) {
        if (mesh) {
          mesh.userData.on = false;
        }
        return;
      }
      if (
        (rescanTimer -= dt) < 0 &&
        (Math.abs(player.x - lastScanX) + Math.abs(player.y - lastScanY) > 4 ||
          (isRich ? 1 : 0) != lastScanRich ||
          (getConditions().win > 0.5 ? 1 : 0) != lastScanWinter ||
          (cloth.w = (cloth.w || 0) + 1) % 4 == 0)
      ) {
        rescanTimer = 0.4;
        lastScanX = player.x;
        lastScanY = player.y;
        lastScanRich = isRich ? 1 : 0;
        refreshInstallations(isRich, getConditions().win > 0.5 ? 1 : 0);
      }
      if (Math.abs(player.x - originX) > 300 || Math.abs(player.y + originZ) > 300) {
        originX = Math.round(player.x);
        originZ = Math.round(-player.y);
        worldMatrix.makeTranslation(originX, 0, originZ);
      }
      colliderCount = 0;
      if (getMode() == 'walk') {
        for (const bodyHeight of [0.35, 0.95, 1.5]) {
          const sphere = colliders[colliderCount++];
          sphere[0] = player.x;
          sphere[1] = player.y3 - 1.72 + bodyHeight;
          sphere[2] = -player.y;
          sphere[3] = 0.36;
        }
      }
      for (const body of context.bods) {
        if (colliderCount < MAX_COLLIDERS && body.on && body.up && body.vx * body.vx + body.vz * body.vz > 1 && body.T.m < 30) {
          const sphere = colliders[colliderCount++];
          sphere[0] = body.x;
          sphere[1] = body.y;
          sphere[2] = body.z;
          sphere[3] = body.T.R * 0.8 + 0.04;
        }
      }
      accumulator = Math.min(accumulator + dt, 0.05);
      let steps = 0;
      for (; accumulator >= 1 / 60;) {
        accumulator -= 1 / 60;
        steps++;
      }
      let isAnyVisible = false;
      for (const installation of installations) {
        if (!installation.e) {
          continue;
        }
        isAnyVisible = true;
        const distanceSq = (installation.x - player.x) ** 2 + (installation.y - player.y) ** 2;
        const isFar = distanceSq > 1600;
        if (!(isFar && (installation.o = !installation.o) && installation.dn)) {
          installation.dn = 1;
          if (installation.k == 12) {
            const mount = installation.m;
            const side = (player.x - mount[0]) * (mount[3] - mount[1]) - (player.y - mount[1]) * (mount[2] - mount[0]) < 0 ? 1 : 0;
            if (side != installation.sd) {
              installation.sd = side;
              setSheetArt(installation.s[0], installation.art, side);
            }
          }
          for (const sheet of installation.s) {
            for (let s = 0; s < Math.max(1, isFar ? Math.min(1, steps) : steps) && steps; s++) {
              simulateSheet(sheet, installation, time - (steps - 1 - s) / 60);
            }
            writeSheetMesh(sheet);
          }
          writeRods(installation);
        }
      }
      let umbrellaIndex = 0;
      for (const walker of walkers) {
        const handBone = walker.b[0];
        for (; umbrellaIndex < umbrellas.length && !isRich && !umbrellas[umbrellaIndex].lite;) {
          umbrellaIndex++;
        }
        const umbrella = walker.on && umbrellaIndex < umbrellas.length ? umbrellas[walker.q % umbrellas.length] : null;
        if (umbrella && (isRich || umbrella.lite) && !umbrella.busy) {
          umbrella.busy = 1;
          if (!umbrella.on) {
            umbrella.on = true;
            needsReindex = true;
          }
          animateUmbrella(umbrella, handBone, Math.min(dt, 0.033), time);
          isAnyVisible = true;
        }
      }
      for (const umbrella of umbrellas) {
        if (!umbrella.busy && umbrella.on) {
          umbrella.on = false;
          needsReindex = true;
        }
        umbrella.busy = 0;
      }
      if (isAnyVisible && !mesh && atlasJob !== 0) {
        atlasJob = atlasJob || paintClothAtlas();
        const atlasStep = atlasJob.next();
        if (!atlasStep.done) {
          return;
        }
        atlasJob = 0;
        mesh = addMesh(
          geometry,
          personVertex,
          personFragment,
          {
            uW: {
              value: worldMatrix,
            },
            uBn: {
              value: boneTexture,
            },
            uAt: {
              value: atlasStep.value,
            },
          },
          '',
          {
            refl: false,
          },
        );
        cloth.me = mesh;
      }
      if (mesh) {
        if (needsReindex) {
          needsReindex = false;
          let written = 0;
          minVertex = vertexCount;
          maxVertex = 0;
          const appendRange = (part) => {
            if (part.on) {
              minVertex = Math.min(minVertex, part.v0);
              maxVertex = Math.max(
                maxVertex,
                part.v1 || (part.v1 = allIndices.subarray(part.i0, part.i1).reduce((maxIndex, index) => Math.max(maxIndex, index), 0) + 1),
              );
              drawIndices.set(allIndices.subarray(part.i0, part.i1), written);
              written += part.i1 - part.i0;
            }
          };
          sheets.forEach(appendRange);
          rods.forEach(appendRange);
          umbrellas.forEach(appendRange);
          triangleCount = written / 3;
          geometry.setDrawRange(0, written);
          indexAttribute.needsUpdate = true;
        }
        mesh.userData.on = triangleCount > 0;
        mesh.userData.sh = isRich ? 1 : 0;
        geometry.boundingSphere.center.set(player.x, 4, -player.y);
        if (triangleCount) {
          for (const attribute of [positionAttribute, normalAttribute]) {
            attribute.clearUpdateRanges();
            attribute.addUpdateRange(minVertex * 3, (maxVertex - minVertex) * 3);
            attribute.needsUpdate = true;
          }
        }
      }
    },
  };
  return cloth;
}
