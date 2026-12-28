import { choose, load, runLegacy } from '../load.js';

const HELPERS = ['pools', 'people', 'weapon-models', 'gun-sound', 'ammo', 'recoil', 'reload', 'smoke', 'shells', 'aim', 'sprint', 'hipfire'];

const packTriangles = (count) => {
  const values = Int16Array.from({ length: count * 10 }, (_, i) => (i % 10 === 0 ? 0 : (i * 37) % 200));
  return Buffer.from(values.buffer).toString('base64');
};

const model = (frame, slide, magazine) => ({
  scale: 1000,
  palette: [[0.2, 0.2, 0.2]],
  parts: { frame: packTriangles(frame), slide: packTriangles(slide), magazine: packTriangles(magazine) },
});

/** Модели подставляет сборка. Здесь они крошечные, и у каждой детали своё число вершин: по нему видно, что нарисовано. */
const MODELS = { pistol: model(7, 1, 4), rifle: model(8, 2, 5), shotgun: model(9, 3, 6) };
export const MESHES = {
  3: 'pistol slide', 6: 'rifle slide', 9: 'shotgun slide', 12: 'pistol magazine', 15: 'rifle magazine', 18: 'shotgun magazine',
  609: 'pistol frame', 360: 'rifle frame', 363: 'shotgun frame', 672: 'hand', 504: 'hand',
};

const runWaiting = (run) => {
  const usual = globalThis.setInterval;
  const waiting = [];
  globalThis.setInterval = (callback) => {
    waiting.push(callback);
    return -1;
  };
  run();
  globalThis.setInterval = usual;
  for (const callback of waiting) callback();
};

export const loadWeapon = () => {
  window.__gunModels = MODELS;
  return choose({
    legacy: () => ({
      startWeapon(game, { witness }) {
        Object.assign(window, { __weapon: undefined, __gunView: undefined, __crowd: undefined, __car: undefined, __police: { witness }, __spb: game });
        runLegacy(...HELPERS);
        runWaiting(() => runLegacy('weapon'));
        if (!window.__weapon) return null;
        const { sprint, ...weapon } = window.__weapon;
        return {
          ...weapon,
          boost: sprint.boost,
          view: window.__gunView,
          draw(kit) {
            window.__drawPools(kit);
            window.__drawAmmo(kit);
            window.__drawShells(kit);
          },
        };
      },
    }),
    async modules() {
      const { createPools } = await load('src/world/blood-pools.js');
      const { createPeople } = await load('src/people/index.js');
      const { startWeapon } = await load('src/weapon/index.js');
      const { everyFrame } = await load('src/shared/frame.js');
      return {
        startWeapon(game, { witness }) {
          const pools = createPools(game);
          const people = createPeople(game, { pools, crowd: () => undefined, car: () => null });
          everyFrame(people.step);
          const weapon = startWeapon(game, { people, gunModels: MODELS, witness });
          return weapon && {
            ...weapon,
            draw(kit) {
              pools.draw(kit);
              weapon.draw(kit);
            },
          };
        },
      };
    },
  });
};
