import { clamp } from '../../../shared/math/scalar.ts';
import { waveHeight } from '../../water/waves.ts';
import { FIRST_SHIP_KIND, rowboatKinds, shipSpecs } from '../ships.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Player } from '../../player/placement.ts';
import type { Ship } from '../ships.ts';
import type { VehicleFrame } from '../vehicle-render.ts';
import type { PushVehicle } from './vehicle-pools.ts';

const { sin, cos } = Math;

const HYDROFOIL = 2;

const ROWBOAT = 7;

const boatModelKind = (boat: Ship, isMoored: Flag | undefined) =>
  boat.kind == ROWBOAT ? rowboatKinds.firstKind : FIRST_SHIP_KIND + boat.kind + (isMoored && boat.kind == 5 ? 1 : 0);

/** рисует суда: качает на волне, поднимает «Метеор» на крылья, машет вёслами */
export const createBoatDrawing = ({ player, frame, pushVehicle }: { player: Player; frame: VehicleFrame; pushVehicle: PushVehicle }) => {
  const isOutOfSight = (boat: Ship, distanceSq: number, isMoored: Flag | undefined) =>
    distanceSq > 4000000 || (isMoored && frame.isWinter && boat.kind % 5 == 0) || (boat.kind == ROWBOAT && distanceSq > 400000);

  const pushOars = (boat: Ship, hullHeight: number, sinHeading: number, cosHeading: number, distanceSq: number) => {
    boat.oarPhase = (boat.oarPhase || 0) + frame.dt * (0.9 + (boat.speed || 0) * 0.9);
    const oarSwing = 0.62 * cos(boat.oarPhase);
    const oarTilt = 0.1 + 0.13 * sin(boat.oarPhase);
    const oarHeight = hullHeight + 0.62;
    for (const oarAlong of [0.72, -0.43]) {
      for (const oarSide of [1, -1]) {
        pushVehicle(
          rowboatKinds.firstKind + 1,
          boat.x + sinHeading * oarAlong + cosHeading * oarSide * 0.84,
          oarHeight,
          boat.y + cosHeading * oarAlong - sinHeading * oarSide * 0.84,
          boat.heading + (oarSide > 0 ? 0 : Math.PI) + oarSide * oarSwing,
          1,
          1,
          1,
          boat.colorSeed,
          0,
          0,
          oarTilt,
          0,
          distanceSq,
          1000000000,
        );
      }
    }
  };

  const pushBoat = (boat: Ship, waterLevel: number, isMoored: Flag | undefined, distanceSq: number) => {
    const spec = shipSpecs[boat.kind]!;
    const sinHeading = sin(boat.heading);
    const cosHeading = cos(boat.heading);
    const probeLength = Math.min(spec.hullLength * 0.35, 9);
    const bowWave = waveHeight(boat.x + sinHeading * probeLength, boat.y + cosHeading * probeLength);
    const sternWave = waveHeight(boat.x - sinHeading * probeLength, boat.y - cosHeading * probeLength);
    const rightWave = waveHeight(boat.x + cosHeading * spec.w, boat.y - sinHeading * spec.w);
    const leftWave = waveHeight(boat.x - cosHeading * spec.w, boat.y + sinHeading * spec.w);
    const hullHeight = waterLevel + 0.04 + (bowWave + sternWave + rightWave + leftWave) * 0.16;
    const hullDip = boat.kind == HYDROFOIL ? 1 - clamp((boat.speed || 0) / 11, 0, 1) : 0;
    if (boat.kind == ROWBOAT && distanceSq < 40000) {
      pushOars(boat, hullHeight, sinHeading, cosHeading, distanceSq);
    }
    pushVehicle(
      boatModelKind(boat, isMoored),
      boat.x,
      hullHeight - hullDip * 1.05,
      boat.y,
      boat.heading,
      1,
      1,
      1,
      boat.colorSeed,
      0,
      (-(bowWave - sternWave) / probeLength) * 0.3 - (boat.kind == HYDROFOIL ? (1 - hullDip) * 0.012 : 0),
      ((leftWave - rightWave) / spec.w) * 0.16 - (boat.roll || 0),
      isMoored && frame.isWinter ? 18 : 10,
      distanceSq,
      frame.nearDistanceSq * 7,
    );
  };

  return function pushBoats(boats: Ship[], waterLevel: number, isMoored?: Flag) {
    for (const boat of boats) {
      const dx = boat.x - player.x;
      const dy = boat.y - player.y;
      const distanceSq = dx * dx + dy * dy + frame.altitudePenaltySq;
      if (!isOutOfSight(boat, distanceSq, isMoored)) {
        pushBoat(boat, waterLevel, isMoored, distanceSq);
      }
    }
  };
};
