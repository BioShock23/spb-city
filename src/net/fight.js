import { createFarShot, directionTo } from '../weapon/far-shot.js';
import { WEAPONS } from '../weapon/catalog.js';
import { createFightScreen } from './fight-screen.js';

const CHEST = 1.35;
const BEYOND = 0.6;

/** Перестрелка: свои выстрелы уходят на сервер, чужие видно и слышно, раны и смерти решает сервер. */
export const createFight = ({ game, weapon, health, peers, figures, cars, send, onStruck }) => {
  const screen = createFightScreen();
  const showShot = weapon && createFarShot({ game, weapon });
  let kills = 0;

  const targetOf = ({ target, surface, point }) => {
    if (target) return target.kind === 'player' ? target.id : 0;
    return surface === 'metal' ? cars.ownerAt(point) ?? 0 : 0;
  };

  const land = (from, to, target, weaponName) => {
    if (target === peers.own) return;
    const dir = directionTo(from, to);
    const rules = WEAPONS[weaponName];
    const place = target && peers.place(target);
    if (place && place.mode !== 'car') {
      const { x, y, height } = place;
      weapon.world.impact({ surface: 'person', target: { kind: 'player', x, z: -y, bottom: height, height: 1.84 }, point: to, distance: distanceTo(to) }, dir, rules);
      return;
    }
    const range = Math.hypot(...to.map((value, i) => value - from[i])) + BEYOND;
    const hit = weapon.world.trace(from, dir, range, { people: false });
    if (hit.surface) weapon.world.impact({ ...hit, distance: distanceTo(hit.point) }, dir, rules);
  };

  const distanceTo = ([x, , z]) => Math.hypot(x - game.pl.x, z + game.pl.y);

  return {
    get kills() {
      return kills;
    },
    begin: () => (kills = 0),
    step: screen.step,
    shot(name, hits) {
      const rays = hits.map((hit) => ({ x: hit.point[0], y: -hit.point[2], height: hit.point[1], target: targetOf(hit) }));
      send.shoot({ weapon: name, rays });
      if (rays.some(({ target }) => target)) screen.hit(false);
    },
    receive: {
      fired({ id, weapon: name, rays }) {
        const shooter = peers.place(id);
        if (!weapon || !shooter || !WEAPONS[name]) return;
        const from = figures.muzzle(id) ?? [shooter.x, shooter.height + CHEST, -shooter.y];
        const ends = rays.map(({ x, y, height }) => [x, height, -y]);
        peers.recoil(id);
        showShot({ name, shooter, distance: Math.hypot(shooter.x - game.pl.x, shooter.y - game.pl.y), from, ends });
        ends.forEach((to, i) => land(from, to, rays[i].target, name));
      },
      struck({ by, left }) {
        health.struck(left, `Убил игрок ${peers.name(by)}`);
        const from = peers.place(by);
        if (from) onStruck(from);
      },
      died({ id, by, weapon: name }) {
        const own = by === peers.own;
        if (own) {
          kills++;
          screen.hit(true);
        }
        const nameOf = (player) => (player === peers.own ? 'Ты' : peers.name(player));
        screen.killed({ killer: nameOf(by), victim: nameOf(id), weapon: name, own: own || id === peers.own });
      },
    },
  };
};
