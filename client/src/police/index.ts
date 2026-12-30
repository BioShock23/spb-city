import { everyFrame } from '../shared/frame.ts';
import { createHud } from './hud.ts';
import { drawPolice } from './map.ts';
import { createPatrol } from './patrol.ts';
import { describePolice } from './report.ts';
import { SCREENS } from './screens.ts';
import { createSight } from './sight.ts';
import { createSuspect } from './suspect.ts';
import { createWanted } from './wanted.ts';
import type { Rival } from '../net/peers.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { PoliceShot } from '../net/fight.ts';
import type { Man } from '../people/targets.ts';
import type { Health } from '../player/health.ts';
import type { Gun } from '../weapon/index.ts';
import type { Chase, ChaseParts } from './chase/index.ts';
import type { Cop } from './patrol/cop.ts';

const FRESH_DEATH = 1.6;

interface PoliceParts {
  weapon: Gun;
  health: Health;
  createChase: (parts: Omit<ChaseParts, 'crash'>) => Chase;
  onShot?: (shot: PoliceShot) => void;
  onKill?: () => void;
  crowded?: () => boolean;
  rivals?: () => Rival[];
}

/** crowded отвечает, есть ли в игре другие игроки: при них полиция не ждёт, пока закроют меню или карту. */
export const startPolice = (game: Game, { weapon, health, createChase, onShot, onKill, crowded = () => false, rivals = (): Rival[] => [] }: PoliceParts) => {
  const wanted = createWanted();
  const hud = createHud();
  const suspect = createSuspect(game, health);
  const sight = createSight(game, weapon.world);
  const chase = createChase({ game, sees: sight.seesPlayer, seesRival: sight.sees, onScreen: sight.onScreen, wanted, rivals });
  const patrol = createPatrol({ game, weapon, health, wanted, suspect, sight, onWound: hud.struck, onShot, onKill, rivals });
  const { state } = wanted;

  const forgetDead = () => {
    const { dead } = health.state;
    if (!dead || dead >= FRESH_DEATH || !(state.level || chase.active || patrol.deployed)) return;
    wanted.clear();
    patrol.dismiss();
    chase.dismiss();
  };

  const accuse = (kind: string) => {
    if (!suspect.present()) return;
    if (!state.level) patrol.summon();
    wanted.crime(kind, suspect.spot());
  };

  let previous = performance.now();
  everyFrame((now: number) => {
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    const paused = !crowded() && document.body.matches(SCREENS);
    if (paused) chase.hold();
    if (dt <= 0 || paused) return;
    suspect.measure(dt);
    forgetDead();
    wanted.step(dt);
    hud.show(state, suspect.motion, dt);
    chase.step(dt);
    patrol.step(dt);
  });

  return {
    state,
    cops: patrol.cops,
    field: patrol.field,
    squad: patrol.squad,
    chase,
    lights: chase.lights,
    struck: hud.struck,
    witness(men: Set<Man>, scared: Set<Man>) {
      for (const man of men) {
        const [survived, civil] = [scared.has(man), !patrol.has(man)];
        accuse(civil ? (survived ? 'scared' : 'person') : survived ? 'wounded' : 'police');
      }
    },
    accuse,
    numberOf: patrol.numberOf,
    officer: (number: number): (Cop & { mode?: undefined }) | null | undefined => patrol.cops.find((cop) => cop?.number === number),
    wound: patrol.struck,
    sees: sight.seesPlayer,
    report: () => describePolice(patrol.cops, chase.units),
    drawMap: (canvas: CanvasRenderingContext2D, scale: number, edge: number) => drawPolice(canvas, game.player, { cops: patrol.alive(), cars: chase.units.map(({ body }) => body) }, scale, edge),
  };
};
