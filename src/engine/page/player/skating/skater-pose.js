/** позы в прыжке, на приземлении и при падении поверх обычного хода */
function aimStatePose(target, state) {
  if (state == 'air') {
    target.lx = -0.12;
    target.rx = -0.22;
    target.lk = 0.1;
    target.rk = 0.28;
    target.lz = -0.07;
    target.rz = 0.07;
    target.lt = target.rt = 0;
    target.tx = -0.03;
    target.ty = target.hx = target.hy = 0;
    target.ax = target.bx = -0.75;
    target.az = -0.2;
    target.bz = 0.2;
    target.ak = target.bk = -1.75;
  } else if (state == 'land') {
    target.lx = -0.75;
    target.lk = 1.15;
    target.lz = 0.02;
    target.rx = 0.75;
    target.rk = 0.1;
    target.rz = -0.18;
    target.tx = 0.42;
    target.az = 1.25;
    target.bz = -1.25;
    target.ax = target.bx = -0.2;
    target.ak = target.bk = -0.12;
    target.hx = -0.4;
  } else if (state == 'fall') {
    target.lx = -1.5;
    target.rx = -1.35;
    target.lk = 0.45;
    target.rk = 0.75;
    target.lz = 0.35;
    target.rz = -0.28;
    target.tx = -0.38;
    target.hx = 0.3;
    target.ax = target.bx = 0.95;
    target.az = 0.45;
    target.bz = -0.45;
    target.ak = target.bk = -0.1;
    target.la = target.ra = 0.5;
  }
}

/** ставит целевую позу skater.G по фазе толчка, скорости, торможению и состоянию */
export function aimPose(skater, state) {
  const target = skater.G;
  const stride = Math.sin(skater.ph);
  const leftKick = Math.max(0, -stride) ** 0.8;
  const rightKick = Math.max(0, stride) ** 0.8;
  const push = skater.push;
  const speedShare = Math.min(1, skater.v / 9);
  const crouch = 0.34 + 0.3 * speedShare * push + 0.12 * Math.abs(skater.b);
  target.lx = -crouch - 0.28 * push + push * leftKick * 1;
  target.rx = -crouch - 0.28 * push + push * rightKick * 1;
  target.lz = 0.05 + push * leftKick * 0.62;
  target.rz = -0.05 - push * rightKick * 0.62;
  target.lk = 2 * crouch + 0.32 * push - push * leftKick * (1.6 * crouch + 0.2);
  target.rk = 2 * crouch + 0.32 * push - push * rightKick * (1.6 * crouch + 0.2);
  target.lt = push * leftKick * 0.55;
  target.rt = -push * rightKick * 0.55;
  target.la = target.ra = 0;
  target.tx = 0.22 + 0.62 * push * (0.55 + 0.45 * speedShare);
  target.ty = stride * 0.26 * push;
  target.hx = -0.7 * target.tx;
  target.hy = -target.ty * 0.7;
  const swing = stride * push;
  target.ax = -swing * 1.05 + 0.12;
  target.bx = swing * 1.05 + 0.12;
  target.az = 0.26 + 0.2 * (1 - push) + Math.abs(swing) * 0.18;
  target.bz = -target.az;
  target.ak = -0.55 - 0.5 * push;
  target.bk = target.ak;
  if (skater.sc > 0.02) {
    const brake = skater.sc;
    target.lx -= brake * 0.35;
    target.rx -= brake * 0.2;
    target.lk += brake * 0.5;
    target.rk += brake * 0.35;
    target.tx -= brake * 0.25;
    target.az += brake * 0.7;
    target.bz -= brake * 0.7;
    target.ty += brake * 0.5 * skater.side;
  }

  aimStatePose(target, state);
}
