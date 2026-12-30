import { addTubePath, linearColor } from '../scene-kit.ts';
import { makeWalkPose } from '../../people/pose-library.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';

export const makeTwoHandGrip = (halfSpread: number, gripY: number, gripZ: number) => (side: number) => ({
  root: 1,
  handPoint: [-halfSpread * side, gripY, gripZ],
  fingerDirection: [0.05 * side, -0.25, 1],
  palmNormal: [0, -1, -0.25],
  elbowDirection: [-0.9 * side, -0.8, -0.4],
});

export const runawayNoise = (seed: number) => {
  const hashed = Math.sin(seed * 127.1 + 3.7) * 43758.5;
  return hashed - Math.floor(hashed);
};

export const runawayPhase = (time: number, start: number, end: number) => clampUnit((time - start) / (end - start));

export const cheerPose = {
  leftArm: [165, 18, 0],
  rightArm: [165, 18, 0],
  leftElbow: 12,
  rightElbow: 12,
  head: [-14, 0, 0],
};

export const makeRunPose = (stepPhase: number, overrides = {}) => ({
  ...makeWalkPose(stepPhase, 1.35),
  torso: [20, 0, 0],
  ...overrides,
});

export const buildSpokedWheel = (mesh: PropShape, radius: number, hubColor: number[], spokeCount = 8, tubeRadius = 0.04) => {
  const rim = [];
  for (let i = 0; i <= 20; i++) {
    rim.push([0, Math.cos((i / 10) * Math.PI) * radius, Math.sin((i / 10) * Math.PI) * radius]);
  }
  addTubePath(mesh, rim, tubeRadius, linearColor('#17181a'), 6);
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * 2 * Math.PI;
    addTubePath(
      mesh,
      [
        [0, 0, 0],
        [0, Math.cos(angle) * radius, Math.sin(angle) * radius],
      ],
      tubeRadius * 0.5,
      hubColor,
      4,
    );
  }
  mesh.cylinder(
    0,
    -tubeRadius,
    0,
    [
      [0, 0],
      [tubeRadius * 2, 0],
      [tubeRadius * 2, tubeRadius * 2],
      [0, tubeRadius * 2],
    ],
    hubColor,
    8,
  );
};
