import { choose, load, runLegacy } from '../load.js';

const expose = (name, get) => Object.defineProperty(window, name, { get, configurable: true });

/** createPeople(game, { pools, crowd, car }): crowd и car это функции, движок меняет толпу и машину по ходу игры. */
export const loadPeople = () => choose({
  legacy() {
    runLegacy('people');
    return {
      createPeople(game, { pools, crowd, car }) {
        window.__createPools = () => pools;
        expose('__crowd', crowd);
        expose('__car', () => ({ car: car() }));
        return window.__createPeople(game);
      },
    };
  },
  async modules() {
    const { createPeople } = await load('src/people/index.js');
    return { createPeople };
  },
});
