import { voLayer } from '../facades/layer.js';
import { vectorLength } from '../../shared/math/vector-length.js';
import { TILE_SIZE, hash01 } from '../../shared/city/grid.js';
import { releaseBuffer } from '../../shared/geometry/mesh-unpack.js';
import { isSleepingDistrict } from '../tiles/district-helpers.js';
import { workerCityState } from '../tiles/worker-city.js';
import { TileMeshBuilder, buildingRings, nearestRoad, roadSegmentsAt } from '../tiles/tile-geometry.js';
import { CORNER_TURRET_MARGIN, findTurretCorner, makeNeighbourHeightProbe } from '../geometry/buildings.js';
import { buildingSeed } from '../geometry/buildings/kit.js';
import { facadeKindOf } from '../geometry/buildings/add-building-roof.js';
import { buildingHits, scratchContext, shrinkCanvas } from '../tiles/ground-mask.js';
import { facadeGrid, pickBayWindows } from '../geometry/facades.js';
import { STREET_ABBREVIATIONS } from './street-signs.js';
import { addShopLight } from './shop-lights.js';

/** вывески заведений и таблички с адресами на домах */
export function buildShopSigns(tile, originX, originY, transfers) {
  const lights = [];
  const replaced = new Set();
  const places = workerCityState.lampsByTile.get(tile) || [];
  const buildings = workerCityState.workerCity.buildings;
  const first = buildings.firstInTile[tile];
  const walls = [];
  const segments = roadSegmentsAt(tile);
  if (first < 0) {
    return {};
  }
  for (let buildingIndex = first; buildingIndex < first + buildings.countInTile[tile]; buildingIndex++) {
    if (buildings.baseHeightQuarters[buildingIndex] > 9 || buildings.heightQuarters[buildingIndex] < 18 || buildings.noShops[buildingIndex]) {
      continue;
    }
    const outline = buildingRings(buildingIndex)[0];
    const pointCount = outline.length;
    for (let i = 0; i < pointCount; i += 2) {
      const next = (i + 2) % pointCount;
      const edgeLength = vectorLength(outline[next] - outline[i], outline[next + 1] - outline[i + 1]);
      if (edgeLength > 2.6) {
        walls.push({
          startX: outline[i],
          startY: outline[i + 1],
          dx: (outline[next] - outline[i]) / edgeLength,
          dy: (outline[next + 1] - outline[i + 1]) / edgeLength,
          wallLength: edgeLength,
          occupiedSpans: (buildings.arch.get(buildingIndex) || [])
            .filter((arch) => arch[0] == i / 2)
            .map((arch) => [arch[1] - (arch[2] ? 1.4 : 2), arch[1] + (arch[2] ? 1.4 : 2)]),
          style: buildings.style[buildingIndex],
          height: buildings.heightQuarters[buildingIndex] / 4,
          facesRoad: null,
          b: buildingIndex,
          edgeStart: i,
          outline,
          custom: voLayer && voLayer.owner(buildings, buildingIndex, outline, i),
        });
      }
    }
  }
  for (const node of workerCityState.pointsByTile.get(tile) || []) {
    if (node[0] == 4) {
      for (const wall of walls) {
        const along = (node[1] - wall.startX) * wall.dx + (node[2] - wall.startY) * wall.dy;
        if (along > -2 && along < wall.wallLength + 2 && Math.abs((node[1] - wall.startX) * wall.dy - (node[2] - wall.startY) * wall.dx) < 1.2) {
          wall.occupiedSpans.push([along - 3.2, along + 3.2]);
        }
      }
    }
  }
  const isBlocked = (wall, along, width) =>
    [-0.5, 0, 0.5].some((offset) =>
      buildingHits.in(
        tile,
        wall.startX + wall.dx * (along + width * offset) + wall.dy * 0.42,
        wall.startY + wall.dy * (along + width * offset) - wall.dx * 0.42,
        20,
      ),
    );
  const ATLAS_SIZE = 2048;
  const context = scratchContext(ATLAS_SIZE);
  const signMesh = new TileMeshBuilder();
  context.textBaseline = 'middle';
  let atlasRow = 0;
  let atlasX = 0;
  const ROW_HEIGHT = 40;
  const seenNames = new Set();
  for (const [x, y, title] of places) {
    if (x < originX || y < originY || x >= originX + TILE_SIZE || y >= originY + TILE_SIZE) {
      continue;
    }
    let bestDistance = 22;
    let bestWall = null;
    let bestAlong = 0;
    for (const wall of walls) {
      const along = (x - wall.startX) * wall.dx + (y - wall.startY) * wall.dy;
      const clamped = Math.max(0, Math.min(wall.wallLength, along));
      const distance = vectorLength(wall.startX + wall.dx * clamped - x, wall.startY + wall.dy * clamped - y);
      if (!(distance >= bestDistance)) {
        if (wall.facesRoad === null) {
          const midX = wall.startX + (wall.dx * wall.wallLength) / 2 + wall.dy * 2;
          const midY = wall.startY + (wall.dy * wall.wallLength) / 2 - wall.dx * 2;
          const nearRoad = nearestRoad(segments, midX, midY, 30);
          const fartherRoad = nearestRoad(segments, midX + wall.dy * 5, midY - wall.dx * 5, 30);
          wall.facesRoad = !!nearRoad && (nearRoad[0] < 5 || (!!fartherRoad && fartherRoad[0] < nearRoad[0]));
          if (wall.facesRoad) {
            const { b: buildingIndex, edgeStart, outline, wallLength, style } = wall;
            const pointCount = outline.length;
            const height = (buildings.heightQuarters[buildingIndex] - buildings.baseHeightQuarters[buildingIndex]) / 4;
            for (const arch of buildings.arch.get(buildingIndex) || []) {
              if (arch[0] == edgeStart / 2) {
                wall.occupiedSpans.push([arch[1] - 2.1, arch[1] + 2.1]);
              }
            }
            if ((style < 2 || style == 6) && !(buildings.flags[buildingIndex] & 1)) {
              const isWallBlocked = makeNeighbourHeightProbe(buildingIndex);
              const turretEdge = findTurretCorner(buildingIndex, outline, height, segments, isWallBlocked);
              for (const [start, span] of pickBayWindows(buildingIndex, edgeStart, wallLength, height, style, outline, isWallBlocked)) {
                wall.occupiedSpans.push([start - 0.1, start + span + 0.1]);
              }
              if (edgeStart == turretEdge) {
                wall.occupiedSpans.push([wallLength - CORNER_TURRET_MARGIN - 0.2, wallLength]);
              }
              if (turretEdge >= 0 && edgeStart == (turretEdge + 2) % pointCount) {
                wall.occupiedSpans.push([0, CORNER_TURRET_MARGIN + 0.2]);
              }
            }
          }
        }
        if (wall.facesRoad) {
          bestDistance = distance;
          bestWall = wall;
          bestAlong = clamped;
        }
      }
    }
    if (!bestWall) {
      continue;
    }
    const placeKey = title + (bestWall.startX | 0) + (bestWall.startY | 0);
    if (seenNames.has(placeKey)) {
      continue;
    }
    seenNames.add(placeKey);
    const roll = hash01(x * 3, y * 5);
    const colorRoll = hash01(x * 7, y);
    const font = ['600 26px Arial', '700 26px Georgia', '700 27px "Trebuchet MS"', '800 25px Verdana', '700 28px "Arial Narrow"'][
      (roll * 5) | 0
    ];
    context.font = font;
    const label = colorRoll > 0.6 ? title.toUpperCase() : title;
    const textWidth = Math.min(500, context.measureText(label).width);
    const boardPixels = textWidth + 34;
    const isOldHouse = bestWall.style < 2 || bestWall.style == 6;
    const isPanelHouse = bestWall.style == 3 && facadeKindOf(bestWall.b) == 7 && buildings.baseHeightQuarters[bestWall.b] < 4;
    const grid = facadeGrid(bestWall.wallLength, bestWall.height, bestWall.style, hash01(buildingSeed(bestWall.b), 1), isPanelHouse ? 7 : 0);
    const boardHeight = isOldHouse ? Math.max(0.4, Math.min(0.62, grid.floorHeight * 0.32 - 0.62)) : isPanelHouse ? grid.floorHeight * 0.17 : 0.62;
    const boardWidth = Math.min((boardPixels / ROW_HEIGHT) * boardHeight, bestWall.wallLength - 0.5);
    if (boardWidth < 1) {
      continue;
    }
    let center = Math.max(boardWidth / 2 + 0.25, Math.min(bestWall.wallLength - boardWidth / 2 - 0.25, bestAlong));
    const unused = 0;
    let isPlaced = false;
    for (const shift of [0, boardWidth, -boardWidth, 2 * boardWidth, -2 * boardWidth, 3 * boardWidth, -3 * boardWidth]) {
      const candidate = Math.max(boardWidth / 2 + 0.25, Math.min(bestWall.wallLength - boardWidth / 2 - 0.25, bestAlong + shift));
      if (!bestWall.occupiedSpans.some(([from, to]) => candidate - boardWidth / 2 < to && candidate + boardWidth / 2 > from)) {
        center = candidate;
        isPlaced = true;
        break;
      }
    }
    if (!isPlaced || isBlocked(bestWall, center, boardWidth)) {
      continue;
    }
    bestWall.occupiedSpans.push([center - boardWidth / 2 - 0.15, center + boardWidth / 2 + 0.15]);
    if (atlasX + boardPixels > ATLAS_SIZE) {
      atlasX = 0;
      atlasRow++;
    }
    if ((atlasRow + 1) * ROW_HEIGHT > ATLAS_SIZE) {
      break;
    }
    const atlasY = atlasRow * ROW_HEIGHT;
    const atlasLeft = atlasX;
    atlasX += Math.ceil(boardPixels) + 2;
    const background = [
      '#14181c',
      '#f1efe9',
      '#7c1f1c',
      '#1d3a2c',
      '#1c2f55',
      '#2b211b',
      '#c8892a',
      ...(isOldHouse ? ['#26313a', '#3a2f28', '#4a1d22'] : ['#17191d', '#23392f', '#5a1a24']),
    ][(((roll * 97) % 1) * 10) | 0];
    const textColor = background == '#f1efe9' ? ['#1b1b1b', '#9c1f1a', '#1f4d33'][(colorRoll * 3) | 0] : '#fbf6e8';
    context.fillStyle = background;
    context.fillRect(atlasLeft, atlasY + 1, boardPixels, ROW_HEIGHT - 2);
    context.font = font;
    context.fillStyle = textColor;
    context.fillText(label, atlasLeft + 17, atlasY + ROW_HEIGHT / 2 + 1, boardPixels - 30);
    const nx = bestWall.dy;
    const ny = -bestWall.dx;
    const outShift = 0.17;
    const baseY = isOldHouse
      ? grid.firstFloorY + grid.floorHeight - 0.14 - boardHeight
      : isPanelHouse
        ? grid.firstFloorY + grid.floorHeight * 0.9 - boardHeight / 2
        : Math.min(bestWall.height - 0.9, 3);
    const start = [
      bestWall.startX + bestWall.dx * (center - boardWidth / 2) + nx * outShift - originX,
      bestWall.startY + bestWall.dy * (center - boardWidth / 2) + ny * outShift - originY,
    ];
    const end = [
      bestWall.startX + bestWall.dx * (center + boardWidth / 2) + nx * outShift - originX,
      bestWall.startY + bestWall.dy * (center + boardWidth / 2) + ny * outShift - originY,
    ];
    const normal = [nx, 0, -ny];
    const corner = (point, y, texU, texV) => signMesh.addVertex(point[0], y, -point[1], 24, ...normal, 200, 200, 200, texU / 2, texV / 2, 255);
    if (!bestWall.custom) signMesh.quad(
      corner(start, baseY, atlasLeft, atlasY + ROW_HEIGHT - 1),
      corner(end, baseY, atlasLeft + boardPixels, atlasY + ROW_HEIGHT - 1),
      corner(end, baseY + boardHeight, atlasLeft + boardPixels, atlasY + 1),
      corner(start, baseY + boardHeight, atlasLeft, atlasY + 1),
    );
    {
      const doorAlong = center + boardWidth / 2 + 0.5;
      const hasDoorLight =
        doorAlong < bestWall.wallLength - 0.35 &&
        baseY > 2.3 &&
        !bestWall.occupiedSpans.some(([from, to]) => doorAlong > from - 0.25 && doorAlong < to + 0.25 && to != center + boardWidth / 2 + 0.15) &&
        !isBlocked(bestWall, doorAlong, 0.3) &&
        !buildingHits.in(tile, bestWall.startX + bestWall.dx * doorAlong + nx * 0.95, bestWall.startY + bestWall.dy * doorAlong + ny * 0.95, 20);
      if (bestWall.custom) replaced.add(lights.length);
      addShopLight(lights, bestWall, center, boardWidth, baseY, title, colorRoll, hasDoorLight ? doorAlong : 0);
      if (lights[lights.length - 1]) {
        bestWall.occupiedSpans.push([doorAlong - 0.3, doorAlong + 0.3]);
      }
    }
    const bladeAlong = center - boardWidth / 2 - 0.35;
    if (
      isOldHouse &&
      (colorRoll * 13) % 1 < 0.45 &&
      bladeAlong > 0.4 &&
      baseY > 2.75 &&
      !bestWall.occupiedSpans.some(([from, to]) => bladeAlong > from - 0.1 && bladeAlong < to + 0.1 && to != center + boardWidth / 2 + 0.15) &&
      !isBlocked(bestWall, bladeAlong, 0.2) &&
      !buildingHits.in(tile, bestWall.startX + bestWall.dx * bladeAlong + nx * 0.95, bestWall.startY + bestWall.dy * bladeAlong + ny * 0.95, 20) &&
      (atlasX + ROW_HEIGHT > ATLAS_SIZE && ((atlasX = 0), atlasRow++), (atlasRow + 1) * ROW_HEIGHT <= ATLAS_SIZE)
    ) {
      const atlasY = atlasRow * ROW_HEIGHT;
      const atlasLeft = atlasX;
      atlasX += ROW_HEIGHT + 1;
      context.fillStyle = background;
      context.fillRect(atlasLeft, atlasY + 1, ROW_HEIGHT - 1, ROW_HEIGHT - 2);
      context.strokeStyle = context.fillStyle = textColor;
      context.lineWidth = 1.5;
      context.strokeRect(atlasLeft + 3, atlasY + 4, ROW_HEIGHT - 7, ROW_HEIGHT - 8);
      context.font = '700 25px Georgia';
      context.textAlign = 'center';
      context.fillText(label.replace(/[^\p{L}\d]/gu, '')[0] || '•', atlasLeft + ROW_HEIGHT / 2 - 0.5, atlasY + ROW_HEIGHT / 2 + 1);
      context.textAlign = 'left';
      for (const side of [1, -1]) {
        const bladeVertex = (out, y, texU, texV) =>
          signMesh.addVertex(
            bestWall.startX + bestWall.dx * (bladeAlong + side * 0.03) + nx * out - originX,
            y,
            -(bestWall.startY + bestWall.dy * (bladeAlong + side * 0.03) + ny * out - originY),
            24,
            bestWall.dx * side,
            0,
            -bestWall.dy * side,
            200,
            200,
            200,
            (atlasLeft + texU) / 2,
            (atlasY + texV) / 2,
            255,
          );
        const leftOut = side > 0 ? 0.88 : 0.16;
        const rightOut = side > 0 ? 0.16 : 0.88;
        const lowY = baseY - 0.12;
        if (!bestWall.custom) signMesh.quad(
          bladeVertex(rightOut, lowY, ROW_HEIGHT - 1, ROW_HEIGHT - 1),
          bladeVertex(leftOut, lowY, 0, ROW_HEIGHT - 1),
          bladeVertex(leftOut, lowY + 0.72, 0, 1),
          bladeVertex(rightOut, lowY + 0.72, ROW_HEIGHT - 1, 1),
        );
      }
    }
  }
  if (isSleepingDistrict(originX + 250, originY + 250)) {
    const SHOP_KINDS = [
      ['ПРОДУКТЫ', '#1f7a35'],
      ['Вино и пиво', '#b3141f'],
      ['АПТЕКА', '#0f7a4a'],
      ['Пункт выдачи', '#7a1f8c'],
      ['ЦВЕТЫ', '#a3275e'],
      ['ШАВЕРМА', '#c25a10'],
      ['Разливное', '#6b3d14'],
      ['Салон красоты', '#2a2530'],
      ['ПЕКАРНЯ', '#8a5a22'],
      ['Суши и роллы', '#17191d'],
      ['Кофе с собой', '#23392f'],
      ['ПРОДУКТЫ 24 ЧАСА', '#b3141f'],
      ['Стоматология', '#1c5fa8'],
      ['Детский клуб', '#c98a12'],
      ['Зоотовары', '#2c6fa3'],
      ['Барбершоп', '#17191d'],
      ['Хозтовары', '#c25a10'],
      ['Оптика', '#1c2f55'],
      ['Ремонт телефонов', '#2b2b2f'],
      ['Пункт выдачи', '#1d4fb0'],
      ['Агентство недвижимости', '#5a1a24'],
    ];
    const boardCache = new Map();
    let placed = 0;
    for (const wall of walls) {
      if (placed > 110) {
        break;
      }
      if (!(wall.style != 3 || wall.wallLength < 8 || facadeKindOf(wall.b) != 7 || buildings.baseHeightQuarters[wall.b] > 8)) {
        for (let along = 5; along < wall.wallLength - 3.5 && placed < 111; along += 8.1) {
          const roll = hash01(Math.round(wall.startX + wall.dx * along), Math.round(wall.startY + wall.dy * along));
          if (roll > 0.62) {
            continue;
          }
          const [label, color] = SHOP_KINDS[((roll / 0.62) * SHOP_KINDS.length) | 0];
          let slot = boardCache.get(label + color);
          if (!slot) {
            context.font = (roll * 77) % 1 < 0.5 ? '800 25px Verdana' : '700 28px Arial';
            const slotWidth = Math.ceil(context.measureText(label).width) + 44;
            if (atlasX + slotWidth > ATLAS_SIZE) {
              atlasX = 0;
              atlasRow++;
            }
            if ((atlasRow + 1) * ROW_HEIGHT > ATLAS_SIZE) {
              break;
            }
            slot = [atlasX, atlasRow * ROW_HEIGHT, slotWidth];
            boardCache.set(label + color, slot);
            atlasX += slotWidth + 2;
            context.fillStyle = color;
            context.fillRect(slot[0], slot[1] + 1, slotWidth, ROW_HEIGHT - 2);
            context.fillStyle = '#fbf8f0';
            context.fillText(label, slot[0] + 22, slot[1] + ROW_HEIGHT / 2 + 1);
          }
          const boardHeight = 0.66;
          const boardWidth = (slot[2] / ROW_HEIGHT) * boardHeight;
          if (
            along - boardWidth / 2 < 0.3 ||
            along + boardWidth / 2 > wall.wallLength - 0.3 ||
            wall.occupiedSpans.some(([from, to]) => along - boardWidth / 2 < to && along + boardWidth / 2 > from) ||
            isBlocked(wall, along, boardWidth)
          ) {
            continue;
          }
          wall.occupiedSpans.push([along - boardWidth / 2 - 0.2, along + boardWidth / 2 + 0.2]);
          placed++;
          {
            const doorAlong = along + boardWidth / 2 + 0.55;
            addShopLight(
              lights,
              wall,
              along,
              boardWidth,
              2.66,
              label,
              roll,
              doorAlong < wall.wallLength - 0.4 && !isBlocked(wall, doorAlong, 0.3) ? doorAlong : 0,
            );
          }
          const nx = wall.dy;
          const ny = -wall.dx;
          const outShift = 0.16;
          const baseY = 2.66;
          const pointAt = (along) => [
            wall.startX + wall.dx * along + nx * outShift - originX,
            wall.startY + wall.dy * along + ny * outShift - originY,
          ];
          const start = pointAt(along - boardWidth / 2);
          const end = pointAt(along + boardWidth / 2);
          const corner = (point, y, texU, texV) =>
            signMesh.addVertex(point[0], y, -point[1], 24, nx, 0, -ny, 200, 200, 200, texU / 2, texV / 2, 255);
          signMesh.quad(
            corner(start, baseY, slot[0], slot[1] + ROW_HEIGHT - 1),
            corner(end, baseY, slot[0] + slot[2], slot[1] + ROW_HEIGHT - 1),
            corner(end, baseY + boardHeight, slot[0] + slot[2], slot[1] + 1),
            corner(start, baseY + boardHeight, slot[0], slot[1] + 1),
          );
        }
      }
    }
  }
  {
    const addressWalls = new Map();
    for (const wall of walls) {
      if (buildings.houseNumberIndex[wall.b] < 0 || !buildings.street[wall.b] || wall.wallLength < 4) {
        continue;
      }
      const list = addressWalls.get(wall.b);
      if (list) {
        list.push(wall);
      } else {
        addressWalls.set(wall.b, [wall]);
      }
    }
    for (const [buildingIndex, candidates] of addressWalls) {
      const streetIndex = buildings.street[buildingIndex];
      let bestDistance = 34;
      let bestWall = null;
      for (const road of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
        if (road.nameIndex !== streetIndex) {
          continue;
        }
        const path = road.points;
        for (let i = 0; i < path.length - 2; i += 2) {
          const dx = path[i + 2] - path[i];
          const dy = path[i + 3] - path[i + 1];
          const lengthSq = dx * dx + dy * dy || 1;
          for (const wall of candidates) {
            const midX = wall.startX + (wall.dx * wall.wallLength) / 2;
            const midY = wall.startY + (wall.dy * wall.wallLength) / 2;
            let t = ((midX - path[i]) * dx + (midY - path[i + 1]) * dy) / lengthSq;
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            const ex = path[i] + dx * t - midX;
            const ey = path[i + 1] + dy * t - midY;
            const distance = vectorLength(ex, ey);
            if (distance < bestDistance && (ex * wall.dy - ey * wall.dx) / (distance || 1) > 0.6) {
              bestDistance = distance;
              bestWall = wall;
            }
          }
        }
      }
      if (!bestWall) {
        continue;
      }
      let streetText = workerCityState.workerCity.names[streetIndex - 1] || '';
      for (const [fullWord, shortWord] of STREET_ABBREVIATIONS) {
        streetText = streetText.replace(fullWord, shortWord);
      }
      const houseNumber = workerCityState.workerCity.nums[buildings.houseNumberIndex[buildingIndex]].replace(/\s*лит.*$/i, '');
      if (!houseNumber || houseNumber.length > 9) {
        continue;
      }
      context.font = '700 32px Arial';
      const numberWidth = context.measureText(houseNumber).width;
      context.font = '600 19px Arial';
      const streetWidth = Math.min(210, context.measureText(streetText).width);
      const platePixels = Math.ceil(streetWidth + numberWidth + 36);
      const PLATE_HEIGHT = 0.27;
      const plateWidth = (platePixels / ROW_HEIGHT) * PLATE_HEIGHT;
      if (plateWidth > bestWall.wallLength - 0.6) {
        continue;
      }
      const grid = facadeGrid(bestWall.wallLength, bestWall.height, bestWall.style, hash01(buildingSeed(buildingIndex), 1), facadeKindOf(buildingIndex));
      const bayWidth = grid.bayWidth || 3;
      let plateCenter = -1;
      for (const candidate of [bayWidth, bestWall.wallLength - bayWidth, 2 * bayWidth, bestWall.wallLength - 2 * bayWidth, plateWidth / 2 + 0.2]) {
        if (
          candidate - plateWidth / 2 > 0.1 &&
          candidate + plateWidth / 2 < bestWall.wallLength - 0.1 &&
          !bestWall.occupiedSpans.some(([from, to]) => candidate - plateWidth / 2 < to && candidate + plateWidth / 2 > from) &&
          !isBlocked(bestWall, candidate, plateWidth)
        ) {
          plateCenter = candidate;
          break;
        }
      }
      if (plateCenter < 0) {
        continue;
      }
      bestWall.occupiedSpans.push([plateCenter - plateWidth / 2, plateCenter + plateWidth / 2]);
      if (atlasX + platePixels > ATLAS_SIZE) {
        atlasX = 0;
        atlasRow++;
      }
      if ((atlasRow + 1) * ROW_HEIGHT > ATLAS_SIZE) {
        break;
      }
      const atlasY = atlasRow * ROW_HEIGHT;
      const atlasLeft = atlasX;
      atlasX += platePixels + 2;
      context.fillStyle = '#f4f5f3';
      context.fillRect(atlasLeft, atlasY + 1, platePixels, ROW_HEIGHT - 2);
      context.fillStyle = '#1d3f7a';
      context.fillRect(atlasLeft + 2, atlasY + 3, platePixels - 4, ROW_HEIGHT - 6);
      context.fillStyle = '#f4f5f3';
      context.font = '600 19px Arial';
      context.fillText(streetText, atlasLeft + 10, atlasY + ROW_HEIGHT / 2 + 1, streetWidth);
      context.font = '700 32px Arial';
      context.fillText(houseNumber, atlasLeft + streetWidth + 22, atlasY + ROW_HEIGHT / 2 + 2);
      const nx = bestWall.dy;
      const ny = -bestWall.dx;
      const outShift = 0.17;
      const baseY = bestWall.style < 2 || bestWall.style == 6 ? grid.firstFloorY + grid.floorHeight - 0.41 : Math.min(bestWall.height - 0.7, 3.12);
      const pointAt = (along) => [
        bestWall.startX + bestWall.dx * along + nx * outShift - originX,
        bestWall.startY + bestWall.dy * along + ny * outShift - originY,
      ];
      const start = pointAt(plateCenter - plateWidth / 2);
      const end = pointAt(plateCenter + plateWidth / 2);
      const corner = (point, y, texU, texV) => signMesh.addVertex(point[0], y, -point[1], 24, nx, 0, -ny, 200, 200, 200, texU / 2, texV / 2, 255);
      signMesh.quad(
        corner(start, baseY, atlasLeft, atlasY + ROW_HEIGHT - 1),
        corner(end, baseY, atlasLeft + platePixels, atlasY + ROW_HEIGHT - 1),
        corner(end, baseY + PLATE_HEIGHT, atlasLeft + platePixels, atlasY + 1),
        corner(start, baseY + PLATE_HEIGHT, atlasLeft, atlasY + 1),
      );
    }
  }
  if (!signMesh.vertexCount) {
    shrinkCanvas(context);
    return {
      facadeLights: new Float32Array(replaced.size ? lights.filter((_, k) => !replaced.has(k - k % 7)) : lights),
    };
  }
  const usedHeight = Math.min(ATLAS_SIZE, (atlasRow + 1) * ROW_HEIGHT);
  const pixels = new Uint32Array(context.getImageData(0, 0, ATLAS_SIZE, usedHeight).data.buffer);
  const packed = new Uint16Array(pixels.length);
  for (let i = 0; i < packed.length; i++) {
    const rgba = pixels[i];
    packed[i] = (((rgba >>> 4) & 15) << 12) | (((rgba >>> 12) & 15) << 8) | (((rgba >>> 20) & 15) << 4) | (rgba >>> 28);
  }
  releaseBuffer(pixels.buffer);
  shrinkCanvas(context);
  transfers.push(packed.buffer);
  return {
    facadeLights: new Float32Array(replaced.size ? lights.filter((_, k) => !replaced.has(k - k % 7)) : lights),
    sign: signMesh.out(transfers),
    simg: packed,
    signImageHeight: usedHeight,
  };
}
