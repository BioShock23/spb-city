import { createShotArrow, SHOT_ARROW_STYLE } from '../ui/shot-arrow.js';
import { createStars } from './hud/stars.js';
import { createStarsPlace } from './hud/stars-place.js';
import { STYLE } from './hud/style.js';

export const createHud = () => {
  const stars = createStars();
  const arrow = createShotArrow();
  const place = createStarsPlace();
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE + SHOT_ARROW_STYLE }));
  document.body.append(stars.root, arrow.root);
  return {
    struck: arrow.struck,
    show(wanted, player, dt) {
      if (wanted.level) place.step(dt);
      stars.show(wanted);
      arrow.show(player, dt);
    },
  };
};
