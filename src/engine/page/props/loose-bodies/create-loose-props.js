import { iceCoverAt, waves } from '../../water/waves.js';
import { groupIndexByKind, looseGroups, mannequinParts } from './kit.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { looseBodyTypes } from './loose-body-types.js';
import { createPhysicsWorld } from '../../math/rigid-body/create-physics-world.js';
import { buildBirdProtos, createBirdFlocks } from '../../places/birds.js';
import { BufferAttribute, BufferGeometry, DataTexture, DynamicDrawUsage, FloatType, Matrix4, RGBAFormat, Sphere, Vector3 } from 'three';
import { personFragment, personVertex } from '../../people/shader.js';
import { createClothSim } from '../cloth.js';
import { clamp } from '../../../shared/math/scalar.js';

const { waveH: waveHeight, flowAt: flowAt } = waves;

const iceAmountAt = (x, y) => (iceCoverAt ? iceCoverAt(x, y) : 1);

const mannequinJoints = [
  [1, 0, 0, 1.05, 0, 0.45],
  [2, 1, 0, 1.56, 0, 0.55],
  [3, 1, 0.2, 1.46, 0, -0.9],
  [4, 3, 0.225, 1.18, 0.01, -0.75],
  [5, 1, -0.2, 1.46, 0, -0.9],
  [6, 5, -0.225, 1.18, 0.01, -0.75],
  [7, 0, 0.09, 0.89, 0, -0.25],
  [8, 7, 0.09, 0.465, 0, -0.55],
  [9, 0, -0.09, 0.89, 0, -0.25],
  [10, 9, -0.09, 0.465, 0, -0.55],
];

const SNOW_SPLAT_COUNT = 14;

const MELON_SPLAT_COUNT = 5;

/** свободные предметы: расстановка, физика, броски, кегли, ворота */
export function createLooseProps(context) {
  const {
    add: addMesh,
    proto: prepareProto,
    P: protos,
    pl: player,
    det: detailTiles,
    tiles,
    segs: getWallSegments,
    segsUp: requestSegments,
    water: isWater,
    ground: groundAt,
    deck: deckHeightAt,
    roadsNear,
    tileOf,
    TILE: unusedTileSize,
    cars,
    still: stillCars,
    men: walkers,
    TR: getTrams,
    SN: sound,
    cur: getConditions,
    mode: getMode,
    inB: isInBuilding,
    fx: particles,
    toast,
    X0: unusedX0,
    Y0: unusedY0,
    GX: unusedGridWidth,
  } = context;
  const groupPools = looseGroups.map((group) => []);
  const merged = {
    pos: [],
    nor: [],
    clr: [],
    bon: [],
    ix: [],
  };
  const bodies = [];
  const indexStart = [0];
  const indexEnd = [0];
  let nextSlot = 1;
  const appendSlot = (geometry, slot) => {
    const positions = geometry.attributes.position.array;
    const normals = geometry.attributes.normal.array;
    const colors = geometry.attributes.color.array;
    const baseVertex = merged.pos.length / 3;
    for (const component of positions) {
      merged.pos.push(component);
    }
    for (const component of normals) {
      merged.nor.push(component);
    }
    for (const component of colors) {
      merged.clr.push(component);
    }
    for (let i = 0; i < positions.length / 3; i++) {
      merged.bon.push(slot, slot, 0);
    }
    indexStart[slot] = merged.ix.length;
    for (const index of geometry.index.array) {
      merged.ix.push(index + baseVertex);
    }
    indexEnd[slot] = merged.ix.length;
  };
  const isWinter = () => getConditions().win > 0.5;
  const flowResult = [0, 0];
  const wallGrids = new Map();
  const WALL_CELL = 8;
  const buildWallGrid = function* (tileKey) {
    const segments = getWallSegments(tileKey);
    const grid = new Map();
    for (let i = 0; i < segments.length; i++) {
      if (!(i & 63)) {
        yield;
      }
      const segment = segments[i];
      const steps = Math.ceil(vectorLength(segment[2] - segment[0], segment[3] - segment[1]) / 6) || 1;
      let lastCell;
      for (let k = 0; k <= steps; k++) {
        const cellKey =
          Math.floor((segment[0] + ((segment[2] - segment[0]) * k) / steps) / WALL_CELL) * 8191 +
          Math.floor((segment[1] + ((segment[3] - segment[1]) * k) / steps) / WALL_CELL);
        if (cellKey === lastCell) {
          continue;
        }
        lastCell = cellKey;
        const bucket = grid.get(cellKey);
        if (bucket) {
          bucket.push(segment);
        } else {
          grid.set(cellKey, [segment]);
        }
      }
    }
    if (wallGrids.size > 14) {
      wallGrids.delete(wallGrids.keys().next().value);
    }
    wallGrids.set(tileKey, grid);
  };
  let gridJob = null;
  let gridJobTile = -1;
  let wantedTile = -1;
  const requestWallGrid = (tileKey) => {
    if (requestSegments(tileKey, 1)) {
      if (gridJob) {
        wantedTile = tileKey;
      } else {
        gridJob = buildWallGrid(tileKey);
        gridJobTile = tileKey;
      }
    }
    return false;
  };
  const pumpWallGrids = () => {
    const startTime = performance.now();
    if (!gridJob && wantedTile >= 0) {
      if (!wallGrids.has(wantedTile)) {
        gridJob = buildWallGrid(wantedTile);
        gridJobTile = wantedTile;
      }
      wantedTile = -1;
    }
    if (gridJob) {
      for (; performance.now() - startTime < 1.5;) {
        if (gridJob.next().done) {
          gridJob = null;
          break;
        }
      }
      return;
    }
    for (let i = 0; i < 9; i++) {
      const radius = i ? 85 : 0;
      const angle = (i * Math.PI) / 4;
      const tileKey = tileOf(player.x + Math.sin(angle) * radius, player.y + Math.cos(angle) * radius);
      if (!wallGrids.has(tileKey)) {
        if (requestSegments(tileKey, 1)) {
          gridJob = buildWallGrid(tileKey);
          gridJobTile = tileKey;
        }
        return;
      }
    }
  };
  const alarms = [];
  let alarmCount = 0;
  const findVehicleAt = (x, z) => {
    for (let i = 0; i < physics.kin.n; i++) {
      const vehicle = physics.kin[i];
      const dx = x - vehicle.x;
      const dz = z - vehicle.z;
      const lateral = dx * vehicle.s - dz * vehicle.c;
      const along = dx * vehicle.c + dz * vehicle.s;
      if (Math.abs(lateral) <= vehicle.hu + 0.4 && Math.abs(along) <= vehicle.hv + 0.4) {
        return vehicle;
      }
    }
    return null;
  };
  const disturbVehicle = (x, z, isThrown) => {
    const vehicle = findVehicleAt(x, z);
    if (vehicle) {
      const owner = vehicle.o;
      if (owner && (owner.rt || owner.lit)) {
        if (!isThrown || owner.hk > physics.t) {
          return;
        }
        owner.hk = physics.t + 3;
        if (owner.rt) {
          owner.mel = 1.7;
        }
        alarms.push({
          x: vehicle.x,
          z: vehicle.z,
          y: vehicle.y,
          s: vehicle.s,
          c: vehicle.c,
          t: 0.25,
          n: 0,
          o: owner,
          hu: vehicle.hu,
          hv: vehicle.hv,
          pd: owner.cv !== undefined || owner.lit || (owner.k > 4 && owner.k < 8),
        });
        return;
      }
      if (vehicle.big || vehicle.vx || vehicle.vz) {
        return;
      }
      for (const alarm of alarms) {
        if (Math.abs(alarm.x - vehicle.x) + Math.abs(alarm.z - vehicle.z) < 1) {
          return;
        }
      }
      if (alarms.length < 4) {
        alarms.push({
          x: vehicle.x,
          z: vehicle.z,
          y: vehicle.y,
          s: vehicle.s,
          c: vehicle.c,
          t: 0,
          n: 0,
        });
      }
      if (!alarmCount++) {
        toast('Сработала сигнализация');
      }
      return;
    }
  };
  const flashHorn = (alarm) => {
    const car = alarm.o;
    const sinYaw = (alarm.s = Math.sin(car.yaw));
    const cosYaw = (alarm.c = Math.cos(car.yaw));
    const speed = car.v || 0;
    const x = car.x;
    const z = -car.y;
    alarm.t = 0.17;
    if (++alarm.n > 8 || car.gone) {
      return 0;
    }
    const distanceSq = (x - player.x) ** 2 + (z + player.y) ** 2;
    if ((alarm.n == 1 || alarm.n == 4) && sound.hit) {
      sound.hit(alarm.pd ? 'quack' : 'horn', 0.9 / (1 + distanceSq / 160), context.pan(x, -z));
    }
    if (alarm.n % 3 != 0) {
      for (const side of [-1, 1]) {
        for (const size of [0.13, 0.34]) {
          particles.emit(
            1,
            x + sinYaw * (alarm.hu - 0.1) + cosYaw * side * alarm.hv * 0.72,
            (car.z || 0) + 0.72,
            z - cosYaw * (alarm.hu - 0.1) + sinYaw * side * alarm.hv * 0.72,
            sinYaw * speed,
            0,
            -cosYaw * speed,
            0,
            size,
            0.2,
            0,
            5,
            4.6,
            3.7,
            size > 0.2 ? 0.13 : 0.95,
          );
        }
      }
    }
    return 1;
  };
  const updateAlarms = (dt) => {
    for (let i = alarms.length - 1; i >= 0; i--) {
      const alarm = alarms[i];
      if ((alarm.t -= dt) > 0) {
        continue;
      }
      if (alarm.o) {
        if (!flashHorn(alarm)) {
          alarms.splice(i, 1);
        }
        continue;
      }
      alarm.t = 0.42;
      if (++alarm.n > 16) {
        alarms.splice(i, 1);
        continue;
      }
      const dx = alarm.x - player.x;
      const dz = alarm.z + player.y;
      const distanceSq = dx * dx + dz * dz;
      if (
        !(distanceSq > 6400) &&
        (sound.hit && sound.hit('alarm' + (alarm.n & 1), 0.8 / (1 + distanceSq / 120), context.pan(alarm.x, -alarm.z)), alarm.n & 1)
      ) {
        for (let i = 0; i < 4; i++) {
          const along = i & 1 ? 1.93 : -1.9;
          const lateral = i & 2 ? 0.72 : -0.72;
          for (const size of [0.1, 0.24]) {
            particles.emit(
              1,
              alarm.x + alarm.s * along + alarm.c * lateral,
              alarm.y + 0.68,
              alarm.z - alarm.c * along + alarm.s * lateral,
              0,
              0,
              0,
              0,
              size,
              0.3,
              0,
              4,
              1.6,
              0.15,
              size > 0.2 ? 0.13 : 0.95,
            );
          }
        }
      }
    }
  };
  const world = {
    fr: 1,
    fx: 0,
    fz: 0,
    ground(body) {},
    stat(body) {
      const x = body.x;
      const y = -body.z;
      const reach = body.T.R + 0.7;
      const walls = body.w;
      let count = 0;
      const cellX = Math.floor(x / WALL_CELL);
      const cellY = Math.floor(y / WALL_CELL);
      let ownTile = -1;
      for (let k = 0; k < 5; k++) {
        const tileKey = tileOf(x + (k == 1 ? 60 : k == 2 ? -60 : 0), y + (k == 3 ? 60 : k == 4 ? -60 : 0));
        if (k && tileKey == ownTile) {
          continue;
        }
        if (!k) {
          ownTile = tileKey;
        }
        const grid = wallGrids.get(tileKey);
        if (!grid) {
          if (!k && !requestWallGrid(tileKey)) {
            body.nw = 0;
            body.nx = 1000000000;
            return;
          }
          continue;
        }
        for (let j = -1; j < 2; j++) {
          for (let i = -1; i < 2; i++) {
            const bucket = grid.get((cellX + i) * 8191 + cellY + j);
            if (bucket) {
              for (const segment of bucket) {
                if (count >= 14) {
                  break;
                }
                if (
                  Math.min(segment[0], segment[2]) > x + reach ||
                  Math.max(segment[0], segment[2]) < x - reach ||
                  Math.min(segment[1], segment[3]) > y + reach ||
                  Math.max(segment[1], segment[3]) < y - reach
                ) {
                  continue;
                }
                let isDuplicate = false;
                for (let i = 0; i < count; i++) {
                  if (walls[i * 4] == segment[0] && walls[i * 4 + 1] == -segment[1] && walls[i * 4 + 2] == segment[2]) {
                    isDuplicate = true;
                  }
                }
                if (!isDuplicate) {
                  walls[count * 4] = segment[0];
                  walls[count * 4 + 1] = -segment[1];
                  walls[count * 4 + 2] = segment[2];
                  walls[count * 4 + 3] = -segment[3];
                  count++;
                }
              }
            }
          }
        }
      }
      body.nw = count;
      count = 0;
      const tile = tiles.get(ownTile);
      const parapets = tile && tile.par;
      if (parapets) {
        for (let i = 0; i < parapets.length && count < 6; i += 8) {
          if (
            Math.min(parapets[i], parapets[i + 2]) > x + reach ||
            Math.max(parapets[i], parapets[i + 2]) < x - reach ||
            Math.min(parapets[i + 1], parapets[i + 3]) > y + reach ||
            Math.max(parapets[i + 1], parapets[i + 3]) < y - reach
          ) {
            continue;
          }
          const segmentLength = parapets[i + 4];
          const offset = count * 6;
          const halfLength = segmentLength / 2;
          body.p[offset] = parapets[i] - parapets[i + 6] * halfLength;
          body.p[offset + 1] = -(parapets[i + 1] - parapets[i + 7] * halfLength);
          body.p[offset + 2] = parapets[i + 2] - parapets[i + 6] * halfLength;
          body.p[offset + 3] = -(parapets[i + 3] - parapets[i + 7] * halfLength);
          body.p[offset + 4] = segmentLength;
          body.p[offset + 5] = parapets[i + 5];
          count++;
        }
      }
      body.np = count;
      findSupport(body);
    },
    water(x, z) {
      return context.wl() + waveHeight(x, -z);
    },
    flow(x, z) {
      flowAt(x, -z, flowResult);
      world.fx = flowResult[0] * 0.55;
      world.fz = -flowResult[1] * 0.55;
    },
    isW(x, z) {
      return context.wl() > -0.2 || isWater(x, -z);
    },
    splash(body, surfaceY, speed) {
      particles.splash(body.x, surfaceY, body.z, Math.min(1, 0.15 + speed * 0.12) * Math.min(1, 0.3 + body.T.R));
      if (speed > 1) {
        playImpact('splash', speed, body.x, body.z);
      }
    },
    hit(body, other, x, y, z, nx, ny, nz, impactSpeed) {
      const type = body.T;
      if (!other && impactSpeed > 3 && type.m > 0.3 && y < 1.6) {
        disturbVehicle(x, z, body.wt == 1);
      }
      if (type === looseBodyTypes.snow[0] || (other && other.T === looseBodyTypes.snow[0])) {
        const snowball = type === looseBodyTypes.snow[0] ? body : other;
        if (snowball.wt && impactSpeed > 1.4) {
          impacts.push(snowball, x, y, z, nx, ny, nz, other || isPersonAt(x, z) ? 0 : 1);
          snowball.wt = 0;
        }
        return;
      }
      if (type === looseBodyTypes.mel[0] && impactSpeed > 5.5 && body.wt != 3 && (!other || other.T.m > 9)) {
        impacts.push(body, x, y, z, nx, ny, nz, 2);
        body.wt = 3;
        return;
      }
      if (type === looseBodyTypes.clod[0] && impactSpeed > 3.4 && body.wt != 3) {
        body.wt = 3;
        impacts.push(body, x, y, z, nx, ny, nz, 0);
      }
      if (type.s == 'snow' && type.m > 1 && impactSpeed > 1.2) {
        particles.emit(Math.min(14, (3 + impactSpeed * 3) | 0), x, y, z, nx, 1, nz, 1.3, 0.05, 0.6, 7, 0.86, 0.89, 0.95, 1);
      }
      if (body.age > 0.15 && impactSpeed > 1 && (body.hitT || 0) < physics.t - 0.09) {
        body.hitT = physics.t;
        playImpact(type.s, impactSpeed, body.x, body.z);
        if (impactSpeed > 4 && type.s == 'metal') {
          particles.emit(4, x, y, z, nx * 1.5, 1.2, nz * 1.5, 1.4, 0.018, 0.28, 9, 2.6, 1.5, 0.5, 1);
        }
      }
    },
  };
  const isPersonAt = (x, z) => {
    for (let i = 0; i < physics.men.n; i++) {
      const person = physics.men[i];
      const dx = person.x - x;
      const dz = person.z - z;
      if (dx * dx + dz * dz < 0.2) {
        return true;
      }
    }
    return false;
  };
  const physics = createPhysicsWorld(world);
  const impacts = [];
  function findSupport(body) {
    const x = body.x;
    const y = -body.z;
    const waterLevel = context.wl();
    body.gd = 9;
    const deckHeight = deckHeightAt(x, y, body.y + 0.4);
    if (deckHeight > -9 && deckHeight < body.y + 1.2) {
      body.gh = deckHeight;
      body.wa = false;
      return;
    }
    if (isWater(x, y)) {
      if (isWinter() && waterLevel < -1 && iceAmountAt(x, y) > 0.45) {
        body.wa = false;
        body.gh = waterLevel + 0.05;
        body.ice = 1;
      } else {
        body.wa = true;
        body.gh = -9;
      }
      return;
    }
    body.wa = waterLevel > -0.1 && !isWinter();
    let nearestEdge = 1000000000;
    for (const road of roadsNear(x, y, 0)) {
      if (road.c > 3 || (road.z && road.br)) {
        continue;
      }
      const points = road.p;
      const halfWidth = road.w / 2;
      for (let i = 0; i < points.length - 2; i += 2) {
        const ax = points[i];
        const ay = points[i + 1];
        const dx = points[i + 2] - ax;
        const dy = points[i + 3] - ay;
        if (
          Math.min(ax, ax + dx) > x + halfWidth + 3 ||
          Math.max(ax, ax + dx) < x - halfWidth - 3 ||
          Math.min(ay, ay + dy) > y + halfWidth + 3 ||
          Math.max(ay, ay + dy) < y - halfWidth - 3
        ) {
          continue;
        }
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
        const offX = x - ax - dx * t;
        const offY = y - ay - dy * t;
        const distance = Math.sqrt(offX * offX + offY * offY);
        const edgeDistance = distance - halfWidth;
        if (edgeDistance < nearestEdge) {
          nearestEdge = edgeDistance;
          if (distance > 0.05) {
            body.gx = offX / distance;
            body.gz = -offY / distance;
            body.gd2 = (ax + dx * t) * body.gx - (ay + dy * t) * body.gz + halfWidth;
          }
        }
      }
    }
    if (nearestEdge > 1.5) {
      body.gh = 0.15;
    } else if (nearestEdge < -1.5) {
      body.gh = 0.03;
    } else {
      body.gd = 1;
      body.gh = 0.03;
      body.g2 = 0.15;
    }
  }
  let lastSoundTime = 0;
  const playImpact = (kind, speed, x, z) => {
    if (!kind || !sound.hit) {
      return;
    }
    const dx = x - player.x;
    const dz = -z - player.y;
    const distanceSq = dx * dx + dz * dz;
    if (!(distanceSq > 2500 || physics.t - lastSoundTime < 0.03)) {
      lastSoundTime = physics.t;
      sound.hit(kind, Math.min(1, speed / 9) / (1 + distanceSq / 90), context.pan(x, -z));
    }
  };
  const knockPerson = (person, body, speed) => {
    if (!(person.jolt > 0)) {
      person.jolt = 1.5;
      person.jv = 1.9 + Math.min(0.7, speed * 0.05);
      person.hop = 0.001;
      person.x += clamp(body.vx * 0.03, -0.25, 0.25);
      person.y -= clamp(body.vz * 0.03, -0.25, 0.25);
      if (isWinter() && body.T === looseBodyTypes.snow[0] && retaliations.length < 2 && Math.random() < 0.6) {
        retaliations.push({
          a: person,
          t: 1.1,
        });
        person.jolt = 2.4;
      }
      if (sound.ouch) {
        sound.ouch(person.c);
      }
    }
  };
  const createUnit = (groupDef, variant, isLite) => {
    const types = groupDef.b.map((typeName) => looseBodyTypes[typeName]);
    const unit = {
      d: groupDef,
      q: variant,
      on: false,
      e: null,
      i: 0,
      b: types.map(([type, build], i) => {
        const body = physics.add(type);
        body.u = nextSlot;
        body.unit = null;
        appendSlot(
          prepareProto((builder) => build(builder, variant)),
          nextSlot++,
        );
        bodies.push(body);
        return body;
      }),
      J: [],
      lite: isLite,
      open: 0,
    };
    for (const body of unit.b) {
      body.unit = unit;
    }
    return unit;
  };
  for (const isLite of [1, 0]) {
    looseGroups.forEach((groupDef, groupIndex) => {
      for (let i = isLite ? 0 : groupDef.n[0]; i < groupDef.n[isLite ? 0 : 1]; i++) {
        const unit = createUnit(groupDef, i, isLite);
        groupPools[groupIndex].push(unit);
        if (groupDef.k == 8) {
          for (const [partA, partB, x, y, z, limit] of mannequinJoints) {
            const originA = mannequinParts[partA][3];
            const originB = mannequinParts[partB][3];
            const joint = {
              a: unit.b[partA],
              b: unit.b[partB],
              ax: x - originA[0],
              ay: y - originA[1],
              az: z - originA[2],
              bx: x - originB[0],
              by: y - originB[1],
              bz: z - originB[2],
              lim: limit,
              on: false,
            };
            physics.joints.push(joint);
            unit.J.push(joint);
          }
        }
      }
    });
    if (isLite) {
      for (let i = 0; i < SNOW_SPLAT_COUNT + MELON_SPLAT_COUNT; i++) {
        appendSlot(
          prepareProto((builder) => {
            const isMelon = i >= SNOW_SPLAT_COUNT;
            const color = isMelon ? [0.62, 0.035, 0.03, 0.12] : [0.86, 0.88, 0.93, 0];
            const edgeColor = isMelon ? [0.5, 0.02, 0.022, 0.12] : [0.84, 0.86, 0.91, 0];
            const thickness = isMelon ? 0.25 : 1;
            const addBlob = (x, y, radius, segments, seed) => {
              const center = builder.v([x, y, (0.012 + radius * 0.16) * thickness], [0, 0, 1], color);
              let previousRing = [];
              for (let i = 0; i <= segments; i++) {
                const angle = (i / segments) * 2 * Math.PI;
                const wobbleRadius =
                  radius *
                  (1 +
                    0.13 * Math.sin(angle * 3 + seed) +
                    0.08 * Math.sin(angle * 5 + seed * 2.1) +
                    0.06 * Math.sin(angle * 7 + seed * 3.7));
                const ringVertex = (scale, z, normalScale) =>
                  builder.v(
                    [x + Math.cos(angle) * wobbleRadius * scale, y + Math.sin(angle) * wobbleRadius * scale, z * thickness],
                    [Math.cos(angle) * normalScale, Math.sin(angle) * normalScale, 1],
                    edgeColor,
                  );
                const inner = ringVertex(0.62, 0.01 + radius * 0.13, 0.35);
                const outer = ringVertex(1, 0.001, 1.1);
                if (previousRing.length) {
                  builder.i.push(center, previousRing[0], inner, previousRing[0], previousRing[1], outer, previousRing[0], outer, inner);
                }
                previousRing = [inner, outer];
              }
            };
            addBlob(0, 0, 0.115, 20, i * 1.7);
            for (let i2 = 0; i2 < 6; i2++) {
              const angle = i2 * 1.05 + i * 0.7;
              const distance = 0.15 + 0.05 * ((i2 * 3 + i) % 4);
              addBlob(Math.cos(angle) * distance, Math.sin(angle) * distance - 0.02, 0.012 + 0.011 * ((i2 + i) % 3), 6, i2);
            }
            addBlob(0.02, -0.13, 0.03, 8, i);
            if (isMelon) {
              for (let k = 0; k < 5; k++) {
                const x = (k - 2) * 0.055 + 0.01 * Math.sin(k * 9 + i);
                for (let j = 0; j < 4 + (k % 3); j++) {
                  addBlob(x, -0.1 - j * 0.035, 0.013 - j * 0.0016, 5, k + j);
                }
              }
              for (let i2 = 0; i2 < 9; i2++) {
                const angle = i2 * 2.4 + i;
                const distance = 0.03 + 0.012 * i2;
                if (builder.box) {
                  builder.box(
                    Math.cos(angle) * distance,
                    Math.sin(angle) * distance,
                    0.012,
                    0.009,
                    0.014,
                    0.008,
                    [0.015, 0.012, 0.01, 0.1],
                  );
                }
              }
            }
          }),
          nextSlot++,
        );
      }
    }
    if (isLite) {
      context.birdAt = nextSlot;
      for (const proto of buildBirdProtos(prepareProto, isLite)) {
        appendSlot(proto, nextSlot++);
      }
      context.boatAt = nextSlot;
      appendSlot(protos.boat, nextSlot++);
    } else {
      context.birdAt2 = nextSlot;
      for (const proto of buildBirdProtos(prepareProto, isLite)) {
        appendSlot(proto, nextSlot++);
      }
    }
  }
  const firstSnowSplatSlot = 1 + looseGroups.reduce((sum, groupDef) => sum + groupDef.n[0] * groupDef.b.length, 0);
  const firstMelonSplatSlot = firstSnowSplatSlot + SNOW_SPLAT_COUNT;
  const slotCount = nextSlot;
  const boneData = new Float32Array(slotCount * 16);
  const boneTexture = new DataTexture(boneData, 4, slotCount, RGBAFormat, FloatType);
  boneTexture.needsUpdate = true;
  const whiteTexture = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  whiteTexture.needsUpdate = true;
  const geometry = new BufferGeometry();
  const setFloatAttribute = (attributeName, source, itemSize) =>
    geometry.setAttribute(attributeName, new BufferAttribute(new Float32Array(source), itemSize));
  const vertexCount = merged.pos.length / 3;
  setFloatAttribute('position', merged.pos, 3);
  setFloatAttribute('normal', merged.nor, 3);
  setFloatAttribute('color', merged.clr, 4);
  setFloatAttribute('aB', merged.bon, 3);
  setFloatAttribute('aT', new Array(vertexCount * 2).fill(-1), 2);
  const totalIndexCount = merged.ix.length;
  const allIndices = new Uint16Array(merged.ix);
  const drawIndices = new Uint16Array(allIndices.length);
  const indexAttribute = new BufferAttribute(drawIndices, 1);
  const isSlotVisible = new Uint8Array(slotCount);
  if (vertexCount > 65535) {
    throw Error('предметы: больше 65535 вершин');
  }
  indexAttribute.setUsage(DynamicDrawUsage);
  geometry.setIndex(indexAttribute);
  let needsReindex = true;
  let triangleCount = 0;
  const rebuildIndices = () => {
    needsReindex = false;
    let written = 0;
    for (let slot = 1; slot < slotCount; slot++) {
      if (isSlotVisible[slot]) {
        drawIndices.set(allIndices.subarray(indexStart[slot], indexEnd[slot]), written);
        written += indexEnd[slot] - indexStart[slot];
      }
    }
    triangleCount = written / 3;
    geometry.setDrawRange(0, written);
    indexAttribute.clearUpdateRanges();
    indexAttribute.addUpdateRange(0, written);
    indexAttribute.needsUpdate = true;
    mesh.userData.on = written > 0;
  };
  for (const key in merged) {
    merged[key] = null;
  }
  geometry.boundingSphere = new Sphere(new Vector3(), 160);
  const worldMatrix = new Matrix4();
  const mesh = addMesh(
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
        value: whiteTexture,
      },
    },
    '',
    {
      refl: false,
    },
  );
  let originX = 0;
  let originZ = 0;
  let needsBoneUpload = true;
  const setSlotTransform = (slot, rotation, x, y, z, scale = 1) => {
    const offset = slot * 16;
    boneData[offset] = rotation[0] * scale;
    boneData[offset + 1] = rotation[3] * scale;
    boneData[offset + 2] = rotation[6] * scale;
    boneData[offset + 3] = 0;
    boneData[offset + 4] = rotation[1] * scale;
    boneData[offset + 5] = rotation[4] * scale;
    boneData[offset + 6] = rotation[7] * scale;
    boneData[offset + 7] = 0;
    boneData[offset + 8] = rotation[2] * scale;
    boneData[offset + 9] = rotation[5] * scale;
    boneData[offset + 10] = rotation[8] * scale;
    boneData[offset + 11] = 0;
    boneData[offset + 12] = x - originX;
    boneData[offset + 13] = y;
    boneData[offset + 14] = z - originZ;
    boneData[offset + 15] = 1;
    needsBoneUpload = true;
    if (!isSlotVisible[slot]) {
      isSlotVisible[slot] = 1;
      needsReindex = true;
    }
  };
  const hideSlot = (slot) => {
    if (isSlotVisible[slot]) {
      isSlotVisible[slot] = 0;
      needsReindex = true;
      boneData[slot * 16 + 15] = 0;
    }
  };
  const rotationScratch = new Float64Array(9);
  const quaternionToMatrix = (qx, qy, qz, qw) => {
    const matrix = rotationScratch;
    matrix[0] = 1 - 2 * (qy * qy + qz * qz);
    matrix[1] = 2 * (qx * qy - qz * qw);
    matrix[2] = 2 * (qx * qz + qy * qw);
    matrix[3] = 2 * (qx * qy + qz * qw);
    matrix[4] = 1 - 2 * (qx * qx + qz * qz);
    matrix[5] = 2 * (qy * qz - qx * qw);
    matrix[6] = 2 * (qx * qz - qy * qw);
    matrix[7] = 2 * (qy * qz + qx * qw);
    matrix[8] = 1 - 2 * (qx * qx + qy * qy);
    return matrix;
  };
  const poseBody = (body, alpha) => {
    if (!body.on) {
      return hideSlot(body.u);
    }
    if (alpha >= 1 || !body.up) {
      setSlotTransform(body.u, body.R, body.x, body.y, body.z, body.s);
      return;
    }
    const sign = body.qx * body.lqx + body.qy * body.lqy + body.qz * body.lqz + body.qw * body.lqw < 0 ? -1 : 1;
    const qx = body.lqx * sign + (body.qx - body.lqx * sign) * alpha;
    const qy = body.lqy * sign + (body.qy - body.lqy * sign) * alpha;
    const qz = body.lqz * sign + (body.qz - body.lqz * sign) * alpha;
    const qw = body.lqw * sign + (body.qw - body.lqw * sign) * alpha;
    const inverseNorm = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
    setSlotTransform(
      body.u,
      quaternionToMatrix(qx * inverseNorm, qy * inverseNorm, qz * inverseNorm, qw * inverseNorm),
      body.lx + (body.x - body.lx) * alpha,
      body.ly + (body.y - body.ly) * alpha,
      body.lz + (body.z - body.lz) * alpha,
      body.s,
    );
  };
  const restHeights = {
    0: 0.385,
    1: 0.42,
    2: 0.21,
    3: 0.442,
    4: 0.367,
    5: 0.115,
    6: 0.2,
    7: 0.13,
    13: 0.1,
    15: 0.622,
    16: 0.2,
    17: 0.302,
  };
  const releaseUnit = (unit) => {
    if (unit.on) {
      unit.on = false;
      for (const body of unit.b) {
        body.on = body.up = false;
        hideSlot(body.u);
      }
      for (const joint of unit.J) {
        joint.on = false;
      }
      if (unit.e && unit.e.lu) {
        unit.e.lu[unit.i] = -1;
      }
      unit.e = null;
    }
  };
  const placeUnit = (unit, x, y, angle, unusedExtra, lift) => {
    const ground = groundAt(x, y, 1);
    if (ground === null) {
      return false;
    }
    const def = unit.d;
    unit.on = true;
    unit.open = 0;
    const baseY = isOnRoad(x, y) ? 0.03 : ground;
    if (def.k == 9) {
      unit.b[0].yaw(Math.PI - angle).put(x, baseY + 0.4, -y);
      unit.b[1].yaw(Math.PI - angle).put(x, baseY + 1.05, -y);
      unit.b[2].yaw(Math.PI - angle).put(x, baseY + 1.51, -y);
    } else if (def.k == 8) {
      const cosA = Math.cos(Math.PI - angle);
      const sinA = Math.sin(Math.PI - angle);
      mannequinParts.forEach((part, i) => {
        const origin = part[3];
        unit.b[i]
          .yaw(Math.PI - angle)
          .put(x + origin[0] * cosA + origin[2] * sinA, baseY + origin[1] + 0.02, -y - origin[0] * sinA + origin[2] * cosA);
      });
    } else {
      unit.b[0].yaw(Math.PI - angle, 0, 0).put(x, baseY + restHeights[def.k] + (lift || 0), -y);
    }
    for (const body of unit.b) {
      body.on = true;
      body.up = false;
      body.s = 1;
      body.wt = 0;
      body.hx = body.x;
      body.hz = body.z;
      world.stat(body);
      body.grp = def.k == 8 ? unit.q + 1 : 0;
      poseBody(body, 1);
    }
    for (const joint of unit.J) {
      joint.on = true;
    }
    return true;
  };
  const isOnRoad = (x, y) => {
    for (const road of roadsNear(x, y, 0)) {
      if (road.c > 3) {
        continue;
      }
      const points = road.p;
      for (let i = 0; i < points.length - 2; i += 2) {
        const dx = points[i + 2] - points[i];
        const dy = points[i + 3] - points[i + 1];
        const t = clamp(((x - points[i]) * dx + (y - points[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
        const offX = x - points[i] - dx * t;
        const offY = y - points[i + 1] - dy * t;
        if (offX * offX + offY * offY < (road.w * road.w) / 4) {
          return true;
        }
      }
    }
    return false;
  };
  let lastScanX = 1000000000;
  let lastScanY = 0;
  let lastScanWinter = -1;
  let lastScanRich = -1;
  let lastLooseStamp = 0;
  const getRichness = () => (context.lq() ? 1 : 0);
  function refreshUnits() {
    const isWinter2 = isWinter() ? 1 : 0;
    const isRich = getRichness();
    const moved = Math.abs(player.x - lastScanX) + Math.abs(player.y - lastScanY);
    let looseStamp = 0;
    for (const tile of detailTiles.values()) {
      looseStamp += tile.loose ? tile.t + 1 : 0;
    }
    if (
      (moved < 3 && isWinter2 == lastScanWinter && isRich == lastScanRich && looseStamp == lastLooseStamp) ||
      (context.job && !context.job('th'))
    ) {
      return;
    }
    const isReset = moved > 200 || isWinter2 != lastScanWinter;
    lastScanX = player.x;
    lastScanY = player.y;
    lastLooseStamp = looseStamp;
    lastScanWinter = isWinter2;
    lastScanRich = isRich;
    for (let i = 0; i < looseGroups.length; i++) {
      const groupDef = looseGroups[i];
      for (const unit of groupPools[i]) {
        if (!unit.on) {
          continue;
        }
        if (!isRich && !unit.lite) {
          releaseUnit(unit);
          continue;
        }
        const body = unit.b[0];
        const dx = body.x - player.x;
        const dy = -body.z - player.y;
        const distanceSq = dx * dx + dy * dy;
        if (groupDef.k < 0 || groupDef.k == 14) {
          if (distanceSq > (groupDef.k == 14 ? 3600 : 10000) || isReset || (groupDef.k == 14 && isWinter2)) {
            releaseUnit(unit);
          }
          continue;
        }
        const keepRadius = (groupDef.R + 12) * (isRich ? 1 : 0.75);
        if (isReset || distanceSq > keepRadius * keepRadius || !detailTiles.has(unit.e.t) || detailTiles.get(unit.e.t) !== unit.e) {
          releaseUnit(unit);
        }
      }
    }
    if (!(player.y3 > 60)) {
      for (const radiusShare of [0.18, 0.42, 1]) {
        for (const tile of detailTiles.values()) {
          const spots = tile.loose;
          if (
            !spots ||
            !spots.length ||
            (tile.lu || (tile.lu = new Int16Array(spots.length / 5).fill(-1)),
            Math.abs(tile.ox + 250 - player.x) > 340 || Math.abs(tile.oy + 250 - player.y) > 340)
          ) {
            continue;
          }
          const unusedOne = 0;
          const unusedTwo = 0;
          for (let offset = 0, spotIndex = 0; offset < spots.length; offset += 5, spotIndex++) {
            if (tile.lu[spotIndex] != -1) {
              continue;
            }
            const kind = spots[offset];
            if (kind > 9 && kind != 13 && kind < 15) {
              continue;
            }
            const groupDef = looseGroups[groupIndexByKind[kind]];
            const x = spots[offset + 1];
            const y = spots[offset + 2];
            const dx = x - player.x;
            const dy = y - player.y;
            const radius = groupDef.R * radiusShare * (isRich ? 1 : 0.75);
            if (dx * dx + dy * dy > radius * radius || (groupDef.s == 1 && isWinter2) || (groupDef.s == 2 && !isWinter2)) {
              continue;
            }
            let chosen = null;
            for (const candidate of groupPools[groupIndexByKind[kind]]) {
              if (
                !candidate.on &&
                (isRich || candidate.lite) &&
                (!chosen || (candidate.q & 1) == (spotIndex & 1)) &&
                ((chosen = candidate), (candidate.q & 1) == (spotIndex & 1))
              ) {
                break;
              }
            }
            if (!chosen) {
              continue;
            }
            const stackLift =
              kind == 6 &&
              offset >= 10 &&
              spots[offset - 5] == 6 &&
              spots[offset - 10] == 6 &&
              vectorLength((spots[offset - 4] + spots[offset - 9]) / 2 - x, (spots[offset - 3] + spots[offset - 8]) / 2 - y) < 0.05
                ? 0.4
                : 0;
            if (placeUnit(chosen, x, y, spots[offset + 3], spots[offset + 4], stackLift)) {
              chosen.e = tile;
              chosen.i = spotIndex;
              tile.lu[spotIndex] = chosen.q;
            }
          }
        }
      }
    }
  }
  const borrowUnit = (groupIndex) => {
    const pool = groupPools[groupIndex];
    let oldest = null;
    let oldestAge = -1;
    for (const unit of pool) {
      if (!(!getRichness() && !unit.lite)) {
        if (!unit.on) {
          return unit;
        }
        if (unit.b[0].age > oldestAge) {
          oldestAge = unit.b[0].age;
          oldest = unit;
        }
      }
    }
    releaseUnit(oldest);
    return oldest;
  };
  const groupIndexOf = (kind) => looseGroups.findIndex((groupDef) => groupDef.k == kind);
  const spawnBody = (kind, x, y, z, vx, vy, vz, throwState = 0) => {
    const unit = borrowUnit(groupIndexOf(kind));
    const body = unit.b[0];
    unit.on = true;
    unit.open = 0;
    body.yaw(Math.random() * 6).put(x, y, z);
    body.on = true;
    body.s = 1;
    body.wt = throwState;
    body.wake();
    body.vx = vx;
    body.vy = vy;
    body.vz = vz;
    return body;
  };
  let throwCount = 0;
  let throwCooldown = 0;
  const throwDirection = [0, 0, 0];
  function throwItem() {
    if (
      throwCooldown > 0 ||
      !(getMode() == 'walk' || getMode() == 'boat' || getMode() == 'roof' || getMode() == 'top') ||
      (context.wl() > 0.9 && getMode() != 'boat')
    ) {
      return false;
    }
    throwCooldown = 0.24;
    const cosPitch = Math.cos(player.pitch);
    const sinYaw = Math.sin(player.yaw);
    const cosYaw = Math.cos(player.yaw);
    const isWinter2 = isWinter();
    const kind = isWinter2 ? -5 : throwCount++ % 3 == 2 ? -3 : -2;
    const speed = isWinter2 ? 17 : kind == -3 ? 10.5 : 14;
    throwDirection[0] = sinYaw * cosPitch - cosYaw * 0.022;
    throwDirection[1] = Math.sin(player.pitch) + (isWinter2 ? 0.075 : 0.13);
    throwDirection[2] = -cosYaw * cosPitch - sinYaw * 0.022;
    const body = spawnBody(
      kind,
      player.x + sinYaw * 0.45 + cosYaw * 0.2,
      player.ry - 0.16,
      -player.y - cosYaw * 0.45 + sinYaw * 0.2,
      throwDirection[0] * speed + (player.vx || 0) * 0.8,
      throwDirection[1] * speed,
      throwDirection[2] * speed - (player.vy_ || 0) * 0.8,
      1,
    );
    body.wx = (Math.random() - 0.5) * 14 + cosYaw * 9;
    body.wz = (Math.random() - 0.5) * 14;
    body.wy = (Math.random() - 0.5) * 6;
    if (sound.hit) {
      sound.hit('throw', 0.5, 0);
    }
    if (!looseProps.told) {
      looseProps.told = 1;
    }
    return true;
  }
  let snowSplatCursor = 0;
  const snowSplats = Array.from(
    {
      length: SNOW_SPLAT_COUNT,
    },
    () => ({
      t: -1,
      x: 0,
      y: 0,
      z: 0,
      nx: 0,
      nz: 0,
      ny: 0,
      s: 1,
    }),
  );
  let melonSplatCursor = 0;
  const melonSplats = Array.from(
    {
      length: MELON_SPLAT_COUNT,
    },
    () => ({
      t: -1,
      o: null,
      u: 0,
      v: 0,
      h: 0,
      nu: 0,
      nv: 0,
      nh: 0,
      X: 0,
      Z: 0,
      Y: 0,
      s: 0,
      c: 1,
      k: 1,
      r: 0,
    }),
  );
  const fitSplatToCar = (splat, carKind) => {
    const geometry = protos.kinds && (protos.kinds[carKind] || protos.kinds[0]);
    const positions = geometry && geometry.attributes.position && geometry.attributes.position.array;
    const indices = geometry && geometry.index && geometry.index.array;
    if (!positions || !indices) {
      return;
    }
    const isSideHit = Math.abs(splat.nv) > 0.6;
    const sideSign = isSideHit ? -Math.sign(splat.nv) : Math.sign(splat.nu);
    const outAxis = isSideHit ? 0 : 2;
    const acrossAxis = 2 - outAxis;
    const surfaceAt = (across, height) => {
      let best = -9;
      for (let i = 0; i < indices.length; i += 3) {
        const ia = indices[i] * 3;
        const ib = indices[i + 1] * 3;
        const ic = indices[i + 2] * 3;
        const ax = positions[ia + acrossAxis] - across;
        const ay = positions[ia + 1] - height;
        const bx = positions[ib + acrossAxis] - across;
        const by = positions[ib + 1] - height;
        const cx = positions[ic + acrossAxis] - across;
        const cy = positions[ic + 1] - height;
        const w0 = bx * cy - cx * by;
        const w1 = cx * ay - ax * cy;
        const w2 = ax * by - bx * ay;
        if ((w0 < 0 || w1 < 0 || w2 < 0) && (w0 > 0 || w1 > 0 || w2 > 0)) {
          continue;
        }
        const area = w0 + w1 + w2;
        if (Math.abs(area) < 1e-7) {
          continue;
        }
        const depth = (sideSign * (positions[ia + outAxis] * w0 + positions[ib + outAxis] * w1 + positions[ic + outAxis] * w2)) / area;
        if (depth > best) {
          best = depth;
        }
      }
      return best;
    };
    const across = isSideHit ? splat.u : -splat.v;
    const height = Math.max(0.45, splat.h);
    const above = surfaceAt(across, height + 0.07);
    const below = surfaceAt(across, height - 0.09);
    if (below < 0.3 || above < 0.3) {
      return;
    }
    const surface = Math.max(surfaceAt(across, height), (below + above) / 2) + 0.03;
    if (isSideHit) {
      splat.v = -sideSign * surface;
    } else {
      splat.u = sideSign * surface;
    }
    splat.h = height;
    splat.nh = Math.max(-0.3, Math.min(1.5, (below - above) / 0.16));
  };
  const addMelonSplat = (x, y, z, nx, ny, nz) => {
    const vehicle = findVehicleAt(x, z);
    if (!vehicle || (!vehicle.o && (vehicle.vx || vehicle.vz))) {
      return;
    }
    const dx = x - vehicle.x;
    const dz = z - vehicle.z;
    const splat = melonSplats[(melonSplatCursor = (melonSplatCursor + 1) % MELON_SPLAT_COUNT)];
    splat.o = vehicle.o;
    splat.X = vehicle.x;
    splat.Z = vehicle.z;
    splat.Y = vehicle.y;
    splat.s = vehicle.s;
    splat.c = vehicle.c;
    splat.u = dx * vehicle.s - dz * vehicle.c;
    splat.v = dx * vehicle.c + dz * vehicle.s;
    splat.h = Math.min(y - vehicle.y, vehicle.big ? 9 : 1.15);
    splat.nu = nx * vehicle.s - nz * vehicle.c;
    splat.nv = nx * vehicle.c + nz * vehicle.s;
    splat.nh = ny;
    if (!vehicle.big && Math.abs(ny) < 0.6) {
      fitSplatToCar(splat, vehicle.o ? vehicle.o.k | 0 : 0);
    }
    splat.t = 0;
    splat.k = 1 + Math.random() * 0.5;
    splat.r = (Math.random() - 0.5) * 0.5;
  };
  const updateMelonSplats = (dt) => {
    for (let i = 0; i < MELON_SPLAT_COUNT; i++) {
      const splat = melonSplats[i];
      const slot = firstMelonSplatSlot + i;
      if (splat.t < 0) {
        hideSlot(slot);
        continue;
      }
      const car = splat.o;
      splat.t += dt;
      if (splat.t > 45 || (car && (car.gone || Math.abs(car.x - player.x) + Math.abs(car.y - player.y) > 160))) {
        splat.t = -1;
        continue;
      }
      if (car) {
        splat.X = car.x;
        splat.Z = -car.y;
        splat.Y = car.z || 0;
        splat.s = Math.sin(car.yaw);
        splat.c = Math.cos(car.yaw);
      }
      const sinYaw = splat.s;
      const cosYaw = splat.c;
      const x = splat.X + sinYaw * splat.u + cosYaw * splat.v;
      const z = splat.Z - cosYaw * splat.u + sinYaw * splat.v;
      const size = splat.k * (splat.t < 0.06 ? 0.5 + splat.t * 8 : 1) * (splat.t > 41 ? Math.max(0.01, (45 - splat.t) / 4) : 1);
      let nx = sinYaw * splat.nu + cosYaw * splat.nv;
      let ny = splat.nh;
      let nz = -cosYaw * splat.nu + sinYaw * splat.nv;
      let normalLength = vectorLength(nx, ny, nz) || 1;
      nx /= normalLength;
      ny /= normalLength;
      nz /= normalLength;
      let ux = 0;
      let uy = 1;
      let uz = 0;
      if (Math.abs(ny) > 0.8) {
        ux = sinYaw;
        uy = 0;
        uz = -cosYaw;
      }
      const dot = ux * nx + uy * ny + uz * nz;
      ux -= nx * dot;
      uy -= ny * dot;
      uz -= nz * dot;
      normalLength = vectorLength(ux, uy, uz) || 1;
      ux /= normalLength;
      uy /= normalLength;
      uz /= normalLength;
      basis[0] = uy * nz - uz * ny;
      basis[3] = uz * nx - ux * nz;
      basis[6] = ux * ny - uy * nx;
      basis[1] = ux;
      basis[4] = uy;
      basis[7] = uz;
      basis[2] = nx;
      basis[5] = ny;
      basis[8] = nz;
      setSlotTransform(slot, basis, x + nx * 0.015, splat.Y + splat.h + ny * 0.015, z + nz * 0.015, size);
    }
  };
  const resolveImpacts = () => {
    for (let i = 0; i < impacts.length; i += 8) {
      const body = impacts[i];
      const x = impacts[i + 1];
      const y = impacts[i + 2];
      const z = impacts[i + 3];
      const nx = impacts[i + 4];
      const ny = impacts[i + 5];
      const nz = impacts[i + 6];
      const effect = impacts[i + 7];
      if (body.on) {
        if (effect == 2) {
          releaseUnit(body.unit);
          for (const side of [1, -1]) {
            const half = spawnBody(
              -4,
              body.x + side * 0.07,
              body.y + 0.02,
              body.z,
              body.vx * 0.45 + nx * 1.4 + side * 1.6 * nz,
              1.7 + Math.random(),
              body.vz * 0.45 + nz * 1.4 - side * 1.6 * nx,
            );
            half.yaw(Math.random() * 6, side * 1.3, 0.4);
            half.wx = side * 6;
            half.wz = -side * 5;
          }
          particles.emit(26, x, y + 0.05, z, nx * 2.4, 2.2, nz * 2.4, 2.6, 0.035, 0.8, 9.8, 0.75, 0.04, 0.03, 1);
          particles.emit(8, x, y + 0.05, z, nx * 2, 2, nz * 2, 2, 0.03, 0.8, 9.8, 0.1, 0.28, 0.05, 1);
          if (sound.hit) {
            sound.hit('melon', 0.8, context.pan(x, -z));
          }
          addMelonSplat(x, y, z, nx, ny, nz);
          continue;
        }
        {
          const unit = body.unit;
          const tile = unit.e;
          const spotIndex = unit.i;
          releaseUnit(unit);
          if (tile && tile.lu) {
            tile.lu[spotIndex] = -2;
          }
        }
        particles.emit(
          20,
          x,
          y,
          z,
          nx * 1.8 + body.vx * 0.06,
          ny * 1.8 + 0.8,
          nz * 1.8 + body.vz * 0.06,
          1.7,
          0.045,
          0.65,
          6,
          0.86,
          0.89,
          0.95,
          1,
        );
        particles.emit(7, x, y, z, nx * 0.6, 0.2, nz * 0.6, 0.7, 0.24, 0.8, 0.6, 0.86, 0.89, 0.95, 0.35);
        playImpact('snow', 7, x, z);
        if (effect == 1) {
          const splat = snowSplats[(snowSplatCursor = (snowSplatCursor + 1) % SNOW_SPLAT_COUNT)];
          splat.t = 0;
          splat.x = x + nx * 0.012;
          splat.y = y;
          splat.z = z + nz * 0.012;
          splat.nx = nx;
          splat.ny = ny;
          splat.nz = nz;
          splat.s = 0.9 + Math.random() * 0.6;
        }
      }
    }
    impacts.length = 0;
  };
  const basis = new Float64Array(9);
  const updateSnowSplats = (dt) => {
    for (let i = 0; i < SNOW_SPLAT_COUNT; i++) {
      const splat = snowSplats[i];
      const slot = firstSnowSplatSlot + i;
      if (splat.t < 0) {
        hideSlot(slot);
        continue;
      }
      const previousAge = splat.t;
      splat.t += dt;
      if (splat.t > 50 || !isWinter()) {
        splat.t = -1;
        continue;
      }
      if (previousAge > 0 && previousAge < 44 && !needsSplatRepose) {
        continue;
      }
      const size = splat.s * (splat.t < 0.05 ? 0.6 + splat.t * 8 : 1) * (splat.t > 45 ? Math.max(0.01, (50 - splat.t) / 5) : 1);
      const isFlat = Math.abs(splat.ny) > 0.7 ? 1 : 0;
      const isWall = 1 - isFlat;
      const dot = isFlat * splat.nx + isWall * splat.ny;
      let ux = isFlat - splat.nx * dot;
      let uy = isWall - splat.ny * dot;
      let uz = -splat.nz * dot;
      const normalLength = vectorLength(ux, uy, uz) || 1;
      ux /= normalLength;
      uy /= normalLength;
      uz /= normalLength;
      const vx = uy * splat.nz - uz * splat.ny;
      const vy = uz * splat.nx - ux * splat.nz;
      const vz = ux * splat.ny - uy * splat.nx;
      basis[0] = vx;
      basis[3] = vy;
      basis[6] = vz;
      basis[1] = ux;
      basis[4] = uy;
      basis[7] = uz;
      basis[2] = splat.nx;
      basis[5] = splat.ny;
      basis[8] = splat.nz;
      setSlotTransform(slot, basis, splat.x, splat.y, splat.z, size);
    }
  };
  const vehiclePool = [];
  const personPool = [];
  const nextKinematicVehicle = () => {
    const vehicle =
      vehiclePool[physics.kin.n] ||
      (vehiclePool[physics.kin.n] = {
        x: 0,
        z: 0,
        s: 0,
        c: 1,
        hu: 2.2,
        hv: 0.9,
        y: 0,
        h0: 0.85,
        h1: 1.42,
        u0: -1.6,
        u1: 0.7,
        R: 9,
        vx: 0,
        vz: 0,
        big: 0,
        o: null,
      });
    physics.kin[physics.kin.n++] = vehicle;
    return vehicle;
  };
  const nextKinematicPerson = () => {
    const person =
      personPool[physics.men.n] ||
      (personPool[physics.men.n] = {
        x: 0,
        z: 0,
        y: 0,
        h: 1.75,
        r: 0.24,
        vx: 0,
        vz: 0,
        me: 0,
        who: null,
        touch: null,
      });
    physics.men[physics.men.n++] = person;
    return person;
  };
  const addVehicle = (x, y, yaw, speed, height, busHalfLength, owner = null) => {
    const vehicle = nextKinematicVehicle();
    vehicle.o = owner;
    vehicle.x = x;
    vehicle.z = -y;
    vehicle.s = Math.sin(yaw);
    vehicle.c = Math.cos(yaw);
    vehicle.vx = vehicle.s * speed;
    vehicle.vz = -vehicle.c * speed;
    vehicle.y = height;
    vehicle.big = busHalfLength;
    vehicle.hu = busHalfLength || 2.2;
    vehicle.hv = busHalfLength ? 1.28 : 0.92;
    vehicle.h0 = busHalfLength ? 3 : 0.86;
    vehicle.h1 = busHalfLength ? 3 : 1.44;
    vehicle.R = (vehicle.hu + 1.2) ** 2 + 2;
  };
  const collectObstacles = (dt) => {
    physics.kin.n = 0;
    physics.men.n = 0;
    const isNear = (x, y, radius) => {
      const dx = x - player.x;
      const dy = y - player.y;
      return dx * dx + dy * dy < radius * radius;
    };
    if (getMode() == 'walk' && !player.swim) {
      const playerCollider = nextKinematicPerson();
      playerCollider.x = player.x;
      playerCollider.z = -player.y;
      playerCollider.y = player.y3 - 1.72;
      playerCollider.h = 1.75;
      playerCollider.r = 0.34;
      playerCollider.vx = player.vx || 0;
      playerCollider.vz = -(player.vy_ || 0);
      playerCollider.me = 1;
      playerCollider.who = null;
      playerCollider.touch = playerTouch;
    }
    for (const walker of walkers) {
      if (walker.yaw !== null && !walker.sit && isNear(walker.x, walker.y, 34) && physics.men.n < 40) {
        const person = nextKinematicPerson();
        person.x = walker.x;
        person.z = -walker.y;
        person.y = (walker.z || 0) + 0.1;
        person.h = 1.7;
        person.r = 0.22;
        person.vx = Math.sin(walker.yaw) * (walker.v || 0);
        person.vz = -Math.cos(walker.yaw) * (walker.v || 0);
        person.me = 0;
        person.who = walker;
        person.touch = null;
      }
    }
    for (const car of cars) {
      if (isNear(car.x, car.y, 75)) {
        addVehicle(car.x, car.y, car.yaw, car.v || 0, car.z || 0, car.bus ? 5.9 : 0, car);
      }
    }
    for (const stillCar of stillCars) {
      if (isNear(stillCar.x, stillCar.y, 40)) {
        addVehicle(stillCar.x, stillCar.y, stillCar.yaw, 0, stillCar.z || 0, 0, stillCar);
      }
    }
    const drivenCar = context.drv();
    if (drivenCar) {
      addVehicle(drivenCar.x, drivenCar.y, drivenCar.a, drivenCar.v, drivenCar.g - 0.15, 0);
    }
    for (const tram of getTrams()) {
      if (tram.sec && tram.d < 70) {
        for (const section of tram.sec) {
          addVehicle(section[0], section[1], section[2], tram.v || 0, tram.z || 0, 6.9);
        }
      }
    }
    if (physics.nup || hasActiveBodies) {
      for (const tile of detailTiles.values()) {
        const parked = tile.park;
        if (!(!parked || Math.abs(tile.ox + 250 - player.x) > 290 || Math.abs(tile.oy + 250 - player.y) > 290)) {
          for (let i = 0; i < parked.length; i += 4) {
            const x = tile.ox + parked[i];
            const y = tile.oy - parked[i + 1];
            if (isNear(x, y, 24) && physics.kin.n < 90) {
              addVehicle(x, y, Math.PI - parked[i + 2], 0, 0, 0);
            }
          }
        }
      }
    }
  };
  let hasActiveBodies = 0;
  const unusedZero = 0;
  const playerTouch = (body, speed) => {
    player.drag = Math.min(1, (player.drag || 0) + Math.min(0.5, body.T.m * 0.012));
    if (!body.kt || physics.t - body.kt > 0.35) {
      body.kt = physics.t;
      playImpact(body.T.s, speed * 0.8, body.x, body.z);
      if (body.T.ball && body.T.m < 1 && speed > 2) {
        body.imp(0, 0.35 * Math.min(1, speed / 8), 0);
      }
    }
  };
  const wakeTouched = () => {
    for (const body of bodies) {
      if (!body.on || body.up) {
        continue;
      }
      const radius = body.T.R;
      for (let i = 0; i < physics.men.n; i++) {
        const person = physics.men[i];
        const dx = person.x - body.x;
        const dz = person.z - body.z;
        const reach = radius * 0.8 + person.r;
        if (
          dx * dx + dz * dz < reach * reach &&
          person.vx * person.vx + person.vz * person.vz > 0.04 &&
          person.y < body.y + radius &&
          (person.me || body.T.m < 7)
        ) {
          body.wake();
          break;
        }
      }
      if (!body.up) {
        for (let i = 0; i < physics.kin.n; i++) {
          const vehicle = physics.kin[i];
          if (vehicle.vx * vehicle.vx + vehicle.vz * vehicle.vz < 0.2) {
            continue;
          }
          const dx = body.x - vehicle.x;
          const dz = body.z - vehicle.z;
          const lateral = dx * vehicle.s - dz * vehicle.c;
          const along = dx * vehicle.c + dz * vehicle.s;
          if (Math.abs(lateral) < vehicle.hu + radius + 0.1 && Math.abs(along) < vehicle.hv + radius * 0.7) {
            body.wake();
            break;
          }
        }
      }
    }
  };
  const spillUrns = () => {
    for (const unit of groupPools[0]) {
      const urn = unit.b[0];
      if (!unit.on || unit.open || !urn.up || urn.R[4] > 0.45) {
        continue;
      }
      unit.open = 1;
      const rotation = urn.R;
      for (let i = 0; i < (getRichness() ? 5 : 3); i++) {
        spawnBody(
          -1,
          urn.x + rotation[1] * (0.42 + i * 0.04) + (Math.random() - 0.5) * 0.1,
          urn.y + rotation[4] * 0.4 + 0.08,
          urn.z + rotation[7] * (0.42 + i * 0.04) + (Math.random() - 0.5) * 0.1,
          urn.vx + rotation[1] * (1 + Math.random() * 1.4),
          0.7 + Math.random(),
          urn.vz + rotation[7] * (1 + Math.random() * 1.4),
        );
      }
    }
  };
  const hitPeople = () => {
    for (const body of bodies) {
      if (body.on && body.wt == 1 && body.up) {
        for (const person of walkers) {
          if (person.yaw === null || person.jolt > 0) {
            continue;
          }
          const dx = person.x - body.x;
          const dy = person.y + body.z;
          if (dx * dx + dy * dy < 1.1 && body.y < (person.z || 0) + 2.3 && body.vx * body.vx + body.vz * body.vz > 9) {
            knockPerson(person, body, Math.sqrt(body.vx * body.vx + body.vz * body.vz));
          }
        }
      }
    }
  };
  let bowlingState = 0;
  let fallenBefore = 0;
  let settleTime = 0;
  const updateBowling = (dt) => {
    const pinUnits = groupPools[groupIndexByKind[17]];
    const bowlUnit = groupPools[groupIndexByKind[16]][0];
    if (bowlingState < 0) {
      if ((bowlingState += dt) >= 0) {
        bowlingState = 0;
        for (const unit of [...pinUnits, bowlUnit]) {
          if (unit.on) {
            const body = unit.b[0];
            body.yaw(0, 0, 0).put(body.hx, 0.15 + restHeights[unit.d.k], body.hz);
            body.up = false;
            world.stat(body);
            poseBody(body, 1);
          }
        }
        if (pinUnits[0].on) {
          toast('Кегли снова стоят');
        }
      }
      return;
    }
    let pinCount = 0;
    let fallenCount = 0;
    for (const unit of pinUnits) {
      const pin = unit.b[0];
      if (unit.on) {
        pinCount++;
        if (pin.R[4] < 0.6 || Math.abs(pin.x - pin.hx) + Math.abs(pin.z - pin.hz) > 0.9) {
          fallenCount++;
        }
      }
    }
    if (!(pinCount < 9)) {
      if (fallenCount != fallenBefore) {
        fallenBefore = fallenCount;
        settleTime = 0;
        return;
      }
      if (!(!fallenCount || fallenCount == bowlingState || (settleTime += dt) < 1.4)) {
        if (fallenCount < pinCount) {
          bowlingState = fallenCount;
          toast('Сбито ' + fallenCount + ' из ' + pinCount + '. Добей шаром остальные');
        } else {
          toast(bowlingState ? 'Добито! Лежат все ' + pinCount : 'Страйк! Все ' + pinCount + ' одним ударом');
          bowlingState = -8;
          if (sound.ouch) {
            sound.ouch(0.9);
          }
        }
      }
    }
  };
  let bagTimer = 0;
  const driftBags = () => {
    if ((bagTimer -= 1 / 60) < 0 && !isWinter() && getMode() == 'walk') {
      bagTimer = 4;
      let activeBags = 0;
      for (const unit of groupPools[groupIndexByKind[14]]) {
        if (unit.on) {
          activeBags++;
        }
      }
      context.wind(player.x, player.y);
      if (activeBags < (getConditions().wet > 0.5 ? 3 : 1)) {
        for (const unit of groupPools[groupIndexByKind[14]]) {
          if (!unit.on && (getRichness() || unit.lite)) {
            const wind = context.W;
            const windSpeed = wind.sp || 1;
            const sideOffset = (Math.random() - 0.5) * 16;
            const x = player.x - (wind.x / windSpeed) * 17 - (wind.y / windSpeed) * sideOffset;
            const y = player.y - (wind.y / windSpeed) * 17 + (wind.x / windSpeed) * sideOffset;
            if (groundAt(x, y, 1) === null || isInBuilding(x, y) || isWater(x, y)) {
              break;
            }
            unit.on = true;
            const bag = unit.b[0];
            bag.yaw(sideOffset).put(x, 0.5, -y);
            bag.on = true;
            bag.s = 1;
            bag.wt = 0;
            bag.wake();
            break;
          }
        }
      }
    }
    for (const unit of groupPools[groupIndexByKind[14]]) {
      const bag = unit.b[0];
      if (!unit.on || !bag.on) {
        continue;
      }
      if (!bag.up) {
        bag.wake();
      }
      context.wind(bag.x, -bag.z);
      const wind = context.W;
      const time = physics.t;
      const gustSq = wind.k * wind.k;
      bag.vx += (wind.x * 1.05 + Math.sin(time * 1.9 + unit.q * 3) * 1.1 - bag.vx) * 0.034;
      bag.vz += (-wind.y * 1.05 + Math.cos(time * 1.6 + unit.q * 5) * 1.1 - bag.vz) * 0.034;
      bag.vy +=
        (8.2 +
          gustSq * 4.6 +
          Math.sin(time * 0.9 + unit.q * 4) * 1.6 -
          Math.max(0, bag.y - 0.9) * 7 +
          Math.sin(time * 2.7 + unit.q) * 2.2 -
          bag.vy * 1.3 -
          (1 - wind.k) * 2.3) /
        60;
      bag.wx += (Math.sin(time * 2.1 + unit.q) * 1.5 - bag.R[7] * 5 - bag.wx) * 0.06;
      bag.wy += (Math.cos(time * 1.3) * 2 - bag.wy) * 0.05;
      bag.wz += (Math.sin(time * 1.7 + 2) * 1.5 + bag.R[1] * 5 - bag.wz) * 0.06;
    }
  };
  let goalCount = 0;
  let wasInGoal = 0;
  const updateGoal = () => {
    const unit = groupPools[groupIndexByKind[15]][0];
    if (!unit.on) {
      return;
    }
    const goalBody = unit.b[0];
    const rotation = goalBody.R;
    let isInside = 0;
    for (const body of bodies) {
      if (!body.on || !body.up || !(body.T === looseBodyTypes.ball[0] || body.T === looseBodyTypes.mel[0])) {
        continue;
      }
      const dx = body.x - goalBody.x;
      const dy = body.y - goalBody.y;
      const dz = body.z - goalBody.z;
      const localX = rotation[0] * dx + rotation[3] * dy + rotation[6] * dz;
      const localY = rotation[1] * dx + rotation[4] * dy + rotation[7] * dz;
      const localZ = rotation[2] * dx + rotation[5] * dy + rotation[8] * dz;
      if (Math.abs(localX) < 1.1 && Math.abs(localY) < 0.6 && localZ > -0.36 && localZ < 0.2) {
        isInside = 1;
        body.vx *= 0.9;
        body.vz *= 0.9;
        body.wx *= 0.94;
        body.wz *= 0.94;
      }
    }
    if (isInside && !wasInGoal) {
      goalCount++;
      toast(goalCount == 1 ? 'Гол! 1:0 в пользу Петербурга' : 'Гол! ' + goalCount + ':0');
      if (sound.ouch) {
        sound.ouch(0.2);
      }
    }
    wasInGoal = isInside ? 1 : Math.max(0, wasInGoal - 0.02);
  };
  const retaliations = [];
  let snowOverlay = null;
  const updateSnowFight = (dt) => {
    for (let i = retaliations.length - 1; i >= 0; i--) {
      const thrower = retaliations[i];
      const person = thrower.a;
      if ((thrower.t -= dt) > 0) {
        if (person.yaw !== null) {
          person.yaw +=
            Math.atan2(
              Math.sin(Math.atan2(player.x - person.x, player.y - person.y) - person.yaw),
              Math.cos(Math.atan2(player.x - person.x, player.y - person.y) - person.yaw),
            ) * Math.min(1, dt * 7);
        }
        continue;
      }
      retaliations.splice(i, 1);
      const handY = (person.z || 0) + 1.5;
      const dx = player.x - person.x;
      const dy = player.y - person.y;
      const dz = player.y3 - 0.12 - handY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance > 26 || distance < 1 || getMode() != 'walk') {
        continue;
      }
      const flightTime = distance / 14;
      const snowball = spawnBody(
        -5,
        person.x + (dx / distance) * 0.5,
        handY,
        -person.y - (dy / distance) * 0.5,
        (dx / flightTime) * 0.97,
        dz / flightTime + 4.9 * flightTime,
        (-dy / flightTime) * 0.97,
        4,
      );
      snowball.fr_ = 1;
      if (sound.hit) {
        sound.hit('throw', 0.4, context.pan(person.x, person.y));
      }
    }
    for (const unit of groupPools[looseGroups.findIndex((groupDef) => groupDef.k == -5)]) {
      const body = unit.b[0];
      if (!unit.on || body.wt != 4) {
        continue;
      }
      const dx = body.x - player.x;
      const dz = body.z + player.y;
      const dy = body.y - player.y3 + 0.35;
      if (dx * dx + dz * dz + dy * dy * 0.35 < 0.32) {
        releaseUnit(unit);
        if (sound.hit) {
          sound.hit('snow', 1, 0);
        }
        player.shake = 0.22;
        player.pitch += 0.05;
        if (!snowOverlay) {
          snowOverlay = document.createElement('div');
          snowOverlay.style.cssText =
            'position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0;background:radial-gradient(circle at 46% 44%,#f3f6fc 0 9%,#e6ecf6e6 13%,#e6ecf600 21%),radial-gradient(circle at 60% 36%,#f3f6fc 0 4%,#eef2f900 8%),radial-gradient(circle at 34% 62%,#f3f6fc 0 5%,#eef2f900 9%),radial-gradient(circle at 57% 66%,#f3f6fc 0 3%,#eef2f900 6%),radial-gradient(circle at 28% 30%,#f3f6fc 0 2.5%,#eef2f900 5%)';
          document.body.append(snowOverlay);
        }
        snowOverlay.animate(
          [
            {
              opacity: 0.95,
              transform: 'none',
            },
            {
              opacity: 0.9,
              offset: 0.35,
            },
            {
              opacity: 0,
              transform: 'translateY(9%)',
            },
          ],
          {
            duration: 1900,
            easing: 'ease-in',
          },
        );
        toast('Прилетело в ответ');
      }
    }
  };
  const applyWindForces = () => {
    driftBags();
    for (const body of bodies) {
      if (!body.on || !body.up || !body.T.lt) {
        continue;
      }
      context.wind(body.x, -body.z);
      const wind = context.W;
      const gain = (0.55 / 60) * (body.y < 0.4 ? 0.5 : 1);
      body.vx += (wind.x - body.vx) * gain * (wind.k + 0.15);
      body.vz += (-wind.y - body.vz) * gain * (wind.k + 0.15);
    }
  };
  let physicsAccumulator = 0;
  let needsSplatRepose = true;
  const birds = createBirdFlocks({
    ...context,
    bone: setSlotTransform,
    hide: hideSlot,
    ph: physics,
    bods: bodies,
    onRoad: isOnRoad,
    at: [context.birdAt, context.birdAt2],
    snd: playImpact,
  });
  const cloth = createClothSim({
    ...context,
    ph: physics,
    bods: bodies,
    units: groupPools[4],
    W: context.W,
    flap: (body, strength) => playImpact('flap', strength * 9, body.x, body.z),
  });
  const isMeshReady = () => {
    const userData = mesh.userData;
    return !!((userData.s && userData.s.ok_.r) || userData.m.userData.ok.v);
  };
  const looseProps = {
    ph: physics,
    seen: isMeshReady,
    home: (tile, spotIndex) => {
      if (!isMeshReady() || (tile.lu ? tile.lu[spotIndex] : -1) < 0) {
        return false;
      }
      const unit = groupPools[groupIndexByKind[tile.loose[spotIndex * 5]]].find(
        (unit) => unit.on && unit.e === tile && unit.i === spotIndex,
      );
      const body = unit && unit.b[0];
      return !!body && Math.abs(body.x - tile.loose[spotIndex * 5 + 1]) + Math.abs(body.z + tile.loose[spotIndex * 5 + 2]) < 0.12;
    },
    cloth,
    units: groupPools,
    toss: throwItem,
    bone: setSlotTransform,
    hide: hideSlot,
    birds,
    me: mesh,
    off: releaseUnit,
    place: placeUnit,
    spawn: spawnBody,
    boat: context.boatAt,
    get up() {
      return physics.nup;
    },
    walls: (x, y) => getWallSegments(tileOf(x, y)),
    push(x, y, feetY) {
      for (const body of bodies) {
        if (!body.on || body.T.m < 8 || body.y - body.T.R > feetY + 1.2 || body.y + body.T.R < feetY) {
          continue;
        }
        const dx = x - body.x;
        const dy = y + body.z;
        const reach = 0.3 + Math.min(0.36, body.T.R * 0.55);
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq < reach * reach && distanceSq > 0.000001) {
          const distance = Math.sqrt(distanceSq);
          const pushScale = ((reach - distance) * (body.T.m > 15 ? 0.55 : 0.3)) / distance;
          x += dx * pushScale;
          y += dy * pushScale;
        }
      }
      pushResult[0] = x;
      pushResult[1] = y;
      return pushResult;
    },
    step(dt, isIntroAllowed) {
      if (!(getMode() != 'sub' && (isIntroAllowed || getMode() != 'intro') && player.y3 < 90)) {
        mesh.userData.on = false;
        return;
      }
      mesh.userData.on = triangleCount > 0;
      throwCooldown -= dt;
      needsSplatRepose = false;
      if (Math.abs(player.x - originX) > 300 || Math.abs(-player.y - originZ) > 300) {
        const originX2 = Math.round(player.x);
        const originZ2 = Math.round(-player.y);
        for (let slot = 0; slot < slotCount; slot++) {
          if (boneData[slot * 16 + 15]) {
            boneData[slot * 16 + 12] += originX - originX2;
            boneData[slot * 16 + 14] += originZ - originZ2;
          }
        }
        originX = originX2;
        originZ = originZ2;
        worldMatrix.makeTranslation(originX, 0, originZ);
        needsBoneUpload = true;
      }
      if (getMode() != 'boat') {
        hideSlot(context.boatAt);
      }
      geometry.boundingSphere.center.set(player.x, 4, -player.y);
      const isRich = getRichness();
      mesh.userData.sh = isRich ? 1 : 0;
      world.fr = (isWinter() ? 0.55 : 1) * (1 - 0.3 * getConditions().wet);
      pumpWallGrids();
      refreshUnits();
      collectObstacles(dt);
      wakeTouched();
      hasActiveBodies = physics.nup;
      for (const body of bodies) {
        if (body.up) {
          hasActiveBodies = 1;
          break;
        }
      }
      physicsAccumulator = Math.min(physicsAccumulator + dt, 0.07);
      let stepCount = 0;
      for (; physicsAccumulator >= 1 / 60;) {
        physicsAccumulator -= 1 / 60;
        if (stepCount++ < 4) {
          applyWindForces();
          physics.step(isRich ? 120 : 60);
          if (impacts.length) {
            resolveImpacts();
          }
        }
      }
      spillUrns();
      hitPeople();
      updateGoal();
      updateSnowFight(dt);
      updateAlarms(dt);
      if ((hasActiveBodies || bowlingState < 0) && Math.abs(player.x - 64) < 40 && Math.abs(player.y + 41) < 40) {
        updateBowling(dt);
      }
      const alpha = physicsAccumulator * 60;
      for (const body of bodies) {
        if (body.up || body.was) {
          body.was = body.up;
          poseBody(body, body.up ? alpha : 1);
        } else if (!body.on && body.vis) {
          hideSlot(body.u);
        }
      }
      updateSnowSplats(dt);
      updateMelonSplats(dt);
      birds.step(dt);
      cloth.step(dt, context.time());
      for (const walker of walkers) {
        if (walker.hop > 0) {
          walker.jv -= 9.8 * dt;
          walker.hop += walker.jv * dt;
          if (walker.hop <= 0) {
            walker.hop = 0;
          }
        }
        if (walker.jolt > 0) {
          walker.jolt -= dt;
        }
      }
      if (needsReindex) {
        rebuildIndices();
      }
      if (needsBoneUpload) {
        needsBoneUpload = false;
        boneTexture.needsUpdate = true;
      }
    },
    mesh,
    get tris() {
      return [totalIndexCount / 3, triangleCount, slotCount, vertexCount];
    },
  };
  const pushResult = [0, 0];
  return looseProps;
}
