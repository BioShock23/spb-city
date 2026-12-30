import { vectorLength } from '../../../shared/math/vector-length.ts';
import { sea, waveHeight } from '../waves.ts';
import type { Drops } from './drops.ts';
import type { Player } from '../../player/placement.ts';
import type { SharedUniforms } from '../../render/shared-uniforms.ts';
import type { WaterEffects } from '../surface-effects.ts';

/** прибой: волны наводнения о стены домов и течение об опоры мостов */
interface SurfParts {
  player: Player;
  globalUniforms: SharedUniforms;
  waterEffects: WaterEffects;
  getWallSegments: (tileIndex: number) => number[][];
  tileOf: (x: number, y: number) => number;
  isInBuilding: (x: number, y: number) => unknown;
  addDrop: Drops['addDrop'];
  burst: Drops['burst'];
}

export function createSurf({ player, globalUniforms, waterEffects, getWallSegments, tileOf, isInBuilding, addDrop, burst }: SurfParts) {
  const rand = Math.random;
  /** ближайшие стены: концы отрезка, длина, нормаль к игроку, расстояние */
  const surfWalls: number[][] = [];
  let surfTimer = 0;
  const addWall = (segment: number[]) => {
    const segmentLength = vectorLength(segment[2] - segment[0], segment[3] - segment[1]);
    if (segmentLength < 1.5) {
      return;
    }
    const t = Math.min(
      1,
      Math.max(
        0,
        ((player.x - segment[0]) * (segment[2] - segment[0]) + (player.y - segment[1]) * (segment[3] - segment[1])) /
          segmentLength /
          segmentLength,
      ),
    );
    const offX = segment[0] + (segment[2] - segment[0]) * t - player.x;
    const offY = segment[1] + (segment[3] - segment[1]) * t - player.y;
    const distance = vectorLength(offX, offY);
    if (distance > 55) {
      return;
    }
    let normalX = (segment[3] - segment[1]) / segmentLength;
    let normalY = -(segment[2] - segment[0]) / segmentLength;
    if (normalX * offX + normalY * offY > 0) {
      normalX = -normalX;
      normalY = -normalY;
    }
    if (!isInBuilding((segment[0] + segment[2]) / 2 + normalX * 0.8, (segment[1] + segment[3]) / 2 + normalY * 0.8)) {
      surfWalls.push([...segment.slice(0, 4), segmentLength, normalX, normalY, distance]);
    }
  };
  const findWalls = () => {
    surfWalls.length = 0;
    const tileKeys = new Set<number>();
    for (const dx of [-45, 45]) {
      for (const dy of [-45, 45]) {
        tileKeys.add(tileOf(player.x + dx, player.y + dy));
      }
    }
    for (const tileKey of tileKeys) {
      for (const segment of getWallSegments(tileKey)) {
        addWall(segment);
      }
    }
    surfWalls.sort((a, b) => a[7] - b[7]);
    surfWalls.length = Math.min(surfWalls.length, 16);
  };
  const splashWalls = (dt: number, waterLevel: number) => {
    surfTimer -= dt;
    if (surfTimer < 0 && surfWalls.length) {
      surfTimer = 0.09;
      for (let i = 0; i < 24; i++) {
        const wall = surfWalls[(rand() * surfWalls.length) | 0];
        if (rand() * 20 > wall[4]) {
          continue;
        }
        const t = rand();
        const x = wall[0] + (wall[2] - wall[0]) * t;
        const y = wall[1] + (wall[3] - wall[1]) * t;
        const dx = x - player.x;
        const dy = y - player.y;
        const distance = vectorLength(dx, dy);
        if (distance > 60 || dx * Math.sin(player.yaw) + dy * Math.cos(player.yaw) < distance * 0.4) {
          continue;
        }
        const wave = waveHeight(x, y);
        const normalX = wall[5];
        const normalY = wall[6];
        if (wave < 0.04) {
          continue;
        }
        const power = Math.min(3, 1.3 + wave * 4);
        for (let i = 0; i < 4; i++) {
          const spread = (i - 1.5) * 0.8;
          burst(
            x + normalX * 0.25 - normalY * spread,
            y + normalY * 0.25 + normalX * spread,
            waterLevel + wave,
            power * (0.5 + rand() * 0.6),
            normalX * 0.7,
            normalY * 0.7,
          );
        }
        waterEffects.splash(x + normalX, y + normalY, power * 0.8);
        break;
      }
    }
  };
  const splashPier = (waterLevel: number) => {
    let pier: number[] = null!;
    let bestDistance = 1000000000;
    for (let i = 0; i < 4; i++) {
      const candidate = waterEffects.pierWakes[(rand() * waterEffects.pierWakes.length) | 0];
      const distance = vectorLength(candidate[0] - player.x, candidate[1] - player.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        pier = candidate;
      }
    }
    const dx = pier[0] - player.x;
    const dy = pier[1] - player.y;
    if (vectorLength(dx, dy) < 130 && player.eyeHeight < 50) {
      const offset = (rand() * 2 - 1) * pier[4];
      const share = Math.abs(offset) / pier[4];
      for (let i = 0; i < 9; i++) {
        addDrop(
          pier[0] - pier[3] * offset - pier[2] * 0.5,
          waterLevel + 0.1,
          pier[1] + pier[2] * offset - pier[3] * 0.5,
          -pier[2] * (0.8 - share) - ((pier[3] * offset) / pier[4]) * 2.4,
          1.6 + rand() * 3.4,
          -pier[3] * (0.8 - share) + ((pier[2] * offset) / pier[4]) * 2.4,
          i % 3 ? 0.05 + rand() * 0.1 : 0.5 + rand() * 0.7,
        );
      }
    }
  };
  const splashPiers = (dt: number, waterLevel: number) => {
    if (sea.waveStrength > 0.3 && globalUniforms.uWinter.value < 0.5 && (surfTimer -= dt) < 0 && waterEffects.pierWakes.length) {
      surfTimer = 0.04;
      splashPier(waterLevel);
    }
  };
  return { findWalls, splashWalls, splashPiers };
}
