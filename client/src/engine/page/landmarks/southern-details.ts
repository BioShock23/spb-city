import { PI, atan2, concreteFenceLine, cos, heavyPoles, hypot, lightPoles, round, sin } from '../../shared/landmarks/southern-details.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

const DEGREES_PER_RADIAN = 180 / PI;

/** самолёт МиГ на постаменте в парке Авиаторов */
function* buildPlaneMonument(builder: MeshBuilder) {
  const concreteColor = [168, 164, 156];
  const planeColor = [196, 201, 206];
  const darkMetal = [112, 118, 124];
  builder.at(-895.4, -7819.9, 70);
  const pitch = 0.44;
  const cosPitch = cos(pitch);
  const sinPitch = sin(pitch);
  const planeHeight = 8.7;
  const toPlane = (along: number, up: number, side = 0, ...rest: number[]) => [
    along * cosPitch - up * sinPitch,
    planeHeight + along * sinPitch + up * cosPitch,
    side,
    ...rest,
  ];
  builder
    .box(0, -0.4, 0, 7.6, 0.65, 4.6, 2, [150, 146, 140])
    .box(0, 0.25, 0, 5.6, 0.4, 3, 2, concreteColor)
    .beam(-1.5, 0.6, 0, 0.25, planeHeight - 0.55, 0, 1.35, 0.8, 0.75, 0.34, 2, concreteColor)
    .solid(0, 0, 5.6, 3);
  yield;
  builder.tube(
    [
      [6.2, 0.02, 0.42],
      [5.6, 0.02, 0.55],
      [4.2, 0.03, 0.68],
      [2, 0.04, 0.75],
      [-1, 0.04, 0.8],
      [-3.6, 0.05, 0.78],
      [-5.4, 0.08, 0.66],
      [-6.3, 0.1, 0.56],
    ].map(([along, up, radius]) => toPlane(along, up, 0, radius, radius)),
    17,
    planeColor,
    {
      segments: 16,
    },
  );
  builder
    .tube([toPlane(6.3, 0.02, 0, 0.33, 0.33), toPlane(6.12, 0.02, 0, 0.33, 0.33)], 17, [26, 28, 30], {
      segments: 12,
    })
    .tube(
      [
        toPlane(3.9, 0.62, 0, 0.05, 0.05),
        toPlane(3.3, 0.82, 0, 0.34, 0.36),
        toPlane(2.4, 0.86, 0, 0.36, 0.38),
        toPlane(1.2, 0.74, 0, 0.2, 0.26),
        toPlane(-0.6, 0.7, 0, 0.05, 0.05),
      ],
      18,
      [52, 64, 74],
      {
        segments: 10,
      },
    );
  for (const side of [1, -1]) {
    builder.tube([toPlane(-5.9, 0.1, side * 0.32, 0.36, 0.36), toPlane(-6.75, 0.12, side * 0.32, 0.33, 0.33)], 17, darkMetal, {
      segments: 10,
    });
  }
  yield;
  const addPlate = (outline: number[][], offsetAt: (scale: number) => number[], color: number[]) => {
    const cornerCount = outline.length;
    const corners = outline.map((corner) => toPlane(...(corner as Vec3)));
    const offset = offsetAt(1);
    const frontFace = corners.map((corner) => corner.map((coordinate, axis: number) => coordinate + offset[axis]));
    const backFace = corners.map((corner: number[]) => corner.map((coordinate: number, axis: number) => coordinate - offset[axis]));
    builder.face(frontFace, offset, 17, color).face(
      backFace,
      offset.map((component: number) => -component),
      17,
      color,
    );
    const center = [0, 1, 2].map((axis) => corners.reduce((sum, corner) => sum + corner[axis], 0) / cornerCount);
    for (let i = 0; i < cornerCount; i++) {
      const nextIndex = (i + 1) % cornerCount;
      builder.face(
        [frontFace[i], frontFace[nextIndex], backFace[nextIndex], backFace[i]],
        [0, 1, 2].map((axis) => (corners[i][axis] + corners[nextIndex][axis]) / 2 - center[axis]),
        17,
        darkMetal,
      );
    }
  };
  const thicknessUp = (thickness: number) => () => [-sinPitch * thickness, cosPitch * thickness, 0];
  for (const side of [1, -1]) {
    addPlate(
      [
        [2.7, 0.05, side * 0.6],
        [-1.7, 0.05, side * 0.6],
        [-4.6, -0.1, side * 4.5],
        [-3.1, -0.1, side * 4.5],
      ],
      thicknessUp(0.055),
      planeColor,
    );
    addPlate(
      [
        [-3.9, 0.12, side * 0.5],
        [-5.6, 0.12, side * 0.5],
        [-7.1, 0.1, side * 2.55],
        [-6.3, 0.1, side * 2.55],
      ],
      thicknessUp(0.04),
      planeColor,
    );
    addPlate(
      [
        [-0.6, 0.36, side * 2.2],
        [-2.6, 0.36, side * 2.2],
        [-2.6, 0.02, side * 2.2],
        [-0.6, 0.02, side * 2.2],
      ],
      () => [0, 0, 0.02],
      darkMetal,
    );
  }
  addPlate(
    [
      [-2.4, 0.7, 0],
      [-5.9, 0.6, 0],
      [-7, 3, 0],
      [-5.7, 3, 0],
    ],
    () => [0, 0, 0.05],
    planeColor,
  );
}

const wireMounts = [
  [
    [-3.1, 16.4],
    [3.1, 16.4],
    [-4.9, 20],
    [4.9, 20],
    [-2.9, 23.6],
    [2.9, 23.6],
    [0, 28.2],
  ],
  [
    [-3.1, 16.4],
    [3.1, 16.4],
    [3.1, 20.4],
    [0, 25.2],
  ],
];

/** решётчатые опоры и провисшие провода */
function* buildPowerLines(builder: MeshBuilder) {
  const steelColor = [132, 138, 142];
  const wireColor = [70, 72, 74];
  for (const [poles, lineKind] of [
    [heavyPoles, 0],
    [lightPoles, 1],
  ] as [number[][], number][]) {
    for (let poleIndex = 0; poleIndex < poles.length; poleIndex++) {
      const [x, y, heading] = poles[poleIndex];
      const mounts = wireMounts[lineKind];
      const poleHeight = lineKind ? 25 : 28;
      builder.at(x, y, heading * DEGREES_PER_RADIAN);
      const halfWidthAt = (height: number) => (height < 16 ? 2.3 - (1.75 * height) / 16 : 0.55 - (0.4 * (height - 16)) / (poleHeight - 16));
      const corners = [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ];
      const levels = [0, 5, 9.5, 13.2, 16, lineKind ? 20 : 19.6, lineKind ? 0 : 23.2, poleHeight].filter((level, i) => !i || level);
      for (const [cornerX, cornerZ] of corners) {
        builder.box(cornerX * 2.3, -0.3, cornerZ * 2.3, 0.7, 0.6, 0.7, 2, [150, 148, 144]);
        builder
          .bar(
            cornerX * halfWidthAt(0),
            0.2,
            cornerZ * halfWidthAt(0),
            cornerX * halfWidthAt(16),
            16,
            cornerZ * halfWidthAt(16),
            0.085,
            17,
            steelColor,
          )
          .bar(
            cornerX * halfWidthAt(16),
            16,
            cornerZ * halfWidthAt(16),
            cornerX * halfWidthAt(poleHeight),
            poleHeight,
            cornerZ * halfWidthAt(poleHeight),
            0.06,
            17,
            steelColor,
          );
      }
      for (let levelIndex = 0; levelIndex < levels.length - 1; levelIndex++) {
        for (let cornerIndex = 0; cornerIndex < 4; cornerIndex++) {
          const corner = corners[cornerIndex];
          const nextCorner = corners[(cornerIndex + 1) % 4];
          const lowerHalfWidth = halfWidthAt(levels[levelIndex]);
          const upperHalfWidth = halfWidthAt(levels[levelIndex + 1]);
          builder.bar(
            corner[0] * lowerHalfWidth,
            levels[levelIndex] + (levelIndex ? 0 : 0.3),
            corner[1] * lowerHalfWidth,
            nextCorner[0] * upperHalfWidth,
            levels[levelIndex + 1],
            nextCorner[1] * upperHalfWidth,
            0.04,
            17,
            steelColor,
          );
          if (levelIndex < 4) {
            builder.bar(
              nextCorner[0] * lowerHalfWidth,
              levels[levelIndex] + (levelIndex ? 0 : 0.3),
              nextCorner[1] * lowerHalfWidth,
              corner[0] * upperHalfWidth,
              levels[levelIndex + 1],
              corner[1] * upperHalfWidth,
              0.04,
              17,
              steelColor,
            );
          }
        }
      }
      for (const [armOffset, armHeight] of mounts) {
        if (armOffset) {
          const armHalfWidth = halfWidthAt(armHeight + 1);
          const armSide = armOffset > 0 ? 1 : -1;
          for (const side of [1, -1]) {
            builder
              .bar(side * armHalfWidth, armHeight + 1, armSide * armHalfWidth, 0, armHeight + 1.05, armOffset, 0.05, 17, steelColor)
              .bar(
                side * armHalfWidth * 0.9,
                armHeight + 2.4,
                armSide * armHalfWidth * 0.9,
                0,
                armHeight + 1.1,
                armOffset,
                0.035,
                17,
                steelColor,
              );
          }
          builder.lathe(
            0,
            armHeight,
            armOffset,
            [
              [0.05, 0],
              [0.13, 0.06],
              [0.13, 0.9],
              [0.04, 1],
            ],
            15,
            [96, 66, 52],
            {
              segments: 6,
            },
          );
        }
      }
      yield;
      if (poleIndex < poles.length - 1) {
        const nextPole = poles[poleIndex + 1];
        const spanLength = hypot(nextPole[0] - x, nextPole[1] - y);
        const sag = (spanLength * spanLength) / 9000;
        builder.at(0, 0);
        const mountPoint = (pole: number[], offset: number, height: number) => [pole[0] + sin(pole[2]) * offset, height, -(pole[1] - cos(pole[2]) * offset)];
        for (const [mountOffset, mountHeight] of mounts) {
          const wireStart = mountPoint(poles[poleIndex], mountOffset, mountHeight);
          const wireEnd = mountPoint(nextPole, mountOffset, mountHeight);
          let previousPoint = wireStart;
          for (let i = 1; i <= 8; i++) {
            const t = i / 8;
            const wirePoint = wireStart.map((coordinate, axis) => coordinate + (wireEnd[axis] - coordinate) * t);
            wirePoint[1] -= 4 * sag * t * (1 - t);
            builder.bar(...(previousPoint as Vec3), ...(wirePoint as Vec3), 0.028, 17, wireColor);
            previousPoint = wirePoint;
          }
        }
        yield;
      }
    }
  }
}

/** бетонный забор с ромбами */
function* buildConcreteFence(builder: MeshBuilder) {
  const [start, end] = concreteFenceLine;
  const fenceLength = hypot(end[0] - start[0], end[1] - start[1]);
  const panelCount = round(fenceLength / 3);
  const panelLength = fenceLength / panelCount;
  const yawDegrees = atan2(end[1] - start[1], end[0] - start[0]) * DEGREES_PER_RADIAN;
  for (let panelIndex = 0; panelIndex <= panelCount; panelIndex++) {
    const t = panelIndex / panelCount;
    builder
      .at(start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t, yawDegrees)
      .box(0, -0.3, 0, 0.26, 2.9, 0.3, 2, [146, 143, 137]);
    if (panelIndex == panelCount) {
      break;
    }
    const shade = (((panelIndex * 7) % 5) - 2) * 3;
    const panelColor = [162 + shade, 159 + shade, 152 + shade];
    const panelWidth = panelLength - 0.26;
    const panelCenter = panelLength / 2;
    builder
      .box(panelCenter, 0.08, 0, panelWidth, 2.3, 0.12, 2, panelColor)
      .box(panelCenter, -0.25, 0, panelWidth, 0.4, 0.34, 2, [132, 129, 124]);
    for (const side of [1, -1]) {
      for (let row = 0; row < 3; row++) {
        for (let column = 0; column < 4; column++) {
          const diamondX = panelCenter + ((column - 1.5) * panelWidth) / 4.2;
          const diamondY = 0.5 + row * 0.73;
          const diamondHalfWidth = panelWidth / 8.8;
          const diamondHalfHeight = 0.33;
          const faceZ = side * 0.063;
          const apex = [diamondX, diamondY, faceZ + side * 0.03];
          const rim = [
            [diamondX + diamondHalfWidth, diamondY, faceZ],
            [diamondX, diamondY + diamondHalfHeight, faceZ],
            [diamondX - diamondHalfWidth, diamondY, faceZ],
            [diamondX, diamondY - diamondHalfHeight, faceZ],
          ];
          for (let i = 0; i < 4; i++) {
            const corner = rim[i];
            const nextCorner = rim[(i + 1) % 4];
            const normal = [(corner[0] + nextCorner[0]) / 2 - diamondX, (corner[1] + nextCorner[1]) / 2 - diamondY, side * 0.6];
            const addVertex = (position: number[]) => builder.addVertex(...(position as Vec3), ...(normal as Vec3), 2, panelColor, position[0], position[1]);
            const triangle = [addVertex(apex), addVertex(corner), addVertex(nextCorner)];
            builder.indices.push(...(side > 0 ? triangle : [triangle[0], triangle[2], triangle[1]]));
          }
        }
      }
    }
    if (panelIndex % 4 == 3) {
      yield;
    }
  }
}

export const southernDetails = [
  {
    x: -895.4,
    y: -7819.9,
    r: 8,
    see: [260, 420, 600],
    build: buildPlaneMonument,
  },
  {
    x: -2680,
    y: -7040,
    r: 720,
    see: [250, 600, 1000],
    build: buildPowerLines,
  },
  {
    x: -2277.6,
    y: -7429,
    r: 84,
    see: [70, 140, 200],
    build: buildConcreteFence,
  },
];

/** столкновения опор, забора и постамента */
export const southernColliders = () => {
  const segments = [[...concreteFenceLine[0], ...concreteFenceLine[1]]];
  const addRectangle = (centerX: number, centerY: number, angle: number, halfLength: number, halfWidth: number) => {
    const cosAngle = cos(angle);
    const sinAngle = sin(angle);
    const corners = [
      [halfLength, halfWidth],
      [-halfLength, halfWidth],
      [-halfLength, -halfWidth],
      [halfLength, -halfWidth],
    ].map(([alongMeters, acrossMeters]) => [
      centerX + alongMeters * cosAngle - acrossMeters * sinAngle,
      centerY + alongMeters * sinAngle + acrossMeters * cosAngle,
    ]);
    corners.forEach((corner, i) => segments.push([...corner, ...corners[(i + 1) % 4]]));
  };
  for (const [x, y, heading] of [...heavyPoles, ...lightPoles]) {
    addRectangle(x, y, heading, 2.4, 2.4);
  }
  addRectangle(-895.4, -7819.9, 70 / DEGREES_PER_RADIAN, 2.9, 1.6);
  return segments;
};
