import { vectorLength } from '../../shared/math/vector-length.js';
import { buildBridgeCeiling, isOnExtraDeck } from '../../shared/city/road-fixes.js';
import { bridgePierStations, toBridgeLocal } from '../../shared/landmarks/nevsky-bridge.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_SIZE } from '../../shared/city/grid.js';
import { releaseBuffer } from '../../shared/geometry/mesh-unpack.js';
import { isPierExcluded, isTroitskyBridge } from '../../shared/city/bridge-piers.js';
import { bridgeDeckDepth, bridgeRoadsideWidth } from '../landmarks/nevsky-bridge.js';
import { workerCityState } from '../tiles/worker-city.js';
import { railingStyleAt } from '../props/street-lamps.js';

/** есть ли ломаная плитки ближе заданного радиуса */
export const isNearPath = (tile, x, y, radius) => {
  for (const line of workerCityState.tramTracksByTile.get(tile) || []) {
    for (let i = 0; i < line.length - 2; i += 2) {
      const ax = line[i] - x;
      const ay = line[i + 1] - y;
      const dx = line[i + 2] - line[i];
      const dy = line[i + 3] - line[i + 1];
      if (
        Math.min(ax, ax + dx) > radius ||
        Math.max(ax, ax + dx) < -radius ||
        Math.min(ay, ay + dy) > radius ||
        Math.max(ay, ay + dy) < -radius
      ) {
        continue;
      }
      let t = -(ax * dx + ay * dy) / (dx * dx + dy * dy + 1e-9);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (vectorLength(ax + dx * t, ay + dy * t) < radius) {
        return true;
      }
    }
  }
  return false;
};

/** поднимает линии плитки на высоту мостовых дорог */
export const liftLinesOntoBridges = (tile, roads) => {
  const decks = [];
  for (const road of roads) {
    if (road.z && (road.c <= 4 || road.tr) && road.c > 0) {
      for (let i = 0, trackLift = road.tr || 0; i < road.p.length / 2 - 1; i++) {
        if (road.z[i] > 0.05 || road.z[i + 1] > 0.05) {
          decks.push([
            road.p[i * 2],
            road.p[i * 2 + 1],
            road.p[i * 2 + 2] - road.p[i * 2],
            road.p[i * 2 + 3] - road.p[i * 2 + 1],
            road.z[i] + trackLift,
            road.z[i + 1] + trackLift,
            road.w / 2 + 3,
          ]);
        }
      }
    }
  }
  return (workerCityState.tramTracksByTile.get(tile) || []).map((line) => {
    if (!decks.length) {
      return [line, null];
    }
    const points = [];
    const heights = [];
    let isRaised = false;
    for (let i = 0; i < line.length - 2; i += 2) {
      const dx = line[i + 2] - line[i];
      const dy = line[i + 3] - line[i + 1];
      const segmentLength = vectorLength(dx, dy) || 0.01;
      const candidates = decks.filter(
        (deck) =>
          Math.abs(deck[2] * dx + deck[3] * dy) > 0.85 * segmentLength * vectorLength(deck[2], deck[3]) &&
          Math.max(deck[0], deck[0] + deck[2]) + deck[6] > Math.min(line[i], line[i + 2]) &&
          Math.min(deck[0], deck[0] + deck[2]) - deck[6] < Math.max(line[i], line[i + 2]) &&
          Math.max(deck[1], deck[1] + deck[3]) + deck[6] > Math.min(line[i + 1], line[i + 3]) &&
          Math.min(deck[1], deck[1] + deck[3]) - deck[6] < Math.max(line[i + 1], line[i + 3]),
      );
      const pieces = candidates.length ? Math.ceil(segmentLength / 3) : 1;
      for (let k = 0; k < pieces + (i == line.length - 4 ? 1 : 0); k++) {
        const x = line[i] + (dx * k) / pieces;
        const y = line[i + 1] + (dy * k) / pieces;
        let bestDistance = 1000000000;
        let height = 0;
        const underHeights = [];
        for (const deck of candidates) {
          const lengthSq = deck[2] * deck[2] + deck[3] * deck[3] + 1e-9;
          let t = ((x - deck[0]) * deck[2] + (y - deck[1]) * deck[3]) / lengthSq;
          if (t < -0.02 || t > 1.02) {
            continue;
          }
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const distance = vectorLength(deck[0] + deck[2] * t - x, deck[1] + deck[3] * t - y);
          const deckZ = deck[4] + (deck[5] - deck[4]) * t;
          if (distance < deck[6] - 1.5) {
            underHeights.push(deckZ);
          }
          if (distance < deck[6] && distance < bestDistance) {
            bestDistance = distance;
            height = deckZ;
          }
        }
        const nearestHeight = height;
        for (const other of underHeights) {
          if (other > height && other < nearestHeight + 0.12) {
            height = other;
          }
        }
        if (height > 0.02) {
          isRaised = true;
          height += 0.05;
        }
        points.push(x, y);
        heights.push(height);
      }
    }
    return isRaised ? [points, heights] : [line, null];
  });
};

const sidewalkWidthOf = (road) =>
  road.c == 6 ? 0 : road.br ? (road.in ? 3.1 : road.c == 5 ? 0.6 : road.wat ? 2.2 : 1) : road.z && !road.in ? 1.6 : 0;

/** попадает ли точка тротуара на чужую дорогу */
export function probeCrossingRoads(road, segments, x, y, z, outX, outY, dirX, dirY) {
  let onCarriageway = false;
  let onPavement = false;
  let nearParallel = false;
  for (const segment of segments) {
    const other = segment[0];
    if (other === road) {
      continue;
    }
    const ax = segment[1];
    const ay = segment[2];
    const dx = segment[3];
    const dy = segment[4];
    const segmentLength = segment[5];
    const along = ((x - ax) * dx + (y - ay) * dy) / segmentLength;
    const halfWidth = other.w / 2;
    if (along < -halfWidth || along > segmentLength + halfWidth) {
      continue;
    }
    const t = Math.max(0, Math.min(1, along / segmentLength));
    const offX = ax + dx * t - x;
    const offY = ay + dy * t - y;
    const distance = vectorLength(offX, offY);
    const sidewalk = sidewalkWidthOf(other);
    if (distance > halfWidth + sidewalk + 1.6 || Math.abs(segment[6] + (segment[7] - segment[6]) * t - z) > (road.br ? 1.3 : 0.12)) {
      continue;
    }
    const isParallel = Math.abs(dirX * dx + dirY * dy) / segmentLength > 0.9;
    if (!(isParallel && offX * outX + offY * outY < -(halfWidth + 0.1))) {
      if (other.c != 6 && distance < halfWidth - 0.1) {
        onCarriageway = true;
      }
      if (!(along < -0.3 || along > segmentLength + 0.3)) {
        if (distance < halfWidth + sidewalk + 0.35 && !(road.c == 6 && offX * outX + offY * outY < 0.3)) {
          onPavement = true;
        }
        if (other.c != 6 && isParallel && distance < halfWidth + sidewalk + 1.5 && offX * outX + offY * outY > -0.2) {
          nearParallel = true;
        }
      }
    }
  }
  return [onCarriageway, onPavement, nearParallel];
}

const bridgeCeilingByTile = new Map();

export const tileBridgeCeiling = (tile) => {
  if (!bridgeCeilingByTile.has(tile)) {
    if (bridgeCeilingByTile.size > 20) {
      bridgeCeilingByTile.clear();
    }
    bridgeCeilingByTile.set(tile, buildBridgeCeiling(workerCityState.roadsByTileWorkerCity.get(tile) || []));
  }
  return bridgeCeilingByTile.get(tile);
};

/** отрезки других дорог внутри прямоугольника */
export const collectNearbySegments = (tile, ownRoad, minX, minY, maxX, maxY) => {
  const found = [];
  for (const other of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
    if (other === ownRoad || other.own || (other.c == 0 && !other.br)) {
      continue;
    }
    const points = other.p;
    for (let i = 0; i < points.length - 2; i += 2) {
      if (
        Math.max(points[i], points[i + 2]) < minX ||
        Math.min(points[i], points[i + 2]) > maxX ||
        Math.max(points[i + 1], points[i + 3]) < minY ||
        Math.min(points[i + 1], points[i + 3]) > maxY
      ) {
        continue;
      }
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const segmentLength = vectorLength(dx, dy);
      if (segmentLength > 0.05) {
        found.push([
          other,
          points[i],
          points[i + 1],
          dx,
          dy,
          segmentLength,
          other.z ? other.z[i / 2] : 0,
          other.z ? other.z[i / 2 + 1] : 0,
        ]);
      }
    }
  }
  return found;
};

/** проезжая часть, тротуары, бордюры, перила и опоры моста */
export function addRoad(mesh, road, originX, originY, tile) {
  if (road.own) {
    return;
  }
  let nodeCount = road.p.length / 2;
  const isFootway = road.c == 6;
  const sidewalk = isFootway ? 0 : road.in && road.br ? 3.1 : road.br ? (road.c == 5 ? 0.6 : road.wat ? 2.2 : 1) : 0;
  const halfWidth = road.w / 2;
  const outerHalf = halfWidth + sidewalk;
  const nodes = [];
  let roadLength = 0;
  for (let i = 0; i < nodeCount; i++) {
    const x = road.p[i * 2];
    const y = road.p[i * 2 + 1];
    if (i) {
      roadLength += vectorLength(x - nodes[i - 1].x, y - nodes[i - 1].y);
    }
    nodes.push({
      x,
      y,
      s: roadLength,
      z: road.z ? road.z[i] : 0,
    });
  }
  if (road.br && road.wat && road.c && roadLength > 5 && roadLength <= 90 && !isTroitskyBridge(workerCityState.workerCity, road)) {
    const dense = [nodes[0]];
    for (let i = 1; i < nodeCount; i++) {
      const prev = nodes[i - 1];
      const cur = nodes[i];
      const pieces = Math.min(12, Math.ceil((cur.s - prev.s) / 2.2));
      for (let k = 1; k <= pieces; k++) {
        const t = k / pieces;
        dense.push(
          k == pieces
            ? cur
            : {
                x: prev.x + (cur.x - prev.x) * t,
                y: prev.y + (cur.y - prev.y) * t,
                s: prev.s + (cur.s - prev.s) * t,
                z: prev.z + (cur.z - prev.z) * t,
              },
        );
      }
    }
    nodes.length = 0;
    nodes.push(...dense);
    nodeCount = nodes.length;
  }
  for (let i = 0; i < nodeCount; i++) {
    const prev = nodes[Math.max(0, i - 1)];
    const next = nodes[Math.min(nodeCount - 1, i + 1)];
    const span = vectorLength(next.x - prev.x, next.y - prev.y) || 1;
    nodes[i].nx = -(next.y - prev.y) / span;
    nodes[i].ny = (next.x - prev.x) / span;
  }
  const bridgeCeiling = road.br && road.wat && road.c && !(road.hi > 2.7) ? tileBridgeCeiling(tile) : null;
  const archCount =
    road.wat && roadLength > 90 ? Math.max(1, Math.round(roadLength / 48)) : road.wat ? 1 : Math.max(1, Math.round(roadLength / 32));
  const isStoneBridge = road.c == 0 || (!isFootway && !road.wat && road.br);
  const isCentral = vectorLength(road.p[0], road.p[1]) < 6500;
  const undersideMaterial = isStoneBridge || !isCentral ? 15 : 2;
  const isWaterBridge = road.wat && !isStoneBridge;
  const isTroitsky = isTroitskyBridge(workerCityState.workerCity, road);
  const deckColor = isTroitsky
    ? [84, 112, 98]
    : isStoneBridge
      ? [172, 172, 168]
      : isFootway
        ? [120, 122, 120]
        : road.wat
          ? [150, 142, 136]
          : [158, 156, 150];
  const sideColor = deckColor;
  const tileCenterX = CITY_MIN_X + ((tile % TILE_COLUMNS) + 0.5) * TILE_SIZE;
  const tileCenterY = CITY_MIN_Y + (((tile / TILE_COLUMNS) | 0) + 0.5) * TILE_SIZE;
  const girderBottom = (node) => {
    if (!road.br) {
      return Math.min(-0.2, 0);
    }
    if (road.in) {
      return node.z - bridgeDeckDepth(node.x, node.y);
    }
    if (isTroitsky) {
      return node.z - (isFootway ? 0.9 : 1.25);
    }
    const spanPos = (node.s / roadLength) * archCount;
    const fromPier = Math.abs((spanPos % 1) * 2 - 1);
    const thickness = isStoneBridge
      ? isPierExcluded(road, node.x, node.y)
        ? 2.9
        : 2.1
      : road.wat
        ? archCount > 1
          ? 1.1 + 2.4 * fromPier * fromPier
          : Math.min(0.5 + 2.2 * fromPier * fromPier * fromPier, node.z + 2.6)
        : 1.3;
    return road.dry && node.z < 4.35
      ? node.z - 1.3
      : node.z - (isFootway ? Math.min(0.35 + fromPier * fromPier * 0.5, thickness) : thickness);
  };
  for (let i = 0; i < nodeCount - 1; i++) {
    const startNode = nodes[i];
    const endNode = nodes[i + 1];
    const midX = (startNode.x + endNode.x) / 2;
    const midY = (startNode.y + endNode.y) / 2;
    if (
      Math.abs(midX - tileCenterX) > TILE_SIZE / 2 ||
      Math.abs(midY - tileCenterY) > TILE_SIZE / 2 ||
      (!road.br && startNode.z < 0.31 && endNode.z < 0.31)
    ) {
      continue;
    }
    const segmentStart = startNode;
    const segmentEnd = endNode;
    const segmentLength = endNode.s - startNode.s || 1;
    const dirX = (endNode.x - startNode.x) / segmentLength;
    const dirY = (endNode.y - startNode.y) / segmentLength;
    const slope = (endNode.z - startNode.z) / segmentLength;
    const slopeLength = vectorLength(1, slope);
    const upNormal = [(-dirX * slope) / slopeLength, 1 / slopeLength, (dirY * slope) / slopeLength];
    const vertexAt = (node, offset, y, material, normal, color, u, v) => {
      const x = node.x + node.nx * offset;
      const worldY = node.y + node.ny * offset;
      return mesh.v(
        x - originX,
        bridgeCeiling ? y + bridgeCeiling(x, worldY, node.z) - node.z : y,
        -(worldY - originY),
        material,
        ...normal,
        ...color,
        u,
        v,
      );
    };
    const nodeAt = (t) => ({
      x: startNode.x + (endNode.x - startNode.x) * t,
      y: startNode.y + (endNode.y - startNode.y) * t,
      z: startNode.z + (endNode.z - startNode.z) * t,
      s: startNode.s + (endNode.s - startNode.s) * t,
      nx: startNode.nx + (endNode.nx - startNode.nx) * t,
      ny: startNode.ny + (endNode.ny - startNode.ny) * t,
    });
    const addStrip = (start, end, fromOffset, toOffset, lift, material, color) => {
      if (
        bridgeCeiling &&
        toOffset - fromOffset > 4 &&
        [0, 0.25, 0.5, 0.75, 1].some((f) =>
          [start, end].some((node) => {
            const offset = fromOffset + (toOffset - fromOffset) * f;
            return node.z - bridgeCeiling(node.x + node.nx * offset, node.y + node.ny * offset, node.z) > 0.01;
          }),
        )
      ) {
        const pieces = Math.ceil((toOffset - fromOffset) / 1.8);
        for (let k = 0; k < pieces; k++) {
          addStripQuad(
            start,
            end,
            fromOffset + ((toOffset - fromOffset) * k) / pieces,
            fromOffset + ((toOffset - fromOffset) * (k + 1)) / pieces,
            lift,
            material,
            color,
          );
        }
      } else {
        addStripQuad(start, end, fromOffset, toOffset, lift, material, color);
      }
    };
    const addStripQuad = (start, end, fromOffset, toOffset, lift, material, color) =>
      mesh.quad(
        vertexAt(start, fromOffset, start.z + lift, material, upNormal, color, start.s, fromOffset),
        vertexAt(end, fromOffset, end.z + lift, material, upNormal, color, end.s, fromOffset),
        vertexAt(end, toOffset, end.z + lift, material, upNormal, color, end.s, toOffset),
        vertexAt(start, toOffset, start.z + lift, material, upNormal, color, start.s, toOffset),
      );
    const reach = outerHalf + 24;
    const nearby =
      road.br || !road.in
        ? collectNearbySegments(
            tile,
            road,
            Math.min(startNode.x, endNode.x) - reach,
            Math.min(startNode.y, endNode.y) - reach,
            Math.max(startNode.x, endNode.x) + reach,
            Math.max(startNode.y, endNode.y) + reach,
          )
        : [];
    const steps = nearby.length ? Math.max(1, Math.min(60, Math.ceil(segmentLength / 1.5))) : 1;
    const forEachRun = (classify) => {
      let runStart = 0;
      let current = classify(0.5 / steps);
      for (let k = 1; k <= steps; k++) {
        const next = k < steps ? classify((k + 0.5) / steps) : -1;
        if (next !== current) {
          forEachRun.out(nodeAt(runStart / steps), nodeAt(k / steps), current);
          runStart = k;
          current = next;
        }
      }
    };
    if (isFootway) {
      forEachRun.out = (start, end, covered) => {
        if (!covered) {
          if (road.wide && road.p[0] < 0) {
            addStrip(start, end, -halfWidth, halfWidth, 0.05, 0, [70, 71, 74]);
          } else {
            addStrip(start, end, -halfWidth, halfWidth, 0.05, 1, [150, 146, 138]);
          }
        }
      };
      forEachRun((t) => {
        const point = nodeAt(t);
        return probeCrossingRoads(road, nearby, point.x, point.y, point.z, 0, 0, dirX, dirY)[0] ? 1 : 0;
      });
    } else if (
      (addStrip(startNode, endNode, -halfWidth, halfWidth, 0.05, 0, [70, 71, 74]),
      isWaterBridge && !isTroitsky && !road.in && segmentLength > 1)
    ) {
      for (const atEnd of [0, 1]) {
        if (i == (atEnd ? nodeCount - 2 : 0)) {
          const endNode2 = atEnd ? endNode : startNode;
          if (
            !nearby.some(
              (segment) =>
                segment[0].br &&
                segment[0].c < 5 &&
                (vectorLength(segment[1] - endNode2.x, segment[2] - endNode2.y) < 0.6 ||
                  vectorLength(segment[1] + segment[3] - endNode2.x, segment[2] + segment[4] - endNode2.y) < 0.6),
            )
          ) {
            addStrip(
              nodeAt(atEnd ? 1 - 0.4 / segmentLength : 0.08 / segmentLength),
              nodeAt(atEnd ? 1 - 0.08 / segmentLength : 0.4 / segmentLength),
              -halfWidth,
              halfWidth,
              0.058,
              0,
              [70, 40, 74],
            );
          }
        }
      }
    }
    if (road.in) {
      addStrip(startNode, endNode, halfWidth - 0.05, halfWidth + bridgeRoadsideWidth(road, midX, midY), 0.045, 0, [70, 71, 74]);
    }
    for (const side of road.tr ? [] : road.in ? (road.br ? [-1] : []) : [-1, 1]) {
      const sideNormal = [startNode.nx * side, 0, -startNode.ny * side];
      forEachRun.out = (start, end, cover) => {
        if (road.wide) {
          return;
        }
        if (
          !cover &&
          isWaterBridge &&
          isOnExtraDeck(
            (start.x + end.x) / 2 + ((start.nx + end.nx) / 2) * outerHalf * side,
            (start.y + end.y) / 2 + ((start.ny + end.ny) / 2) * outerHalf * side,
            1.2,
          )
        ) {
          cover = 1;
        }
        const rimLift = cover == 2 ? 0.045 : 0.22;
        const bottomA = girderBottom(start);
        const bottomB = girderBottom(end);
        const edge = cover == 2 ? outerHalf + (road.br ? 0.9 : 1.7) : outerHalf;
        if (cover == 2 && !isFootway) {
          if (side > 0) {
            addStrip(start, end, halfWidth - 0.05, edge, 0.045, 0, [70, 71, 74]);
          } else {
            addStrip(start, end, -edge, -halfWidth + 0.05, 0.045, 0, [70, 71, 74]);
          }
        } else if (sidewalk) {
          for (const [node, facing] of [
            [start, -1],
            [end, 1],
          ]) {
            if (facing < 0 ? node.s > segmentStart.s + 0.05 || i == 0 : node.s < segmentEnd.s - 0.05 || i == nodeCount - 2) {
              const endNormal = [dirX * facing, 0, -dirY * facing];
              const cap = [
                [halfWidth, -0.2],
                [outerHalf, -0.2],
                [outerHalf, 0.2],
                [halfWidth, 0.2],
              ].map(([offset, dy]) => vertexAt(node, offset * side, node.z + dy, 2, endNormal, sideColor, offset, dy));
              mesh.quad(...cap);
              mesh.quad(cap[1], cap[0], cap[3], cap[2]);
            }
          }
          if (side > 0) {
            addStrip(start, end, halfWidth, outerHalf, 0.2, 2, [150, 146, 140]);
          } else {
            addStrip(start, end, -outerHalf, -halfWidth, 0.2, 2, [150, 146, 140]);
          }
          const curbNormal = [-start.nx * side, 0, start.ny * side];
          const curb = [
            vertexAt(start, halfWidth * side, start.z + 0.05, 2, curbNormal, sideColor, start.s, 0),
            vertexAt(end, halfWidth * side, end.z + 0.05, 2, curbNormal, sideColor, end.s, 0),
            vertexAt(end, halfWidth * side, end.z + 0.2, 2, curbNormal, sideColor, end.s, 0.15),
            vertexAt(start, halfWidth * side, start.z + 0.2, 2, curbNormal, sideColor, start.s, 0.15),
          ];
          if (side > 0) {
            mesh.quad(...curb);
          } else {
            mesh.quad(curb[1], curb[0], curb[3], curb[2]);
          }
        }
        if (isFootway && cover == 2) {
          return;
        }
        const isFlat = cover == 2;
        const faceNormal = isFlat ? upNormal : sideNormal;
        const faceMaterial = isFlat ? 0 : undersideMaterial;
        const faceColor = isFlat ? [70, 71, 74] : sideColor;
        const face = [
          vertexAt(start, edge * side, bottomA, faceMaterial, faceNormal, faceColor, start.s, isFlat ? edge * side : bottomA),
          vertexAt(end, edge * side, bottomB, faceMaterial, faceNormal, faceColor, end.s, isFlat ? edge * side : bottomB),
          vertexAt(end, edge * side, end.z + rimLift, faceMaterial, faceNormal, faceColor, end.s, isFlat ? edge * side : end.z),
          vertexAt(start, edge * side, start.z + rimLift, faceMaterial, faceNormal, faceColor, start.s, isFlat ? edge * side : start.z),
        ];
        if (side < 0) {
          mesh.quad(...face);
        } else {
          mesh.quad(face[1], face[0], face[3], face[2]);
        }
        if (road.br && cover == 0 && !(isFootway && vectorLength(road.p[0] - 501, road.p[1] + 757) < 4)) {
          const railHeight = isFootway || isWaterBridge ? 1.1 : 0.9;
          const railStyle = railingStyleAt((start.x + end.x) / 2, (start.y + end.y) / 2);
          const isParapet = railStyle[1] < 0;
          const railMaterial = isParapet ? 2 : (isWaterBridge || isFootway) && isCentral ? 10 : 9;
          const railLift = 0.2;
          const railColor = isParapet ? railStyle[0] : railMaterial == 10 ? (road.in ? [98, 106, 108] : railStyle[0]) : [170, 168, 162];
          const railV = railMaterial == 10 ? railStyle[1] * 2 : 0;
          const rail = [
            vertexAt(start, (outerHalf - 0.1) * side, start.z + railLift, railMaterial, faceNormal, railColor, start.s, railV),
            vertexAt(end, (outerHalf - 0.1) * side, end.z + railLift, railMaterial, faceNormal, railColor, end.s, railV),
            vertexAt(
              end,
              (outerHalf - 0.1) * side,
              end.z + railLift + railHeight,
              railMaterial,
              faceNormal,
              railColor,
              end.s,
              railV + railHeight,
            ),
            vertexAt(
              start,
              (outerHalf - 0.1) * side,
              start.z + railLift + railHeight,
              railMaterial,
              faceNormal,
              railColor,
              start.s,
              railV + railHeight,
            ),
          ];
          if (isParapet) {
            const parapetVertex = (node, offset, height, v) =>
              vertexAt(node, offset * side, node.z + railLift + height, 2, upNormal, railColor, node.s, v);
            const parapetTop = [
              parapetVertex(start, outerHalf - 0.1, railHeight, 0),
              parapetVertex(end, outerHalf - 0.1, railHeight, 0),
              parapetVertex(end, outerHalf - 0.5, railHeight, 0.4),
              parapetVertex(start, outerHalf - 0.5, railHeight, 0.4),
            ];
            const backNormal = [-faceNormal[0], 0, -faceNormal[2]];
            const parapetBack = [
              vertexAt(start, (outerHalf - 0.5) * side, start.z + railLift, 2, backNormal, railColor, start.s, 0),
              vertexAt(end, (outerHalf - 0.5) * side, end.z + railLift, 2, backNormal, railColor, end.s, 0),
              vertexAt(end, (outerHalf - 0.5) * side, end.z + railLift + railHeight, 2, backNormal, railColor, end.s, railHeight),
              vertexAt(start, (outerHalf - 0.5) * side, start.z + railLift + railHeight, 2, backNormal, railColor, start.s, railHeight),
            ];
            mesh.quad(...parapetTop);
            mesh.quad(parapetTop[1], parapetTop[0], parapetTop[3], parapetTop[2]);
            mesh.quad(...parapetBack);
            mesh.quad(parapetBack[1], parapetBack[0], parapetBack[3], parapetBack[2]);
          }
          mesh.quad(...rail);
          mesh.quad(rail[1], rail[0], rail[3], rail[2]);
        }
      };
      forEachRun((t) => {
        if (!nearby.length) {
          return 0;
        }
        const point = nodeAt(t);
        const probeAt = (offset) =>
          probeCrossingRoads(
            road,
            nearby,
            point.x + point.nx * offset * side,
            point.y + point.ny * offset * side,
            point.z,
            point.nx * side,
            point.ny * side,
            dirX,
            dirY,
          );
        const hit = probeAt(outerHalf);
        return isFootway ? (probeAt(0)[0] ? 2 : hit[1] ? 1 : 0) : hit[2] || probeAt(halfWidth + sidewalk * 0.5)[0] ? 2 : hit[1] ? 1 : 0;
      });
    }
    if (road.bord) {
      for (let i2 = 0; i2 < road.bord.length; i2++) {
        const side = road.bord[i2][0];
        const fromNode = road.bord[i2][1];
        const toNode = road.bord[i2][2];
        if (i + 1 <= fromNode || i >= toNode) {
          continue;
        }
        const start = nodeAt(Math.max(0, fromNode - i));
        const end = nodeAt(Math.min(1, toNode - i));
        const outer = (halfWidth + 0.2) * side;
        const inner = halfWidth * side;
        const height = 0.75;
        const wallVertex = (node, offset, lift, normal) => vertexAt(node, offset, node.z + lift, 2, normal, deckColor, node.s, lift);
        const outNormal = [start.nx * side, 0, -start.ny * side];
        const inNormal = [-start.nx * side, 0, start.ny * side];
        const addFace = (a, b, c, d) => (side < 0 ? mesh.quad(a, b, c, d) : mesh.quad(b, a, d, c));
        addFace(
          wallVertex(start, outer, -0.1, outNormal),
          wallVertex(end, outer, -0.1, outNormal),
          wallVertex(end, outer, height, outNormal),
          wallVertex(start, outer, height, outNormal),
        );
        addFace(
          wallVertex(start, outer, height, upNormal),
          wallVertex(end, outer, height, upNormal),
          wallVertex(end, inner, height, upNormal),
          wallVertex(start, inner, height, upNormal),
        );
        addFace(
          wallVertex(end, inner, 0, inNormal),
          wallVertex(start, inner, 0, inNormal),
          wallVertex(start, inner, height, inNormal),
          wallVertex(end, inner, height, inNormal),
        );
        if (i <= fromNode) {
          const startNormal = [-dirX, 0, dirY];
          addFace(
            wallVertex(start, inner, 0, startNormal),
            wallVertex(start, outer, 0, startNormal),
            wallVertex(start, outer, height, startNormal),
            wallVertex(start, inner, height, startNormal),
          );
        }
        if (i + 1 >= toNode) {
          const endNormal = [dirX, 0, -dirY];
          addFace(
            wallVertex(end, outer, 0, endNormal),
            wallVertex(end, inner, 0, endNormal),
            wallVertex(end, inner, height, endNormal),
            wallVertex(end, outer, height, endNormal),
          );
        }
      }
    }
    if (road.br) {
      const downNormal = [0, -1, 0];
      const underColor =
        road.wat && !(road.dry && startNode.z < 4.35) && !(road.in && toBridgeLocal(midX, midY)[0] > -90) ? [151, 141, 137] : deckColor;
      const bottomA = girderBottom(startNode);
      const bottomB = girderBottom(endNode);
      const rightOffset = road.in ? halfWidth + bridgeRoadsideWidth(road, midX, midY) : outerHalf;
      mesh.quad(
        vertexAt(startNode, rightOffset, bottomA, undersideMaterial, downNormal, underColor, startNode.s, rightOffset),
        vertexAt(endNode, rightOffset, bottomB, undersideMaterial, downNormal, underColor, endNode.s, rightOffset),
        vertexAt(endNode, -outerHalf, bottomB, undersideMaterial, downNormal, underColor, endNode.s, -outerHalf),
        vertexAt(startNode, -outerHalf, bottomA, undersideMaterial, downNormal, underColor, startNode.s, -outerHalf),
      );
      const rampStart = road.in && toBridgeLocal(startNode.x, startNode.y)[0];
      const pierDistances = road.in
        ? bridgePierStations.map(
            (along) => startNode.s + ((along - rampStart) / (toBridgeLocal(endNode.x, endNode.y)[0] - rampStart || 1)) * segmentLength,
          )
        : 0;
      for (let i2 = 0; i2 <= (pierDistances ? pierDistances.length + 1 : archCount); i2++) {
        if (pierDistances && (!i2 || i2 > pierDistances.length)) {
          continue;
        }
        const pierAt = pierDistances ? pierDistances[i2 - 1] : (roadLength * i2) / archCount;
        if (
          pierAt < startNode.s ||
          (pierAt >= endNode.s && !(!pierDistances && i2 == archCount && i == nodeCount - 2)) ||
          (!pierDistances && road.wat && (i2 == 0 || i2 == archCount))
        ) {
          continue;
        }
        const t = (pierAt - startNode.s) / segmentLength;
        const x = startNode.x + (endNode.x - startNode.x) * t;
        const y = startNode.y + (endNode.y - startNode.y) * t;
        if (isTroitsky || isPierExcluded(road, x, y)) {
          continue;
        }
        const pierTop = startNode.z + (endNode.z - startNode.z) * t - 0.9;
        if (pierTop < 1.5 && !road.wat) {
          continue;
        }
        const pierHalfLength = isStoneBridge ? 1.1 : road.wat ? 1.7 : 0.7;
        const pierHalfWidth = isWaterBridge ? outerHalf + 0.8 : Math.min(outerHalf * 0.6, isStoneBridge ? 4.6 : 4);
        const pierBase = road.wat ? -4 : 0;
        const isForkedPier = road.c && x > -5800 && x < -5535 && y > 4090 && y < 4606;
        for (const [bottom, topY, bottomShift, topShift, halfSize] of isForkedPier
          ? [
              [pierBase, 1.6, 0, 0, 2.4],
              [1.5, pierTop, -1.2, -4.6, 0.75],
              [1.5, pierTop, 1.2, 4.6, 0.75],
            ]
          : [[pierBase, pierTop, 0, 0, pierHalfLength]]) {
          if (topY <= bottom) {
            continue;
          }
          const corners = [
            [-halfSize, -pierHalfWidth],
            [halfSize, -pierHalfWidth],
            [halfSize, pierHalfWidth],
            [-halfSize, pierHalfWidth],
          ].map(([along, across]) =>
            [bottomShift, topShift].map((shift) => [
              x + dirX * (along + shift) - dirY * across - originX,
              y + dirY * (along + shift) + dirX * across - originY,
            ]),
          );
          for (let i = 0; i < 4; i++) {
            const [lowPoint, highPoint] = corners[i];
            const [nextLow, nextHigh] = corners[(i + 1) % 4];
            const dx = nextLow[0] - lowPoint[0];
            const dy = nextLow[1] - lowPoint[1];
            const faceWidth = vectorLength(dx, dy);
            const faceNormal = [dy / faceWidth, 0, dx / faceWidth];
            mesh.quad(
              mesh.v(lowPoint[0], bottom, -lowPoint[1], undersideMaterial, ...faceNormal, ...underColor, 0, bottom),
              mesh.v(nextLow[0], bottom, -nextLow[1], undersideMaterial, ...faceNormal, ...underColor, faceWidth, bottom),
              mesh.v(nextHigh[0], topY, -nextHigh[1], undersideMaterial, ...faceNormal, ...underColor, faceWidth, topY),
              mesh.v(highPoint[0], topY, -highPoint[1], undersideMaterial, ...faceNormal, ...underColor, 0, topY),
            );
          }
          if (isForkedPier && bottom == pierBase) {
            const capVertices = corners.map(([, topPoint]) =>
              mesh.v(topPoint[0], topY, -topPoint[1], undersideMaterial, 0, 1, 0, ...underColor, topPoint[0], topPoint[1]),
            );
            mesh.quad(...capVertices);
          }
        }
      }
    }
  }
}

/** проверка, является ли точка перекрёстком дорог */
export const makeJunctionTest = () => {
  const pointKey = (x, y) => Math.round(x * 4) * 200003 + Math.round(y * 4);
  const keys = new Float64Array(524288);
  const counts = new Uint8Array(524288);
  const slotOf = (key) => {
    let slot = ((Math.imul(key | 0, -1640531527) ^ (key / 65536)) >>> 13) & 524287;
    for (; counts[slot] && keys[slot] != key;) {
      slot = (slot + 1) & 524287;
    }
    return slot;
  };
  for (const road of workerCityState.workerCity.R) {
    if (road.c == 6) {
      continue;
    }
    const nodeCount = road.p.length / 2;
    for (let i = 0; i < nodeCount; i++) {
      const key = pointKey(road.p[i * 2], road.p[i * 2 + 1]);
      const slot = slotOf(key);
      keys[slot] = key;
      counts[slot] = Math.min(9, counts[slot] + (i == 0 || i == nodeCount - 1 ? 1 : 2));
    }
  }
  let junctionCount = 0;
  for (let i = 0; i < 524288; i++) {
    if (counts[i] > 2) {
      junctionCount++;
    }
  }
  const junctions = new Float64Array(junctionCount);
  junctionCount = 0;
  for (let i = 0; i < 524288; i++) {
    if (counts[i] > 2) {
      junctions[junctionCount++] = keys[i];
    }
  }
  junctions.sort();
  releaseBuffer(keys.buffer);
  releaseBuffer(counts.buffer);
  return (x, y) => {
    const key = pointKey(x, y);
    let low = 0;
    let high = junctions.length;
    for (; low < high;) {
      const mid = (low + high) >> 1;
      if (junctions[mid] < key) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    return junctions[low] === key;
  };
};
