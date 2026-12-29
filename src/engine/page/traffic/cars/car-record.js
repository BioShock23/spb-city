import { placeCar } from './car-position.js';

const { random } = Math;

/** обычная скорость по классу дороги, метры в секунду */
export const carSpeedByClass = [16, 13, 10.5, 7.5, 9];

const halfLengthByModel = [2.25, 2.25, 2.05, 2.8, 2.8, 2.25, 2.2, 2.25, 2.33, 2.05, 2.25, 2.05, 3.3, 3.3];
halfLengthByModel[26] = 2.45;
halfLengthByModel[27] = 2.8;
halfLengthByModel[28] = 2.2;
halfLengthByModel[29] = 2.37;
halfLengthByModel[30] = 1.88;

/**
 * Запись машины. Все поля заведены сразу, чтобы у машин был один скрытый класс.
 * Где едет: rt маршрут (пути), s расстояние от начала rt[0], cp текущий путь, at расстояние по нему, r дорога, arc направление.
 * Кузов: x, y, z, yaw, pt тангаж, hl и wd половины длины и ширины, sh смещение вбок, shT нужное смещение, shv его скорость.
 * Ход: v скорость, ac ускорение, a0 последнее решение водителя, vk доля от обычной скорости, ws сколько стоит, wq сколько ждёт перекрёсток.
 * Перекрёстки: q ближайший впереди, gr полученные разрешения на проезд, why причина ожидания, bq кого пропускает.
 * Помехи: bk кто впереди, bb его кузов, ob кого объезжает, obt как долго, ph впереди человек, rd ждёт сигнала светофора.
 * Остановки: bs ближайшая, dw сколько ещё стоять, last последняя пройденная. Кортеж: cv номер в нём, vm его скорость, yl уступает ему, jam пробка.
 */
export const createCar = (traffic, world, lane, s, options = {}) => {
  const colorSeed = options.c ?? random();
  const car = {
    c: colorSeed,
    rt: [lane],
    s,
    gr: [],
    v: -0,
    ac: -0,
    bus: -0,
    hl: 2.25,
    wd: 0.95,
    sh: -0,
    shT: -0,
    shv: -0,
    z: -0,
    ws: -0,
    wq: -0,
    yaw: -0,
    x: -0,
    y: -0,
    cp: lane,
    at: s,
    dir: lane.a.d,
    r: lane.a.r,
    vk: 0.86 + colorSeed * 0.28,
    id: traffic.nextId++,
    k: undefined,
    pt: -0,
    bd: undefined,
    bk: null,
    bb: undefined,
    bq: undefined,
    ob: undefined,
    obt: -0,
    q: undefined,
    why: undefined,
    ph: -0,
    rd: 0,
    a0: NaN,
    nv: -0,
    arc: undefined,
    ln: 0,
    tk: 0,
    bs: undefined,
    dw: -0,
    dx: 0,
    last: undefined,
    zb: -0,
    mel: -0,
    hk: -0,
    cv: undefined,
    vm: -0,
    vf: -0,
    yl: undefined,
    jam: undefined,
    end: undefined,
    gone: undefined,
    big: undefined,
    long: undefined,
    wide: undefined,
    next: undefined,
    pv: NaN,
    pw: NaN,
    fa: -0,
    fw: -0,
    sw: undefined,
    bc: -0,
    bt: undefined,
    st: 0,
    brk: -0,
    tt: -0,
    sg: 0,
    wx: -0,
    wy: -0,
    rl: -0,
    tb: undefined,
    ...options,
  };
  car.k ??= world.randomCarModel(colorSeed);
  if (!options.hl) {
    car.hl = car.bus ? 5.8 : halfLengthByModel[car.k];
  }
  if (car.bus) {
    car.wd = 1.27;
  } else if (car.k == 3 || car.k == 4 || car.k == 6 || car.k == 27) {
    car.wd = 1.02;
  } else if (car.k == 12 || car.k == 13) {
    car.wd = 1.12;
  }
  placeCar(car);
  return car;
};
