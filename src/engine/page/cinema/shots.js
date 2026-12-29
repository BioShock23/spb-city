import { vectorLength } from '../../shared/math/vector-length.js';
import { DEG_CINEMA } from '../../shared/cinema/shots.js';
import { clamp, lerp } from '../../shared/math/scalar.js';

/** планы ролика: место, время суток, путь камеры */
export const TRAILER_SHOTS = [
  {
    n: 'Дворцовый мост',
    t: 'dusk',
    b: 8,
    p: [
      [-486, 176, 0.3],
      [-452, 210, 0],
      [-420, 248, -0.1],
      [-380, 292, 0.5],
      [-335, 345, 2.4],
    ],
    l: [
      [-405, 262, 3.2],
      [-330, 340, 4],
      [-200, 560, 14],
      [-60, 960, 34],
      [34, 1230, 48],
    ],
    f: [64, 20],
    ap: 0.15,
    fo: 300,
    mu: 1,
  },
  {
    n: 'Арка Главного штаба',
    t: 'day',
    b: 8,
    p: [
      [107, -215, 2.1],
      [106, -176, 2.1],
      [104, -142, 2.4],
      [92, -123, 3.2],
      [70, -94, 5.5],
      [46, -60, 9],
    ],
    l: [
      [103, -130, 7],
      [92, -120, 9],
      [60, -80, 11],
      [10, -10, 17],
      [-20, 40, 19],
      [-50, 110, 17],
    ],
    f: [50, 58],
    ap: 0.1,
    fo: 90,
  },
  {
    n: 'Невский',
    t: 'dusk',
    b: 8,
    p: [
      [960, -503, 4.4],
      [900, -488, 4.1],
      [830, -470, 4],
      [760, -453, 4.6],
    ],
    l: [
      [700, -438, 6],
      [600, -414, 10],
      [450, -377, 14],
      [300, -339, 20],
    ],
    f: [30, 34],
    ap: 0.2,
    fo: 70,
  },
  {
    n: 'Спас на Крови',
    t: 'day',
    b: 8,
    p: [
      [619, -262, -0.7],
      [628, -205, -0.8],
      [641, -120, -0.7],
      [652, -62, 0.2],
      [664, -14, 3],
    ],
    l: [
      [640, -120, 1],
      [660, -20, 8],
      [690, 60, 20],
      [715, 100, 28],
      [728, 112, 34],
    ],
    f: [46, 40],
    ap: 0.25,
    fo: 120,
    nb: [640, -130, 210],
  },
  {
    n: 'Исаакий',
    t: 'dusk',
    b: 8,
    o: [-538, -552, [98, 66], [62, 100], [36, 124], [74, 82]],
    f: [42, 46],
    ap: 0.2,
    fo: 50,
  },
  {
    n: 'Невский в дождь',
    t: 'night',
    w: 'rain',
    b: 8,
    p: [
      [704, -440, 0.5],
      [684, -435, 0.5],
      [664, -430, 0.6],
      [646, -426, 0.9],
    ],
    l: [
      [560, -425, 9],
      [555, -422, 11],
      [552, -420, 13],
      [550, -418, 15],
    ],
    f: [36, 42],
    ap: 0.4,
    fo: 48,
  },
  {
    n: 'Гроза над крепостью',
    t: 'dusk',
    w: 'storm',
    st: 1,
    b: 8,
    p: [
      [-175, 560, 1.4],
      [-150, 600, 1],
      [-120, 640, 0.8],
      [-85, 680, 1],
    ],
    l: [
      [-20, 1240, 40],
      [0, 1240, 44],
      [15, 1240, 46],
      [25, 1240, 48],
    ],
    f: [36, 30],
    ap: 0.1,
    fo: 500,
    sh: 1.8,
  },
  {
    n: 'Каток на канале',
    t: 'frost',
    b: 8,
    sk: 1,
    p: [
      [617, -268, -1.2],
      [624, -228, -1.25],
      [630, -190, -1.15],
      [636, -150, -0.7],
    ],
    l: [
      [626, -215, -0.6],
      [634, -165, -0.2],
      [645, -100, 2],
      [662, -20, 6],
    ],
    f: [46, 40],
    vf: -4,
    ap: 0.22,
    fo: 6,
  },
  {
    n: 'Ночной Невский',
    t: 'night',
    b: 8,
    p: [
      [640, -424, 46],
      [500, -389, 40],
      [360, -354, 33],
      [220, -321, 27],
    ],
    l: [
      [330, -346, 8],
      [180, -310, 10],
      [20, -277, 14],
      [-399, -176, 40],
    ],
    f: [52, 40],
    ap: 0.1,
    fo: 300,
  },
  {
    n: 'Вода 1824 года',
    t: 'dusk',
    wl: 1,
    b: 8,
    p: [
      [70, -58, 3.1],
      [52, -40, 2.9],
      [25, -10, 2.8],
      [0, 28, 3.2],
    ],
    l: [
      [-60, 90, 10],
      [-90, 130, 12],
      [-120, 150, 14],
      [-150, 160, 15],
    ],
    f: [54, 48],
    ap: 0.15,
    fo: 120,
  },
  {
    n: 'Сияние над Стрелкой',
    t: 'winter',
    w: 'aurora',
    b: 8,
    p: [
      [-330, 395, 1.6],
      [-352, 404, 2.2],
      [-376, 412, 3.4],
      [-398, 418, 5],
    ],
    l: [
      [-505, 600, 46],
      [-520, 600, 52],
      [-540, 590, 58],
      [-560, 570, 60],
    ],
    f: [60, 66],
    ap: 0.05,
    fo: 200,
    mu: 1,
  },
  {
    n: 'Алые паруса',
    t: 'white',
    b: 20,
    sail: 1,
    p: [
      [-268, 322, 0.4],
      [-282, 318, 0.6],
      [-297, 312, 1.6],
      [-306, 306, 4],
      [-312, 300, 8],
    ],
    l: [
      [-430, 238, 16],
      [-430, 240, 20],
      [-420, 250, 24],
      [-420, 250, 34],
      [-430, 240, 42],
    ],
    f: [50, 66],
    fo: 140,
    d: 1,
    fin: 1,
  },
];

/** точка сплайна Катмулла Рома по номеру отрезка */
const sampleSpline = (points, position) => {
  const last = points.length - 1;
  const segment = Math.min(last - 1, Math.floor(position));
  const t = position - segment;
  const pointAt = (index) =>
    index < 0
      ? points[0].map((coord, axis) => 2 * coord - points[1][axis])
      : index > last
        ? points[last].map((coord, axis) => 2 * coord - points[last - 1][axis])
        : points[index];
  const p0 = pointAt(segment - 1);
  const p1 = pointAt(segment);
  const p2 = pointAt(segment + 1);
  const p3 = pointAt(segment + 2);
  return p1.map(
    (_coord, axis) =>
      0.5 *
      (2 * p1[axis] +
        (p2[axis] - p0[axis]) * t +
        (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t * t +
        (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t * t * t),
  );
};

const sampleSplineByLength = (points, t) => {
  let lengths = points.L;
  if (!lengths) {
    const last = points.length - 1;
    lengths = [0];
    let previous = sampleSpline(points, 0);
    for (let i = 1; i <= 48; i++) {
      const point = sampleSpline(points, (i / 48) * last);
      lengths.push(lengths[i - 1] + vectorLength(point[0] - previous[0], point[1] - previous[1], point[2] - previous[2]));
      previous = point;
    }
    points.L = lengths;
  }
  const target = lengths[48] * t;
  let i = 1;
  for (; i < 48 && lengths[i] < target;) {
    i++;
  }
  return sampleSpline(points, ((i - 1 + (target - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)) / 48) * (points.length - 1));
};

/** положение камеры и цели в плане: облёт или путь */
export function cameraPoseAt(shot, t) {
  t = clamp(t, 0, 1);
  if (shot.o) {
    const [centerX, centerY, radius, height, azimuth, targetHeight] = shot.o;
    const currentRadius = lerp(radius[0], radius[1], t);
    const angle = lerp(azimuth[0], azimuth[1], t) * DEG_CINEMA;
    return [
      centerX + Math.sin(angle) * currentRadius,
      centerY + Math.cos(angle) * currentRadius,
      lerp(height[0], height[1], t),
      centerX,
      centerY,
      lerp(targetHeight[0], targetHeight[1], t),
    ];
  }
  const position = sampleSplineByLength(shot.p, t);
  const target = shot.l[0].length ? sampleSpline(shot.l, t * (shot.l.length - 1)) : shot.l;
  return [position[0], position[1], position[2], target[0], target[1], target[2]];
}

export const headingAndPitch = (pose) => [
  Math.atan2(pose[3] - pose[0], pose[4] - pose[1]),
  Math.atan2(pose[5] - pose[2], vectorLength(pose[3] - pose[0], pose[4] - pose[1])),
];
