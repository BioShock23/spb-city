import { load } from '../load.js';

/** createPeople(game, { pools, crowd, car }): crowd и car это функции, движок меняет толпу и машину по ходу игры. */
export const loadPeople = async () => {
  const { createPeople } = await load('src/people/index.js');
  return { createPeople };
};
