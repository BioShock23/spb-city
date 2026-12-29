import { toClip } from '../shared/clip.js';
import { reticleAt } from './aim.js';
import { WEAPONS } from './catalog.js';
import { lightFor, smokeColor } from './light.js';
import { placeFallenMagazine, placeFreeHand, placeParts } from './parts.js';
import { forwardOf, lensFor, pointOn } from './projection.js';
import { flashQuads, reticleQuad, tracerQuads } from './quads.js';
import { puffQuads, wispQuads } from './smoke.js';

const uploadModels = (renderer, models) =>
  Object.fromEntries(Object.keys(WEAPONS).map((name) =>
    [name, Object.fromEntries(Object.entries(models[name]()).map(([part, data]) => [part, renderer.upload(data)]))]));

/** Рисует один кадр оружия снизу вверх: следы пуль, дым, оружие, рука, метка прицела, падающие магазины, вспышка. */
export const createPicture = (game, renderer, models) => {
  const meshes = uploadModels(renderer, models);
  const project = (point) => toClip(game.cam, point);

  const drawSmoke = ({ puffs, wisps }, light, aspect) => {
    const view = { toClip: project, zoom: game.cam.projectionMatrix.elements[5], aspect };
    const color = smokeColor(light);
    renderer.drawSmoke(puffQuads(puffs, view, color), true);
    renderer.drawSmoke(wispQuads(wisps, view, color), false);
  };

  const drawReticle = (view, held, aim, lens) => {
    const at = reticleAt(view, pointOn(held, view.sight), forwardOf(held), aim);
    renderer.drawReticle(at ? reticleQuad(at, view.reticle, lens) : []);
  };

  const drawFlash = (weapon, held, { flash, flashTurn }, aim, lens) => {
    const size = weapon.flash * (1 - 0.45 * aim) * (0.75 + Math.random() * 0.5);
    renderer.drawGlow(flashQuads({ center: pointOn(held, weapon.muzzle), size, turn: flashTurn, strength: flash }, lens), aim > 0.5);
  };

  return ({ state, stance, held, view, magazine, freeHand, aim, smoke, fallen }) => {
    const weapon = WEAPONS[state.name];
    const lens = lensFor({ width: innerWidth, height: innerHeight });
    const aspect = innerWidth / innerHeight;
    const scene = { lens, light: lightFor(game.cam, game.G.uSun.value, game.cur), flash: stance.flash * 3 };
    const drawParts = (name, placed) => renderer.drawParts(meshes[name], { ...placed, ...scene });

    renderer.clear();
    renderer.drawGlow(state.tracers.flatMap((tracer) => tracerQuads(tracer, project, aspect)));
    drawSmoke(smoke, scene.light, aspect);
    const { gun, hand } = placeParts(weapon, state, stance, magazine);
    drawParts(state.name, { ...held, parts: gun });
    if (freeHand.share > 0.01) drawParts(state.name, placeFreeHand(weapon, held, stance, freeHand.place, freeHand.share));
    else if (hand) drawParts(state.name, { ...held, parts: { hand } });
    drawReticle(view, held, aim, lens);
    for (const item of fallen) drawParts(item.name, placeFallenMagazine(WEAPONS[item.name], item));
    if (stance.flash) drawFlash(weapon, held, stance, aim, lens);
  };
};
