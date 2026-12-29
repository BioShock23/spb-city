// @ts-nocheck
import { createFarShot, directionTo } from '../weapon/far-shot.ts';
import { WEAPONS } from '../weapon/catalog.ts';
import { CAUSE, WOUND } from '../police/patrol/marksmanship.ts';
import { createFightScreen } from './fight-screen.ts';

const CHEST = 1.35;
const BEYOND = 0.6;

/** Перестрелка: свои выстрелы уходят на сервер, чужие видно и слышно, раны и смерти решает сервер. */
export const createFight = ({ game, weapon, health, peers, figures, cars, officers, police = () => null, send, onStruck }) => {
  const screen = createFightScreen();
  const showShot = weapon && createFarShot({ game, weapon });
  let kills = 0;

  const targetOf = ({ target, surface, point }) => {
    if (target?.kind === 'player') return { target: target.id, officer: target.officer ?? 0 };
    const own = target ? police()?.numberOf(target.man) : 0;
    if (own) return { target: peers.own ?? 0, officer: own };
    return { target: (!target && surface === 'metal' && cars.ownerAt(point)) || 0, officer: 0 };
  };

  const placeOf = ({ target, officer }) => {
    if (!officer) return target && peers.place(target);
    return target === peers.own ? police()?.officer(officer) : officers.place(target, officer);
  };

  const land = (from: number[], to, aim, weaponName: string) => {
    if (aim.target === peers.own && !aim.officer) return;
    const dir = directionTo(from, to);
    const rules = WEAPONS[weaponName];
    const place = placeOf(aim);
    if (place && place.mode !== 'car') {
      const { x, y, height } = place;
      weapon.world.impact({ surface: 'person', target: { kind: 'player', x, z: -y, bottom: height, height: 1.84 }, point: to, distance: distanceTo(to) }, dir, rules);
      return;
    }
    const range = Math.hypot(...to.map((value: number, i: number) => value - from[i])) + BEYOND;
    const hit = weapon.world.trace(from, dir, range, { people: false });
    if (hit.surface) weapon.world.impact({ ...hit, distance: distanceTo(hit.point) }, dir, rules);
  };

  const distanceTo = ([x, , z]) => Math.hypot(x - game.player.x, z + game.player.y);

  return {
    get kills() {
      return kills;
    },
    begin: () => (kills = 0),
    step: screen.step,
    /** Полицейский упал от пули этого игрока. */
    felled: () => screen.hit(true),
    /** Свой полицейский выстрелил: в этого игрока или в другого, rival. */
    replied({ number, from, to, lucky, rival }) {
      const [x, height, z] = to;
      const ray = { x, y: -z, height, target: lucky ? rival ?? peers.own : 0, officer: 0 };
      send.reply({ number, ray });
      if (lucky && rival) land(from, to, ray, 'pistol');
    },
    shot(name: string, hits, quiet = false) {
      const rays = hits.map((hit) => ({ x: hit.point[0], y: -hit.point[2], height: hit.point[1], ...targetOf(hit) }));
      for (const { target, officer } of rays) {
        if (!officer || target === peers.own) continue;
        officers.hit(target, officer);
        police()?.accuse('wounded');
      }
      send.shoot({ weapon: name, quiet, rays });
      if (rays.some(({ target, officer }) => target || officer)) screen.hit(false);
    },
    receive: {
      fired({ id, weapon: name, quiet, rays }) {
        const shooter = peers.place(id);
        if (!weapon || !shooter || !WEAPONS[name]) return;
        const from = figures.muzzle(id) ?? [shooter.x, shooter.height + CHEST, -shooter.y];
        const ends = rays.map(({ x, y, height }) => [x, height, -y]);
        peers.recoil(id);
        showShot({ name, shooter, distance: Math.hypot(shooter.x - game.player.x, shooter.y - game.player.y), from, ends, quiet });
        ends.forEach((to, i: number) => land(from, to, rays[i], name));
      },
      /** Стреляет полиция другого игрока: в него самого или в кого-то ещё в розыске. */
      replied({ id, number, ray }) {
        const shooter = officers.place(id, number);
        if (!weapon || !shooter) return;
        const from = officers.muzzle(id, number) ?? [shooter.x, shooter.height + CHEST, -shooter.y];
        const to = [ray.x, ray.height, -ray.y];
        officers.recoil(id, number);
        showShot({ name: 'pistol', shooter, distance: distanceTo(from), from, ends: [to] });
        land(from, to, ray, 'pistol');
        if (ray.target === peers.own && health.hurt(WOUND, CAUSE)) onStruck({ x: shooter.x, y: shooter.y });
      },
      /** Другой игрок ранил полицейского, который гонится за этим. */
      wounded({ by, number, damage }) {
        const from = peers.place(by);
        if (from) police()?.wound(number, damage, from);
      },
      struck({ by, left }) {
        if (!by) return health.struck(left, 'Снаружи круга', { soft: true });
        health.struck(left, `Убил игрок ${peers.name(by)}`);
        const from = peers.place(by);
        if (from) onStruck(from);
      },
      died({ id, by, weapon: name }) {
        const alone = !by || by === id;
        const own = by === peers.own && !alone;
        if (own) {
          kills++;
          screen.hit(true);
        }
        const nameOf = (player) => (player === peers.own ? 'Ты' : peers.name(player));
        const mine = own || id === peers.own;
        if (alone) screen.killed({ killer: mine ? 'Ты выбываешь' : `${nameOf(id)} выбывает`, victim: '', weapon: '', own: mine });
        else screen.killed({ killer: nameOf(by), victim: nameOf(id), weapon: name, own: mine });
      },
    },
  };
};
