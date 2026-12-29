import { vectorLength } from '../../shared/math/vector-length.js';
import { clamp } from '../../shared/math/scalar.js';

const pigeonCounts = [10, 14];

const gullCounts = [4, 6];

/** сетка тушки голубя или чайки с лапками */
const buildBirdBody = (builder, isGull) => {
  const bodyColor = isGull ? [0.8, 0.8, 0.79, 0] : [0.2, 0.22, 0.25, 0];
  const tailColor = isGull ? [0.36, 0.38, 0.42, 0] : [0.1, 0.11, 0.13, 0];
  const size = isGull ? 1.35 : 1;
  const rings = [
    [-0.15, 0.02, 0.012, 0],
    [-0.09, 0.034, 0.03, 0.004],
    [-0.02, 0.05, 0.048, 0],
    [0.05, 0.046, 0.046, 0.012],
    [0.095, 0.03, 0.034, 0.045],
    [0.12, 0.026, 0.03, 0.07],
    [0.148, 0.018, 0.02, 0.074],
  ].map(([z, radiusX, radiusY, lift]) =>
    [...Array(7)].map((unused, i) => {
      const angle = (i / 7) * 2 * Math.PI;
      return [Math.cos(angle) * radiusX * size, (lift + Math.sin(angle) * radiusY) * size, z * size];
    }),
  );
  builder.loft(rings.slice(0, 4), bodyColor);
  builder.loft(rings.slice(3), isGull ? bodyColor : [0.06, 0.12, 0.1, 0.1]);
  const beakColor = isGull ? [0.85, 0.5, 0.05, 0] : [0.09, 0.08, 0.08, 0];
  builder.box(0, 0.07 * size, 0.165 * size, 0.012 * size, 0.01 * size, 0.035 * size, beakColor);
  const tailQuad = [
    [-0.022, 0, -0.13],
    [0.022, 0, -0.13],
    [0.04, 0, -0.23],
    [-0.04, 0, -0.23],
  ].map((point) =>
    builder.addVertex(
      point.map((coord) => coord * size),
      [0, 1, 0],
      isGull ? bodyColor : tailColor,
    ),
  );
  builder.indices.push(tailQuad[0], tailQuad[1], tailQuad[2], tailQuad[0], tailQuad[2], tailQuad[3]);
  for (const side of [-1, 1]) {
    builder.box(side * 0.018 * size, -0.085 * size, 0, 0.006, 0.05 * size, 0.006, [0.55, 0.12, 0.09, 0]);
  }
};

/** сетка одного крыла птицы */
const buildBirdWing = (builder, side, isGull) => {
  const wingColor = isGull ? [0.4, 0.42, 0.46, 0] : [0.3, 0.32, 0.35, 0];
  const tipColor = isGull ? [0.04, 0.04, 0.045, 0] : [0.07, 0.075, 0.085, 0];
  const size = isGull ? 1.6 : 1;
  const addQuad = (points, color) => points.map(([x, z, y]) => builder.addVertex([side * x * size, y, z * size], [0, 1, 0], color));
  const innerQuad = addQuad(
    [
      [0, 0.055, 0],
      [0, -0.075, 0],
      [0.15, -0.085, 0.01],
      [0.15, 0.075, 0.01],
    ],
    wingColor,
  );
  const outerQuad = addQuad(
    [
      [0.15, 0.075, 0.01],
      [0.15, -0.085, 0.01],
      [0.31, -0.075, 0],
      [0.27, 0.02, 0],
    ],
    tipColor,
  );
  for (const quad of [innerQuad, outerQuad]) {
    builder.indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
  }
};

const findMovingCarNear = (cars, x, y) => {
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    const dx = x - car.x;
    const dy = y - car.y;
    if (car.speed > 2 && dx * dx + dy * dy < 30) {
      return car;
    }
  }
  return null;
};

export const buildBirdProtos = (makeProto, isLite) => {
  const protos = [];
  const setIndex = isLite ? 0 : 1;
  for (let i = 0; i < pigeonCounts[setIndex] + gullCounts[setIndex]; i++) {
    const isGull = i >= pigeonCounts[setIndex];
    protos.push(
      makeProto((builder) => buildBirdBody(builder, isGull)),
      makeProto((builder) => buildBirdWing(builder, -1, isGull)),
      makeProto((builder) => buildBirdWing(builder, 1, isGull)),
    );
  }
  return protos;
};

/** стаи голубей и чаек: посадка, испуг, полёт, крылья */
export function createBirdFlocks({
  player,
  city,
  tileSize,
  tileOf,
  tiles,
  cars,
  still: unusedStill,
  getConditions,
  waterLevel: getWaterLevel,
  qualityLevel: getQuality,
  ground: groundAt,
  water: isWater,
  onRoad: isOnRoad,
  isInsideBuilding: isInBuilding,
  citySound: sound,
  particles: unusedFx,
  bone: setBone,
  hide: hideBone,
  bods: bodies,
  at: firstSlots,
  mode: getMode,
  pan: panAt,
}) {
  const birds = [];
  for (const setIndex of [0, 1]) {
    for (let i = 0; i < pigeonCounts[setIndex] + gullCounts[setIndex]; i++) {
      birds.push({
        firstBone: firstSlots[setIndex] + i * 3,
        lite: !setIndex,
        g: i >= pigeonCounts[setIndex],
        isFlying: 0,
        x: -0,
        y: -0,
        z: -0,
        vx: -0,
        vy: -0,
        vz: -0,
        a: -0,
        flightTime: -0,
        takeoffDelay: -0,
        flapPhase: Math.random() * 6,
        wingOpen: -0,
        roll: -0,
        pitch: -0,
        targetX: -0,
        targetY: -0,
        targetZ: -0,
        targetHeading: -0,
        seed: Math.random(),
        on: false,
        go: 0,
        awayX: -0,
        awayZ: -0,
        carCheckTimer: -0,
        wallCheckTimer: -0,
        flapStrength: undefined,
      });
    }
  }
  const flocks = [false, true].map((isGull) => ({
    g: isGull,
    x: -0,
    y: -0,
    on: false,
    spawnTimer: -0,
    ledge: null,
    perch: 0,
    ledgeOffset: -0,
    nextSoundAt: -0,
    fly: -0,
    orbitX: -0,
    orbitY: -0,
    dir: 1,
    hasDestination: 0,
    rest: -0,
  }));
  let clock = 0;
  const findLedge = (x, y, maxDistance) => {
    const buildings = city.buildings;
    let bestLedge = null;
    let bestScore = 1000000000;
    for (let j = -1; j < 2; j++) {
      for (let i = -1; i < 2; i++) {
        const sampleX = x + i * 45;
        const sampleY = y + j * 45;
        const tileKey = tileOf(sampleX, sampleY);
        if ((i || j) && tileKey == tileOf(x, y)) {
          continue;
        }
        const firstBuilding = buildings.firstInTile[tileKey];
        if (firstBuilding >= 0) {
          for (let b = firstBuilding; b < firstBuilding + buildings.countInTile[tileKey]; b++) {
            const height = buildings.heightQuarters[b] / 4;
            if (buildings.baseHeightQuarters[b] > 1 || height < 5 || height > 27 || buildings.flags[b] & 1) {
              continue;
            }
            const ringStart = buildings.ring[buildings.firstRing[b]];
            const ringEnd = buildings.ring[buildings.firstRing[b] + 1];
            if (!(Math.abs(buildings.pointX[ringStart] - x) > 90 || Math.abs(buildings.pointY[ringStart] - y) > 90)) {
              for (let k = ringStart; k < ringEnd; k++) {
                const nextK = k + 1 < ringEnd ? k + 1 : ringStart;
                const dx = buildings.pointX[nextK] - buildings.pointX[k];
                const dy = buildings.pointY[nextK] - buildings.pointY[k];
                const edgeLength = Math.sqrt(dx * dx + dy * dy);
                if (edgeLength < 11) {
                  continue;
                }
                const midX = buildings.pointX[k] + dx / 2;
                const midY = buildings.pointY[k] + dy / 2;
                const distance = Math.sqrt((midX - x) ** 2 + (midY - y) ** 2);
                const normalX = dy / edgeLength;
                const normalY = -dx / edgeLength;
                if (distance > maxDistance || (player.x - midX) * normalX + (player.y - midY) * normalY < 3) {
                  continue;
                }
                const score = distance + Math.random() * 25;
                if (score < bestScore && !isInBuilding(midX + normalX * 1.2, midY + normalY * 1.2)) {
                  bestScore = score;
                  bestLedge = [
                    buildings.pointX[k] + (dx / edgeLength) * 0.8,
                    buildings.pointY[k] + (dy / edgeLength) * 0.8,
                    dx / edgeLength,
                    dy / edgeLength,
                    edgeLength - 1.6,
                    height + 0.12,
                    normalX,
                    normalY,
                  ];
                }
              }
            }
          }
        }
      }
    }
    return bestLedge;
  };
  const isOpenGround = (x, y) => groundAt(x, y, 1) !== null && !isWater(x, y) && !isOnRoad(x, y) && !isInBuilding(x, y);
  const rotation = new Float64Array(9);
  const placeFlock = (flock, minDistance, maxDistance) => {
    for (let attempt = 0; attempt < 14; attempt++) {
      const heading = player.yaw + (Math.random() - 0.5) * (attempt < 8 ? 1.7 : 6);
      const distance = minDistance + Math.random() * (maxDistance - minDistance);
      const x = player.x + Math.sin(heading) * distance;
      const y = player.y + Math.cos(heading) * distance;
      if (flock.g) {
        const tile = tiles.get(tileOf(x, y));
        const parapets = tile && tile.parapets;
        if (!parapets || !parapets.length) {
          return false;
        }
        let bestSegment = -1;
        let bestDistanceSq = 4900;
        for (let i = 0; i < parapets.length; i += 8) {
          const dx = parapets[i + 2] - parapets[i];
          const dy = parapets[i + 3] - parapets[i + 1];
          const manhattan = Math.abs(dx) + Math.abs(dy);
          const t = clamp(((x - parapets[i]) * dx + (y - parapets[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
          const distanceSq = (parapets[i] + dx * t - x) ** 2 + (parapets[i + 1] + dy * t - y) ** 2;
          if (distanceSq < bestDistanceSq && manhattan > 6) {
            bestDistanceSq = distanceSq;
            bestSegment = i;
          }
        }
        if (bestSegment < 0) {
          return false;
        }
        const dx = parapets[bestSegment + 2] - parapets[bestSegment];
        const dy = parapets[bestSegment + 3] - parapets[bestSegment + 1];
        const segmentLength = Math.sqrt(dx * dx + dy * dy);
        const along = clamp(
          ((player.x - parapets[bestSegment]) * dx + (player.y - parapets[bestSegment + 1]) * dy) / segmentLength +
            (Math.random() < 0.5 ? 14 : -14),
          4,
          Math.max(4, segmentLength - 4),
        );
        const halfSpread = Math.min(segmentLength, 8) / 2;
        flock.x = parapets[bestSegment] + (dx / segmentLength) * along;
        flock.y = parapets[bestSegment + 1] + (dy / segmentLength) * along;
        flock.ledgeOffset = clamp(along - halfSpread, 0, segmentLength - 2 * halfSpread);
        flock.ledge = [
          parapets[bestSegment] - (parapets[bestSegment + 6] * parapets[bestSegment + 4]) / 2,
          parapets[bestSegment + 1] - (parapets[bestSegment + 7] * parapets[bestSegment + 4]) / 2,
          dx / segmentLength,
          dy / segmentLength,
          segmentLength,
          parapets[bestSegment + 5] + 0.02,
          parapets[bestSegment + 6],
          parapets[bestSegment + 7],
        ];
        return true;
      }
      const clearance = attempt < 10 ? 5 : 2.2;
      if (
        isOpenGround(x, y) &&
        isOpenGround(x + clearance, y) &&
        isOpenGround(x - clearance, y) &&
        isOpenGround(x, y + clearance) &&
        isOpenGround(x, y - clearance)
      ) {
        flock.x = x;
        flock.y = y;
        return true;
      }
    }
    return false;
  };
  const settleBird = (bird, flock, index, count) => {
    bird.on = true;
    bird.isFlying = 0;
    bird.vx = bird.vy = bird.vz = 0;
    bird.roll = 0;
    bird.pitch = 0;
    bird.wingOpen = 0;
    if (flock.g || flock.perch) {
      const ledge = flock.ledge;
      const along =
        ((index + 0.5 + (bird.seed - 0.5) * 0.6) / count) * Math.min(ledge[4], flock.g ? 8 : count * 0.75) +
        (flock.g ? flock.ledgeOffset : Math.max(0, ledge[4] - count * 0.75) * 0.4);
      bird.x = ledge[0] + ledge[2] * along;
      bird.z = ledge[1] + ledge[3] * along;
      bird.y = ledge[5];
      bird.a = Math.atan2(ledge[6], ledge[7]) + (bird.seed - 0.5);
    } else {
      const angle = (bird.seed * 37) % 6.283;
      const radius = 0.4 + Math.sqrt(bird.seed) * 2.6;
      bird.x = flock.x + Math.sin(angle) * radius;
      bird.z = flock.y + Math.cos(angle) * radius;
      bird.y = groundAt(bird.x, bird.z, 1) ?? 0.15;
      bird.a = (bird.seed * 91) % 6.283;
    }
  };
  const startleBird = (bird, unusedFlock, awayX, awayZ, delay) => {
    if (!bird.isFlying) {
      bird.isFlying = 1;
      bird.takeoffDelay = delay;
      bird.flightTime = 0;
      bird.awayX = awayX;
      bird.awayZ = awayZ;
    }
  };
  return {
    birds,
    flocks,
    step(dt) {
      clock += dt;
      const isRich = getQuality() > 0;
      const isDay = getConditions().night < 0.7;
      const isActive = player.eyeHeight < 40 && getMode() != 'sub';
      for (const flock of flocks) {
        flock.spawnTimer -= dt;
        const distance = vectorLength(flock.x - player.x, flock.y - player.y);
        if (flock.on && (distance > 95 || (flock.g && getConditions().win > 0.5) || !isActive)) {
          flock.on = false;
          for (const bird of birds) {
            if (bird.g == flock.g) {
              bird.on = false;
              hideBone(bird.firstBone);
              hideBone(bird.firstBone + 1);
              hideBone(bird.firstBone + 2);
            }
          }
        }
        if (!flock.on) {
          if (
            flock.spawnTimer < 0 &&
            isActive &&
            isDay &&
            getWaterLevel() < -1 &&
            !(flock.g && getConditions().win > 0.5) &&
            ((flock.spawnTimer = 1.2), (flock.perch = 0), placeFlock(flock, 16, 44))
          ) {
            flock.on = true;
            let index = 0;
            const count = flock.g ? (isRich ? 10 : 4) : isRich ? 24 : 10;
            for (const bird of birds) {
              if (bird.g == flock.g && (isRich || bird.lite)) {
                settleBird(bird, flock, index++, count);
              }
            }
            flock.spawnTimer = 6;
          }
          if (!flock.on) {
            continue;
          }
        }
        let flyingCount = 0;
        let totalCount = 0;
        const playerSpeed = Math.sqrt((player.velocityX || 0) ** 2 + (player.velocityY || 0) ** 2);
        for (const bird of birds) {
          if (!(bird.g != flock.g || !bird.on)) {
            totalCount++;
            if (bird.isFlying) {
              flyingCount++;
            }
          }
        }
        const scareRadius = 1.7 + playerSpeed * 0.62 + (flock.g ? 1.2 : 0);
        for (const bird of birds) {
          if (bird.g != flock.g || !bird.on || bird.isFlying) {
            continue;
          }
          let isScared = 0;
          let awayX = 0;
          let awayZ = 0;
          const dx = bird.x - player.x;
          const dz = bird.z - player.y;
          if (Math.abs(bird.y - player.eyeHeight + 1.7) < 4 && dx * dx + dz * dz < scareRadius * scareRadius) {
            isScared = 1;
            awayX = dx;
            awayZ = dz;
          } else {
            for (const body of bodies) {
              if (body.on && body.up && body.vx * body.vx + body.vz * body.vz + body.vy * body.vy > 5) {
                const dx = bird.x - body.x;
                const dz = bird.z + body.z;
                if (dx * dx + dz * dz < 7 && Math.abs(body.y - bird.y) < 3) {
                  isScared = 1;
                  awayX = dx;
                  awayZ = dz;
                  break;
                }
              }
            }
          }
          if (!isScared && (bird.carCheckTimer = (bird.carCheckTimer || 0) - dt) < 0) {
            bird.carCheckTimer = 0.2;
            const car = findMovingCarNear(cars, bird.x, bird.z);
            if (car) {
              isScared = 1;
              awayX = bird.x - car.x;
              awayZ = bird.z - car.y;
            }
          }
          if (isScared) {
            let startledCount = 0;
            for (const other of birds) {
              if (other.g == flock.g && other.on && !other.isFlying) {
                const dx = other.x - bird.x;
                const dz = other.z - bird.z;
                const distance = Math.sqrt(dx * dx + dz * dz);
                if (distance < 4.5 || flyingCount > totalCount * 0.4) {
                  startleBird(other, flock, awayX, awayZ, distance * 0.07 + other.seed * 0.12);
                  startledCount++;
                }
              }
            }
            if (startledCount > 2 && !(flock.nextSoundAt > clock)) {
              flock.nextSoundAt = clock + 1.2;
              if (sound.hit) {
                sound.hit('wing', Math.min(1, startledCount / 9) / (1 + (dx * dx + dz * dz) / 160), panAt(bird.x, bird.z));
              }
            }
            flock.fly = 5 + Math.random() * 4;
            flock.orbitX = flock.x;
            flock.orbitY = flock.y;
            flock.dir = Math.random() < 0.5 ? -1 : 1;
            flock.hasDestination = 0;
          }
        }
        if (flyingCount && (flock.fly -= dt) < 0 && !flock.hasDestination) {
          flock.hasDestination = 1;
          if (flock.g) {
            placeFlock(flock, 18, 60);
          } else {
            const ledge = (flock.perch ? 0 : Math.random() < 0.65) && findLedge(flock.x, flock.y, 60);
            if (ledge) {
              flock.ledge = ledge;
              flock.perch = 1;
            } else {
              const oldX = flock.x;
              const oldY = flock.y;
              flock.perch = 0;
              if (!placeFlock(flock, 14, 40)) {
                flock.x = oldX;
                flock.y = oldY;
              }
            }
          }
          let index = 0;
          const count = flock.g ? (isRich ? 10 : 4) : isRich ? 24 : 10;
          for (const bird of birds) {
            if (bird.g == flock.g && bird.on) {
              const x = bird.x;
              const z = bird.z;
              const y = bird.y;
              const vx = bird.vx;
              const vy = bird.vy;
              const vz = bird.vz;
              const state = bird.isFlying;
              settleBird(bird, flock, index++, count);
              bird.targetX = bird.x;
              bird.targetZ = bird.z;
              bird.targetY = bird.y;
              bird.targetHeading = bird.a;
              bird.x = x;
              bird.z = z;
              bird.y = y;
              bird.vx = vx;
              bird.vy = vy;
              bird.vz = vz;
              bird.isFlying = state || 1;
              bird.go = 1;
              bird.takeoffDelay = 0;
              bird.flightTime = Math.max(bird.flightTime, 1);
            }
          }
          flock.rest = 9 + Math.random() * 10;
        }
        if (!flyingCount && flock.perch && (flock.rest -= dt) < 0 && isDay) {
          flock.fly = 0.8;
          flock.hasDestination = 0;
          flock.orbitX = flock.x;
          flock.orbitY = flock.y;
          flock.dir = 1;
          for (const bird of birds) {
            if (bird.g == flock.g && bird.on) {
              startleBird(bird, flock, player.x - bird.x, player.y - bird.z, bird.seed * 0.9);
            }
          }
        }
        for (const bird of birds) {
          if (bird.g == flock.g && bird.on) {
            updateBird(bird, flock, dt);
          }
        }
      }
    },
  };
  function updateBird(bird, flock, dt) {
    const size = bird.g ? 1.35 : 1;
    if (bird.isFlying == 0) {
      bird.wingOpen = Math.max(0, bird.wingOpen - dt * 5);
      bird.roll = 0;
      const pace = Math.sin(clock * 0.45 + bird.seed * 40);
      if (!flock.g && !flock.perch) {
        if (pace > 0.25) {
          bird.a += Math.sin(clock * 0.9 + bird.seed * 70) * dt * 1.5;
          const nextX = bird.x + Math.sin(bird.a) * 0.32 * dt;
          const nextZ = bird.z + Math.cos(bird.a) * 0.32 * dt;
          if ((nextX - flock.x) ** 2 + (nextZ - flock.y) ** 2 < 12) {
            bird.x = nextX;
            bird.z = nextZ;
          } else {
            bird.a += dt * 3;
          }
          bird.pitch = 0.12 + 0.1 * Math.sin(clock * 9 + bird.seed * 9);
        } else {
          bird.pitch = -0.75 * Math.max(0, Math.sin(clock * 5.2 + bird.seed * 60)) ** 2;
        }
      } else {
        bird.pitch = 0.1;
      }
    } else {
      if ((bird.takeoffDelay -= dt) > 0) {
        bird.pitch = 0.35;
        return poseBird(bird, size, 1);
      }
      bird.flightTime += dt;
      let ax;
      let ay;
      let az;
      if (bird.flightTime < 0.7) {
        const awayLength = Math.sqrt(bird.awayX * bird.awayX + bird.awayZ * bird.awayZ) || 1;
        const jitter = (bird.seed - 0.5) * 1.5;
        const dirX = bird.awayX / awayLength + (bird.awayZ / awayLength) * jitter;
        const dirZ = bird.awayZ / awayLength - (bird.awayX / awayLength) * jitter;
        ax = dirX * 15;
        az = dirZ * 15;
        ay = bird.g ? 11 : 13;
      } else if (bird.go) {
        const dx = bird.targetX - bird.x;
        const dz = bird.targetZ - bird.z;
        const dy = bird.targetY + 0.02 - bird.y;
        const distance = Math.sqrt(dx * dx + dz * dz);
        const speed = Math.min(9, 0.5 + distance * 1.15);
        const climb = dy + Math.min(5, Math.max(0, distance - 1.2) * 0.35);
        ax = ((dx / (distance + 0.01)) * speed - bird.vx) * 3.4;
        az = ((dz / (distance + 0.01)) * speed - bird.vz) * 3.4;
        ay = clamp((climb * 2 - bird.vy) * 3.6, -16, 14);
        if ((distance < 0.12 && Math.abs(dy) < 0.12) || (distance < 0.4 && bird.flightTime > 25)) {
          bird.isFlying = 0;
          bird.go = 0;
          bird.x = bird.targetX;
          bird.y = bird.targetY;
          bird.z = bird.targetZ;
          bird.a = bird.targetHeading;
          bird.vx = bird.vy = bird.vz = 0;
          bird.wingOpen = 1;
          return poseBird(bird, size, 0);
        }
      } else {
        const rx = bird.x - flock.orbitX;
        const rz = bird.z - flock.orbitY;
        const radius = Math.sqrt(rx * rx + rz * rz) || 1;
        const orbitRadius = 11 + bird.seed * 7;
        const wantVx = (-rz / radius) * flock.dir * 9.5 - (rx / radius) * (radius - orbitRadius) * 0.9;
        const wantVz = (rx / radius) * flock.dir * 9.5 - (rz / radius) * (radius - orbitRadius) * 0.9;
        const wantY = 9 + bird.seed * 4 + Math.sin(clock * 0.9 + bird.seed * 9) * 1.5;
        ax = (wantVx - bird.vx) * 2.2;
        az = (wantVz - bird.vz) * 2.2;
        ay = clamp((wantY - bird.y) * 1.6 - bird.vy * 1.8, -7, 9);
      }
      bird.vx += ax * dt;
      bird.vy += ay * dt;
      bird.vz += az * dt;
      if (Math.sqrt(bird.vx * bird.vx + bird.vz * bird.vz) > 0.6) {
        let turn = Math.atan2(bird.vx, bird.vz) - bird.a;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        bird.a += turn * Math.min(1, dt * 7);
        bird.roll += (clamp(-turn * 1.5, -0.9, 0.9) - bird.roll) * Math.min(1, dt * 5);
      }
      if (!bird.go && bird.flightTime > 0.4 && bird.y < 18 && (bird.wallCheckTimer = (bird.wallCheckTimer || 0) - dt) < 0) {
        bird.wallCheckTimer = 0.25;
        if (isInBuilding(bird.x + bird.vx * 0.7, bird.z + bird.vz * 0.7)) {
          flock.dir *= -1;
          bird.vx *= -0.2;
          bird.vz *= -0.2;
          bird.vy += 2;
        }
      }
      bird.x += bird.vx * dt;
      bird.y += bird.vy * dt;
      bird.z += bird.vz * dt;
      const isLanding = bird.go && (bird.targetX - bird.x) ** 2 + (bird.targetZ - bird.z) ** 2 < 9;
      bird.pitch += ((isLanding ? 0.75 : clamp(bird.vy * 0.09, -0.4, 0.6)) - bird.pitch) * Math.min(1, dt * 6);
      bird.wingOpen = Math.min(1, bird.wingOpen + dt * 8);
      const flapStrength =
        bird.flightTime < 1.2 || isLanding ? 1 : bird.vy > 0.4 ? 0.8 : 0.28 + 0.4 * Math.max(0, Math.sin(clock * 0.8 + bird.seed * 20));
      bird.flapStrength = (bird.flapStrength ?? 1) + (flapStrength - (bird.flapStrength ?? 1)) * Math.min(1, dt * 5);
      bird.flapPhase += dt * (bird.g ? 17 : 30) * (0.55 + 0.45 * bird.flapStrength);
    }
    poseBird(bird, size, bird.wingOpen);
  }
  function poseBird(bird, size, wingOpen) {
    const cosYaw = Math.cos(Math.PI - bird.a);
    const sinYaw = Math.sin(Math.PI - bird.a);
    const cosPitch = Math.cos(-bird.pitch);
    const sinPitch = Math.sin(-bird.pitch);
    const cosRoll = Math.cos(bird.roll);
    const sinRoll = Math.sin(bird.roll);
    const m00 = cosYaw * cosRoll + sinYaw * sinPitch * sinRoll;
    const m01 = -cosYaw * sinRoll + sinYaw * sinPitch * cosRoll;
    const m02 = sinYaw * cosPitch;
    const m10 = cosPitch * sinRoll;
    const m11 = cosPitch * cosRoll;
    const m12 = -sinPitch;
    const m20 = -sinYaw * cosRoll + cosYaw * sinPitch * sinRoll;
    const m21 = sinYaw * sinRoll + cosYaw * sinPitch * cosRoll;
    const m22 = cosYaw * cosPitch;
    const matrix = rotation;
    const x = bird.x;
    const y = bird.y + 0.085 * size * (bird.isFlying && wingOpen, 1);
    const z = -bird.z;
    matrix[0] = m00;
    matrix[1] = m01;
    matrix[2] = m02;
    matrix[3] = m10;
    matrix[4] = m11;
    matrix[5] = m12;
    matrix[6] = m20;
    matrix[7] = m21;
    matrix[8] = m22;
    setBone(bird.firstBone, matrix, x, y, z, 1);
    const flapAngle = wingOpen > 0.02 ? (Math.sin(bird.flapPhase) * 0.95 * (bird.flapStrength ?? 1) + 0.22) * wingOpen : 0;
    const fold = 1 - wingOpen;
    for (const side of [-1, 1]) {
      const cosFlap = Math.cos(flapAngle);
      const sinFlap = Math.sin(flapAngle) * side;
      const foldAngle = fold * 1.35 * side;
      const cosFold = Math.cos(foldAngle);
      const sinFold = Math.sin(foldAngle);
      const shrink = 1 - 0.42 * fold;
      const shoulderX = side * 0.028 * size;
      const shoulderY = 0.025 * size;
      const shoulderZ = 0.02 * size * (1 + fold);
      const w00 = cosFlap * cosFold * shrink;
      const w01 = -sinFlap;
      const w02 = cosFlap * sinFold * shrink;
      const w10 = sinFlap * cosFold * shrink;
      const w11 = cosFlap;
      const w12 = sinFlap * sinFold * shrink - fold * 0;
      const w20 = -sinFold * shrink;
      const w22 = cosFold * shrink;
      matrix[0] = m00 * w00 + m01 * w10 + m02 * w20;
      matrix[1] = m00 * w01 + m01 * w11;
      matrix[2] = m00 * w02 + m01 * w12 + m02 * w22;
      matrix[3] = m10 * w00 + m11 * w10 + m12 * w20;
      matrix[4] = m10 * w01 + m11 * w11;
      matrix[5] = m10 * w02 + m11 * w12 + m12 * w22;
      matrix[6] = m20 * w00 + m21 * w10 + m22 * w20;
      matrix[7] = m20 * w01 + m21 * w11;
      matrix[8] = m20 * w02 + m21 * w12 + m22 * w22;
      setBone(
        bird.firstBone + (side < 0 ? 1 : 2),
        matrix,
        x + m00 * shoulderX + m01 * shoulderY + m02 * shoulderZ,
        y + m10 * shoulderX + m11 * shoulderY + m12 * shoulderZ,
        z + m20 * shoulderX + m21 * shoulderY + m22 * shoulderZ,
        1,
      );
    }
  }
}
