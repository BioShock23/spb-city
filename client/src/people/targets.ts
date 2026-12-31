import { bodyLine } from './body.ts';
import { hitCapsule, hitCylinder } from './hits.ts';
import { isChild } from './man.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { PosedPerson } from '../engine/page/people/figure.ts';
import type { Walker } from '../engine/page/people/walkers/kit.ts';
import type { Stage } from '../engine/page/places/scene-engine/stage.ts';
import type { Fallen } from './bodies.ts';
import type { Cylinder } from './hits.ts';
import type { PeopleParts } from './index.ts';

/** прохожий или человек уличной сцены */
export type Man = Walker | PosedPerson;

interface HitState {
  /** уже упал */
  body?: Fallen;
  /** пережил эту пулю */
  grazed?: boolean;
}

export interface CrowdTarget extends Cylinder, HitState {
  kind: 'crowd';
  man: Walker;
  scene?: undefined;
}

export interface SceneTarget extends Cylinder, HitState {
  kind: 'scene';
  man: PosedPerson;
  scene: Stage;
}

/** другой игрок */
export interface GuestTarget extends Cylinder, HitState {
  kind: 'player';
  id?: number;
  /** One spherical contact of a seated body. */
  seated?: boolean;
  /** Самолёт: от пуль летят искры, а не кровь. */
  isMetal?: boolean;
  /** номер полицейского этого игрока, 0: сам игрок */
  officer?: number;
  man?: undefined;
  scene?: undefined;
}

export type Target = CrowdTarget | SceneTarget | GuestTarget;

const BODY_RADIUS = 0.27;
const SCENE_FAR = 200;

/** В кого попадает луч: прохожие, люди уличных сцен и уже упавшие. */
export const createTargets = (game: Game, { crowd, fallen, guests }: Pick<PeopleParts, 'crowd' | 'fallen' | 'guests'>) => {
  const crowdTargets = (): CrowdTarget[] =>
    crowd()
      .filter((man) => man.x !== undefined && !man.isHidden && !isChild(man) && !fallen.has(man))
      .map((man) => ({
        kind: 'crowd', man, x: man.x, z: -man.y, bottom: (man.z || 0) + 0.17,
        height: (man.appearance?.heightScale ?? man.heightScale ?? 1) * (man.sit ? 1.3 : 1.8), radius: BODY_RADIUS,
      }));

  const sceneMen = (scene: Stage): SceneTarget[] =>
    scene.people
      .filter((man) => man.heightScale >= 0.8 && !fallen.has(man) && Math.abs(man.currentPose?.tilt ?? 0) < 45)
      .map((man) => {
        const [x, y] = scene.world(man.x, man.z);
        const base = (game.ground(x, y, scene.description.z ?? 0) ?? 0) - scene.ground(man.x, man.z);
        return { kind: 'scene', man, scene, x, z: -y, bottom: base + man.y, height: 1.84 * man.heightScale + Math.min(0, man.currentPose?.dy ?? 0), radius: BODY_RADIUS };
      });

  const sceneTargets = (from: number[]) =>
    game.sceneManager.entries.filter(({ description: d, stage: S }) => !d.untouchable && S?.people?.length && !S.hasFailed && Math.hypot(d.x - from[0], d.y + from[2]) < SCENE_FAR)
      .flatMap(({ stage: S }) => sceneMen(S!));

  const lying = () => [...fallen.values()].filter((state) => !state.buried);

  return {
    nearby: (at: number[]) => [...crowdTargets(), ...sceneTargets(at)],
    find: (man: Man) => game.sceneManager.entries.filter(({ stage: S }) => S?.people?.includes(man as PosedPerson)).flatMap(({ stage: S }) => sceneMen(S!)).find((target) => target.man === man),
    trace(from: number[], dir: number[], limit: number) {
      let best: { target: Target; distance: number } | null = null as { target: Target; distance: number } | null;
      const consider = (distance: number | null, target: Target) => {
        if (distance !== null && distance < (best?.distance ?? limit)) best = { target, distance };
      };
      for (const target of [...crowdTargets(), ...sceneTargets(from), ...guests()]) {
        if (target.kind === 'player' && target.seated) {
          const center = [target.x, target.bottom + target.radius, target.z];
          consider(hitCapsule(from, dir, center, center, target.radius), target);
        } else consider(hitCylinder(from, dir, target), target);
      }
      for (const state of lying()) {
        const { foot, head } = bodyLine(state);
        consider(hitCapsule(from, dir, foot, head, BODY_RADIUS), { ...state, body: state });
      }
      return best;
    },
  };
};
