import { vectorLength } from '../../../shared/math/vector-length.js';
import { clamp, lerp } from '../../../shared/math/scalar.js';
import { createSkater } from './skater-model.js';

const companionColors = [
  [
    [0.05, 0.2, 0.55],
    [0.8, 0.1, 0.08],
    [0.06, 0.06, 0.07],
  ],
  [
    [0.95, 0.5, 0.05],
    [0.05, 0.3, 0.3],
    [0.05, 0.07, 0.16],
  ],
  [
    [0.05, 0.38, 0.2],
    [0.9, 0.85, 0.75],
    [0.09, 0.06, 0.05],
  ],
  [
    [0.04, 0.34, 0.4],
    [0.95, 0.45, 0.1],
    [0.12, 0.12, 0.14],
  ],
  [
    [0.75, 0.72, 0.66],
    [0.55, 0.1, 0.35],
    [0.04, 0.05, 0.1],
  ],
  [
    [0.35, 0.16, 0.55],
    [0.95, 0.7, 0.1],
    [0.05, 0.05, 0.06],
  ],
];

/** шесть фигуристов вокруг игрока: появляются в стороне, объезжают берег, иногда прыгают */
export function createCompanions({ host, skaterGeometry, skating, ride, spots, animateSkater, updateTrails }) {
  const { pl: player } = host;
  const { isSolidIce, isOpenArea, clearDistance, findClearHeading } = spots;
  const group = { list: null };
  group.create = () => {
    group.list ||= companionColors.map((colors) => createSkater({ host, skaterGeometry, colors }));
  };
  group.hide = () => {
    if (group.list) {
      for (const companion of group.list) {
        companion.m.userData.on = false;
      }
    }
  };
  const appearNearby = (companion, delta) => {
    companion.m.userData.on = false;
    if ((companion.wt = (companion.wt || Math.random() * 0.5) - delta) > 0) {
      return;
    }
    companion.wt = 0.3;
    const angle = skating.h + (Math.random() - 0.5) * (ride.isDemo ? 0.5 : ride.time < 1.5 ? 5 : 1.3);
    const radius = ride.isDemo
      ? ride.time < 1.5
        ? 7 + companion.home * 5 + Math.random() * 4
        : 40 + Math.random() * 20
      : ride.time < 1.5
        ? 6 + Math.random() * 30
        : 45 + Math.random() * 30;
    const x = player.x + Math.sin(angle) * radius;
    const y = player.y + Math.cos(angle) * radius;
    if (
      !isOpenArea(x, y, 1.2) ||
      !isSolidIce(x, y) ||
      group.list.some((other) => other != companion && vectorLength(other.x - x, other.y - y) < 3)
    ) {
      return;
    }
    companion.x = x;
    companion.y = y;
    companion.h = ride.isDemo
      ? findClearHeading(x, y, skating.h + (companion.home & 1 ? Math.PI : 0))
      : findClearHeading(x, y, Math.random() * 6.28);
    companion.v = 2 + Math.random() * 3;
    companion.vt = 2.4 + Math.random() * 3.6;
    companion.b = companion.sp = companion.sc = 0;
    companion.t = Math.random() * 9;
    companion.lf = null;
    companion.m.userData.on = true;
    companion.tn = 0;
    companion.md = '';
  };
  const chooseHeading = (companion) => {
    companion.tn = 0.35 + Math.random() * 0.3;
    const probe = (heading) => clearDistance(companion.x, companion.y, heading, 16) + Math.random() * 1.5;
    const ahead = probe(companion.h);
    const leftClear = probe(companion.h - 0.55);
    const rightClear = probe(companion.h + 0.55);
    companion.om = ahead > 13 && Math.min(leftClear, rightClear) > 5 ? (Math.random() - 0.5) * 0.5 : leftClear > rightClear ? -1.25 : 1.25;
    if (ahead < 6 && Math.max(leftClear, rightClear) < 7) {
      companion.om *= 2;
    }
    companion.go = Math.sin(companion.t * 0.7 + companion.home * 2) > -0.35;
    if (Math.random() < 0.012 && companion.v > 3 && !companion.jt && companion.home < 3) {
      companion.jt = 0.8;
    }
  };
  const jump = (companion, delta) => {
    companion.jt -= delta;
    companion.air = 1;
    const t = 1 - companion.jt / 0.8;
    companion.zz = 4 * 0.62 * t * (1 - t);
    companion.sp = t * 2 * Math.PI * (companion.home == 1 ? 2 : 1);
    if (companion.jt <= 0) {
      companion.jt = 0;
      companion.air = 0;
      companion.sp = 0;
      companion.zz = 0;
      companion.lt = 0.7;
    }
  };
  const glide = (companion, delta) => {
    companion.om = companion.om || 0;
    companion.o_ = lerp(companion.o_ || 0, companion.om, Math.min(1, delta * 3));
    companion.h += companion.o_ * delta;
    companion.push += ((companion.go ? 1 : 0) - companion.push) * Math.min(1, delta * 3);
    if (companion.go) {
      companion.ph += delta * 4.4;
    }
    companion.v += ((companion.go ? companion.vt : companion.vt * 0.6) - companion.v) * Math.min(1, delta * 0.7);
    companion.b += (clamp(((companion.o_ * companion.v) / 9.8) * 0.8, -0.4, 0.4) - companion.b) * Math.min(1, delta * 5);
  };
  const moveForward = (companion, delta) => {
    const nextX = companion.x + Math.sin(companion.h) * companion.v * delta;
    const nextY = companion.y + Math.cos(companion.h) * companion.v * delta;
    if (isOpenArea(nextX, nextY)) {
      companion.x = nextX;
      companion.y = nextY;
    } else {
      companion.h = findClearHeading(companion.x, companion.y, companion.h + Math.PI * 0.5);
      companion.v *= 0.4;
      companion.tn = 0.6;
    }
  };
  /** в ролике уступает дорогу камере */
  const stepAside = (companion, delta) => {
    const dx = companion.x - player.x;
    const dy = companion.y - player.y;
    const sinHeading = Math.sin(skating.h);
    const cosHeading = Math.cos(skating.h);
    const ahead = dx * sinHeading + dy * cosHeading;
    const sideways = dx * cosHeading - dy * sinHeading;
    if (ahead > -1 && ahead < 9 && Math.abs(sideways) < 2) {
      const shove = (sideways < 0 ? -1 : 1) * delta * 2.2;
      if (isOpenArea(companion.x + cosHeading * shove, companion.y - sinHeading * shove)) {
        companion.x += cosHeading * shove;
        companion.y -= sinHeading * shove;
      }
    }
  };
  group.update = (delta) => {
    for (const companion of group.list) {
      const distanceToPlayer = vectorLength(companion.x - player.x, companion.y - player.y);
      if (distanceToPlayer > 95) {
        appearNearby(companion, delta);
        continue;
      }
      companion.t += delta;
      if ((companion.tn -= delta) < 0) {
        chooseHeading(companion);
      }
      if (companion.jt) {
        jump(companion, delta);
      } else {
        glide(companion, delta);
      }
      companion.lt = Math.max(0, (companion.lt || 0) - delta);
      moveForward(companion, delta);
      if (ride.isDemo) {
        stepAside(companion, delta);
      }
      companion.z = host.wl() + 0.05 + (companion.zz || 0);
      companion.w = companion.air ? 9 : 0;
      animateSkater(companion, delta, companion.air ? 'air' : companion.lt ? 'land' : '');
      if (distanceToPlayer < 40) {
        updateTrails(companion);
      }
    }
  };
  return group;
}
