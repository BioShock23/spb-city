import { DEGREE, HIDDEN_PLACE, isWinterScene } from '../scene-kit.ts';
import type { DrawProp, PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { Placement } from '../scene-engine/mesh-buffers.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';

export const TWO_PI_WINTER = Math.PI * 2;

export const headingFromOffset = (dx: number, dz: number) => Math.atan2(-dx, dz) / DEGREE;

export const addWinterProp = (scene: Stage, buildMesh: DrawProp, initialPose: Placement = HIDDEN_PLACE) => {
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

export const addBulb = (painter: PropShape, x: number, y: number, z: number, radius: number, color: number[], sides = 4) =>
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

/** человек, у которого зимой внешность другая */
export type SeasonalPerson = PersonSpec & { w?: PersonSpec };

export const dressForSeason = (scene: Stage, outfit: SeasonalPerson): PersonSpec =>
  isWinterScene(scene)
    ? {
        coat: 1,
        hat: 'beanie',
        glove: '#23262e',
        ...outfit,
        ...(outfit.w || {}),
      }
    : outfit;

export const addBystander = (scene: Stage, outfit: SeasonalPerson) =>
  scene.man({
    lite: 1,
    ...dressForSeason(scene, outfit),
  });
