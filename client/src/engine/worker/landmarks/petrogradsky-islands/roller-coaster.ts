import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';
/** гладкая кривая через четыре точки */
const catmullRom = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);

/** точка пути: место, синус и косинус угла петли; вне петли 0 и 1 */
type TrackPathPoint = number[];

type TrackFrame = [normalX: number, normalY: number, tangent: number[]];

type RailPointAt = ReturnType<typeof createRailPoint>;

/** частые точки пути с мёртвой петлёй и направление захода в неё */
const sampleTrack = (trackPoints: number[], loop?: number[]) => {
  const pointCount = trackPoints.length / 3;
  const coordinateAt = (index: number, axis: number) => trackPoints[(((index % pointCount) + pointCount) % pointCount) * 3 + axis];
  const path: TrackPathPoint[] = [];
  for (let i = 0; i < pointCount; i++) {
    const steps = Math.max(
      1,
      Math.round(
        Math.hypot(
          coordinateAt(i + 1, 0) - coordinateAt(i, 0),
          coordinateAt(i + 1, 1) - coordinateAt(i, 1),
          coordinateAt(i + 1, 2) - coordinateAt(i, 2),
        ) / 2.5,
      ),
    );
    if (loop && loop[0] == i) {
      const dx = coordinateAt(i + 1, 0) - coordinateAt(i, 0);
      const dy = coordinateAt(i + 1, 1) - coordinateAt(i, 1);
      const span = Math.hypot(dx, dy);
      const loopRadius = loop[1];
      const loopBaseZ = coordinateAt(i, 2);
      for (let k = 0; k < 36; k++) {
        const angle = (k / 36) * Math.PI * 2;
        const sideShift = (k / 36 - 0.5) * 2.4;
        path.push([
          coordinateAt(i, 0) + dx * (0.5 + (Math.sin(angle) * loopRadius * 0.82) / span) - (dy / span) * sideShift,
          coordinateAt(i, 1) + dy * (0.5 + (Math.sin(angle) * loopRadius * 0.82) / span) + (dx / span) * sideShift,
          loopBaseZ + loopRadius - Math.cos(angle) * loopRadius,
          -Math.sin(angle),
          Math.cos(angle),
        ]);
      }
      continue;
    }
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      path.push([
        ...[0, 1, 2].map((axis) =>
          axis == 2
            ? coordinateAt(i, 2) + (coordinateAt(i + 1, 2) - coordinateAt(i, 2)) * t * t * (3 - 2 * t)
            : catmullRom(coordinateAt(i - 1, axis), coordinateAt(i, axis), coordinateAt(i + 1, axis), coordinateAt(i + 2, axis), t),
        ),
        0,
        1,
      ]);
    }
  }
  const loopDirection = loop
    ? [coordinateAt(loop[0] + 1, 0) - coordinateAt(loop[0], 0), coordinateAt(loop[0] + 1, 1) - coordinateAt(loop[0], 1)].map(
        (component, i, direction) => component / Math.hypot(...direction),
      )
    : [1, 0];
  return { path, loopDirection };
};

/** в каждой точке пути: нормаль вбок и касательная */
const trackFrames = (path: TrackPathPoint[], loopDirection: number[]) => {
  const pathLength = path.length;
  return path.map((point: number[], i: number): TrackFrame => {
    const previous = path[(i + pathLength - 1) % pathLength];
    const next = path[(i + 1) % pathLength];
    const chord = [next[0] - previous[0], next[1] - previous[1], next[2] - previous[2]];
    const flatLength = Math.hypot(chord[0], chord[1]) || 1;
    const chordLength = Math.hypot(...chord) || 1;
    const isLooping = point[3] || point[4] != 1;
    const normalX = isLooping ? loopDirection[1] : -chord[1] / flatLength;
    const normalY = isLooping ? -loopDirection[0] : chord[0] / flatLength;
    return [normalX, normalY, chord.map((component) => component / chordLength)];
  });
};

/** точка рельса: сдвиг вбок и вверх от оси пути */
const createRailPoint = (path: TrackPathPoint[], frames: TrackFrame[], loopDirection: number[]) => (index: number, lateral: number, lift: number): Vec3 => {
  index %= path.length;
  const point = path[index];
  const [normalX, normalY, tangent] = frames[index];
  const up = [normalY * tangent[2], -normalX * tangent[2], normalX * tangent[1] - normalY * tangent[0]];
  const upSign = up[2] * (point[4] || 1) < 0 && !point[3] ? -1 : 1;
  const sign =
    point[3] || point[4] != 1
      ? up[0] * -point[3] * 0 + (up[2] * point[4] + (up[0] * loopDirection[0] + up[1] * loopDirection[1]) * point[3] > 0 ? 1 : -1)
      : upSign;
  return [
    point[0] + normalX * lateral + up[0] * lift * sign,
    point[2] + up[2] * lift * sign,
    -(point[1] + normalY * lateral + up[1] * lift * sign),
  ];
};

/** труба под рельсами, рельсы и распорки */
const addRails = (mesh: MeshBuilder, path: TrackPathPoint[], railPoint: RailPointAt, trackColor: number[]) => {
  const pathLength = path.length;
  for (let i = 0; i < pathLength; i++) {
    for (const [lateral, lift, railRadius, sides] of [
      [0, -0.5, 0.3, 4],
      [0.6, 0, 0.09, 3],
      [-0.6, 0, 0.09, 3],
    ]) {
      const from = railPoint(i, lateral, lift);
      const to = railPoint(i + 1, lateral, lift);
      mesh.bar(...from, ...to, railRadius, 17, trackColor);
    }
    if (!(i & 1)) {
      const leftRail = railPoint(i, -0.6, 0);
      const rightRail = railPoint(i, 0.6, 0);
      const spine = railPoint(i, 0, -0.5);
      mesh.bar(...leftRail, ...spine, 0.06, 17, trackColor).bar(...spine, ...rightRail, 0.06, 17, trackColor);
    }
  }
};

/** опоры: высокие двуногие, низкие одной стойкой, под нижним витком не ставятся */
const addSupports = (mesh: MeshBuilder, path: TrackPathPoint[], frames: TrackFrame[], supportColor: number[]) => {
  const pathLength = path.length;
  for (let i = 0, supportCounter = 0; i < pathLength; i++) {
    const point = path[i];
    if (
      point[3] ||
      ++supportCounter % 5 ||
      point[2] < 3 ||
      path.some((other: number[], j) => other[2] < point[2] - 2 && Math.hypot(other[0] - point[0], other[1] - point[1]) < 1.8)
    ) {
      continue;
    }
    const [normalX, normalY] = frames[i];
    const topZ = point[2] - 0.7;
    if (topZ > 13) {
      for (const side of [1, -1]) {
        mesh.bar(
          point[0],
          topZ,
          -point[1],
          point[0] + normalX * side * topZ * 0.2,
          0,
          -point[1] - normalY * side * topZ * 0.2,
          0.3,
          17,
          supportColor,
        );
      }
    } else {
      mesh.bar(point[0], topZ, -point[1], point[0], 0, -point[1], 0.24, 17, supportColor);
    }
  }
};

/** ноги мёртвой петли */
const addLoopLegs = (mesh: MeshBuilder, path: TrackPathPoint[], frames: TrackFrame[], supportColor: number[]) => {
  const loopTopIndex = path.findIndex((point) => point[3]) + 18;
  const loopTop = path[loopTopIndex];
  const [normalX, normalY] = frames[loopTopIndex];
  for (const offset of [-6, 6]) {
    for (const side of [1, -1]) {
      const legPoint = path[loopTopIndex + offset];
      mesh.bar(
        legPoint[0],
        legPoint[2],
        -legPoint[1],
        legPoint[0] + normalX * side * 9,
        0,
        -legPoint[1] - normalY * side * 9,
        0.32,
        17,
        supportColor,
      );
    }
  }
};

/** американские горки по точкам пути с мёртвой петлёй */
export const addRollerCoaster = (mesh: MeshBuilder, trackPoints: number[], trackColor: number[], supportColor: number[], loop?: number[]) => {
  mesh.at(0, 0, 0);
  const { path, loopDirection } = sampleTrack(trackPoints, loop);
  const frames = trackFrames(path, loopDirection);
  addRails(mesh, path, createRailPoint(path, frames, loopDirection), trackColor);
  addSupports(mesh, path, frames, supportColor);
  if (loop) {
    addLoopLegs(mesh, path, frames, supportColor);
  }
};
