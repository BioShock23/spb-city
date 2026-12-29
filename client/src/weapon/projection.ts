// @ts-nocheck
import { clamp } from '../shared/math.ts';
import { add } from '../shared/vectors.ts';

const WEAPON_FOV = 52;
const FORWARD = [0, 0, -1];

const { cos, sin } = Math;

export const rotate = ([x, y, z], [pitch, yaw, roll]) => {
  const [rx, ry] = [x * cos(roll) - y * sin(roll), x * sin(roll) + y * cos(roll)];
  const [py, pz] = [ry * cos(pitch) - z * sin(pitch), ry * sin(pitch) + z * cos(pitch)];
  return [rx * cos(yaw) + pz * sin(yaw), py, -rx * sin(yaw) + pz * cos(yaw)];
};

/** Точка оружия в осях камеры. held: где оружие держат, offset и turn. */
export const pointOn = ({ offset, turn }, point) => add(rotate(point, turn), offset);

export const forwardOf = ({ turn }) => rotate(FORWARD, turn);

/** 0 на узком экране телефона, 1 на широком. */
export const breadthOf = ({ width, height }) => clamp((width / height - 0.45) / 0.75, 0, 1);

/** Оружие рисуется своим углом обзора, он не зависит от прицеливания и бега. */
export const lensFor = (screen) => {
  const scale = (0.75 + 0.25 * breadthOf(screen)) / Math.tan((WEAPON_FOV * Math.PI) / 360);
  return [scale / (screen.width / screen.height), scale];
};

/** Из осей камеры в мир: w равно 1 для точки и 0 для направления. */
export const toWorld = (camera, [x, y, z], w = 1) => {
  const m = camera.matrixWorld.elements;
  return [0, 1, 2].map((i) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12] * w);
};

/** Где в мире находится точка, которую игрок видит на оружии: у оружия и у мира разные углы обзора. */
export const seenAt = (camera, lens: number[], [x, y, z]) => {
  const p = camera.projectionMatrix.elements;
  return toWorld(camera, [(x * lens[0]) / p[0], (y * lens[1]) / p[5], z]);
};
