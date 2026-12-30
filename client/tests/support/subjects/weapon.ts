// @ts-nocheck
import { load } from '../load.ts';

const packTriangles = (count: number) => {
  const values = Int16Array.from({ length: count * 10 }, (_, i) => (i % 10 === 0 ? 0 : (i * 37) % 200));
  return Buffer.from(values.buffer).toString('base64');
};

const model = (frame: number, slide: number, magazine: number) => ({
  scale: 1000,
  palette: [[0.2, 0.2, 0.2]],
  parts: { frame: packTriangles(frame), slide: packTriangles(slide), magazine: packTriangles(magazine) },
});

/** Модели подставляет сборка. Здесь они крошечные, и у каждой детали своё число вершин: по нему видно, что нарисовано. */
const MODELS = {
  pistol: model(7, 1, 4), rifle: model(8, 2, 5), shotgun: model(9, 3, 6),
  ...Object.fromEntries(['beretta', 'mp9', 'apc9', 'scar', 'aa12', 'mrad', 'barrett'].map((name) => [name, model(20, 21, 22)])),
};
export const MESHES: Record<number, string> = {
  3: 'pistol slide', 6: 'rifle slide', 9: 'shotgun slide', 12: 'pistol magazine', 15: 'rifle magazine', 18: 'shotgun magazine',
  609: 'pistol frame', 360: 'rifle frame', 363: 'shotgun frame', 672: 'hand', 504: 'hand',
};

export const loadWeapon = async () => {
  const { createPools } = await load('src/world/blood-pools.ts');
  const { createPeople } = await load('src/people/index.ts');
  const { startWeapon } = await load('src/weapon/index.ts');
  const { everyFrame } = await load('src/shared/frame.ts');
  return {
    startWeapon(game: object, { witness, onShot, guests, askCrate, outfit, battle }: Record<string, unknown>) {
      const pools = createPools(game);
      const people = createPeople(game, { pools, crowd: () => undefined, car: () => null, guests });
      everyFrame(people.step);
      const weapon = startWeapon(game, { people, gunModels: MODELS, witness, onShot, askCrate, outfit, battle });
      return weapon && {
        ...weapon,
        draw(kit) {
          pools.draw(kit);
          weapon.draw(kit);
        },
      };
    },
  };
};
