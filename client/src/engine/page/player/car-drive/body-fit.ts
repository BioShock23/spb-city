import { cityEnabled } from '../../../shared/driving/enabled.ts';
import { profile, hull } from '../../driving/garage.ts';
import { pushCircleOut } from './contacts.ts';
import type { CarGame } from '../car-drive.ts';
import type { Contacts } from './contacts.ts';
import type { GatherCollision } from './gather-collision.ts';

const sideProbeOffsets = [1.24, 0.84, 0.42, 0, -0.42, -0.84, -1.24];
const halfBodyWidth = 0.81;

/** круги, которыми покрыт кузов: вдоль, поперёк, радиус */
export const bodyProbes: (readonly number[])[] = cityEnabled ? hull : [
  ...sideProbeOffsets.map((along) => [along, 0, halfBodyWidth]),
  ...[
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ].map(([signAlong, signAcross]) => [signAlong * 1.77, signAcross * 0.52, 0.29]),
];

export type BodyFit = ReturnType<typeof createBodyFit>;

/** помещается ли кузов: касания препятствий и колёса над обрывом */
export function createBodyFit({ game, contacts, gatherCollision }: { game: CarGame; contacts: Contacts; gatherCollision: GatherCollision }) {
  const isDropOrStep = (x: number, y: number, ground: number) => {
    const height = game.ground(x, y, ground + 0.35);
    return height === null || height < ground - 0.8 || height > ground + 0.78;
  };
  const isWheelOverEdge = (x: number, y: number, heading: number, ground: number) => {
    const sinHeading = Math.sin(heading);
    const cosHeading = Math.cos(heading);
    if (cityEnabled) return profile.wheels.some(([across, along]) =>
      isDropOrStep(x + sinHeading * along + cosHeading * across, y + cosHeading * along - sinHeading * across, ground));
    for (const along of [1.7, -1.7]) {
      for (const across of [0.62, -0.62]) {
        if (isDropOrStep(x + sinHeading * along + cosHeading * across, y + cosHeading * along - sinHeading * across, ground)) {
          return true;
        }
      }
    }
    return false;
  };
  const canPlaceCar = (x: number, y: number, heading: number, ground: number) => {
    gatherCollision(x, y, ground, 4);
    for (const [along, across, radius] of bodyProbes) {
      if (
        pushCircleOut(
          contacts,
          x + Math.sin(heading) * along + Math.cos(heading) * across,
          y + Math.cos(heading) * along - Math.sin(heading) * across,
          radius + 0.12,
        )
      ) {
        return false;
      }
    }
    return !isWheelOverEdge(x, y, heading, ground);
  };
  const hitAt = (x: number, y: number, heading: number, ground: number) => {
    gatherCollision(x, y, ground, 4);
    let worstHit = 0;
    for (const [along, across, radius] of bodyProbes) {
      worstHit = Math.max(
        worstHit,
        pushCircleOut(
          contacts,
          x + Math.sin(heading) * along + Math.cos(heading) * across,
          y + Math.cos(heading) * along - Math.sin(heading) * across,
          radius - 0.03,
        ),
      );
    }
    return worstHit || (isWheelOverEdge(x, y, heading, ground) ? 1 : 0);
  };
  return { isDropOrStep, isWheelOverEdge, canPlaceCar, hitAt };
}
