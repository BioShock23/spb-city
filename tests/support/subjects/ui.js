import { load } from '../load.js';

export const loadMenu = async () => {
  const { startMenu } = await load('src/ui/menu.js');
  return { start: (game) => startMenu(game) };
};
