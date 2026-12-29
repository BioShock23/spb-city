// @ts-nocheck
const TRIANGLE = 10;
const CORNERS = [1, 4, 7];

const decode = (packed: string) => new Int16Array(Uint8Array.from(atob(packed), (char) => char.charCodeAt(0)).buffer);

const flatNormal = ([origin, second, third]) => {
  const [u, v] = [second, third].map((point) => point.map((value: number, axis: number) => value - origin[axis]));
  const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...normal) || 1;
  return normal.map((value) => value / length);
};

const unpackPart = (packed, scale: number, palette) => {
  const values = decode(packed);
  const data = [];
  for (let i = 0; i < values.length; i += TRIANGLE) {
    const points = CORNERS.map((corner) => [0, 1, 2].map((axis) => values[i + corner + axis] / scale));
    const normal = flatNormal(points);
    for (const point of points) data.push(...point, ...normal, ...palette[values[i]]);
  }
  return data;
};

/** Треугольник упакован десятью числами Int16: номер цвета и три точки. */
export const unpack = ({ scale, palette, parts }) =>
  Object.fromEntries(Object.entries(parts).map(([name, packed]) => [name, unpackPart(packed, scale, palette)]));

export const unpackModules = ({ modules = {}, ...model }) => unpack({ ...model, parts: modules });
