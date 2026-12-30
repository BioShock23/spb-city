import { DEG_TO_RAD } from '../../../shared/people/pose.ts';
import { addFlatPolygon } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../../shared/math/vec3.ts';

export const gildingColor = [255, 190, 70];

export const darkGlass = [44, 50, 58];

export const forEachTowerFace = (mesh: MeshBuilder, centerX: number, centerY: number, sides: number, radius: number, rotation: number, addFace: (faceWidth: number, faceIndex: number) => void) => {
  const apothem = radius * Math.cos(Math.PI / sides);
  const faceWidth = 2 * radius * Math.sin(Math.PI / sides);
  for (let i = 0; i < sides; i++) {
    const angle = -(rotation + ((i + 0.5) * 2 * Math.PI) / sides);
    mesh.at(centerX + Math.cos(angle) * apothem, centerY + Math.sin(angle) * apothem, angle / DEG_TO_RAD + 90);
    addFace(faceWidth, i);
  }
  mesh.at(centerX, centerY, 0);
};

export const addRoundPanel = (mesh: MeshBuilder, x: number, y: number, z: number, radius: number, color: number[]) =>
  addFlatPolygon(
    mesh,
    Array.from(
      {
        length: 14,
      },
      (unused, i) => [x + Math.cos((i / 14) * 6.2832) * radius, y + Math.sin((i / 14) * 6.2832) * radius],
    ),
    z,
    color,
  );

export const whiteStone = [232, 228, 216];

export const churchGold = [255, 190, 70];

export const windowGlass = [46, 50, 58];

export const plinthGranite = [150, 132, 122];

export const greenRoof = [92, 112, 104];

export const addChurchWindow = (mesh: MeshBuilder, x: number, y: number, z: number, width: number, height: number, isSideways: number, frameColor = whiteStone, isArched = 1) => {
  const glassSize: Vec3 = isSideways ? [0.2, height, width] : [width, height, 0.2];
  const frameSize: Vec3 = isSideways ? [0.12, height + 0.5, width + 0.6] : [width + 0.6, height + 0.5, 0.12];
  mesh.box(x, y - 0.25, z, ...frameSize, 15, frameColor).box(x, y, z, ...glassSize, 18, windowGlass);
  if (isArched) {
    mesh.lathe(
      x,
      y + height - 0.02,
      z,
      [
        [width / 2, -0.001],
        [width / 2, 0],
      ],
      18,
      windowGlass,
      {
        segments: 3,
      },
    );
  }
};

export const addWindowedDrum = (mesh: MeshBuilder, x: number, y: number, z: number, radius: number, height: number, color: number[], windowCount = 8) => {
  mesh.lathe(
    x,
    y,
    z,
    [
      [radius, 0],
      [radius, height - 0.8],
      [radius * 1.14, height - 0.5],
      [radius * 1.1, height],
    ],
    15,
    color,
    {
      segments: windowCount == 8 ? 16 : 28,
    },
  );
  for (let i = 0; i < windowCount; i++) {
    const angle = ((i + 0.5) / windowCount) * 6.2832;
    mesh.lathe(
      x,
      y + height * 0.2,
      z,
      [
        [radius + 0.06, 0],
        [radius + 0.06, height * 0.55],
      ],
      18,
      windowGlass,
      {
        segments: 1,
        startAngle: angle - (0.17 * 8) / windowCount,
        arc: (0.34 * 8) / windowCount,
      },
    );
  }
};
