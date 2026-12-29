// @ts-nocheck
import { DEGREE, HIDDEN_PLACE, isWinterScene } from '../scene-kit.ts';

export const TWO_PI_WINTER = Math.PI * 2;

export const headingFromOffset = (dx: number, dz: number) => Math.atan2(-dx, dz) / DEGREE;

export const addWinterProp = (scene, buildMesh, initialPose = HIDDEN_PLACE) => {
  const bone = scene.bone(initialPose);
  scene.mesh(
    {
      bone,
    },
    buildMesh,
  );
  return bone;
};

export const GARLAND_COLORS = [
  [1, 0.62, 0.2, 0.95],
  [1, 0.12, 0.08, 0.95],
  [0.15, 0.5, 1, 0.95],
  [0.15, 0.9, 0.3, 0.95],
];

export const addBulb = (painter, x: number, y: number, z: number, radius: number, color, sides = 4) =>
  painter.cylinder(
    x,
    y - radius,
    z,
    [
      [0, 0],
      [radius, radius],
      [0, 2 * radius],
    ],
    color,
    sides,
  );

export const dressForSeason = (scene, outfit) =>
  isWinterScene(scene)
    ? {
        coat: 1,
        hat: 'beanie',
        glove: '#23262e',
        ...outfit,
        ...(outfit.w || {}),
      }
    : outfit;

export const addBystander = (scene, outfit) =>
  scene.man({
    lite: 1,
    ...dressForSeason(scene, outfit),
  });
