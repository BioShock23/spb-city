import type { RigidBody } from '../rigid-body.ts';

/** запоминает положение начала шага: между ним и концом шага кадр рисует тело плавно */
export const rememberPose = (body: RigidBody) => {
  body.previousX = body.x;
  body.previousY = body.y;
  body.previousZ = body.z;
  body.previousQx = body.qx;
  body.previousQy = body.qy;
  body.previousQz = body.qz;
  body.previousQw = body.qw;
};

/** усыпляет тело, пролежавшее полсекунды; при толчее порог движения выше. Улетевшее из мира выключает */
export const settleBody = (body: RigidBody, isCrowded: boolean) => {
  const motion =
    body.vx * body.vx +
    body.vy * body.vy +
    body.vz * body.vz +
    (body.spinX * body.spinX + body.spinY * body.spinY + body.spinZ * body.spinZ) *
      body.bodyType.boundingRadius *
      body.bodyType.boundingRadius;
  if (motion < 0.012 || (isCrowded && motion < 0.2)) {
    body.stillTime += 1 / 60;
    if (body.stillTime > 0.55) {
      body.up = false;
      body.vx = body.vy = body.vz = body.spinX = body.spinY = body.spinZ = 0;
      rememberPose(body);
    }
  } else {
    body.stillTime = 0;
  }
  if (body.y < -12 || !(body.y < 400)) {
    body.on = false;
    body.up = false;
  }
};
