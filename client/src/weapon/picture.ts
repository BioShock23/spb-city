// @ts-nocheck
import { toClip } from '../shared/clip.ts';
import { clamp } from '../shared/math.ts';
import { reticleAt } from './aim.ts';
import { WEAPONS } from './catalog.ts';
import { lightFor, smokeColor } from './light.ts';
import { placeFallenMagazine, placeFreeHand, placeParts } from './parts.ts';
import { forwardOf, lensFor, pointOn } from './projection.ts';
import { flashQuads, lensQuad, reticleQuad, tracerQuads } from './quads.ts';
import { puffQuads, wispQuads } from './smoke.ts';

const LENS_OPENS = [0.5, 0.85];

/** Сетки оружия уходят на видеокарту, когда его впервые берут в руки. */
const createMeshes = (renderer, models) => {
  const uploaded = {};
  return (name: number) => (uploaded[name] ??= Object.fromEntries(Object.entries(models[name]()).map(([part, data]) => [part, renderer.upload(data)])));
};

/** Рисует один кадр оружия снизу вверх: следы пуль, дым, оружие, рука, метка прицела, падающие магазины, вспышка. */
export const createPicture = (game, renderer, models) => {
  const meshes = createMeshes(renderer, models);
  const project = (point) => toClip(game.camera, point);

  const drawSmoke = ({ puffs, wisps }, light, aspect: number) => {
    const view = { toClip: project, zoom: game.camera.projectionMatrix.elements[5], aspect };
    const color = smokeColor(light);
    renderer.drawSmoke(puffQuads(puffs, view, color), true);
    renderer.drawSmoke(wispQuads(wisps, view, color), false);
  };

  const drawReticle = (view, held, aim: number, lens: number[]) => {
    const at = view.reticle && reticleAt(view, pointOn(held, view.sight), forwardOf(held), aim);
    renderer.drawReticle(at ? reticleQuad(at, view.reticle, lens) : []);
  };

  /** Окуляр прозрачен: сквозь него виден город, приближенный камерой. */
  const drawLens = (view, held, aim: number, lens: number[]) => {
    const [from, to] = LENS_OPENS;
    const open = clamp((aim - from) / (to - from), 0, 1);
    const center = pointOn(held, view.sight);
    const at = open > 0 && reticleAt(view, center, forwardOf(held), aim);
    renderer.drawLens(at ? lensQuad(center, { ...view.lens, mark: [at[0] - center[0], at[1] - center[1]], open }, lens) : []);
  };

  const drawFlash = (weapon, held, { flash, flashTurn }, aim: number, lens: number[]) => {
    const size = weapon.flash * (1 - 0.45 * aim) * (0.75 + Math.random() * 0.5);
    renderer.drawGlow(flashQuads({ center: pointOn(held, weapon.muzzle), size, turn: flashTurn, strength: flash }, lens), aim > 0.5);
  };

  /** Деталь магазина зависит от модуля, а сдвигают её одинаково. */
  const fitModules = ({ magazine: placed, ...gun }, { magazine, parts: fitted }) =>
    ({ ...gun, ...Object.fromEntries(fitted.map((part) => [part, {}])), [magazine]: placed });

  /** modules: что навешано на оружие: magazine, деталь в шахте, hand, левая рука, и parts, остальные детали. */
  return ({ state, weapon, modules, stance, held, view, magazine, freeHand, aim, smoke, fallen }) => {
    const lens = lensFor({ width: innerWidth, height: innerHeight });
    const aspect = innerWidth / innerHeight;
    const scene = { lens, light: lightFor(game.camera, game.sharedUniforms.uSun.value, game.getConditions), flash: stance.flash * 3 };
    const drawParts = (name: number, placed) => renderer.drawParts(meshes(name), { ...placed, ...scene });

    renderer.clear();
    renderer.drawGlow(state.tracers.flatMap((tracer) => tracerQuads(tracer, project, aspect)));
    drawSmoke(smoke, scene.light, aspect);
    const { gun, hand } = placeParts(weapon, state, stance, magazine);
    drawParts(state.name, { ...held, parts: fitModules(gun, modules) });
    const free = freeHand.share > 0.01 && placeFreeHand(weapon, held, stance, freeHand.place, freeHand.share);
    if (free || hand) drawParts(state.name, { ...held, ...free, parts: { [modules.hand]: free ? free.parts.hand : hand } });
    (view.lens ? drawLens : drawReticle)(view, held, aim, lens);
    for (const item of fallen) {
      const { parts, ...place } = placeFallenMagazine(WEAPONS[item.name], item);
      drawParts(item.name, { ...place, parts: { [item.part]: parts.magazine } });
    }
    if (stance.flash) drawFlash(weapon, held, stance, aim, lens);
  };
};
