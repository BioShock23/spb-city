// @ts-nocheck
const WALK_SPEED = 4.2;
const STRIDE = 1.75;
const RUN_STRIDE = 0.5;

/** На бегу шаги шире, а не чаще: камера, звук шагов и оружие идут в одном темпе. */
export const cadence = (speed: number) => Math.min(speed, WALK_SPEED) * STRIDE + Math.max(0, speed - WALK_SPEED) * RUN_STRIDE;
