import { createShotArrow, SHOT_ARROW_STYLE } from '../ui/shot-arrow.ts';
import { createStars } from './hud/stars.ts';
import { createStarsPlace } from './hud/stars-place.ts';
import { STYLE } from './hud/style.ts';
import type { Viewer } from '../shared/map-place.ts';
import type { WantedState } from './wanted.ts';

export const createHud = () => {
  const stars = createStars();
  const arrow = createShotArrow();
  const place = createStarsPlace();
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE + SHOT_ARROW_STYLE }));
  document.body.append(stars.root, arrow.root);
  return {
    struck: arrow.struck,
    show(wanted: WantedState, player: Viewer, dt: number) {
      if (wanted.level) place.step(dt);
      stars.show(wanted);
      arrow.show(player, dt);
    },
  };
};
