import { load } from '../load.js';

export const loadTouch = async () => {
  const { startTouch } = await load('src/ui/touch.js');
  const { addButtons } = await load('src/ui/touch/buttons.js');
  const { keepPageScale } = await load('src/ui/touch/page-scale.js');
  return {
    start(parts) {
      keepPageScale();
      return startTouch({ ...parts, buttons: addButtons() });
    },
  };
};
