import { choose, load, runLegacy } from '../load.js';

export const loadTouch = () => choose({
  legacy() {
    window.__weapon = undefined;
    runLegacy('touch');
    return {
      start({ weapon, look, car }, clock) {
        Object.defineProperty(window, '__car', { value: car, configurable: true, writable: true });
        window.__look = look;
        window.__weapon = weapon;
        clock.frame(100);
      },
    };
  },
  async modules() {
    const { startTouch } = await load('src/ui/touch.js');
    const { addButtons } = await load('src/ui/touch/buttons.js');
    const { keepPageScale } = await load('src/ui/touch/page-scale.js');
    return {
      start(parts) {
        keepPageScale();
        return startTouch({ ...parts, buttons: addButtons() });
      },
    };
  },
});
