const PANIC_RADIUS = 30;
const PANIC_TIME = 12;
const RUN_SPEED = 4.2;
const STROLL_FAR = 25;

export const createPanic = ({ now, crowd, fallen, running, dodging }) => {
  const calm = (man) => {
    const before = running.get(man);
    if (!before) return;
    man.v0 = before.speed;
    if (man.pk && before.walk) man.pk.wk = before.walk;
    running.delete(man);
  };

  const turnAway = (man, away) => {
    if (man.tx !== undefined) {
      const far = STROLL_FAR / (Math.hypot(...away) || 1);
      Object.assign(man, { tx: man.x + away[0] * far, ty_: man.y + away[1] * far, no: 0 });
    } else if (Math.sin(man.yaw || 0) * away[0] + Math.cos(man.yaw || 0) * away[1] < 0) man.dir *= -1;
  };

  const run = (man, from) => {
    if (man.sit || !(man.r || man.tx !== undefined) || man.ld || fallen.has(man)) return;
    if (!running.has(man)) running.set(man, { speed: man.v0, walk: dodging.get(man)?.walk ?? man.pk?.wk });
    running.get(man).until = now() + PANIC_TIME * (0.7 + Math.random() * 0.6);
    turnAway(man, [man.x - from[0], man.y + from[2]]);
    man.act = { c: 'fear', e: now() + 0.3 + Math.random() * 0.6 };
    man.wt = 0;
    if (man.pk && !man.pk.busy) man.pk.wk = 'run';
    man.v0 = RUN_SPEED * (0.8 + Math.random() * 0.4);
  };

  return {
    calm,
    panic(point) {
      for (const man of crowd())
        if (man.x !== undefined && Math.hypot(man.x - point[0], man.y + point[2]) < PANIC_RADIUS) run(man, point);
    },
    step() {
      const time = now();
      for (const [man, { until }] of running)
        if (time >= until || until - time > PANIC_TIME * 2) calm(man);
    },
  };
};
