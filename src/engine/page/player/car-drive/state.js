export const CAR_TOP_SPEED = 50;

/** положение и движение машины; короткие имена читают hooks.car, hooks.crash и сценарии, менять их нельзя */
export const createCarState = () => ({
  x: 0,
  y: 0,
  // курс
  a: 0,
  // скорость вдоль кузова и поперёк
  v: -0,
  vl: -0,
  // угол руля
  st: -0,
  // высота земли под машиной
  g: 0.15,
  look: 0,
  // скорость поворота кузова
  w: -0,
  rpm: 900,
  // передача и время до конца переключения
  ge: 1,
  gt: -0,
  thr: -0,
  brk: 0,
  hb: 0,
  ax: -0,
  // качание кузова: наклон вперёд, крен, высота, рядом скорость каждого
  p: -0,
  pv: -0,
  r: -0,
  rv: -0,
  h: -0,
  hv: -0,
  // уклон дороги
  sp: -0,
  sr: -0,
});

/** память езды между кадрами: взгляд, застревание, последнее свободное место, ограничение скорости */
export const createDrivingState = () => ({
  sinceLookTime: 9,
  lastYaw: 0,
  stuckTime: 0,
  safeX: 0,
  safeY: 0,
  safeHeading: 0,
  safeGround: 0.15,
  safeDistance: 0,
  pedestrianTimer: 0,
  pedestrianAhead: 1000000000,
  speedCapTimer: 0,
  targetSpeedCap: 0,
  lastBumpCell: 0,
  hasSteeredIntoTurn: 0,
});
