/** запоминает положение начала шага: между ним и концом шага кадр рисует тело плавно */
export const rememberPose = (body) => {
  body.lx = body.x;
  body.ly = body.y;
  body.lz = body.z;
  body.lqx = body.qx;
  body.lqy = body.qy;
  body.lqz = body.qz;
  body.lqw = body.qw;
};

/** усыпляет тело, пролежавшее полсекунды; при толчее порог движения выше. Улетевшее из мира выключает */
export const settleBody = (body, isCrowded) => {
  const motion =
    body.vx * body.vx +
    body.vy * body.vy +
    body.vz * body.vz +
    (body.wx * body.wx + body.wy * body.wy + body.wz * body.wz) * body.T.R * body.T.R;
  if (motion < 0.012 || (isCrowded && motion < 0.2)) {
    body.sl += 1 / 60;
    if (body.sl > 0.55) {
      body.up = false;
      body.vx = body.vy = body.vz = body.wx = body.wy = body.wz = 0;
      rememberPose(body);
    }
  } else {
    body.sl = 0;
  }
  if (body.y < -12 || !(body.y < 400)) {
    body.on = false;
    body.up = false;
  }
};
