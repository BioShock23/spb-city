import { clamp } from '../shared/math.ts';
import { add } from '../shared/vectors.ts';
import type { CameraMatrices } from '../shared/clip.ts';

/** где оружие в осях камеры и как повёрнуто */
export interface Held {
  offset: number[];
  turn: number[];
}

export interface Size {
  width: number;
  height: number;
}

const WEAPON_FOV = 52;
const FORWARD = [0, 0, -1];

const { cos, sin } = Math;

export const rotate = ([x, y, z]: number[], [pitch, yaw, roll]: number[]) => {
  const [rx, ry] = [x * cos(roll) - y * sin(roll), x * sin(roll) + y * cos(roll)];
  const [py, pz] = [ry * cos(pitch) - z * sin(pitch), ry * sin(pitch) + z * cos(pitch)];
  return [rx * cos(yaw) + pz * sin(yaw), py, -rx * sin(yaw) + pz * cos(yaw)];
};

/** Точка оружия в осях камеры. held: где оружие держат, offset и turn. */
export const pointOn = ({ offset, turn }: Held, point: number[]) => add(rotate(point, turn), offset);

export const forwardOf = ({ turn }: Pick<Held, 'turn'>) => rotate(FORWARD, turn);

/** 0 на узком экране телефона, 1 на широком. */
export const breadthOf = ({ width, height }: Size) => clamp((width / height - 0.45) / 0.75, 0, 1);

/** Оружие рисуется своим углом обзора, он не зависит от прицеливания и бега. */
export const lensFor = (screen: Size) => {
  const scale = (0.75 + 0.25 * breadthOf(screen)) / Math.tan((WEAPON_FOV * Math.PI) / 360);
  return [scale / (screen.width / screen.height), scale];
};

/** Из осей камеры в мир: w равно 1 для точки и 0 для направления. */
export const toWorld = (camera: Pick<CameraMatrices, 'matrixWorld'>, [x, y, z]: number[], w = 1) => {
  const m = camera.matrixWorld.elements;
  return [0, 1, 2].map((i) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12] * w);
};

/** Где в мире находится точка, которую игрок видит на оружии: у оружия и у мира разные углы обзора. */
export const seenAt = (camera: CameraMatrices, lens: number[], [x, y, z]: number[]) => {
  const p = camera.projectionMatrix.elements;
  return toWorld(camera, [(x * lens[0]) / p[0], (y * lens[1]) / p[5], z]);
};
