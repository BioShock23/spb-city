const VERTEX = 9;
const TRIANGLE = VERTEX * 3;
const SCALE = 2;
const FILL = 0.88;
const [DARKEST, LIGHTEST] = [120, 255];

/** Треугольники детали сбоку, ствол влево: точки, глубина и насколько грань повёрнута к зрителю. */
const seeFromSide = ({ mesh = [], tip = Infinity }) => {
  const seen = [];
  for (let i = 0; i < mesh.length; i += TRIANGLE) {
    const corners = [i, i + VERTEX, i + VERTEX * 2];
    const points = corners.map((at) => [mesh[at + 2], -mesh[at + 1]]);
    if (points.some(([along]) => along >= tip)) continue;
    const [aside, up] = [mesh[i + 3], mesh[i + 4]];
    seen.push({ points, depth: Math.max(...corners.map((at) => mesh[at])), light: Math.min(1, Math.max(0, -aside) * 0.75 + Math.max(0, up) * 0.6) });
  }
  return seen.sort((a, b) => b.depth - a.depth);
};

const boundsOf = (triangles) => {
  const points = triangles.flatMap((triangle) => triangle.points);
  const reach = (pick, start) => [0, 1].map((axis) => points.reduce((best, point) => pick(best, point[axis]), start));
  const [low, high] = [reach(Math.min, Infinity), reach(Math.max, -Infinity)];
  return { middle: low.map((value, axis) => (value + high[axis]) / 2), size: low.map((value, axis) => high[axis] - value) };
};

const paint = (triangles, { middle }, zoom, { width, height }) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: width * SCALE, height: height * SCALE });
  const context = canvas.getContext('2d');
  if (!context) return null;
  const place = (point) => point.map((value, axis) => [canvas.width, canvas.height][axis] / 2 + (value - middle[axis]) * zoom);
  for (const { points, light } of triangles) {
    const tone = Math.round(DARKEST + (LIGHTEST - DARKEST) * light);
    context.fillStyle = context.strokeStyle = `rgb(${tone},${tone},${tone})`;
    context.beginPath();
    points.map(place).forEach((point, i) => (i ? context.lineTo(...point) : context.moveTo(...point)));
    context.closePath();
    context.fill();
    context.stroke();
  }
  return canvas;
};

/**
 * Рисует детали одного ряда сбоку в одном масштабе: видно, какая длиннее. tip: взять только ствол впереди этой точки.
 * Вместо детали, которой нет, отдаёт null.
 */
export const drawParts = (parts, size) => {
  const seen = parts.map(seeFromSide);
  const bounds = seen.map((triangles) => (triangles.length ? boundsOf(triangles) : null));
  const room = [size.width, size.height].map((value) => value * SCALE * FILL);
  const zoom = Math.min(...bounds.filter(Boolean).flatMap(({ size: own }) => own.map((value, axis) => room[axis] / value)));
  return seen.map((triangles, i) => bounds[i] && paint(triangles, bounds[i], zoom, size));
};
