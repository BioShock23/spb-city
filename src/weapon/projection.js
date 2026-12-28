import { clamp } from '../shared/math.js';
import { add } from '../shared/vectors.js';

const WEAPON_FOV = 52;
const FORWARD = [0, 0, -1];

const { cos, sign, sin } = Math;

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

/** Направление мира в осях камеры. */
export const toCamera = (camera, [x, y, z]) => {
  const m = camera.matrixWorld.elements;
  return [0, 4, 8].map((i) => x * m[i] + y * m[i + 1] + z * m[i + 2]);
};

export const toClip = (camera, point) => {
  const m = camera.matrixWorld.elements;
  const p = camera.projectionMatrix.elements;
  const [x, y, z] = toCamera(camera, point.map((value, i) => value - m[i + 12]));
  return [x * p[0] + z * p[8], y * p[5] + z * p[9], 0, -z];
};

/** Где в мире находится точка, которую игрок видит на оружии: у оружия и у мира разные углы обзора. */
export const seenAt = (camera, lens, [x, y, z]) => {
  const p = camera.projectionMatrix.elements;
  return toWorld(camera, [(x * lens[0]) / p[0], (y * lens[1]) / p[5], z]);
};

/** Место метки на экране, от -1 до 1. Цель сбоку или сзади прижимается к краю. */
export const markPlace = ([x, y, , depth]) => {
  if (depth < 0.1) return [sign(x || 1) * 0.8, -0.2];
  return [clamp(x / depth, -0.8, 0.8), clamp(y / depth, -0.75, 0.75)];
};
