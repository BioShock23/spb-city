import { vectorLength } from '../../shared/math/vector-length.ts';
import { clamp, lerp } from '../../shared/math/scalar.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { SignalPost } from '../../shared/traffic/signals.ts';
import type { PassengerTram } from '../people/tram-passengers.ts';
import type { City } from '../../shared/city/decode.ts';
import type { StreetNode } from '../../shared/city/decode/roads-and-water.ts';
import type { MotionOwner } from '../render/post-pipeline/motion.ts';

/** трамвай на линии */
export interface StreetTram extends PassengerTram {
  /** точки пути: x, y, расстояние от начала */
  path: number[][];
  used: Set<ArrayLike<number>>;
  last: ArrayLike<number>;
  yaw?: number;
  headingX: number;
  headingY: number;
  /** сколько метров до помехи на пути */
  blockDistance?: number;
  blockCheckTimer?: number;
  signalCheckTimer?: number;
  nextSignal?: SignalPost | null;
  isWaitingLight?: Flag;
  /** сколько ещё не звонить, с */
  bell?: number;
  /** 1: внутри игрок */
  in?: number;
  prefersStraight?: number;
  /** смаз движения каждой секции */
  sectionMotion?: MotionOwner[];
  sectionHalfLength?: number;
  acceleration?: number;
  previousSpeed?: number;
  sparkAge?: number;
}

type TramTrack = ArrayLike<number>;

/** все трамваи и вызов нового */
export interface StreetTrams extends Omit<Array<StreetTram>, 'at'> {
  at: (tram: PassengerTram, distance: number) => number[];
  spawn: (playerX: number, playerY: number, keepAway?: Flag) => void;
  /** подаёт трамвай к точке */
  call: (x: number, y: number, heading: number) => StreetTram | null;
  step: (
    dt: number,
    player: { x: number; y: number },
    isPlayerInTheWay: Flag,
    groundHeight: (x: number, y: number, z: number) => number | null,
    ringBell: (tram: StreetTram, isDoors?: number) => void,
  ) => void;
  warm?: number;
  findBlockDistance?: (tram: StreetTram) => number;
  free?: (x: number, y: number) => boolean;
  signals?: SignalPost[];
  lightStateOf?: (phase: number) => number;
}

/** трамваи: выбор пути, остановки, светофоры, торможение перед препятствиями */
export function createTrams(city: City) {
  const tracksByStart = new Map<number, TramTrack[]>();
  const startKey = (x: number, y: number) => Math.round(x) * 200003 + Math.round(y);
  const trams = [] as unknown as StreetTrams;
  for (const track of city.tram) {
    if (track.length < 4) {
      continue;
    }
    const key = startKey(track[0], track[1]);
    let bucket = tracksByStart.get(key);
    if (!bucket) {
      tracksByStart.set(key, (bucket = []));
    }
    bucket.push(track);
  }
  const pickNextTrack = (track: TramTrack, usedTracks: Set<TramTrack>, preferStraight?: Flag) => {
    const coordinateCount = track.length;
    const endX = track[coordinateCount - 2];
    const endY = track[coordinateCount - 1];
    const directionX = endX - track[coordinateCount - 4];
    const directionY = endY - track[coordinateCount - 3];
    const directionLength = vectorLength(directionX, directionY) || 1;
    const candidates: [alignment: number, track: TramTrack][] = [];
    for (let dx = -1; dx < 2; dx++) {
      for (let dy = -1; dy < 2; dy++) {
        for (const candidate of tracksByStart.get(startKey(endX + dx, endY + dy)) || []) {
          if (candidate === track || usedTracks.has(candidate) || vectorLength(candidate[0] - endX, candidate[1] - endY) > 1.6) {
            continue;
          }
          const candidateDx = candidate[2] - candidate[0];
          const candidateDy = candidate[3] - candidate[1];
          const alignment =
            (candidateDx * directionX + candidateDy * directionY) / directionLength / (vectorLength(candidateDx, candidateDy) || 1);
          if (alignment > 0.35) {
            candidates.push([alignment, candidate]);
          }
        }
      }
    }
    if (candidates.length) {
      candidates.sort((a, b) => b[0] - a[0]);
      return candidates[preferStraight || Math.random() < 0.7 ? 0 : (Math.random() * candidates.length) | 0][1];
    }
    return null;
  };
  const appendTrack = (tram: StreetTram, track: TramTrack) => {
    for (let i = tram.path.length ? 2 : 0; i < track.length; i += 2) {
      const pointCount = tram.path.length;
      if (pointCount) {
        const lastPoint = tram.path[pointCount - 1];
        const stepLength = vectorLength(track[i] - lastPoint[0], track[i + 1] - lastPoint[1]);
        if (stepLength < 0.05) {
          continue;
        }
        tram.path.push([track[i], track[i + 1], lastPoint[2] + stepLength]);
      } else {
        tram.path.push([track[i], track[i + 1], 0]);
      }
    }
    tram.last = track;
    tram.used.add(track);
  };
  const pointAt = (tram: PassengerTram, distance: number) => {
    const path = (tram as StreetTram).path;
    let low = 0;
    let high = path.length - 1;
    for (; high - low > 1;) {
      const middle = (low + high) >> 1;
      if (path[middle][2] <= distance) {
        low = middle;
      } else {
        high = middle;
      }
    }
    const before = path[low];
    const after = path[high];
    const t = clamp((distance - before[2]) / (after[2] - before[2] || 1), 0, 1);
    return [lerp(before[0], after[0], t), lerp(before[1], after[1], t)];
  };
  const cellKey = (x: number, y: number) => Math.floor(x / 20) * 4099 + Math.floor(y / 20);
  const stopsByCell = new Map<number, StreetNode[]>();
  for (const stop of city.streetNodes) {
    if (stop[0] == 2) {
      const key = cellKey(stop[1], stop[2]);
      if (stopsByCell.has(key)) {
        stopsByCell.get(key)!.push(stop);
      } else {
        stopsByCell.set(key, [stop]);
      }
    }
  }
  const findNextStop = (tram: StreetTram) => {
    const pathLength = tram.path[tram.path.length - 1][2];
    const searchEnd = Math.min(pathLength - 20, tram.pathDistance + 620);
    for (let distance = tram.pathDistance + 140; distance < searchEnd; distance += 5) {
      const point = pointAt(tram, distance);
      const aheadPoint = pointAt(tram, distance + 2);
      const stepLength = vectorLength(aheadPoint[0] - point[0], aheadPoint[1] - point[1]) || 1;
      const directionX = (aheadPoint[0] - point[0]) / stepLength;
      const directionY = (aheadPoint[1] - point[1]) / stepLength;
      for (let cellX = -1; cellX < 2; cellX++) {
        for (let cellY = -1; cellY < 2; cellY++) {
          for (const stop of stopsByCell.get(cellKey(point[0] + cellX * 20, point[1] + cellY * 20)) || []) {
            const dx = stop[1] - point[0];
            const dy = stop[2] - point[1];
            const along = dx * directionX + dy * directionY;
            const across = dx * directionY - dy * directionX;
            if (Math.abs(along) < 2.6 && across > -2 && across < 13) {
              tram.no = 0;
              tram.stopSideDistance = across;
              return distance + 3;
            }
          }
        }
      }
    }
    tram.no = 1;
    return Math.max(searchEnd - 140, tram.pathDistance + 60);
  };
  const pathLengthOf = (tram: StreetTram) => tram.path[tram.path.length - 1][2];
  trams.at = pointAt;
  trams.spawn = (playerX: number, playerY: number, keepAway?: Flag) => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const track = city.tram[(Math.random() * city.tram.length) | 0];
      const pointOffset = ((Math.random() * (track.length / 2)) | 0) * 2;
      const distance = vectorLength(track[pointOffset] - playerX, track[pointOffset + 1] - playerY);
      if (distance > 620 || (keepAway && distance < 260) || track.length < 4) {
        continue;
      }
      const tram = {
        path: [],
        used: new Set(),
        speed: 6,
        wait: 0,
        stopDistance: 300 + Math.random() * 300,
        colorSeed: Math.random(),
        z: null,
      } as unknown as StreetTram;
      appendTrack(tram, track);
      for (let i = 0; i < 60 && pathLengthOf(tram) < 900; i++) {
        const next = pickNextTrack(tram.last, tram.used);
        if (!next) {
          break;
        }
        appendTrack(tram, next);
      }
      if (pathLengthOf(tram) < 90) {
        continue;
      }
      let startDistance = 0;
      for (const point of tram.path) {
        if (vectorLength(point[0] - track[pointOffset], point[1] - track[pointOffset + 1]) < 0.3) {
          startDistance = point[2];
        }
      }
      tram.pathDistance = clamp(startDistance, 30, pathLengthOf(tram) - 40);
      if (!(
        trams.some((otherTram) => {
          const position = pointAt(tram, tram.pathDistance);
          return vectorLength(otherTram.x - position[0], otherTram.y - position[1]) < 60;
        }) ||
        (trams.free && [12, 0, -12, -24].some((offset) => !trams.free!(...(pointAt(tram, Math.max(0, tram.pathDistance + offset)) as [number, number]))))
      )) {
        trams.push(tram);
        return;
      }
    }
  };
  trams.call = (x: number, y: number, heading: number) => {
    let bestDistance = 1000000000;
    let best: [track: TramTrack, pointOffset: number] | null = null;
    for (const track of city.tram) {
      for (let i = 0; i < track.length - 2; i += 2) {
        const distance = vectorLength(track[i] - x, track[i + 1] - y);
        if (!(distance > bestDistance || Math.cos(Math.atan2(track[i + 2] - track[i], track[i + 3] - track[i + 1]) - heading) < 0.7)) {
          bestDistance = distance;
          best = [track, i];
        }
      }
    }
    if (!best) {
      return null;
    }
    const [track, pointOffset] = best;
    const tram = {
      path: [],
      used: new Set(),
      speed: 0,
      wait: 3,
      stopDistance: 420,
      colorSeed: Math.random(),
      z: null,
      prefersStraight: 1,
    } as unknown as StreetTram;
    appendTrack(tram, track);
    for (let i = 0; i < 60 && pathLengthOf(tram) < 900; i++) {
      const next = pickNextTrack(tram.last, tram.used, 1);
      if (!next) {
        break;
      }
      appendTrack(tram, next);
    }
    tram.pathDistance = 30;
    for (const point of tram.path) {
      if (vectorLength(point[0] - track[pointOffset], point[1] - track[pointOffset + 1]) < 0.3) {
        tram.pathDistance = Math.max(30, point[2]);
      }
    }
    tram.stopDistance = findNextStop(tram);
    for (let tramIndex = trams.length - 1; tramIndex >= 0; tramIndex--) {
      const otherTram = trams[tramIndex];
      if (otherTram.x === undefined || vectorLength(otherTram.x - x, otherTram.y - y) < 70) {
        trams.splice(tramIndex, 1);
      }
    }
    trams.push(tram);
    return tram;
  };
  let spawnTimer = 0;
  trams.step = (dt, player, isPlayerInTheWay, groundHeight, ringBell) => {
    let spawnAttempts = 0;
    if (!trams.warm || (spawnTimer -= dt) < 0) {
      for (spawnTimer = 0.33; trams.length < 7 && spawnAttempts++ < (trams.warm ? 1 : 3);) {
        trams.spawn(player.x, player.y, trams.warm);
      }
      if (trams.length > 4 || spawnAttempts > 2) {
        trams.warm = 1;
      }
    }
    for (let tramIndex = trams.length - 1; tramIndex >= 0; tramIndex--) {
      const tram = trams[tramIndex];
      let targetSpeed = 9.5;
      if (tram.wait > 0) {
        tram.wait -= dt;
        targetSpeed = 0;
        if (tram.wait <= 0 && tram.distance < 160) {
          ringBell(tram);
        }
      } else if (tram.pathDistance > tram.stopDistance && tram.no) {
        tram.stopDistance = findNextStop(tram);
      } else if (tram.pathDistance > tram.stopDistance) {
        tram.stopDistance = findNextStop(tram);
        tram.wait = tram.in ? 6 : 9;
        if (tram.in) {
          ringBell(tram, 1);
        }
      }
      if (!tram.no && tram.stopDistance - tram.pathDistance < 26) {
        targetSpeed = Math.min(targetSpeed, 1.5 + (tram.stopDistance - tram.pathDistance) * 0.32);
      }
      if (isPlayerInTheWay && tram.x !== undefined) {
        const dx = player.x - tram.x;
        const dy = player.y - tram.y;
        const ahead = dx * tram.headingX + dy * tram.headingY;
        if (ahead > 0 && ahead < 16 && Math.abs(dx * tram.headingY - dy * tram.headingX) < 1.9) {
          targetSpeed = 0;
          if (!(tram.bell! > 0)) {
            ringBell(tram);
            tram.bell = 2.2;
          }
        }
      }
      tram.bell = (tram.bell || 0) - dt;
      for (const otherTram of trams) {
        if (otherTram === tram || otherTram.x === undefined) {
          continue;
        }
        const dx = otherTram.x - tram.x;
        const dy = otherTram.y - tram.y;
        const ahead = dx * tram.headingX + dy * tram.headingY;
        if (ahead > 0 && ahead < 44 && Math.abs(dx * tram.headingY - dy * tram.headingX) < 1.6) {
          targetSpeed = 0;
        }
      }
      if (trams.findBlockDistance && tram.x !== undefined) {
        if ((tram.blockCheckTimer = (tram.blockCheckTimer || 0) - dt) < 0) {
          tram.blockCheckTimer = 0.15;
          tram.blockDistance = trams.findBlockDistance(tram);
        } else {
          tram.blockDistance! -= tram.speed * dt;
        }
        if (tram.blockDistance! < 60) {
          targetSpeed = Math.min(targetSpeed, Math.sqrt(3.4 * Math.max(0, tram.blockDistance! - 3.5)));
        }
      }
      tram.isWaitingLight = 0;
      if (trams.signals && tram.x !== undefined) {
        if ((tram.signalCheckTimer = (tram.signalCheckTimer || 0) - dt) < 0) {
          tram.signalCheckTimer = 0.25;
          let bestSignalDistance = 52;
          tram.nextSignal = null;
          for (const signal of trams.signals) {
            const dx = signal[0] - tram.x;
            const dy = signal[1] - tram.y;
            if (dx > 52 || dx < -52 || dy > 52 || dy < -52 || signal[3] * tram.headingX + signal[4] * tram.headingY < 0.86) {
              continue;
            }
            const distanceToLine = dx * signal[3] + dy * signal[4];
            if (distanceToLine > -0.8 && distanceToLine < bestSignalDistance && Math.abs(dx * signal[4] - dy * signal[3]) < signal[5] + 5) {
              bestSignalDistance = distanceToLine;
              tram.nextSignal = signal;
            }
          }
        }
        const signal = tram.nextSignal;
        if (signal) {
          const distanceToLine = (signal[0] - tram.x) * signal[3] + (signal[1] - tram.y) * signal[4] - 1.2;
          const lightState = trams.lightStateOf!(signal[6]);
          if (
            distanceToLine > -1.5 &&
            lightState != 2 &&
            tram.speed * tram.speed < 2 * (lightState ? 3 : 4.6) * Math.max(0.12, distanceToLine)
          ) {
            targetSpeed = Math.min(targetSpeed, distanceToLine < 0.5 ? 0 : Math.sqrt(4 * distanceToLine));
            if (distanceToLine < 20) {
              tram.isWaitingLight = 1;
            }
          }
        }
      }
      tram.speed += clamp(targetSpeed - tram.speed, (tram.isWaitingLight || tram.blockDistance! < 9 ? -4.6 : -3.5) * dt, 1.1 * dt);
      tram.speed = Math.max(0, tram.speed);
      tram.pathDistance += tram.speed * dt;
      if (tram.pathDistance > pathLengthOf(tram) - 60) {
        const next = pickNextTrack(tram.last, tram.used, tram.prefersStraight);
        if (next) {
          appendTrack(tram, next);
        } else if (tram.pathDistance > pathLengthOf(tram) - 2) {
          trams.splice(tramIndex, 1);
          continue;
        }
      }
      tram.sections ||= [
        [0, 0, 0],
        [0, 0, 0],
      ];
      for (let sectionIndex = 0; sectionIndex < 2; sectionIndex++) {
        const sectionOffset = sectionIndex * 14.1;
        const frontPoint = pointAt(tram, Math.max(0, tram.pathDistance - sectionOffset - 2.4));
        const rearPoint = pointAt(tram, Math.max(0, tram.pathDistance - sectionOffset - 10.6));
        const section = tram.sections[sectionIndex];
        section[0] = (frontPoint[0] + rearPoint[0]) / 2;
        section[1] = (frontPoint[1] + rearPoint[1]) / 2;
        section[2] = Math.atan2(frontPoint[0] - rearPoint[0], frontPoint[1] - rearPoint[1]);
      }
      const frontSection = tram.sections[0];
      tram.yaw = frontSection[2];
      tram.headingX = Math.sin(frontSection[2]);
      tram.headingY = Math.cos(frontSection[2]);
      tram.x = frontSection[0] + tram.headingX * 4;
      tram.y = frontSection[1] + tram.headingY * 4;
      tram.distance = vectorLength(tram.x - player.x, tram.y - player.y);
      const groundZ = groundHeight(frontSection[0], frontSection[1], (tram.z ?? 10) + 1.5);
      tram.z = tram.z == null ? (groundZ ?? 0) : lerp(tram.z, groundZ ?? tram.z, Math.min(1, dt * 3));
      if (tram.distance > 760) {
        trams.splice(tramIndex, 1);
      }
    }
  };
  return trams;
}
