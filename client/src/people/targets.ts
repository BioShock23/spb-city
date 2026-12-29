// @ts-nocheck
import { bodyLine } from './body.ts';
import { hitCapsule, hitCylinder } from './hits.ts';
import { isChild } from './man.ts';

const BODY_RADIUS = 0.27;
const SCENE_FAR = 200;

/** В кого попадает луч: прохожие, люди уличных сцен и уже упавшие. */
export const createTargets = (game, { crowd, fallen, guests }) => {
  const crowdTargets = () =>
    crowd()
      .filter((man) => man.x !== undefined && !man.isHidden && !isChild(man) && !fallen.has(man))
      .map((man) => ({
        kind: 'crowd', man, x: man.x, z: -man.y, bottom: (man.z || 0) + 0.17,
        height: (man.appearance?.heightScale ?? man.heightScale ?? 1) * (man.sit ? 1.3 : 1.8), radius: BODY_RADIUS,
      }));

  const sceneMen = (scene) =>
    scene.people
      .filter((man) => man.heightScale >= 0.8 && !fallen.has(man) && Math.abs(man.currentPose?.tilt ?? 0) < 45)
      .map((man) => {
        const [x, y] = scene.world(man.x, man.z);
        const base = (game.ground(x, y, scene.description.z ?? 0) ?? 0) - scene.ground(man.x, man.z);
        return { kind: 'scene', man, scene, x, z: -y, bottom: base + man.y, height: 1.84 * man.heightScale + Math.min(0, man.currentPose?.dy ?? 0), radius: BODY_RADIUS };
      });

  const sceneTargets = (from) =>
    game.sceneManager.entries.filter(({ description: d, stage: S }) => !d.untouchable && S?.people?.length && !S.hasFailed && Math.hypot(d.x - from[0], d.y + from[2]) < SCENE_FAR)
      .flatMap(({ stage: S }) => sceneMen(S));

  const lying = () => [...fallen.values()].filter((state) => !state.buried);

  return {
    find: (man) => game.sceneManager.entries.filter(({ stage: S }) => S?.people?.includes(man)).flatMap(({ stage: S }) => sceneMen(S)).find((target) => target.man === man),
    trace(from, dir, limit) {
      let best = null;
      const consider = (distance, target) => {
        if (distance !== null && distance < (best?.distance ?? limit)) best = { target, distance };
      };
      for (const target of [...crowdTargets(), ...sceneTargets(from), ...guests()]) consider(hitCylinder(from, dir, target), target);
      for (const state of lying()) {
        const { foot, head } = bodyLine(state);
        consider(hitCapsule(from, dir, foot, head, BODY_RADIUS), { ...state, body: state });
      }
      return best;
    },
  };
};
