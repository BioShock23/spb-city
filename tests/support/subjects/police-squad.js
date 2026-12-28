import { choose, load, runLegacy } from '../load.js';

/** createSquad(game, people): people.fallen знает, кто из фигур убит. */
export const loadPoliceSquad = () => choose({
  legacy() {
    runLegacy('police-squad');
    return {
      createSquad(game, people) {
        window.__weapon = { people };
        return window.__createSquad(game);
      },
    };
  },
  modules: () => load('src/police/squad.js'),
});
