import { cityEnabled } from '../../shared/driving/enabled.js';
import { installRoadSigns, roadArrow } from '../../shared/driving/road-render-signs.js';
import { TILE_SIZE } from '../../shared/city/grid.js';
import { buildParapetPost, buildParapetPostFar } from './parapet-posts.js';
import { playgroundBuilders } from './structures.js';
import { facadeTrimBuilders } from '../../shared/geometry/facade-trim.js';
import { createGreenery } from './greenery.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { isMobile, renderer } from '../render/webgl-renderer.js';
import { createMaterial } from '../render/materials.js';
import { qualityLevel } from '../boot/quality-level.js';
import { addMesh, withBoundingSphere } from '../render/mesh-registry.js';
import { detailTiles, tileStreamingState, tiles } from '../tiles/tile-streaming.js';
import { instancedGeometry } from '../tiles/visibility.js';
import { player } from '../player/placement.js';
import { buildPropGeometry, grassField, propGeometries } from './prop-geometries.js';
import { postPipeline, postProcessingState } from '../render/post-processing.js';

/** создаёт деревья и сетки фонарей, балконов, светофоров, остановок, метро, катера */
export function buildPropCatalog() {
  for (const kind in facadeTrimBuilders) {
    propGeometries[kind] = buildPropGeometry(facadeTrimBuilders[kind]);
  }
  for (const kind in playgroundBuilders) {
    propGeometries[kind] = buildPropGeometry(playgroundBuilders[kind]);
  }
  let randomSeed = 1;
  const nextRandom = () => {
    randomSeed = (randomSeed * 16807) % 2147483647;
    return randomSeed / 2147483647;
  };
  tileStreamingState.treeField = createGreenery({
    add: addMesh,
    createMaterial,
    sphere: withBoundingSphere,
    inst: instancedGeometry,
    renderer,
    sharedUniforms,
    player,
    tiles,
    small: isMobile || (qualityLevel < 1 && innerWidth < 900),
    isMultisampled: () => postProcessingState.usesInlineGrade || (postPipeline.sceneTarget && postPipeline.sceneTarget.samples > 0),
    detailTiles,
    city: () => tileStreamingState.city,
    tileSize: TILE_SIZE,
    lawn: (x, y) => grassField.lawn(x, y),
  });
  const lampPostColor = [0.035, 0.045, 0.042, 0];
  const lampGlowColor = [1, 0.78, 0.42, 0.7];
  propGeometries.post = buildPropGeometry(buildParapetPost);
  propGeometries.postLo = buildPropGeometry(buildParapetPostFar);
  propGeometries.lampNev = buildPropGeometry((shape) => {
    shape.cylinder(
      0,
      0.1,
      0,
      [
        [0.36, 0],
        [0.36, 0.16],
        [0.27, 0.24],
        [0.23, 0.8],
        [0.29, 0.9],
        [0.29, 1],
        [0.15, 1.12],
        [0.24, 1.4],
        [0.24, 1.5],
        [0.13, 1.62],
        [0.12, 2.4],
        [0.09, 2.5],
        [0.075, 5.3],
        [0.12, 5.4],
        [0.12, 5.52],
        [0.07, 5.6],
        [0.055, 8.9],
        [0.11, 9],
        [0.11, 9.1],
        [0.03, 9.2],
        [0.07, 9.45],
        [0.005, 9.8],
      ],
      lampPostColor,
      8,
    );
    for (const side of [1, -1]) {
      const armPoints = [
        [0, 7.6],
        [0.22, 8.35],
        [0.55, 8.85],
        [0.98, 8.98],
      ];
      shape.loft(
        armPoints.map(([x, y]) => [
          [side * x, y - 0.05, -0.035],
          [side * x, y + 0.05, -0.035],
          [side * x, y + 0.05, 0.035],
          [side * x, y - 0.05, 0.035],
        ]),
        lampPostColor,
      );
      shape.cylinder(
        side * 0.98,
        8.1,
        0,
        [
          [0.04, 1.12],
          [0.05, 0.9],
          [0.03, 0.86],
          [0.03, 0.62],
          [0.1, 0.56],
          [0.24, 0.34],
          [0.26, 0.26],
          [0.2, 0.24],
        ].reverse(),
        lampPostColor,
        8,
      );
      shape.cylinder(
        side * 0.98,
        7.98,
        0,
        [
          [0.02, 0],
          [0.14, 0.08],
          [0.2, 0.22],
          [0.19, 0.37],
        ],
        lampGlowColor,
        8,
      );
      shape.box(side * 0.5, 8.3, 0, 0.8, 0.03, 0.03, lampPostColor);
    }
  });
  propGeometries.lampNvL = buildPropGeometry((shape) => {
    shape.cylinder(
      0,
      0.1,
      0,
      [
        [0.3, 0],
        [0.22, 0.9],
        [0.1, 1.5],
        [0.05, 9.4],
      ],
      lampPostColor,
      4,
    );
    shape.box(0, 8.95, 0, 2, 0.07, 0.05, lampPostColor);
    for (const side of [1, -1]) {
      shape.cylinder(
        side * 0.98,
        7.98,
        0,
        [
          [0.05, 0],
          [0.23, 0.4],
          [0.02, 0.72],
        ],
        lampGlowColor,
        4,
      );
    }
  });
  propGeometries.lampLo = buildPropGeometry((shape) => {
    shape.cylinder(
      0,
      0.1,
      0,
      [
        [0.17, 0],
        [0.1, 0.95],
        [0.055, 4.5],
      ],
      lampPostColor,
      4,
    );
    shape.cylinder(
      0,
      4.55,
      0,
      [
        [0.09, 0],
        [0.17, 0.43],
        [0.02, 0.7],
      ],
      lampGlowColor,
      4,
    );
  });
  propGeometries.lampOld = buildPropGeometry((shape) => {
    shape.cylinder(
      0,
      0.1,
      0,
      [
        [0.2, 0],
        [0.2, 0.25],
        [0.13, 0.4],
        [0.13, 0.95],
        [0.08, 1.05],
        [0.055, 4.2],
        [0.09, 4.3],
        [0.03, 4.5],
      ],
      lampPostColor,
    );
    shape.cylinder(
      0,
      4.55,
      0,
      [
        [0.09, 0],
        [0.17, 0.42],
        [0.17, 0.44],
      ],
      lampGlowColor,
      6,
    );
    shape.cylinder(
      0,
      4.98,
      0,
      [
        [0.2, 0],
        [0.1, 0.14],
        [0.02, 0.3],
      ],
      lampPostColor,
      6,
    );
  });
  propGeometries.lampNew = buildPropGeometry((shape) => {
    shape.cylinder(
      0,
      0,
      0,
      [
        [0.12, 0],
        [0.1, 1],
        [0.06, 8.4],
      ],
      [0.2, 0.21, 0.22, 0],
      6,
    );
    shape.box(0, 8.3, 0.9, 0.07, 0.07, 1.9, [0.2, 0.21, 0.22, 0]);
    shape.box(0, 8.22, 1.75, 0.26, 0.09, 0.62, [0.95, 0.8, 0.55, 0.7]);
  });
  propGeometries.dorm = buildPropGeometry((shape) => {
    const roofColor = [0.13, 0.125, 0.12, 0];
    const wallColor = [0.42, 0.38, 0.3, 0];
    shape.box(0, -0.35, -0.75, 1.1, 1.07, 1.5, wallColor);
    for (const side of [1, -1]) {
      const roofCorners = [
        [side * 0.74, 0.7, 0.14],
        [0, 1.2, 0.14],
        [0, 1.2, -2.8],
        [side * 0.74, 0.7, -1.7],
      ].map((position) => shape.addVertex(position, [side * 0.56, 0.83, 0], roofColor));
      shape.indices.push(roofCorners[0], roofCorners[1], roofCorners[2], roofCorners[0], roofCorners[2], roofCorners[3]);
    }
    {
      const gableCorners = [
        [-0.55, 0.72, 0.005],
        [0.55, 0.72, 0.005],
        [0, 1.16, 0.005],
      ].map((position) => shape.addVertex(position, [0, 0, 1], wallColor));
      shape.indices.push(gableCorners[0], gableCorners[1], gableCorners[2]);
    }
    {
      const windowCorners = [
        [-0.34, 0.08, 0.012],
        [0.34, 0.08, 0.012],
        [0.34, 0.68, 0.012],
        [-0.34, 0.68, 0.012],
      ].map((position) => shape.addVertex(position, [0, 0, 1], [0.022, 0.026, 0.032, 0]));
      shape.indices.push(windowCorners[0], windowCorners[1], windowCorners[2], windowCorners[0], windowCorners[2], windowCorners[3]);
    }
    shape.box(0, 0.06, 0.02, 0.05, 0.64, 0.03, wallColor);
    shape.box(0, 0.42, 0.02, 0.68, 0.05, 0.03, wallColor);
  });
  propGeometries.antenna = buildPropGeometry((shape) => {
    const metalColor = [0.16, 0.165, 0.17, 0];
    shape.cylinder(
      0,
      -0.4,
      0,
      [
        [0.025, 0],
        [0.018, 3.8],
      ],
      metalColor,
      5,
    );
    for (const [height, width] of [
      [2.2, 1.1],
      [2.5, 1],
      [2.8, 0.9],
      [3.1, 0.8],
    ]) {
      shape.box(0, height, 0, width, 0.025, 0.025, metalColor);
    }
    shape.box(0, 2.62, 0, 0.025, 0.03, 1, metalColor);
  });
  propGeometries.chim = buildPropGeometry((shape) => {
    const brickColor = [0.33, 0.22, 0.17, 0.4];
    shape.box(0, 0, 0, 1, 1, 1, brickColor);
    shape.box(0, 1, 0, 1.12, 0.08, 1.12, [0.45, 0.43, 0.4, 0]);
  });
  {
    const stoneColor = [0.5, 0.47, 0.41, 0];
    const ironColor = [0.028, 0.033, 0.032, 0];
    propGeometries.ironBalconyLo = buildPropGeometry((shape) => {
      shape.box(0, -0.16, 0.45, 1, 0.16, 0.95, stoneColor);
      for (const x of [-0.485, -0.24, 0, 0.24, 0.485]) {
        shape.box(x, 0, 0.88, 0.03, 0.92, 0.02, ironColor);
      }
      shape.box(0, 0.92, 0.88, 1, 0.06, 0.05, ironColor);
      for (const x of [-0.485, 0.485]) {
        shape.box(x, 0.92, 0.45, 0.03, 0.06, 0.88, ironColor);
      }
    });
    propGeometries.ironBalcony = buildPropGeometry((shape) => {
      shape.box(0, -0.16, 0.45, 1, 0.16, 0.95, stoneColor);
      for (const x of [-0.4, 0.4]) {
        shape.box(x, -0.5, 0.3, 0.09, 0.36, 0.5, stoneColor, 0.3);
      }
      const barCount = 11;
      for (let barIndex = 0; barIndex <= barCount; barIndex++) {
        shape.box(-0.48 + (0.96 * barIndex) / barCount, 0, 0.88, 0.012, 0.92, 0.022, ironColor);
      }
      for (const x of [-0.485, 0.485]) {
        for (let barIndex = 0; barIndex < 5; barIndex++) {
          shape.box(x, 0, 0.08 + 0.2 * barIndex, 0.014, 0.92, 0.022, ironColor);
        }
      }
      shape.box(0, 0.92, 0.88, 1, 0.05, 0.05, ironColor);
      shape.box(0, 0.1, 0.88, 1, 0.025, 0.025, ironColor);
      for (const x of [-0.485, 0.485]) {
        shape.box(x, 0.92, 0.45, 0.022, 0.05, 0.88, ironColor);
      }
    });
    {
      const slabColor = [0.5, 0.49, 0.46, 0];
      const panelColor = [1, 1, 1, 0.2];
      const frameColor = [0.62, 0.62, 0.6, 0];
      const glassColor = [0, 0, 0, 0.3];
      const addBalconyBase = (shape) => {
        shape.box(0, -0.12, 0.47, 1, 0.12, 0.96, slabColor);
        shape.box(0, 0.06, 0.92, 1, 0.9, 0.03, panelColor);
        for (const x of [-0.487, 0.487]) {
          shape.box(x, 0.06, 0.46, 0.012, 0.9, 0.92, panelColor);
        }
        shape.box(0, 0.96, 0.92, 1.01, 0.05, 0.06, slabColor);
      };
      propGeometries.panelBalcony = buildPropGeometry(addBalconyBase);
      propGeometries.glazedBalcony = buildPropGeometry((shape) => {
        addBalconyBase(shape);
        shape.box(0, 1, 0.9, 0.98, 1.35, 0.02, glassColor);
        for (const x of [-0.48, 0.48]) {
          shape.box(x, 1, 0.45, 0.008, 1.35, 0.88, glassColor);
        }
        for (const x of [-0.485, -0.245, 0, 0.245, 0.485]) {
          shape.box(x, 1, 0.92, 0.02, 1.4, 0.05, frameColor);
        }
        shape.box(0, 2.36, 0.48, 1.03, 0.07, 1.02, frameColor);
        shape.box(0, 2, 0.92, 0.97, 0.04, 0.04, frameColor);
      });
      propGeometries.panelBalconyLo = buildPropGeometry((shape) => {
        shape.box(0, -0.12, 0.47, 1, 0.12, 0.96, slabColor);
        shape.box(0, 0, 0.5, 1, 0.98, 0.88, panelColor);
      });
      propGeometries.glazedBalconyLo = buildPropGeometry((shape) => {
        shape.box(0, -0.12, 0.47, 1, 0.12, 0.96, slabColor);
        shape.box(0, 0, 0.5, 1, 1, 0.88, panelColor);
        shape.box(0, 1, 0.49, 0.98, 1.36, 0.86, glassColor);
        shape.box(0, 2.36, 0.48, 1.03, 0.07, 1.02, frameColor);
      });
    }
    if (cityEnabled) installRoadSigns(propGeometries, buildPropGeometry, roadArrow);
    propGeometries.trafficLight = buildPropGeometry((shape) => {
      const housingColor = [0.03, 0.035, 0.035, 0];
      shape.cylinder(
        0,
        0,
        0,
        [
          [0.11, 0],
          [0.075, 0.3],
          [0.06, 3.4],
        ],
        [0.16, 0.17, 0.17, 0],
        7,
      );
      shape.box(0, 2.45, 0.12, 0.34, 0.98, 0.2, housingColor);
      for (const [height, lampColor] of [
        [3.12, [1, 0.06, 0.03, 0.95]],
        [2.8, [1, 0.62, 0.05, 0.95]],
        [2.48, [0.06, 1, 0.4, 0.95]],
      ]) {
        shape.cylinder(
          0,
          height + 0.12,
          0.235,
          [
            [0.105, -0.105],
            [0.105, 0.105],
          ],
          lampColor,
          10,
          1,
          0.12,
        );
        shape.box(0, height + 0.25, 0.3, 0.28, 0.03, 0.2, housingColor);
      }
      for (const side of [-1, 1]) {
        shape.box(side * 0.23, 2.4, 0.1, 0.06, 1.1, 0.02, [0.75, 0.75, 0.72, 0]);
      }
    });
    propGeometries.crossingSign = buildPropGeometry((shape) => {
      const signBlue = [0.03, 0.14, 0.5, 0];
      const signWhite = [0.85, 0.86, 0.86, 0];
      const signBlack = [0.02, 0.02, 0.025, 0];
      shape.cylinder(
        0,
        0,
        -0.05,
        [
          [0.035, 0],
          [0.035, 2.36],
        ],
        [0.4, 0.41, 0.42, 0],
        6,
      );
      shape.box(0, 2.3, 0, 0.68, 0.68, 0.025, signBlue);
      if (cityEnabled) shape.box(0, 2.3, -0.016, 0.68, 0.68, 0.004, [0.31, 0.33, 0.34, 0]);
      for (const side of cityEnabled ? [1] : [1, -1]) {
        const addSignPolygon = (outline, color, offsetZ) => {
          const vertices = outline.map(([x, y]) => shape.addVertex([x * side, y, side * offsetZ], [0, 0, side], color));
          for (let i = 1; i < vertices.length - 1; i++) {
            shape.indices.push(vertices[0], vertices[i], vertices[i + 1]);
          }
        };
        addSignPolygon(
          [
            [-0.29, 2.35],
            [0.29, 2.35],
            [0, 2.92],
          ],
          signWhite,
          0.018,
        );
        addSignPolygon(
          [
            [-0.035, 2.72],
            [0.035, 2.72],
            [0.035, 2.66],
            [-0.035, 2.66],
          ],
          signBlack,
          0.024,
        );
        addSignPolygon(
          [
            [-0.05, 2.65],
            [0.03, 2.65],
            [0.045, 2.52],
            [-0.03, 2.52],
          ],
          signBlack,
          0.024,
        );
        addSignPolygon(
          [
            [-0.03, 2.53],
            [0.02, 2.53],
            [-0.08, 2.38],
            [-0.12, 2.38],
          ],
          signBlack,
          0.024,
        );
        addSignPolygon(
          [
            [-0.01, 2.53],
            [0.045, 2.53],
            [0.1, 2.38],
            [0.06, 2.38],
          ],
          signBlack,
          0.024,
        );
      }
    });
    propGeometries.stop = buildPropGeometry((shape) => {
      const frameColor = [0.13, 0.15, 0.16, 0];
      const glassColor = [0.02, 0.03, 0.035, 0.3];
      for (const x of [-1.9, 0, 1.9]) {
        for (const z of [-0.6, 0.55]) {
          if (z < 0 || x) {
            shape.box(x, 0, z, 0.07, 2.35, 0.07, frameColor);
          }
        }
      }
      shape.box(0, 2.35, 0, 4.1, 0.1, 1.5, frameColor);
      for (const height of [0.35, 1.2, 2.05]) {
        shape.box(0, height, -0.6, 3.8, 0.05, 0.03, frameColor);
        shape.box(-1.9, height, -0.1, 0.03, 0.05, 0.8, frameColor);
      }
      shape.box(0, 1.45, -0.6, 3.8, 0.14, 0.012, [0.8, 0.82, 0.82, 0]);
      shape.box(0, 0.42, -0.3, 2.4, 0.06, 0.36, [0.3, 0.2, 0.11, 0]);
      for (const x of [-1, 1]) {
        shape.box(x, 0, -0.3, 0.06, 0.42, 0.3, frameColor);
      }
      shape.box(1.9, 0.25, -0.05, 0.14, 2.05, 1.25, frameColor);
      for (const side of [1, -1]) {
        const posterCorners = [
          [1, 0],
          [-1, 0],
          [-1, 1],
          [1, 1],
        ].map(([z, y]) =>
          shape.addVertex(
            [1.9 + side * 0.075, 0.35 + y * 1.85, -0.05 + z * side * 0.55],
            [side, 0, 0],
            [z > 0 ? 0 : 1, y, side > 0 ? 0 : 1, 0.66],
          ),
        );
        shape.indices.push(posterCorners[0], posterCorners[1], posterCorners[2], posterCorners[0], posterCorners[2], posterCorners[3]);
      }
      shape.cylinder(
        2.9,
        0,
        0.6,
        [
          [0.04, 0],
          [0.035, 2.8],
        ],
        frameColor,
        6,
      );
      shape.box(2.9, 2.25, 0.6, 0.5, 0.62, 0.04, [0.93, 0.75, 0.08, 0]);
    });
    const addMetroLetter = (shape, centerX, baseY, centerZ) => {
      const letterColor = [0.02, 0.13, 0.62, 0.7];
      const addStroke = (bottomEdge, topEdge) => {
        for (const offsetZ of [0.03, -0.03]) {
          const corners = [
            [bottomEdge[0], bottomEdge[1]],
            [bottomEdge[2], bottomEdge[3]],
            [topEdge[0], topEdge[1]],
            [topEdge[2], topEdge[3]],
          ].map(([x, y]) => shape.addVertex([centerX + x, y + baseY, centerZ + offsetZ], [0, 0, Math.sign(offsetZ)], letterColor));
          shape.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
        }
      };
      addStroke([-0.75, 0, -0.5, 0], [-0.32, 1.25, -0.5, 1.25]);
      addStroke([-0.5, 1.25, -0.32, 1.25], [0.08, 0.35, -0.08, 0.35]);
      addStroke([0.5, 1.25, 0.32, 1.25], [-0.08, 0.35, 0.08, 0.35]);
      addStroke([0.75, 0, 0.5, 0], [0.32, 1.25, 0.5, 1.25]);
    };
    propGeometries.mdoor = buildPropGeometry((shape) => {
      const stoneColor = [0.36, 0.34, 0.32, 0.55];
      const glowColor = [0.05, 0.043, 0.032, 0.7];
      const metalColor = [0.3, 0.31, 0.32, 0];
      for (const x of [-2.45, 2.45]) {
        shape.box(x, -0.1, 0.18, 0.5, 3.2, 0.42, stoneColor);
      }
      shape.box(0, 2.62, 0.18, 4.5, 0.48, 0.42, stoneColor);
      shape.box(0, 3.1, 0.9, 5.5, 0.22, 1.85, [0.12, 0.13, 0.14, 0]);
      shape.box(0, -0.15, 1, 5.6, 0.22, 1.7, stoneColor);
      shape.box(0, 0.07, 0.1, 4.5, 2.55, 0.12, glowColor);
      for (let postIndex = 0; postIndex <= 4; postIndex++) {
        shape.box(-2.2 + postIndex * 1.1, 0.07, 0.18, 0.08, 2.55, 0.1, metalColor);
      }
      shape.box(0, 2.05, 0.18, 4.4, 0.07, 0.1, metalColor);
      for (let handleIndex = 0; handleIndex < 4; handleIndex++) {
        shape.box(-1.65 + handleIndex * 1.1, 1.02, 0.2, 0.9, 0.07, 0.05, [0.75, 0.55, 0.05, 0]);
      }
      shape.box(0, 2.95, 1.1, 4.6, 0.1, 0.12, [1, 0.86, 0.62, 0.7]);
      addMetroLetter(shape, 0, 3.36, 1.45);
    });
    propGeometries.metroStairs = buildPropGeometry((shape) => {
      const wallColor = [0.33, 0.28, 0.25, 0];
      const copingColor = [0.42, 0.37, 0.34, 0];
      for (const x of [-1.95, 1.95]) {
        shape.box(x, -0.1, 0, 0.36, 1.1, 7.4, wallColor);
        shape.box(x, 1, 0, 0.46, 0.1, 7.5, copingColor);
      }
      shape.box(0, -0.1, -3.52, 3.6, 1.1, 0.36, wallColor);
      shape.box(0, 1, -3.52, 3.6, 0.1, 0.46, copingColor);
      for (let stepIndex = 0; stepIndex < 16; stepIndex++) {
        const brightness = 0.3 * Math.pow(1 - stepIndex / 15, 1.7) + 0.004;
        const stepZ = 3.4 - stepIndex * 0.42;
        const corners = [
          [-1.77, stepZ],
          [1.77, stepZ],
          [1.77, stepZ - 0.42],
          [-1.77, stepZ - 0.42],
        ].map(([x, z], cornerIndex) =>
          shape.addVertex(
            [x, 0.03, z],
            [0, 1, 0],
            [
              brightness * (cornerIndex < 2 ? 1 : 0.45),
              brightness * 0.93 * (cornerIndex < 2 ? 1 : 0.45),
              brightness * 0.88 * (cornerIndex < 2 ? 1 : 0.45),
              0,
            ],
          ),
        );
        shape.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
      }
      for (const x of [-1.72, 1.72]) {
        shape.box(x * 0.97, 0.75, 1.7, 0.05, 0.05, 3.6, [0.3, 0.31, 0.32, 0]);
      }
      shape.cylinder(
        1.95,
        1,
        3.45,
        [
          [0.06, 0],
          [0.05, 1.9],
        ],
        [0.2, 0.21, 0.22, 0],
        8,
      );
      addMetroLetter(shape, 1.95, 2.85, 3.45);
    });
    propGeometries.metro = buildPropGeometry((shape) => {
      const letterColor = [0.02, 0.13, 0.62, 0.7];
      const addStroke = (bottomEdge, topEdge) => {
        for (const offsetZ of [0.05, -0.05]) {
          const corners = [
            [bottomEdge[0], bottomEdge[1]],
            [bottomEdge[2], bottomEdge[3]],
            [topEdge[0], topEdge[1]],
            [topEdge[2], topEdge[3]],
          ].map(([x, y]) => shape.addVertex([x, y + 3, offsetZ], [0, 0, Math.sign(offsetZ)], letterColor));
          shape.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
        }
      };
      shape.cylinder(
        0,
        0,
        0,
        [
          [0.1, 0],
          [0.08, 3.1],
        ],
        [0.2, 0.21, 0.22, 0],
        8,
      );
      addStroke([-0.86, 0, -0.52, 0], [-0.32, 1.35, -0.6, 1.35]);
      addStroke([-0.6, 1.35, -0.32, 1.35], [0.12, 0.3, -0.12, 0.3]);
      addStroke([0.6, 1.35, 0.32, 1.35], [-0.12, 0.3, 0.12, 0.3]);
      addStroke([0.86, 0, 0.52, 0], [0.32, 1.35, 0.6, 1.35]);
      shape.box(0, 3, 0, 1.9, 0.05, 0.16, [0.2, 0.21, 0.22, 0]);
    });
    const pedestalColor = [0.33, 0.25, 0.22, 0];
    const bronzeColor = [0.075, 0.095, 0.08, 0];
    const addFigure = (shape, baseY, scale, isBust) => {
      if (!isBust) {
        shape.cylinder(
          0,
          baseY,
          0,
          [
            [0.2 * scale, 0],
            [0.2 * scale, 0.1 * scale],
            [0.17 * scale, 0.9 * scale],
          ],
          bronzeColor,
          9,
          1,
          0.75,
        );
        shape.box(0, baseY, 0, 0.7 * scale, 0.08 * scale, 0.6 * scale, bronzeColor);
      }
      shape.cylinder(
        0,
        baseY + (isBust ? 0 : 0.85 * scale),
        0,
        isBust
          ? [
              [0.16 * scale, 0],
              [0.3 * scale, 0.22 * scale],
              [0.3 * scale, 0.42 * scale],
              [0.1 * scale, 0.55 * scale],
              [0.08 * scale, 0.62 * scale],
            ]
          : [
              [0.2 * scale, 0],
              [0.19 * scale, 0.25 * scale],
              [0.25 * scale, 0.55 * scale],
              [0.22 * scale, 0.66 * scale],
              [0.08 * scale, 0.74 * scale],
              [0.07 * scale, 0.8 * scale],
            ],
        bronzeColor,
        10,
        1,
        0.62,
      );
      shape.cylinder(
        0,
        baseY + (isBust ? 0.58 : 1.6) * scale,
        0.01,
        [
          [0.04 * scale, 0],
          [0.1 * scale, 0.05 * scale],
          [0.118 * scale, 0.15 * scale],
          [0.1 * scale, 0.25 * scale],
          [0.03 * scale, 0.3 * scale],
        ],
        bronzeColor,
        9,
        0.9,
        1,
      );
      if (!isBust) {
        for (const side of [-1, 1]) {
          shape.cylinder(
            side * 0.29 * scale,
            baseY + 0.85 * scale,
            side > 0 ? 0.1 * scale : 0,
            [
              [0.05 * scale, 0],
              [0.075 * scale, 0.35 * scale],
              [0.08 * scale, 0.62 * scale],
              [0.03 * scale, 0.7 * scale],
            ],
            bronzeColor,
            6,
          );
        }
      }
    };
    propGeometries.stat = buildPropGeometry((shape) => {
      shape.box(0, 0, 0, 3.4, 0.35, 3.4, pedestalColor);
      shape.box(0, 0.35, 0, 2, 0.4, 2, pedestalColor);
      shape.box(0, 0.75, 0, 1.5, 2.1, 1.5, pedestalColor, 0.93, 0.93);
      shape.box(0, 2.85, 0, 1.7, 0.2, 1.7, pedestalColor);
      addFigure(shape, 3.05, 1.45, 0);
    });
    propGeometries.bust = buildPropGeometry((shape) => {
      shape.box(0, 0, 0, 1.3, 0.25, 1.3, pedestalColor);
      shape.box(0, 0.25, 0, 0.72, 1.55, 0.72, pedestalColor, 0.85, 0.85);
      addFigure(shape, 1.8, 1.15, 1);
    });
    propGeometries.porch = buildPropGeometry((shape) => {
      const concreteColor = [0.36, 0.35, 0.34, 0];
      shape.box(0, 0, 0.9, 2.6, 0.18, 1.8, concreteColor);
      shape.box(0, 0, 2, 2.6, 0.09, 0.5, concreteColor);
      shape.box(0, 2.62, 0.85, 2.7, 0.16, 1.9, concreteColor);
      for (const x of [-1.2, 1.2]) {
        shape.box(x, 0.18, 1.6, 0.1, 2.45, 0.1, [0.12, 0.14, 0.15, 0]);
      }
      shape.box(1.05, 0.18, 0.5, 0.5, 0.75, 0.5, [0.1, 0.13, 0.11, 0]);
      shape.box(-2.3, 0, 1.6, 1.7, 0.42, 0.4, [0.27, 0.17, 0.09, 0]);
      shape.box(0, 2.5, 0.6, 0.3, 0.08, 0.3, [1, 0.8, 0.5, 0.7]);
    });
    propGeometries.bench = buildPropGeometry((shape) => {
      const woodColor = [0.24, 0.15, 0.08, 0];
      for (const x of [-0.75, 0.75]) {
        shape.box(x, 0, 0, 0.07, 0.42, 0.42, ironColor);
        shape.box(x, 0.42, -0.2, 0.06, 0.42, 0.06, ironColor);
      }
      for (let slatIndex = 0; slatIndex < 4; slatIndex++) {
        shape.box(0, 0.42, -0.15 + slatIndex * 0.115, 1.9, 0.035, 0.09, woodColor);
      }
      for (let slatIndex = 0; slatIndex < 3; slatIndex++) {
        shape.box(0, 0.52 + slatIndex * 0.13, -0.235 - slatIndex * 0.02, 1.9, 0.09, 0.03, woodColor);
      }
      shape.cylinder(
        1.55,
        0,
        0,
        [
          [0.2, 0],
          [0.24, 0.62],
          [0.26, 0.64],
        ],
        [0.05, 0.07, 0.06, 0],
        9,
      );
    });
  }
  propGeometries.boat = buildPropGeometry((shape) => {
    const hullColor = [0.75, 0.74, 0.7, 0];
    const bottomColor = [0.12, 0.05, 0.035, 0];
    const woodColor = [0.3, 0.17, 0.08, 0];
    let previousSection;
    for (const [z, halfWidth, keelY] of [
      [-3.6, 1.1, -0.35],
      [-2, 1.25, -0.45],
      [0.6, 1.2, -0.45],
      [2.4, 0.85, -0.35],
      [3.7, 0.12, 0.1],
    ]) {
      const section = [
        [-halfWidth, 0.75 + Math.max(0, z) * 0.08],
        [-halfWidth * 0.9, 0.3],
        [-halfWidth * 0.45, keelY],
        [halfWidth * 0.45, keelY],
        [halfWidth * 0.9, 0.3],
        [halfWidth, 0.75 + Math.max(0, z) * 0.08],
      ].map(([x, y], pointIndex) =>
        shape.addVertex(
          [x, y, z],
          [pointIndex < 2 ? -0.9 : pointIndex > 3 ? 0.9 : 0, pointIndex > 1 && pointIndex < 4 ? -1 : 0.2, 0],
          pointIndex < 1 || pointIndex > 4 ? hullColor : bottomColor,
        ),
      );
      if (previousSection) {
        for (let i = 0; i < 5; i++) {
          shape.indices.push(previousSection[i], previousSection[i + 1], section[i + 1], previousSection[i], section[i + 1], section[i]);
        }
      }
      previousSection = section;
    }
    shape.box(0, 0.1, -0.6, 2.1, 0.06, 6, woodColor);
    {
      const gunwaleAt = (z) => {
        const stations = [
          [-3.6, 1.1],
          [-2, 1.25],
          [0.6, 1.2],
          [2.4, 0.85],
          [3.7, 0.12],
        ];
        let stationIndex = 0;
        for (; stationIndex < 3 && z > stations[stationIndex + 1][0];) {
          stationIndex++;
        }
        const t = (z - stations[stationIndex][0]) / (stations[stationIndex + 1][0] - stations[stationIndex][0]);
        return [stations[stationIndex][1] + (stations[stationIndex + 1][1] - stations[stationIndex][1]) * t, 0.75 + Math.max(0, z) * 0.08];
      };
      const upNormal = [0, 1, 0];
      const addQuad = (corner1, corner2, corner3, corner4, color, normal = upNormal) => {
        const vertices = [corner1, corner2, corner3, corner4].map((position) => shape.addVertex(position, normal, color));
        shape.indices.push(vertices[0], vertices[1], vertices[2], vertices[0], vertices[2], vertices[3]);
      };
      const deckStations = [1.15, 1.8, 2.4, 2.9, 3.3, 3.72];
      for (let stationIndex = 0; stationIndex < 5; stationIndex++) {
        const [halfWidth, deckY] = gunwaleAt(deckStations[stationIndex]);
        const [nextHalfWidth, nextDeckY] = gunwaleAt(deckStations[stationIndex + 1]);
        for (let plankIndex = 0; plankIndex < 8; plankIndex++) {
          const plankStart = (plankIndex - 4) / 4;
          const plankEnd = (plankIndex - 3) / 4;
          const deckCamber = (across) => 0.07 * (1 - across * across) - 0.015;
          const plankColor = plankIndex & 1 ? [0.5, 0.31, 0.15, 0] : [0.42, 0.25, 0.12, 0];
          addQuad(
            [halfWidth * plankStart, deckY + deckCamber(plankStart), deckStations[stationIndex]],
            [nextHalfWidth * plankStart, nextDeckY + deckCamber(plankStart), deckStations[stationIndex + 1]],
            [nextHalfWidth * plankEnd, nextDeckY + deckCamber(plankEnd), deckStations[stationIndex + 1]],
            [halfWidth * plankEnd, deckY + deckCamber(plankEnd), deckStations[stationIndex]],
            plankColor,
          );
        }
      }
      const railStations = [-3.6, -2, -0.7, 0.6, 1.5, 2.4, 3.1, 3.7];
      for (let stationIndex = 0; stationIndex < 7; stationIndex++) {
        const [halfWidth, railY] = gunwaleAt(railStations[stationIndex]);
        const [nextHalfWidth, nextRailY] = gunwaleAt(railStations[stationIndex + 1]);
        for (const side of [1, -1]) {
          const railCorners = [
            [side * (halfWidth + 0.05), railY + 0.035, railStations[stationIndex]],
            [side * (nextHalfWidth + 0.05), nextRailY + 0.035, railStations[stationIndex + 1]],
            [side * Math.max(0, nextHalfWidth - 0.1), nextRailY + 0.035, railStations[stationIndex + 1]],
            [side * Math.max(0, halfWidth - 0.1), railY + 0.035, railStations[stationIndex]],
          ];
          const railColor = [0.24, 0.12, 0.055, 0];
          addQuad(...(side > 0 ? [railCorners[0], railCorners[3], railCorners[2], railCorners[1]] : railCorners), railColor);
          const railSideCorners = [
            [side * (halfWidth + 0.05), railY - 0.05, railStations[stationIndex]],
            [side * (nextHalfWidth + 0.05), nextRailY - 0.05, railStations[stationIndex + 1]],
            railCorners[1],
            railCorners[0],
          ];
          addQuad(...(side > 0 ? railSideCorners.reverse() : railSideCorners), railColor, [side, 0, 0]);
        }
      }
      shape.box(0, 1.1, 3.45, 0.06, 0.09, 0.3, [0.6, 0.6, 0.62, 0]);
      for (const side of [1, -1]) {
        shape.box(side * 0.62, 0.98, 1.95, 0.05, 0.07, 0.26, [0.6, 0.6, 0.62, 0]);
      }
      const wheelX = 0;
      const wheelY = 1.02;
      const wheelZ = 0.63;
      for (let segment = 0; segment < 16; segment++) {
        const angle = (segment * Math.PI) / 8;
        const nextAngle = angle + Math.PI / 8;
        const wheelPointAt = (angle, radius) => [
          wheelX + Math.cos(angle) * radius,
          wheelY + Math.sin(angle) * radius * 0.9,
          wheelZ - Math.sin(angle) * radius * 0.35,
        ];
        addQuad(
          wheelPointAt(angle, 0.155),
          wheelPointAt(nextAngle, 0.155),
          wheelPointAt(nextAngle, 0.19),
          wheelPointAt(angle, 0.19),
          [0.05, 0.045, 0.04, 0],
          [0, 0.4, -0.9],
        );
        addQuad(
          wheelPointAt(angle, 0.19),
          wheelPointAt(nextAngle, 0.19),
          wheelPointAt(nextAngle, 0.155),
          wheelPointAt(angle, 0.155),
          [0.05, 0.045, 0.04, 0],
          [0, 0.4, 0.9],
        );
      }
      shape.box(wheelX, wheelY - 0.012, wheelZ - 0.01, 0.34, 0.024, 0.02, [0.5, 0.5, 0.52, 0]);
      shape.box(wheelX, wheelY - 0.15, wheelZ - 0.005, 0.03, 0.16, 0.02, [0.5, 0.5, 0.52, 0]);
      for (const gaugeX of [-0.52, -0.34, 0.34, 0.52]) {
        shape.box(gaugeX, 0.7, 0.712, 0.13, 0.13, 0.02, [0.7, 0.68, 0.62, 0]);
        shape.box(gaugeX, 0.72, 0.7, 0.09, 0.09, 0.02, [0.03, 0.03, 0.035, 0]);
      }
    }
    for (const benchZ of [-2.6, -1.4]) {
      shape.box(0, 0.1, benchZ, 1.7, 0.42, 0.45, [0.35, 0.1, 0.08, 0]);
    }
    shape.box(0, 0.1, 0.9, 1.5, 0.8, 0.35, woodColor);
    for (const postX of [-0.76, -0.26, 0.26, 0.76]) {
      shape.box(postX * 0.97, 0.9, 1.02, 0.035, 0.4, 0.035, [0.62, 0.62, 0.64, 0]);
    }
    shape.box(0, 1.3, 1.02, 1.54, 0.035, 0.045, [0.62, 0.62, 0.64, 0]);
    shape.box(0, 0.9, 1.02, 1.54, 0.03, 0.05, [0.62, 0.62, 0.64, 0]);
    shape.box(0, 0.1, -3.6, 2.1, 0.72, 0.1, hullColor);
  });
}
