import { vectorLength } from '../../shared/math/vector-length.js';

/** ходьба и прыжки по крышам: сетка поверхности, выбор места */
export function createRoofWalker({
  bad: isBlocked,
  tiles,
  tileOf: tileKeyAt,
  TILE: tileSize,
  pl: player,
  keys: getKeys,
  ground,
  rdOf: roadMeshOf,
}) {
  const cellsPerRow = ((tileSize + 60) / 5) | 0;
  function buildSurfaceGrid(tile) {
    const surface = roadMeshOf(tile);
    const triangleGrid = (tile.rg = new Map());
    const positions = surface.p;
    const normals = surface.n;
    const indices = surface.i;
    for (let triangle = 0; triangle < indices.length; triangle += 3) {
      const ia = indices[triangle] * 4;
      const ib = indices[triangle + 1] * 4;
      const ic = indices[triangle + 2] * 4;
      if ((normals[ia + 1] < 32 && normals[ia + 1] > -32) || positions[ia + 3] == 10) {
        continue;
      }
      const xs = [positions[ia] / 20, positions[ib] / 20, positions[ic] / 20];
      const zs = [positions[ia + 2] / 20, positions[ib + 2] / 20, positions[ic + 2] / 20];
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = -Math.max(...zs);
      const maxY = -Math.min(...zs);
      for (let row = Math.floor((minY + 30) / 5); row <= Math.floor((maxY + 30) / 5); row++) {
        for (let column = Math.floor((minX + 30) / 5); column <= Math.floor((maxX + 30) / 5); column++) {
          const cell = row * cellsPerRow + column;
          let bucket = triangleGrid.get(cell);
          if (!bucket) {
            triangleGrid.set(cell, (bucket = []));
          }
          bucket.push(triangle);
        }
      }
    }
    const solidGrid = (tile.rs = new Map());
    for (const solid of tile.solid || []) {
      const solidCell = Math.floor((-solid[1] + 30) / 5) * cellsPerRow + Math.floor((solid[0] + 30) / 5);
      for (const neighbor of [0, 1, -1, cellsPerRow, -cellsPerRow, cellsPerRow + 1, cellsPerRow - 1, 1 - cellsPerRow, -1 - cellsPerRow]) {
        let solidBucket = solidGrid.get(solidCell + neighbor);
        if (!solidBucket) {
          solidGrid.set(solidCell + neighbor, (solidBucket = []));
        }
        solidBucket.push(solid);
      }
    }
    surface.n = null;
    return triangleGrid;
  }
  const forTilesAround = (x, y, visit) => {
    const homeKey = tileKeyAt(x, y);
    visit(homeKey);
    for (const [stepX, stepY] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nearKey = tileKeyAt(x + stepX * 30, y + stepY * 30);
      if (nearKey != homeKey) {
        visit(nearKey);
      }
    }
  };
  function surfaceHeight(x, y, withSolids) {
    let best = -1;
    forTilesAround(x, y, (tileKey) => {
      const foundTile = tiles.get(tileKey);
      if (!foundTile || !roadMeshOf(foundTile)) {
        return;
      }
      const grid = foundTile.rg || buildSurfaceGrid(foundTile);
      const localX = x - foundTile.ox;
      const localY = foundTile.oy - y;
      const cellKey = Math.floor((-localY + 30) / 5) * cellsPerRow + Math.floor((localX + 30) / 5);
      const meshPositions = foundTile.rd.p;
      const meshIndices = foundTile.rd.i;
      for (const triangleStart of grid.get(cellKey) || []) {
        const a = meshIndices[triangleStart] * 4;
        const b = meshIndices[triangleStart + 1] * 4;
        const c = meshIndices[triangleStart + 2] * 4;
        const ax = meshPositions[a] / 20;
        const az = meshPositions[a + 2] / 20;
        const abx = meshPositions[b] / 20 - ax;
        const abz = meshPositions[b + 2] / 20 - az;
        const acx = meshPositions[c] / 20 - ax;
        const acz = meshPositions[c + 2] / 20 - az;
        const det = abx * acz - abz * acx;
        if (Math.abs(det) < 0.000001) {
          continue;
        }
        const u = ((localX - ax) * acz - (localY - az) * acx) / det;
        const v = ((localY - az) * abx - (localX - ax) * abz) / det;
        if (u < -0.002 || v < -0.002 || u + v > 1.002) {
          continue;
        }
        const height =
          (meshPositions[a + 1] + (meshPositions[b + 1] - meshPositions[a + 1]) * u + (meshPositions[c + 1] - meshPositions[a + 1]) * v) /
          20;
        if (height > best) {
          best = height;
        }
      }
      if (withSolids) {
        for (const box of foundTile.rs.get(cellKey) || []) {
          const dx = localX - box[0];
          const dy = localY - box[1];
          const cos = Math.cos(box[2]);
          const sin = Math.sin(box[2]);
          if (Math.abs(dx * cos - dy * sin) < box[3] && Math.abs(dx * sin + dy * cos) < box[4] && box[5] > best) {
            best = box[5];
          }
        }
      }
    });
    return best;
  }
  const walker = {
    H: surfaceHeight,
    air: false,
    vy: 0,
  };
  function findRoofSpot(centerX, centerY, searchRadius = 60) {
    let bestSpot = null;
    let bestScore = -1000000000;
    for (let radius = 0; radius <= searchRadius; radius += 3) {
      const sampleCount = radius ? Math.ceil(radius * 2.1) : 1;
      for (let sample = 0; sample < sampleCount; sample++) {
        const angle = (sample / sampleCount) * 6.283;
        const spotX = centerX + Math.sin(angle) * radius;
        const spotY = centerY + Math.cos(angle) * radius;
        const spotHeight = surfaceHeight(spotX, spotY, 1);
        if (spotHeight < 6 || spotHeight > 60 || spotHeight * 0.5 + 11.2 - radius * 0.16 <= bestScore || isBlocked(spotX, spotY)) {
          continue;
        }
        let flatCount = 0;
        for (let probe = 0; probe < 16; probe++) {
          const probeAngle = probe * 0.3927;
          const probeRadius = probe & 1 ? 2.5 : 6;
          const probeHeight = surfaceHeight(spotX + Math.sin(probeAngle) * probeRadius, spotY + Math.cos(probeAngle) * probeRadius, 1);
          if (probeHeight > 0 && Math.abs(probeHeight - spotHeight) < (probe & 1 ? 1.3 : 2.6)) {
            flatCount++;
          }
        }
        if (flatCount < 9) {
          continue;
        }
        const score = spotHeight * 0.5 + flatCount * 0.7 - radius * 0.16;
        if (score > bestScore) {
          bestScore = score;
          bestSpot = [spotX, spotY, spotHeight];
        }
      }
    }
    return bestSpot;
  }
  function bestViewYaw(x, y, eyeBase) {
    let bestYaw = 0;
    let bestOpenness = -1;
    for (let direction = 0; direction < 24; direction++) {
      const yaw = direction * 0.2618;
      let openness = 0;
      for (const distance of [3, 6, 9, 14, 20, 28, 38, 50, 70]) {
        const height = surfaceHeight(x + Math.sin(yaw) * distance, y + Math.cos(yaw) * distance);
        if (height > eyeBase + 1.2) {
          break;
        }
        openness += height > eyeBase - 3 && distance < 15 ? 1.5 : 1;
      }
      if (openness > bestOpenness) {
        bestOpenness = openness;
        bestYaw = yaw;
      }
    }
    return bestYaw;
  }
  function placeOnRoof(spot) {
    player.x = spot[0];
    player.y = spot[1];
    player.g = spot[2];
    player.y3 = player.ry = spot[2] + 1.72;
    player.vy = 0;
    walker.air = walker.j = false;
    player.yaw = bestViewYaw(...spot);
    player.pitch = -0.05;
  }
  function moveOnRoof(dt, forward, strafe, isRunning) {
    const cosYaw = Math.cos(player.yaw);
    const sinYaw = Math.sin(player.yaw);
    const inputLength = Math.max(1, vectorLength(forward, strafe));
    const stepLength = ((isRunning ? 7.5 : 3) / inputLength) * dt;
    const moveX = (sinYaw * forward + cosYaw * strafe) * stepLength;
    const moveY = (cosYaw * forward - sinYaw * strafe) * stepLength;
    const substeps = Math.ceil(vectorLength(moveX, moveY) / 0.12) || 1;
    let feetHeight = player.y3 - 1.72;
    walker.edge = false;
    const canStand = (x, y) => {
      const surface = surfaceHeight(x, y, 1);
      if (surface < 0) {
        if (walker.air && walker.j) {
          return true;
        }
        walker.edge = true;
        return false;
      }
      if (surface > feetHeight + (walker.air ? 1.15 : 0.62)) {
        return false;
      }
      if (!walker.air && surface < feetHeight - 3.3) {
        walker.edge = true;
        return false;
      }
      return true;
    };
    let walked = 0;
    for (let substep = 0; substep < substeps; substep++) {
      const nextX = player.x + moveX / substeps;
      const nextY = player.y + moveY / substeps;
      if (canStand(nextX, nextY)) {
        player.x = nextX;
        player.y = nextY;
        walked += stepLength / substeps;
      } else if (canStand(nextX, player.y)) {
        player.x = nextX;
      } else if (canStand(player.x, nextY)) {
        player.y = nextY;
      } else {
        break;
      }
      if (!walker.air) {
        const underfoot = surfaceHeight(player.x, player.y, 1);
        if (underfoot > feetHeight - 0.7 && underfoot >= 0) {
          feetHeight = underfoot;
        }
      }
    }
    if (getKeys().Space && !walker.air) {
      player.vy = 7.4;
      walker.air = walker.j = true;
      player.y3 += 0.02;
    }
    const landing = surfaceHeight(player.x, player.y, 1);
    if (walker.air || landing < player.y3 - 1.72 - 0.7) {
      walker.air = true;
      player.vy -= 18 * dt;
      player.y3 += player.vy * dt;
      if (landing >= 0 && player.y3 - 1.72 <= landing && (player.vy <= 0 || player.y3 - 1.72 < landing - 0.4)) {
        walker.hit = Math.max(0, -player.vy);
        player.y3 = landing + 1.72;
        player.vy = 0;
        walker.air = walker.j = false;
      }
    } else {
      player.y3 = feetHeight + 1.72;
      player.vy = 0;
    }
    player.g = landing >= 0 ? landing : player.g;
    const walkSpeed = walked / dt || 0;
    player.bob += walker.air ? 0 : walkSpeed * dt * 1.75;
    const eyeHeight =
      walker.sm === undefined || Math.abs(walker.sm - player.y3) > 2
        ? player.y3
        : walker.sm + (player.y3 - walker.sm) * Math.min(1, dt * (walker.air ? 60 : 14));
    walker.sm = eyeHeight;
    player.ry = eyeHeight + (walker.air ? 0 : Math.abs(Math.sin(player.bob)) * 0.04 * Math.min(1, walkSpeed / 3));
    return landing < 0 && player.y3 - 1.72 < Math.max(3, player.g - 6);
  }
  return Object.assign(walker, {
    pick: findRoofSpot,
    put: placeOnRoof,
    move: moveOnRoof,
  });
}
