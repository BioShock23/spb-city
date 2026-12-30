import { AIMED } from '../../src/weapon/accuracy.ts';
import { VIEWS } from '../../src/weapon/aim.ts';
import { WEAPONS } from '../../src/weapon/catalog.ts';
import { powerAt } from '../../src/weapon/pellets.ts';
import { createRandom } from './world.ts';
import type { Weapon, WeaponName } from '../../src/weapon/catalog.ts';

const HEALTH = 100;
const BODY = { side: 0.3, up: 0.75, down: 1.05 };
/** Насколько неточно средний игрок ведёт мышью, радианы без приближения. */
const HAND = 0.0032;
/** Какую долю качания и отдачи он не успевает поправить. */
const UNSTEADY = 0.45;
const KICKED = 0.3;
const RECOVERY = 6;
const TEMPOS = [1, 1.6, 2.5, 4, 6];
const DUELS = 160;
const PATIENCE = 12;

const { cos, exp, max, min, PI, sqrt } = Math;

const reloadTime = (weapon: Weapon) => (weapon.reload({ dry: true, count: weapon.capacity }) as { time?: number }).time ?? 2.5;

const fight = (name: WeaponName, distance: number, tempo: number, random: () => number) => {
  const [weapon, aimed] = [WEAPONS[name], AIMED[name]];
  const pause = max(weapon.interval, weapon.interval * tempo);
  const steady = HAND * (1 - VIEWS[name].zoom);
  const gauss = () => sqrt(-2 * Math.log(1 - random())) * cos(2 * PI * random());
  let [time, health, heat, up, side, loaded] = [0, HEALTH, 0, 0, 0, weapon.capacity];
  while (time < PATIENCE) {
    const sway = aimed.sway * UNSTEADY;
    const [handSide, handUp] = [gauss() * steady + (random() * 2 - 1) * sway + side, gauss() * steady + (random() * 2 - 1) * sway + up];
    for (let i = 0; i < (weapon.pellets ?? 1); i++) {
      const [reach, angle] = [(aimed.cone + heat) * sqrt(random()), 2 * PI * random()];
      const [x, y] = [(handSide + cos(angle) * reach) * distance, (handUp + Math.sin(angle) * reach) * distance];
      if (Math.abs(x) < BODY.side && y < BODY.up && y > -BODY.down && distance < (weapon.range ?? 350)) health -= weapon.damage * powerAt(distance, weapon.falloff);
    }
    if (health <= 0) return time;
    const calm = exp(-pause * RECOVERY);
    heat = min(aimed.limit, heat + aimed.shot) * exp(-pause * aimed.calm);
    up = (up + weapon.climb * KICKED) * calm;
    side = (side + (random() - 0.5) * weapon.climb * 0.9) * calm;
    time += pause;
    if (!--loaded) [loaded, time] = [weapon.capacity, time + reloadTime(weapon)];
  }
  return PATIENCE;
};

/** За сколько секунд средний игрок убивает стоящего с distance метров, если сам выбирает темп стрельбы. */
export const timeToKill = (name: string, distance: number) =>
  min(...TEMPOS.map((tempo) => {
    const random = createRandom(11);
    return Array.from({ length: DUELS }, () => fight(name as WeaponName, distance, tempo, random)).reduce((sum, time) => sum + time, 0) / DUELS;
  }));
