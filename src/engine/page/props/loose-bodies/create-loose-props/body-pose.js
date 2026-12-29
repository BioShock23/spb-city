const rotationScratch = new Float64Array(9);

const quaternionToMatrix = (qx, qy, qz, qw) => {
  const matrix = rotationScratch;
  matrix[0] = 1 - 2 * (qy * qy + qz * qz);
  matrix[1] = 2 * (qx * qy - qz * qw);
  matrix[2] = 2 * (qx * qz + qy * qw);
  matrix[3] = 2 * (qx * qy + qz * qw);
  matrix[4] = 1 - 2 * (qx * qx + qz * qz);
  matrix[5] = 2 * (qy * qz - qx * qw);
  matrix[6] = 2 * (qx * qz - qy * qw);
  matrix[7] = 2 * (qy * qz + qx * qw);
  matrix[8] = 1 - 2 * (qx * qx + qy * qy);
  return matrix;
};

/** ставит слот тела между двумя шагами физики: alpha 1 означает точное положение */
export const createBodyPoser = ({ setSlotTransform, hideSlot }) => {
  const poseBody = (body, alpha) => {
    if (!body.on) {
      return hideSlot(body.u);
    }
    if (alpha >= 1 || !body.up) {
      setSlotTransform(body.u, body.R, body.x, body.y, body.z, body.s);
      return;
    }
    const sign = body.qx * body.lqx + body.qy * body.lqy + body.qz * body.lqz + body.qw * body.lqw < 0 ? -1 : 1;
    const qx = body.lqx * sign + (body.qx - body.lqx * sign) * alpha;
    const qy = body.lqy * sign + (body.qy - body.lqy * sign) * alpha;
    const qz = body.lqz * sign + (body.qz - body.lqz * sign) * alpha;
    const qw = body.lqw * sign + (body.qw - body.lqw * sign) * alpha;
    const inverseNorm = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
    setSlotTransform(
      body.u,
      quaternionToMatrix(qx * inverseNorm, qy * inverseNorm, qz * inverseNorm, qw * inverseNorm),
      body.lx + (body.x - body.lx) * alpha,
      body.ly + (body.y - body.ly) * alpha,
      body.lz + (body.z - body.lz) * alpha,
      body.s,
    );
  };
  return poseBody;
};
