export const FRAME = 1 / 60;

export const createCar = (overrides = {}) => ({ x: 0, y: 0, a: 0, g: 0, v: 0, vl: 0, w: 0, st: 0, ax: 0, h: 0, rv: 0, thr: 0, brk: 0, gt: 0, ge: 1, rpm: 900, ...overrides });

export const pedals = (overrides = {}) => ({ throttle: 0, brake: 0, steering: 0, handbrake: false, reverse: false, grip: 1, slope: 0, ...overrides });

/** Ведёт машину seconds секунд с одними и теми же педалями, visit видит каждый кадр. */
export const ride = (drive, car, seconds, input, visit = () => {}) => {
  for (let i = 0; i < Math.round(seconds / FRAME); i++) {
    drive.step(car, FRAME, pedals(input));
    visit(car);
  }
};
