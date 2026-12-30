/** брусок со срезанными рёбрами: середина, размеры, цвет */
export interface Bar {
  at: number[];
  size: number[];
  bevel?: number;
  pitch?: number;
  yaw?: number;
  color: number[];
}

export type AddBar = (bar: Bar) => void;

const octagon = (width: number, height: number, bevel: number) => {
  const cut = Math.min(width, height) * bevel;
  const [x, y] = [width / 2, height / 2];
  return [[x, -y + cut], [x, y - cut], [x - cut, y], [-x + cut, y], [-x, y - cut], [-x, -y + cut], [-x + cut, -y], [x - cut, -y]];
};

const createTurn = (pitch: number, yaw: number) => {
  const [sinPitch, cosPitch, sinYaw, cosYaw] = [Math.sin(pitch), Math.cos(pitch), Math.sin(yaw), Math.cos(yaw)];
  return ([x, y, z]: number[]) => {
    const [turnedY, turnedZ] = [y * cosPitch - z * sinPitch, y * sinPitch + z * cosPitch];
    return [x * cosYaw + turnedZ * sinYaw, turnedY, -x * sinYaw + turnedZ * cosYaw];
  };
};

const sideNormal = (from: number[], to: number[]) => {
  const edge = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  return [(to[1] - from[1]) / edge, (from[0] - to[0]) / edge, 0];
};

const prism = (profile: number[][], front: number, back: number) => profile.flatMap((from: number[], i: number) => {
  const to = profile[(i + 1) % profile.length];
  const normal = sideNormal(from, to);
  const side = [
    { normal, points: [[...from, front], [...to, front], [...to, back]] },
    { normal, points: [[...from, front], [...to, back], [...from, back]] },
  ];
  if (i === 0 || i === profile.length - 1) return side;
  return [
    ...side,
    { normal: [0, 0, -1], points: [[...profile[0], front], [...from, front], [...to, front]] },
    { normal: [0, 0, 1], points: [[...profile[0], back], [...from, back], [...to, back]] },
  ];
});

/** Копит вершины по девять чисел: место, нормаль, цвет. */
export const createMesh = () => {
  const data: number[] = [];
  const bar = ({ at, size: [width, height, length], bevel = 0.2, pitch = 0, yaw = 0, color }: Bar) => {
    const turn = createTurn(pitch, yaw);
    for (const { normal, points } of prism(octagon(width, height, bevel), -length / 2, length / 2)) {
      const turnedNormal = turn(normal);
      for (const point of points) {
        const [x, y, z] = turn(point);
        data.push(x + at[0], y + at[1], z + at[2], ...turnedNormal, ...color);
      }
    }
  };
  return { bar, data };
};
