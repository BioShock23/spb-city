import { clamp } from '../../shared/math.ts';

export type Stamina = ReturnType<typeof createStamina>;

/** Сколько секунд бега подряд и сколько отдыха до полных сил. Рывок быстрее бега и тратит силы быстрее. */
const RUN_TIME = 13;
const REST_TIME = 6;
const CATCH_BREATH = 0.7;
/** Выдохся: побежит снова, только когда вернётся эта доля сил. */
const ENOUGH = 0.3;
const COST = { jump: 0.05, slide: 0.08 };

/** Силы игрока от 0 до 1. */
export const createStamina = () => {
  let [left, tired, pause] = [1, false, 0];

  const spend = (share: number) => {
    left = clamp(left - share, 0, 1);
    pause = CATCH_BREATH;
    if (!left) tired = true;
  };

  return {
    get left() {
      return left;
    },
    get tired() {
      return tired;
    },
    spend: (action: keyof typeof COST) => spend(COST[action]),
    /** effort: 0 не бежит, 1 бежит обычным бегом, больше 1 делает рывок. */
    step(effort: number, dt: number) {
      if (effort > 0) return spend((effort ** 2 * dt) / RUN_TIME);
      pause -= dt;
      if (pause > 0) return;
      left = clamp(left + dt / REST_TIME, 0, 1);
      if (left >= ENOUGH) tired = false;
    },
    reset() {
      [left, tired, pause] = [1, false, 0];
    },
  };
};
