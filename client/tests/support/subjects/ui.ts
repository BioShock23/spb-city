// @ts-nocheck
import { load } from '../load.ts';

export const loadMenu = async () => {
  const { startMenu } = await load('src/ui/menu.ts');
  return { start: (game) => startMenu(game) };
};
