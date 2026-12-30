import { load } from '../load.ts';
import type { startMenu as Start } from '../../../src/ui/menu.ts';
import type { WorldClock } from '../world.ts';

export const loadMenu = async (): Promise<{ start: (game: Parameters<typeof Start>[0], clock: WorldClock) => NonNullable<ReturnType<typeof Start>> }> => {
  const { startMenu } = await load('src/ui/menu.ts');
  return { start: (game) => startMenu(game) };
};
