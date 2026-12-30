import { vectorLength } from '../../../../shared/math/vector-length.ts';
import type { SubTileMeshBuilder } from '../../../tiles/tile-geometry.ts';
import type { Vec2, Vec3 } from '../../../../shared/math/vec3.ts';

/** брусок квадратного сечения между двумя точками */
export const createBar =
  (builder: SubTileMeshBuilder) =>
  (from: number[], to: number[], radius: number, color: number[], material = 9) => {
    const delta: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const barLength = vectorLength(...delta) || 1;
    const direction = delta.map((channel) => channel / barLength);
    const sideRaw: Vec3 = Math.abs(direction[2]) > 0.9 ? [1, 0, 0] : [-direction[1], direction[0], 0];
    const sideLength = vectorLength(...sideRaw);
    const side = sideRaw.map((channel) => channel / sideLength);
    const upAxis = [
      direction[1] * side[2] - direction[2] * side[1],
      direction[2] * side[0] - direction[0] * side[2],
      direction[0] * side[1] - direction[1] * side[0],
    ];
    for (const [faceAxis, widthAxis, faceSign] of ([
      [side, upAxis, 1],
      [upAxis, side, -1],
      [side, upAxis, -1],
      [upAxis, side, 1],
    ] satisfies [axisA: number[], axisB: number[], sign: number][]).map(([axisA, axisB, sign], faceIndex) => [faceIndex < 2 ? axisA : axisA.map((channel: number) => -channel), axisB, sign] as [faceAxis: number[], widthAxis: number[], faceSign: number])) {
      const barVertex = (point: number[], widthSign: number) =>
        builder.addVertex(
          point[0] + (faceAxis[0] + widthAxis[0] * widthSign) * radius,
          point[2] + (faceAxis[2] + widthAxis[2] * widthSign) * radius,
          -(point[1] + (faceAxis[1] + widthAxis[1] * widthSign) * radius),
          material,
          faceAxis[0],
          faceAxis[2],
          -faceAxis[1],
          ...(color as Vec3),
        );
      builder.quad(barVertex(from, -1), barVertex(from, 1), barVertex(to, 1), barVertex(to, -1));
    }
  };

/** плоское кольцо, стоящее на ребре */
export const createRing =
  (builder: SubTileMeshBuilder) =>
  (x: number, y: number, z: number, yaw: number, radius: number, bandWidth: number, color: number[], material = 9, segments = 10) => {
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const ringVertex = (angle: number, ringRadius: number) =>
      builder.addVertex(
        x + cosYaw * Math.cos(angle) * ringRadius,
        z + Math.sin(angle) * ringRadius,
        -(y + sinYaw * Math.cos(angle) * ringRadius),
        material,
        sinYaw,
        0.2,
        cosYaw,
        ...(color as Vec3),
      );
    for (let i = 0; i < segments; i++) {
      const fromAngle = (i / segments) * 2 * Math.PI;
      const toAngle = ((i + 1) / segments) * 2 * Math.PI;
      builder.quad(
        ringVertex(fromAngle, radius - bandWidth),
        ringVertex(toAngle, radius - bandWidth),
        ringVertex(toAngle, radius),
        ringVertex(fromAngle, radius),
      );
    }
  };

/** куст или цветок: три неровных яруса и макушка */
export const createFoliage =
  (builder: SubTileMeshBuilder) =>
  (x: number, y: number, z: number, radius: number, height: number, color: number[], material: number, seed: number, sides = 6) => {
    const rings = [];
    for (let level = 0; level < 3; level++) {
      const ring = [];
      for (let k = 0; k < sides; k++) {
        const angle = ((k + level * 0.5) / sides) * 2 * Math.PI;
        const wobble = 0.82 + 0.36 * (Math.sin(k * 2.7 + level * 4.1 + seed * 40) * 0.5 + 0.5);
        const ringRadius = radius * [0.8, 1, 0.62][level] * wobble;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const shade = 0.62 + 0.2 * level + 0.16 * Math.sin(k * 5 + level * 3 + seed * 20);
        ring.push(
          builder.addVertex(
            x + cosA * ringRadius,
            z + height * [0, 0.45, 0.85][level] * wobble,
            -(y + sinA * ringRadius),
            material,
            cosA * 0.8,
            0.3 + level * 0.35,
            -sinA * 0.8,
            ...(color.map((channel: number) => Math.min(255, channel * shade)) as Vec3),
          ),
        );
      }
      rings.push(ring);
    }
    const tipVertex = builder.addVertex(x, z + height, -y, material, 0, 1, 0, ...(color as Vec3));
    for (let k = 0; k < sides; k++) {
      const nextK = (k + 1) % sides;
      for (let level = 0; level < 2; level++) {
        builder.quad(rings[level][k], rings[level][nextK], rings[level + 1][nextK], rings[level + 1][k]);
      }
      builder.indices.push(rings[2][k], rings[2][nextK], tipVertex);
    }
  };

/** из координат предмета в координаты плитки */
export const localFrame = (originX: number, originY: number, yaw: number) => {
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  return (along: number, across: number): Vec2 => [originX + cosYaw * along - sinYaw * across, originY + sinYaw * along + cosYaw * across];
};
