import { load } from '../load.ts';
import type { startTouch as Start } from '../../../src/ui/touch.ts';
import type { WorldClock } from '../world.ts';

type Parts = Omit<Parameters<typeof Start>[0], 'buttons'>;

export const loadTouch = async (): Promise<{ start: (parts: Parts, clock: WorldClock) => void }> => {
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
