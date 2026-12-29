// @ts-nocheck
import { load } from '../load.ts';

export const loadTouch = async () => {
  const { startTouch } = await load('src/ui/touch.ts');
  const { addButtons } = await load('src/ui/touch/buttons.ts');
  const { keepPageScale } = await load('src/ui/touch/page-scale.ts');
  return {
    start(parts) {
      keepPageScale();
      return startTouch({ ...parts, buttons: addButtons() });
    },
  };
};
