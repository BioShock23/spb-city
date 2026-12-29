// @ts-nocheck
const PANIC_RADIUS = 30;
const PANIC_TIME = 12;
const RUN_SPEED = 4.2;
const STROLL_FAR = 25;

export const createPanic = ({ now, crowd, fallen, running, dodging }) => {
  const calm = (man) => {
    const before = running.get(man);
    if (!before) return;
    man.walkSpeed = before.speed;
    if (man.appearance && before.walk) man.appearance.walkClip = before.walk;
    running.delete(man);
  };

  const turnAway = (man, away) => {
    if (man.targetX !== undefined) {
      const far = STROLL_FAR / (Math.hypot(...away) || 1);
      Object.assign(man, { targetX: man.x + away[0] * far, targetY: man.y + away[1] * far, no: 0 });
    } else if (Math.sin(man.yaw || 0) * away[0] + Math.cos(man.yaw || 0) * away[1] < 0) man.dir *= -1;
  };

  const run = (man, from) => {
    if (man.sit || !(man.r || man.targetX !== undefined) || man.leader || fallen.has(man)) return;
    if (!running.has(man)) running.set(man, { speed: man.walkSpeed, walk: dodging.get(man)?.walk ?? man.appearance?.walkClip });
    running.get(man).until = now() + PANIC_TIME * (0.7 + Math.random() * 0.6);
    turnAway(man, [man.x - from[0], man.y + from[2]]);
    man.act = { clip: 'fear', endsAt: now() + 0.3 + Math.random() * 0.6 };
    man.waitTime = 0;
    if (man.appearance && !man.appearance.busy) man.appearance.walkClip = 'run';
    man.walkSpeed = RUN_SPEED * (0.8 + Math.random() * 0.4);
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
