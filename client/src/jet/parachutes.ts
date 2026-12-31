import { startAir } from '../battle/air/index.ts';
import { createPilot } from '../net/pilot.ts';
import { everyFrame } from '../shared/frame.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Net } from '../net/index.ts';

const LONGEST = 0.1;
const ALONE = -1;

/** Без сети в небе только сам игрок, и рисовать его фигуру некому. */
const skyOfOne = (game: Game) => {
  const watch = createPilot(game, () => ALONE);
  let pilot = watch.step(0);
  return {
    step: (dt: number) => (pilot = watch.step(dt)),
    sky: { pilot: () => pilot, around: () => [], figures: { drawn: () => false } } as unknown as Pick<Net, 'pilot' | 'around' | 'figures'>,
  };
};

/** Парапланы и ветер в городе: те же, что в бою, только без самолёта. */
export const startParachutes = (game: Game, net: Net | null) => {
  const alone = net ? null : skyOfOne(game);
  const air = startAir(game, { round: { plane: () => null }, net: net ?? alone!.sky, now: () => performance.now() });
  let previous = performance.now();
  everyFrame((now) => {
    const dt = Math.min(LONGEST, Math.max(0, now - previous) / 1000);
    previous = now;
    alone?.step(dt);
    air.step(now, dt);
  });
  return air.draw;
};
