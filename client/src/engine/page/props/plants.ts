import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { forEachTrellisSection } from '../places/summer-garden.ts';
import type { City } from '../../shared/city/decode.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

/** кусты, изгородь, плющ и цветы из листовых карточек */
export function buildPlantGeometry(plantKind: number) {
  let seed = 31 + plantKind * 61;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const cardOffsets: number[] = [];
  const indices: number[] = [];
  const addVertex = (position: Vector3, normal: Vector3, color: number[], offset: number[]) => {
    positions.push(position.x, position.y, position.z);
    normals.push(normal.x, normal.y, normal.z);
    colors.push(...color);
    cardOffsets.push(...offset);
    return positions.length / 3 - 1;
  };
  const randomVector = () => new Vector3(random() - 0.5, random() - 0.5, random() - 0.5);
  const addLeafCard = (center: Vector3, axisU: Vector3, axisV: Vector3, width: number, height: number, cardNormal: Vector3, leafSeed: number, swayWeight = 1, shade = 1) => {
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([sideU, sideV]) =>
      addVertex(
        center,
        cardNormal,
        [sideU * 0.5 + 0.5, sideV * 0.5 + 0.5, shade, leafSeed],
        [
          (axisU.x * sideU * width) / 2 + (axisV.x * sideV * height) / 2,
          (axisU.y * sideU * width) / 2 + (axisV.y * sideV * height) / 2,
          (axisU.z * sideU * width) / 2 + (axisV.z * sideV * height) / 2,
          swayWeight,
        ],
      ),
    );
    indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
  };
  if (plantKind == 6) {
    const addHedgeFace = (faceCorners: number[][], faceNormal: Vector3) => {
      const faceVertices = faceCorners.map((corner: number[]) =>
        addVertex(new Vector3(...(corner as Vec3)), faceNormal, [corner[0] * 2, corner[1] * 2, 0.35 + 0.5 * corner[1], 0], [0, 0, 0, 0]),
      );
      indices.push(faceVertices[0], faceVertices[1], faceVertices[2], faceVertices[0], faceVertices[2], faceVertices[3]);
    };
    addHedgeFace(
      [
        [-0.62, 0, 0.27],
        [0.62, 0, 0.27],
        [0.62, 0.93, 0.27],
        [-0.62, 0.93, 0.27],
      ],
      new Vector3(0, 0, 1),
    );
    addHedgeFace(
      [
        [0.62, 0, -0.27],
        [-0.62, 0, -0.27],
        [-0.62, 0.93, -0.27],
        [0.62, 0.93, -0.27],
      ],
      new Vector3(0, 0, -1),
    );
    addHedgeFace(
      [
        [-0.62, 0.93, 0.27],
        [0.62, 0.93, 0.27],
        [0.62, 0.93, -0.27],
        [-0.62, 0.93, -0.27],
      ],
      new Vector3(0, 1, 0),
    );
    addHedgeFace(
      [
        [0.62, 0, 0.27],
        [0.62, 0, -0.27],
        [0.62, 0.93, -0.27],
        [0.62, 0.93, 0.27],
      ],
      new Vector3(1, 0, 0),
    );
    addHedgeFace(
      [
        [-0.62, 0, -0.27],
        [-0.62, 0, 0.27],
        [-0.62, 0.93, 0.27],
        [-0.62, 0.93, -0.27],
      ],
      new Vector3(-1, 0, 0),
    );
  }
  if (plantKind == 6) {
    for (let card = 0; card < 46; card++) {
      const isTop = card < 22;
      const face = card % 2 ? 1 : -1;
      const cardX = ((((card >> 1) % 11) + random()) / 11) * 1.24 - 0.62;
      const cardY = isTop ? 0.9 + random() * 0.07 : 0.1 + 0.8 * random();
      const leafNormal = new Vector3((random() - 0.5) * 0.5, isTop ? 1 : 0.25, face * (isTop ? 0.6 : 1)).normalize();
      const upAxis = new Vector3((random() - 0.5) * 1.2, 1, face * (isTop ? 0.35 : 0.3)).normalize();
      const rightAxis = upAxis.clone().cross(leafNormal).normalize();
      const size = 0.17 + 0.13 * random();
      addLeafCard(
        new Vector3(cardX, cardY, face * (isTop ? 0.06 + 0.2 * random() : 0.27)),
        rightAxis,
        upAxis,
        size * 1.25,
        size,
        leafNormal,
        0.05 + 0.32 * random(),
        0.12,
        0.6 + 0.4 * cardY,
      );
    }
  } else if (plantKind == 7) {
    for (let ivyCard = 0; ivyCard < 54; ivyCard++) {
      const heightShare = (ivyCard + random()) / 54;
      const ivyY = 7.2 * heightShare ** 1.25;
      const ivyHalfWidth = 2.3 * (1 - 0.55 * heightShare) * (0.7 + 0.3 * Math.sin(heightShare * 9));
      const ivySize = 1.25 - 0.35 * heightShare;
      const ivyNormal = new Vector3((random() - 0.5) * 0.5, 0.35, 1).normalize();
      const ivyUp = new Vector3((random() - 0.5) * 0.8, 1, 0.06).normalize();
      const ivyRight = new Vector3(1, 0, (random() - 0.5) * 0.3);
      addLeafCard(
        new Vector3((random() - 0.5) * 2 * ivyHalfWidth, ivyY + 0.3, 0.09 + random() * 0.13),
        ivyRight,
        ivyUp,
        ivySize,
        ivySize,
        ivyNormal,
        0.05 + 0.33 * random(),
        0.18,
        0.6 + 0.4 * random(),
      );
    }
  } else if (plantKind == 9) {
    for (let flower = 0; flower < 30; flower++) {
      const spread = Math.sqrt((flower + 0.5) / 30);
      const turn = flower * 2.4;
      const flowerHeight = 0.26 + 0.08 * random();
      const flowerPosition = new Vector3(Math.cos(turn) * 0.5 * spread, 0.02 + 0.3 * (1 - spread * spread), Math.sin(turn) * 0.5 * spread);
      const yaw = random() * 6.28;
      const tilt = 0.55 * spread;
      addLeafCard(
        flowerPosition,
        new Vector3(Math.cos(yaw), 0, Math.sin(yaw)),
        new Vector3(Math.cos(turn) * tilt + (random() - 0.5) * 0.3, 1, Math.sin(turn) * tilt + (random() - 0.5) * 0.3).normalize(),
        0.36,
        flowerHeight,
        new Vector3(Math.cos(turn) * spread, 0.9, Math.sin(turn) * spread).normalize(),
        spread > 0.72 ? 0.1 : spread > 0.42 ? 0.2 : 0.3,
        0.3,
        0.95,
      );
    }
  } else {
    const rim: number[] = [];
    const moundPoint = (angle: number, radiusShare: number) =>
      new Vector3(Math.cos(angle) * 2.5 * radiusShare, 0.02 + 0.1 * (1 - radiusShare * radiusShare), Math.sin(angle) * 1.25 * radiusShare);
    const apex = addVertex(moundPoint(0, 0), new Vector3(0, 1, 0), [0, 0, 0.5, 0], [0, 0, 0, 0]);
    for (let rimSegment = 0; rimSegment < 13; rimSegment++) {
      const rimAngle = (rimSegment / 13) * 6.2832;
      rim.push(
        addVertex(
          moundPoint(rimAngle, 1),
          new Vector3(Math.cos(rimAngle) * 0.3, 1, Math.sin(rimAngle) * 0.3),
          [rimSegment * 0.3, 0.6, 0.5, 0],
          [0, 0, 0, 0],
        ),
      );
    }
    for (let moundTriangle = 0; moundTriangle < 13; moundTriangle++) {
      indices.push(apex, rim[(moundTriangle + 1) % 13], rim[moundTriangle]);
    }
    for (let shrubCard = 0; shrubCard < 64; shrubCard++) {
      const shrubRadius = Math.sqrt((shrubCard + 0.5) / 64) * 0.9;
      const shrubCenter = moundPoint(shrubCard * 2.4, shrubRadius);
      const shrubHeight = 0.32 + 0.14 * (1 - shrubRadius) + random() * 0.08;
      const shrubYaw = random() * 6.28;
      shrubCenter.y += shrubHeight * 0.46;
      addLeafCard(
        shrubCenter,
        new Vector3(Math.cos(shrubYaw), 0, Math.sin(shrubYaw)),
        new Vector3((random() - 0.5) * 0.2, 1, (random() - 0.5) * 0.2),
        0.52,
        shrubHeight,
        new Vector3((random() - 0.5) * 0.4, 1, (random() - 0.5) * 0.4).normalize(),
        shrubRadius > 0.68 ? 0.1 : shrubRadius > 0.4 ? 0.2 : 0.3,
        0.45,
        0.95,
      );
    }
  }
  const geometry = new BufferGeometry();
  for (const [attributeName, numbers, itemSize] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['color', colors, 4],
    ['aX', cardOffsets, 4],
  ] as [string, number[], number][]) {
    geometry.setAttribute(attributeName, new BufferAttribute(new Float32Array(numbers), itemSize));
  }
  geometry.setIndex(indices);
  return geometry;
}

const positionHash = (x: number, y: number) => {
  let h = (Math.imul(Math.round(x * 4), 374761393) + Math.imul(Math.round(y * 4), 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

interface ScatterParts {
  city: City;
  tileIndex: number;
  originX: number;
  originY: number;
  tileSize: number;
  /** газон ли в точке */
  lawn: (x: number, y: number) => Flag;
  trees: Float32Array;
  vases: Float32Array | undefined;
}

/** расставляет в плитке кусты, изгороди, вазоны и плющ */
export function scatterPlants({ city, tileIndex, originX, originY, tileSize, lawn: isLawn, trees, vases }: ScatterParts) {
  const plants: number[] = [];
  const buildings = city.buildings;
  const pushPlant = (kind: number, x: number, y: number, yaw: number, scale: number, seed: number) => plants.push(kind, x - originX, -(y - originY), yaw, scale, seed);
  const isInTile = (x2: number, y2: number) => x2 >= originX && x2 < originX + tileSize && y2 >= originY && y2 < originY + tileSize;
  if (vases) {
    for (let i = 0; i < vases.length; i += 5) {
      pushPlant(9, vases[i] + originX, originY - vases[i + 1], vases[i + 4] * 6.28, vases[i + 2] + 0.06, vases[i + 4]);
    }
  }
  forEachTrellisSection((hedgeX: number, hedgeY: number, hedgeYaw: number, hedgeScale: number) => {
    if (isInTile(hedgeX, hedgeY)) {
      pushPlant(6, hedgeX, hedgeY, hedgeYaw, hedgeScale, positionHash(hedgeX, hedgeY));
    }
  });
  if (vectorLength(originX + 250, originY + 250) < 4600) {
    for (let gridY = originY + 8; gridY < originY + tileSize - 4; gridY += 16) {
      for (let gridX = originX + 8; gridX < originX + tileSize - 4; gridX += 16) {
        if (positionHash(gridX + 3, gridY) > 0.34) {
          continue;
        }
        const spotX = gridX + (positionHash(gridX, gridY + 7) - 0.5) * 11;
        const spotY = gridY + (positionHash(gridX + 9, gridY) - 0.5) * 11;
        let edgeDirection = -1;
        if (!isLawn(spotX, spotY)) {
          continue;
        }
        for (let probe = 0; probe < 8 && edgeDirection < 0; probe++) {
          const angle = probe * 0.7854;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          if (!isLawn(spotX + cos * 4.2, spotY + sin * 4.2) && isLawn(spotX - cos * 3, spotY - sin * 3)) {
            edgeDirection = angle;
          }
        }
        if (edgeDirection < 0) {
          continue;
        }
        const shrubYaw = edgeDirection + 1.5708;
        const cosYaw = Math.cos(shrubYaw);
        const sinYaw = Math.sin(shrubYaw);
        let fits = true;
        for (const [dx, dy] of [
          [2.7, 0],
          [-2.7, 0],
          [1.6, 1.3],
          [-1.6, 1.3],
          [1.6, -1.3],
          [-1.6, -1.3],
        ]) {
          if (!isLawn(spotX + dx * cosYaw - dy * sinYaw, spotY + dx * sinYaw + dy * cosYaw)) {
            fits = false;
            break;
          }
        }
        if (fits) {
          for (let tree = 0; tree < trees.length && fits; tree += 4) {
            if (vectorLength(trees[tree] + originX - spotX, originY - trees[tree + 2] - spotY) < 2.6) {
              fits = false;
            }
          }
        }
        if (fits) {
          pushPlant(8, spotX, spotY, shrubYaw, 1, positionHash(spotX, spotY));
        }
      }
    }
    const firstBuilding = buildings.firstInTile[tileIndex];
    if (firstBuilding >= 0) {
      for (let building = firstBuilding; building < firstBuilding + buildings.countInTile[tileIndex]; building++) {
        if (!(
          (buildings.style[building] > 1 && buildings.style[building] != 6) ||
          buildings.baseHeightQuarters[building] > 2 ||
          buildings.heightQuarters[building] < 34 ||
          buildings.flags[building] & 1
        )) {
          for (let ringIndex = buildings.firstRing[building] + 1; ringIndex < buildings.firstRing[building + 1]; ringIndex++) {
            const start = buildings.ring[ringIndex];
            const end = buildings.ring[ringIndex + 1];
            if (positionHash(buildings.pointX[start], buildings.pointY[start]) > 0.42 || end - start < 3) {
              continue;
            }
            let doubleArea = 0;
            for (let point = start; point < end; point++) {
              const next = point + 1 < end ? point + 1 : start;
              doubleArea += buildings.pointX[point] * buildings.pointY[next] - buildings.pointX[next] * buildings.pointY[point];
            }
            if (Math.abs(doubleArea) < 160) {
              continue;
            }
            const outward = doubleArea > 0 ? -1 : 1;
            for (let wallPoint = start; wallPoint < end; wallPoint++) {
              const wallNext = wallPoint + 1 < end ? wallPoint + 1 : start;
              const wallX = buildings.pointX[wallNext] - buildings.pointX[wallPoint];
              const wallY = buildings.pointY[wallNext] - buildings.pointY[wallPoint];
              const wallLength = vectorLength(wallX, wallY);
              if (wallLength < 4.4 || positionHash(buildings.pointX[wallPoint], buildings.pointY[wallNext]) > 0.36) {
                continue;
              }
              const along = wallLength > 12 ? 0.2 + 0.6 * positionHash(buildings.pointY[wallPoint], buildings.pointX[wallPoint]) : 0.5;
              const normalX = (wallY / wallLength) * outward;
              const normalY = (-wallX / wallLength) * outward;
              pushPlant(
                7,
                buildings.pointX[wallPoint] + wallX * along + normalX * 0.02,
                buildings.pointY[wallPoint] + wallY * along + normalY * 0.02,
                Math.atan2(normalX, -normalY),
                Math.min(1.25, buildings.heightQuarters[building] / 4 / 9.5),
                positionHash(buildings.pointX[wallNext], buildings.pointY[wallPoint]),
              );
            }
          }
        }
      }
    }
  }
  return new Float32Array(plants);
}
