import { vectorLength } from '../../shared/math/vector-length.js';
import {
  DASHBOARD_ATLAS,
  DRIVER_EYE,
  GAUGE_LAYOUT,
  INSTRUMENT_PANEL_MOUNT,
  PI,
  REAR_MIRROR_POSITION,
  STEERING_WHEEL_MOUNT,
  abs,
  cos,
  max,
  min,
  sin,
  sqrt,
} from './car-interior.js';

/** генератор геометрии салона и капота машины игрока по частям */
export function* buildCarCockpitGeometry(THREE) {
  const positions = [];
  const normals = [];
  const colors = [];
  const partCoords = [];
  const indices = [];
  let partId = 0;
  let materialId = 0;
  let paintColor = [0.05, 0.05, 0.055];
  let partTransform = null;
  const setPaint = (color, material) => {
    paintColor = color;
    materialId = material;
  };
  const addVertex = (point, normal, u = 0, v = 0) => {
    if (partTransform) {
      point = partTransform(point);
      normal = partTransform(normal, 1);
    }
    positions.push(point[0], point[1], point[2]);
    normals.push(normal[0], normal[1], normal[2]);
    colors.push(paintColor[0], paintColor[1], paintColor[2], materialId);
    partCoords.push(partId, u, v);
    return positions.length / 3 - 1;
  };
  const normalize = (vector) => {
    const magnitude = vectorLength(vector[0], vector[1], vector[2]) || 1;
    return [vector[0] / magnitude, vector[1] / magnitude, vector[2] / magnitude];
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const subtract = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const addScaled = (base, offset, scale = 1) => [base[0] + offset[0] * scale, base[1] + offset[1] * scale, base[2] + offset[2] * scale];
  const makeTransform =
    (origin, pitchAngle = 0, yawAngle = 0, rollAngle = 0) =>
    (point, isDirection) => {
      let [x, y, z] = point;
      let rotated;
      rotated = x * cos(rollAngle) - y * sin(rollAngle);
      y = x * sin(rollAngle) + y * cos(rollAngle);
      x = rotated;
      rotated = y * cos(pitchAngle) - z * sin(pitchAngle);
      z = y * sin(pitchAngle) + z * cos(pitchAngle);
      y = rotated;
      rotated = x * cos(yawAngle) + z * sin(yawAngle);
      z = -x * sin(yawAngle) + z * cos(yawAngle);
      x = rotated;
      return isDirection ? [x, y, z] : [x + origin[0], y + origin[1], z + origin[2]];
    };
  const addBeveledBox = (center, halfSize, bevel = 0.006, deform) => {
    bevel = min(bevel, halfSize[0], halfSize[1], halfSize[2]);
    const addCorner = (signX, signY, signZ, faceAxis) => {
      const signs = [signX, signY, signZ];
      const corner = [0, 0, 0];
      const cornerNormal = [0, 0, 0];
      for (let axis = 0; axis < 3; axis++) {
        corner[axis] = center[axis] + signs[axis] * (halfSize[axis] - (axis == faceAxis ? 0 : bevel));
      }
      cornerNormal[faceAxis] = signs[faceAxis];
      return addVertex(deform ? deform(corner) : corner, cornerNormal);
    };
    const corners = [];
    for (const signX of [-1, 1]) {
      for (const signY of [-1, 1]) {
        for (const signZ of [-1, 1]) {
          corners.push([0, 1, 2].map((axis) => addCorner(signX, signY, signZ, axis)));
        }
      }
    }
    const addQuad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
    for (let faceAxis = 0; faceAxis < 3; faceAxis++) {
      const faceBit = [4, 2, 1][faceAxis];
      const otherBits = [4, 2, 1].filter((bit) => bit != faceBit);
      for (const sideOffset of [0, faceBit]) {
        addQuad(
          corners[sideOffset][faceAxis],
          corners[sideOffset + otherBits[0]][faceAxis],
          corners[sideOffset + otherBits[0] + otherBits[1]][faceAxis],
          corners[sideOffset + otherBits[1]][faceAxis],
        );
      }
      const [firstAxis, secondAxis] = [0, 1, 2].filter((axis) => axis != faceAxis);
      for (const firstOffset of [0, otherBits[0]]) {
        for (const secondOffset of [0, otherBits[1]]) {
          addQuad(
            corners[firstOffset + secondOffset][firstAxis],
            corners[firstOffset + secondOffset + faceBit][firstAxis],
            corners[firstOffset + secondOffset + faceBit][secondAxis],
            corners[firstOffset + secondOffset][secondAxis],
          );
        }
      }
    }
    for (const cornerTriangle of corners) {
      indices.push(cornerTriangle[0], cornerTriangle[1], cornerTriangle[2]);
    }
  };
  const addSurface = (surfacePoint, uSteps, vSteps, uvSpec) => {
    const grid = [];
    for (let j = 0; j <= vSteps; j++) {
      for (let i = 0; i <= uSteps; i++) {
        const u = i / uSteps;
        const v = j / vSteps;
        const point = surfacePoint(u, v);
        const tangentU = subtract(surfacePoint(min(1, u + 0.004), v), surfacePoint(max(0, u - 0.004), v));
        const tangentV = subtract(surfacePoint(u, min(1, v + 0.004)), surfacePoint(u, max(0, v - 0.004)));
        grid.push(
          addVertex(
            point,
            normalize(cross(tangentU, tangentV)),
            ...(typeof uvSpec == 'function'
              ? uvSpec(u, v, point)
              : uvSpec
                ? [uvSpec[0] + (uvSpec[2] - uvSpec[0]) * u, uvSpec[1] + (uvSpec[3] - uvSpec[1]) * v]
                : [u, v]),
          ),
        );
      }
    }
    for (let j = 0; j < vSteps; j++) {
      for (let i = 0; i < uSteps; i++) {
        const base = j * (uSteps + 1) + i;
        indices.push(grid[base], grid[base + 1], grid[base + uSteps + 2], grid[base], grid[base + uSteps + 2], grid[base + uSteps + 1]);
      }
    }
  };
  const addExtrudedProfile = (profile, xFrom, xTo, hasCaps) => {
    const pointCount = profile.length;
    for (let i = 0; i < pointCount - 1; i++) {
      const from = profile[i];
      const to = profile[i + 1];
      const sideNormal = normalize([0, to[1] - from[1], -(to[0] - from[0])]);
      const quad = [
        addVertex([xFrom, ...from], sideNormal),
        addVertex([xTo, ...from], sideNormal),
        addVertex([xTo, ...to], sideNormal),
        addVertex([xFrom, ...to], sideNormal),
      ];
      indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
    }
    if (hasCaps) {
      for (const [capX, capSide] of [
        [xFrom, -1],
        [xTo, 1],
      ]) {
        const capRing = profile.map((profilePoint) => addVertex([capX, ...profilePoint], [capSide, 0, 0]));
        for (let k = 1; k < pointCount - 1; k++) {
          indices.push(capRing[0], capRing[k], capRing[k + 1]);
        }
      }
    }
  };
  const addTube = (path, radius, sides = 8, isClosed) => {
    const pointCount = path.length;
    let previousRing;
    let previousAxis;
    for (let k = 0; k < pointCount + (isClosed ? 1 : 0); k++) {
      const point = path[k % pointCount];
      const tangent = normalize(
        subtract(
          path[isClosed ? (k + 1) % pointCount : min(pointCount - 1, k + 1)],
          path[isClosed ? (k - 1 + pointCount) % pointCount : max(0, k - 1)],
        ),
      );
      const normalAxis = (previousAxis = normalize(
        previousAxis
          ? addScaled(previousAxis, tangent, -(previousAxis[0] * tangent[0] + previousAxis[1] * tangent[1] + previousAxis[2] * tangent[2]))
          : cross(tangent, abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]),
      ));
      const binormal = cross(tangent, normalAxis);
      const ringRadius = typeof radius == 'function' ? radius(k / (pointCount - 1)) : radius;
      const ring = [];
      for (let s = 0; s <= sides; s++) {
        const angle = (s / sides) * 2 * PI;
        const outward = addScaled(
          [normalAxis[0] * cos(angle), normalAxis[1] * cos(angle), normalAxis[2] * cos(angle)],
          binormal,
          sin(angle),
        );
        ring.push(addVertex(addScaled(point, outward, ringRadius), outward));
      }
      if (previousRing) {
        for (let s = 0; s < sides; s++) {
          indices.push(previousRing[s], previousRing[s + 1], ring[s + 1], previousRing[s], ring[s + 1], ring[s]);
        }
      }
      previousRing = ring;
    }
  };
  const addRevolved = (profile, segments = 20, center = [0, 0, 0]) => {
    for (let i = 0; i < profile.length - 1; i++) {
      const from = profile[i];
      const to = profile[i + 1];
      const profileNormal = normalize([to[1] - from[1], 0, -(to[0] - from[0])]);
      let previousPair;
      for (let s = 0; s <= segments; s++) {
        const angle = (s / segments) * 2 * PI;
        const sinAngle = sin(angle);
        const cosAngle = cos(angle);
        const normal = [cosAngle * profileNormal[0], sinAngle * profileNormal[0], profileNormal[2]];
        const pair = [
          addVertex([center[0] + cosAngle * from[0], center[1] + sinAngle * from[0], center[2] + from[1]], normal),
          addVertex([center[0] + cosAngle * to[0], center[1] + sinAngle * to[0], center[2] + to[1]], normal),
        ];
        if (previousPair) {
          indices.push(previousPair[0], pair[0], pair[1], previousPair[0], pair[1], previousPair[1]);
        }
        previousPair = pair;
      }
    }
  };
  const addTexturedDisc = (center, radius, atlasKey, segments = 24) => {
    const [atlasX, atlasY, atlasWidth, atlasHeight] = DASHBOARD_ATLAS[atlasKey];
    const centerVertex = addVertex(center, [0, 0, 1], (atlasX + atlasWidth / 2) / 1024, (atlasY + atlasHeight / 2) / 512);
    let previousVertex;
    for (let s = 0; s <= segments; s++) {
      const angle = (s / segments) * 2 * PI;
      const rimVertex = addVertex(
        [center[0] + cos(angle) * radius, center[1] + sin(angle) * radius, center[2]],
        [0, 0, 1],
        (atlasX + atlasWidth / 2 + cos(angle) * atlasWidth * 0.497) / 1024,
        (atlasY + atlasHeight / 2 - sin(angle) * atlasHeight * 0.497) / 512,
      );
      if (previousVertex !== undefined) {
        indices.push(centerVertex, previousVertex, rimVertex);
      }
      previousVertex = rimVertex;
    }
  };
  const addDecal = (center, halfWidth, halfHeight, atlasKey) => {
    const [atlasX, atlasY, atlasWidth, atlasHeight] = DASHBOARD_ATLAS[atlasKey];
    const quad = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([signX, signY]) =>
      addVertex(
        [center[0] + signX * halfWidth, center[1] + signY * halfHeight, center[2]],
        [0, 0, 1],
        (atlasX + (signX * 0.5 + 0.5) * atlasWidth) / 1024,
        (atlasY + (0.5 - signY * 0.5) * atlasHeight) / 512,
      ),
    );
    indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
  };
  const blackPlastic = [0.028, 0.028, 0.031];
  const darkGray = [0.05, 0.05, 0.055];
  const brownPaint = [0.085, 0.052, 0.034];
  const chrome = [0.75, 0.76, 0.78];
  const bodyRed = [0.23, 0.009, 0.009];
  const trimBeige = [0.36, 0.35, 0.32];
  const rubberBlack = [0.012, 0.012, 0.013];
  const identity = (point) => point;
  setPaint(bodyRed, 4);
  const hoodHeight = (x, z) => {
    const alongHood = (-0.7 - z) / 1.38;
    const acrossHood = abs(x) / 0.7;
    return (
      0.895 -
      0.05 * alongHood -
      0.03 * alongHood * alongHood -
      0.035 * acrossHood ** 6 +
      0.012 * (acrossHood > 0.52 && acrossHood < 0.6 ? 1 : 0) * 0 +
      0.014 * Math.exp(-(((abs(x) - 0.34) / 0.035) ** 2)) * (1 - 0.3 * alongHood) -
      (alongHood > 0.97 ? (0.03 * (alongHood - 0.97)) / 0.03 : 0)
    );
  };
  addSurface(
    (u, v) => {
      const z = -0.7 - 1.38 * v;
      const x = (u * 2 - 1) * (0.7 - 0.02 * v);
      return [x, hoodHeight(x, z), z];
    },
    28,
    14,
  );
  for (const side of [-1, 1]) {
    addSurface(
      (u, v) => {
        const z = -0.55 - 1.55 * v;
        const bulgeAngle = u * 1.5;
        return [
          side * (0.712 - 0.02 * v + 0.075 * sin(min(bulgeAngle, 1.57))),
          0.868 - 0.045 * v - 0.016 * v * v + 0.012 * sin(min(bulgeAngle * 2, 3.1)) - 0.12 * (1 - cos(bulgeAngle)),
          z,
        ];
      },
      6,
      10,
    );
  }
  setPaint(rubberBlack, 5);
  addBeveledBox([0, 0.885, -0.69], [0.68, 0.012, 0.035], 0.008);
  setPaint([0.03, 0.03, 0.032], 5);
  addSurface((u, v) => [(u * 2 - 1) * 0.5, 0.901 - 0.006 * v, -0.7 - 0.05 * v], 1, 1);
  for (let slotIndex = 0; slotIndex < 14; slotIndex++) {
    addBeveledBox([-0.4 + slotIndex * 0.061, 0.9, -0.735], [0.022, 0.003, 0.012], 0.001);
  }
  setPaint(chrome, 3);
  addBeveledBox([0, 0.812, -2.09], [0.68, 0.008, 0.01], 0.004);
  yield;
  for (const wiperIndex of [0, 1]) {
    partId = 5 + wiperIndex;
    setPaint(rubberBlack, 5);
    addTube(
      [
        [0, 0, -0.012],
        [0.1, 0.012, -0.022],
        [0.24, 0.012, -0.016],
      ],
      0.0045,
      6,
    );
    addBeveledBox([0.265, 0.012, -0.009], [0.18, 0.004, 0.005], 0.002);
    addBeveledBox([0.265, 0.012, -0.003], [0.182, 0.0022, 0.004], 0.001);
    addRevolved(
      [
        [0, -0.026],
        [0.012, -0.026],
        [0.014, 0],
      ],
      10,
    );
  }
  partId = 0;
  for (const side of [-1, 1]) {
    const mirrorPosition = [side * 0.8, 0.99, -0.4];
    const sideSign = side < 0 ? -1 : 1;
    setPaint(rubberBlack, 5);
    addTube(
      [
        [side * 0.7, 0.925, -0.41],
        [side * 0.76, 0.925, -0.425],
        [side * 0.8, 0.945, -0.43],
      ],
      0.012,
      8,
    );
    partTransform = makeTransform(mirrorPosition, 0.02, side < 0 ? -0 : 0);
    const mirrorNormal = normalize(addScaled(normalize(subtract(DRIVER_EYE, mirrorPosition)), normalize([sideSign * 0.1, -0.05, 1])));
    const mirrorYaw = Math.atan2(mirrorNormal[0], mirrorNormal[2]);
    const mirrorPitch = -Math.asin(mirrorNormal[1]);
    partTransform = makeTransform(mirrorPosition, mirrorPitch, mirrorYaw);
    setPaint([0.02, 0.02, 0.022], 0);
    addBeveledBox([0, 0, -0.022], [0.085, 0.052, 0.022], 0.018);
    setPaint([1, 1, 1], 9);
    addSurface((u, v) => [(u * 2 - 1) * 0.074, (v * 2 - 1) * 0.043, 0.0015], 1, 1);
    partTransform = null;
  }
  yield;
  const pillarX = (y, side) => side * (0.655 - (y - 0.92) * 0.27);
  const pillarZ = (y) => -0.67 + (y - 0.92) * 1.2;
  setPaint([0.16, 0.155, 0.145], 2);
  for (const side of [-1, 1]) {
    addSurface(
      (u, v) => {
        const y = 0.9 + v * 0.44;
        return [pillarX(y, side) + side * (-0.012 + 0.05 * u), y, pillarZ(y) + 0 + 0.05 * u + 0.012 * sin(u * PI)];
      },
      4,
      6,
    );
    setPaint(rubberBlack, 0);
    addTube(
      [
        [pillarX(0.915, side) - side * 0.012, 0.915, pillarZ(0.915) + 0.004],
        [pillarX(1.325, side) - side * 0.012, 1.325, pillarZ(1.325) + 0.004],
      ],
      0.007,
      6,
    );
    setPaint([0.16, 0.155, 0.145], 2);
  }
  setPaint(trimBeige, 2);
  const roofHeight = (x, z) => 1.345 - 0.05 * (abs(x) / 0.6) ** 3 - 0.03 * max(0, -(z + 0) / 0.2) ** 2 * 0;
  addSurface(
    (u, v) => {
      const z = -0.185 + v * 1.36;
      const x = (u * 2 - 1) * (0.56 + 0.02 * sin(v * PI));
      const frontRound = min(1, v * 9);
      return [x, roofHeight(x, z) - 0.03 * (1 - frontRound) ** 2 - 0.03 * max(0, (v - 0.88) / 0.12) ** 2, z];
    },
    14,
    16,
  );
  for (const side of [-1, 1]) {
    addSurface(
      (u, v) => {
        const z = -0.15 + v * 1.3;
        return [side * (0.565 + 0.045 * u), roofHeight(0.56, z) - 0.004 - 0.055 * u * u, z];
      },
      4,
      8,
    );
  }
  for (const side of [-1, 1]) {
    partTransform = makeTransform([side * 0.3, 1.316, -0.165], -0 + 1.18);
    setPaint([0.3, 0.29, 0.265], 1);
    addBeveledBox([0, 0.055, 0], [0.2, 0.062, 0.009], 0.008);
    partTransform = null;
    setPaint(chrome, 3);
    addTube(
      [
        [side * 0.09, 1.325, -0.172],
        [side * 0.5, 1.322, -0.168],
      ],
      0.004,
      6,
    );
  }
  {
    const mirrorNormal = normalize(addScaled(normalize(subtract(DRIVER_EYE, REAR_MIRROR_POSITION)), normalize([0, -0.075, 1])));
    const mirrorYaw = Math.atan2(mirrorNormal[0], mirrorNormal[2]);
    const mirrorPitch = -Math.asin(mirrorNormal[1]);
    partTransform = makeTransform(REAR_MIRROR_POSITION, mirrorPitch, mirrorYaw);
    setPaint(blackPlastic, 0);
    addBeveledBox([0, 0, -0.016], [0.118, 0.031, 0.014], 0.012);
    setPaint([1, 1, 1], 8);
    addSurface((u, v) => [(u * 2 - 1) * 0.111, (v * 2 - 1) * 0.0255, 0.0005], 1, 1);
    partTransform = null;
    setPaint(blackPlastic, 0);
    addTube(
      [
        [REAR_MIRROR_POSITION[0], REAR_MIRROR_POSITION[1] + 0.01, REAR_MIRROR_POSITION[2] - 0.02],
        [0, 1.3, -0.215],
        [0, 1.335, -0.19],
      ],
      0.007,
      8,
    );
    setPaint([0.5, 0.48, 0.4], 2);
    addBeveledBox([0, 1.336, 0.42], [0.05, 0.008, 0.03], 0.006);
  }
  yield;
  const unusedZero = 0;
  setPaint(blackPlastic, 0);
  for (const [xFrom, xTo] of [
    [-0.69, -0.618],
    [-0.102, 0.69],
  ]) {
    addExtrudedProfile(
      [
        [0.893, -0.68],
        [0.905, -0.6],
        [0.907, -0.5],
        [0.902, -0.43],
        [0.888, -0.405],
        [0.868, -0.396],
        [0.835, -0.4],
        [0.822, -0.408],
        [0.822, -0.6],
      ],
      xFrom,
      xTo,
      1,
    );
  }
  addExtrudedProfile(
    [
      [0.822, -0.408],
      [0.8, -0.425],
      [0.68, -0.44],
      [0.655, -0.45],
      [0.63, -0.5],
      [0.6, -0.62],
      [0.6, -0.76],
    ],
    -0.69,
    0.69,
    1,
  );
  setPaint(chrome, 3);
  addBeveledBox([0.12, 0.818, -0.4075], [0.52, 0.0035, 0.003], 0.002);
  setPaint(blackPlastic, 0);
  addSurface(
    (u, v) => {
      const across = u * 2 - 1;
      const edgeFalloff = 1 - abs(across) ** 5;
      return [
        -0.36 + across * 0.262,
        0.9 + (0.1 - 0.014 * v) * edgeFalloff ** 0.5 * (0.9 + 0.1 * v),
        -0.62 + v * 0.265 + 0.012 * v * across * across,
      ];
    },
    22,
    8,
  );
  addSurface(
    (u, v) => {
      const across = u * 2 - 1;
      const edgeFalloff = 1 - abs(across) ** 5;
      return [
        -0.36 + across * (0.262 - 0.012 * v),
        0.9 + 0.086 * edgeFalloff ** 0.5 - 0.012 * v * edgeFalloff - 0,
        -0.355 - 0.075 * v + 0.012 * across * across,
      ];
    },
    22,
    3,
  );
  partTransform = makeTransform(
    [INSTRUMENT_PANEL_MOUNT[0], INSTRUMENT_PANEL_MOUNT[1], INSTRUMENT_PANEL_MOUNT[2]],
    -INSTRUMENT_PANEL_MOUNT[3],
  );
  setPaint([0.02, 0.02, 0.022], 0);
  addSurface((u, v) => [(u * 2 - 1) * 0.25, -0.085 + v * 0.175, -0.004], 2, 1);
  setPaint([1, 1, 1], 6);
  ['speedometer', 'tachometer', 'fuelGauge', 'temperatureGauge'].forEach((gaugeKey, gaugeIndex) =>
    addTexturedDisc(
      [GAUGE_LAYOUT[gaugeIndex][0], GAUGE_LAYOUT[gaugeIndex][1], 0],
      GAUGE_LAYOUT[gaugeIndex][2],
      gaugeKey,
      gaugeIndex < 2 ? 36 : 20,
    ),
  );
  for (const [gaugeX, gaugeY, gaugeRadius] of GAUGE_LAYOUT) {
    setPaint(chrome, 3);
    addRevolved(
      [
        [gaugeRadius + 0.007, 0.004],
        [gaugeRadius + 0.004, 0.011],
        [gaugeRadius + 0.001, 0.008],
      ],
      gaugeRadius > 0.05 ? 36 : 20,
      [gaugeX, gaugeY, 0],
    );
    setPaint(blackPlastic, 0);
    addRevolved(
      [
        [gaugeRadius + 0.001, 0.008],
        [gaugeRadius, 0],
      ],
      gaugeRadius > 0.05 ? 36 : 20,
      [gaugeX, gaugeY, 0],
    );
  }
  for (const [lampX, lampY, lampBit] of [
    [-0.212, 0.05, 1],
    [0.212, 0.05, 2],
    [-0.212, -0.03, 4],
    [0.212, -0.03, 8],
  ]) {
    setPaint([lampBit / 8, 0, 0], 10);
    addIndicatorLamp([lampX, lampY, 0.002], 0.008);
  }
  function addIndicatorLamp(center, radius) {
    const centerVertex = addVertex(center, [0, 0, 1]);
    let previousVertex;
    for (let s = 0; s <= 12; s++) {
      const angle = (s / 12) * 2 * PI;
      const rimVertex = addVertex([center[0] + cos(angle) * radius, center[1] + sin(angle) * radius, center[2]], [0, 0, 1]);
      if (previousVertex !== undefined) {
        indices.push(centerVertex, previousVertex, rimVertex);
      }
      previousVertex = rimVertex;
    }
  }
  partTransform = null;
  setPaint([1, 0.16, 0.03], 7);
  for (const needleIndex of [0, 1]) {
    partId = 2 + needleIndex;
    addBeveledBox([0, 0.024, 0.006], [0.0016, 0.032, 0.0012], 0.001);
    setPaint(blackPlastic, 0);
    addRevolved(
      [
        [0, 0.011],
        [0.007, 0.01],
        [0.008, 0.003],
      ],
      12,
    );
    setPaint([1, 0.16, 0.03], 7);
  }
  partId = 0;
  partTransform = makeTransform(
    [INSTRUMENT_PANEL_MOUNT[0], INSTRUMENT_PANEL_MOUNT[1], INSTRUMENT_PANEL_MOUNT[2]],
    -INSTRUMENT_PANEL_MOUNT[3],
  );
  for (const [gaugeIndex, needleAngle] of [
    [2, -0.35],
    [3, 0.25],
  ]) {
    const [gaugeX, gaugeY] = GAUGE_LAYOUT[gaugeIndex];
    setPaint([1, 0.16, 0.03], 7);
    const sinAngle = sin(needleAngle);
    const cosAngle = cos(needleAngle);
    const quad = [
      [-0.0012, 0],
      [0.0012, 0],
      [0.0012, 0.019],
      [-0.0012, 0.019],
    ].map(([dx, dy]) =>
      addVertex([gaugeX + dx * cosAngle + dy * sinAngle, gaugeY - 0.002 - dx * sinAngle + dy * cosAngle, 0.004], [0, 0, 1]),
    );
    indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
  }
  partTransform = null;
  yield;
  partTransform = makeTransform([0.09, 0.862, -0.394], -0.1);
  setPaint([1, 1, 1], 6);
  addDecal([-0.075, 0, 0.003], 0.066, 0.021, 'airVent');
  addDecal([0.075, 0, 0.003], 0.066, 0.021, 'airVent');
  setPaint(darkGray, 0);
  addBeveledBox([0, 0, -0.004], [0.152, 0.028, 0.006], 0.004);
  partTransform = makeTransform([0.62, 0.862, -0.394], -0.1);
  setPaint([1, 1, 1], 6);
  addDecal([-0.03, 0, 0.003], 0.05, 0.021, 'airVent');
  partTransform = null;
  partTransform = makeTransform([0.09, 0.74, -0.415], -0.12);
  setPaint([0.034, 0.034, 0.037], 0);
  addBeveledBox([0, -0.02, -0.02], [0.178, 0.115, 0.03], 0.01);
  setPaint([1, 1, 1], 6);
  addDecal([-0.02, 0.052, 0.0115], 0.128, 0.03, 'heaterPanel');
  addDecal([-0.02, -0.022, 0.0115], 0.128, 0.036, 'radio');
  setPaint([0.04, 0.04, 0.043], 0);
  addBeveledBox([0.142, 0.05, 0.012], [0.026, 0.026, 0.004], 0.003);
  setPaint([1, 1, 1], 6);
  addTexturedDisc([0.142, 0.05, 0.0165], 0.022, 'clock');
  addDecal([0, -0.083, 0.0115], 0.088, 0.02, 'switches');
  setPaint(chrome, 3);
  for (const knobX of [-0.1255, 0.0855]) {
    addRevolved(
      [
        [0, 0.034],
        [0.012, 0.033],
        [0.0135, 0.012],
      ],
      16,
      [knobX, -0.022, 0],
    );
  }
  addBeveledBox([0, -0.112, 0.011], [0.09, 0.003, 0.003], 0.001);
  partTransform = null;
  partTransform = makeTransform([0.45, 0.735, -0.431], -0.09);
  setPaint(darkGray, 0);
  addBeveledBox([0, 0, 0.004], [0.165, 0.066, 0.008], 0.006);
  setPaint(chrome, 3);
  addRevolved(
    [
      [0, 0.022],
      [0.011, 0.021],
      [0.013, 0.012],
    ],
    14,
    [0, 0.042, 0],
  );
  setPaint([1, 1, 1], 6);
  addDecal([0.09, -0.036, 0.0125], 0.05, 0.0125, 'badge');
  partTransform = null;
  setPaint([0.03, 0.03, 0.033], 0);
  addSurface(
    (u, v) => {
      const angle = (u * 2 - 1) * 1.5;
      return [sin(angle) * 0.13, 0.36 + 0.13 * cos(angle), -0.62 + v * 1.35];
    },
    8,
    3,
  );
  addBeveledBox([0.09, 0.6, -0.47], [0.15, 0.075, 0.06], 0.02);
  setPaint([0.018, 0.018, 0.02], 1);
  {
    const bootCenter = [0, 0.485, -0.12];
    for (let foldIndex = 0; foldIndex < 5; foldIndex++) {
      const foldRadius = 0.075 - foldIndex * 0.012;
      const foldY = bootCenter[1] + foldIndex * 0.014;
      partTransform = makeTransform([bootCenter[0], foldY, bootCenter[2]], -PI / 2);
      addRevolved(
        [
          [foldRadius, 0],
          [foldRadius * 0.93, 0.012],
          [foldRadius - 0.013, 0.014],
        ],
        16,
      );
      partTransform = null;
    }
  }
  partId = 4;
  setPaint(chrome, 3);
  addTube(
    [
      [0, 0, 0],
      [0, 0.13, 0],
      [0, 0.2, 0.012],
    ],
    0.0065,
    8,
  );
  setPaint([0.022, 0.022, 0.024], 0);
  partTransform = makeTransform([0, 0.222, 0.014], -PI / 2 + 0.1);
  addRevolved(
    [
      [0.012, -0.03],
      [0.024, -0.012],
      [0.027, 0.006],
      [0.02, 0.02],
    ],
    18,
  );
  setPaint([1, 1, 1], 6);
  addTexturedDisc([0, 0, 0.0205], 0.0205, 'gearKnob');
  partTransform = null;
  partId = 0;
  setPaint(blackPlastic, 0);
  addTube(
    [
      [0, 0.5, 0.36],
      [0, 0.58, 0.2],
      [0, 0.605, 0.12],
    ],
    0.013,
    8,
  );
  setPaint(chrome, 3);
  addTube(
    [
      [0, 0.605, 0.12],
      [0, 0.612, 0.1],
    ],
    0.007,
    8,
  );
  yield;
  partId = 1;
  setPaint([0.018, 0.018, 0.02], 0);
  {
    const rimPath = [];
    for (let k = 0; k < 48; k++) {
      const angle = (k / 48) * 2 * PI;
      rimPath.push([sin(angle) * 0.19, cos(angle) * 0.19, 0]);
    }
    addTube(rimPath, 0.0118, 10, 1);
    for (const side of [-1, 1]) {
      const gripPath = [];
      for (let k = 0; k <= 8; k++) {
        const angle = side * (1.25 + k * 0.07);
        gripPath.push([sin(angle) * 0.19, cos(angle) * 0.19, 0]);
      }
      addTube(gripPath, (t) => 0.0106 + 0.0038 * min(1, 9 * t * (1 - t)), 10);
    }
    for (const spokeAngle of [PI / 2, -PI / 2, PI]) {
      const sinSpoke = sin(spokeAngle);
      const cosSpoke = cos(spokeAngle);
      setPaint([0.022, 0.022, 0.024], 0);
      const spokeHalfWidth = spokeAngle == PI ? 0.021 : 0.024;
      addSurface(
        (u, v) => {
          const radial = 0.03 + v * 0.155;
          const lateral = (u * 2 - 1) * spokeHalfWidth * (1 - 0.25 * v);
          return [
            sinSpoke * radial + cosSpoke * lateral,
            cosSpoke * radial - sinSpoke * lateral,
            -0.034 * (1 - v) ** 1.6 + 0.007 * cos((u * 2 - 1) * 1.5),
          ];
        },
        5,
        8,
      );
      setPaint(chrome, 3);
      for (const stripOffset of [-0.008, 0.008]) {
        addTube(
          [
            [sinSpoke * 0.07 + cosSpoke * stripOffset, cosSpoke * 0.07 - sinSpoke * stripOffset, -0.008],
            [sinSpoke * 0.16 + cosSpoke * stripOffset, cosSpoke * 0.16 - sinSpoke * stripOffset, 0.004],
          ],
          0.0018,
          5,
        );
      }
    }
    setPaint([0.026, 0.026, 0.029], 0);
    addBeveledBox([0, -0.004, -0.012], [0.062, 0.046, 0.02], 0.017);
    setPaint(chrome, 3);
    addBeveledBox([0, -0.004, 0.0075], [0.034, 0.0025, 0.0015], 0.001);
    setPaint([0.03, 0.03, 0.033], 0);
    addRevolved(
      [
        [0.034, -0.1],
        [0.034, -0.03],
      ],
      16,
    );
  }
  partId = 0;
  partTransform = makeTransform([STEERING_WHEEL_MOUNT[0], STEERING_WHEEL_MOUNT[1], STEERING_WHEEL_MOUNT[2]], -STEERING_WHEEL_MOUNT[3]);
  setPaint(blackPlastic, 0);
  addBeveledBox([0, -0.012, -0.14], [0.052, 0.045, 0.085], 0.022);
  for (const side of [-1, 1]) {
    addTube(
      [
        [side * 0.045, 0.004, -0.085],
        [side * 0.13, 0.022, -0.07],
        [side * 0.172, 0.03, -0.058],
      ],
      (t) => 0.005 + 0.0025 * t,
      7,
    );
  }
  partTransform = null;
  setPaint(chrome, 3);
  partTransform = makeTransform([-0.27, 0.775, -0.245], -0.3);
  addRevolved(
    [
      [0, 0.012],
      [0.012, 0.01],
      [0.013, -0.01],
    ],
    14,
  );
  partTransform = null;
  yield;
  for (const side of [-1, 1]) {
    setPaint([0.07, 0.046, 0.034], 1);
    addSurface(
      (u, v) => {
        const y = 0.27 + v * 0.65;
        return [side * (0.71 - 0.035 * v ** 3), y, -0.6 + u * 1];
      },
      1,
      8,
      [0, 3, 1, 3],
    );
    setPaint([0.095, 0.062, 0.044], 1);
    partTransform = makeTransform([side * 0.697, 0.665, -0.12], 0, (-side * PI) / 2);
    addBeveledBox([0, 0, 0], [0.36, 0.13, 0.012], 0.012);
    partTransform = null;
    for (let slitIndex = 0; slitIndex < 7; slitIndex++) {
      setPaint([0.05, 0.033, 0.025], 0);
      addBeveledBox([side * 0.683, 0.665, -0.42 + slitIndex * 0.1], [0.003, 0.11, 0.0025], 0.001);
    }
    setPaint(blackPlastic, 0);
    addBeveledBox([side * 0.665, 0.915, -0.11], [0.035, 0.014, 0.5], 0.01);
    setPaint(chrome, 3);
    addBeveledBox([side * 0.673, 0.931, -0.11], [0.006, 0.003, 0.5], 0.002);
    setPaint(blackPlastic, 0);
    addBeveledBox([side * 0.655, 0.725, 0.02], [0.035, 0.018, 0.15], 0.014);
    setPaint(chrome, 3);
    partTransform = makeTransform([side * 0.678, 0.8, -0.27], 0, (-side * PI) / 2);
    addBeveledBox([0, 0, 0.004], [0.045, 0.017, 0.004], 0.004);
    addBeveledBox([-side * 0.01, 0, 0.014], [0.03, 0.007, 0.004], 0.004);
    partTransform = makeTransform([side * 0.68, 0.6, -0.2], 0, (-side * PI) / 2);
    addRevolved(
      [
        [0, 0.022],
        [0.019, 0.02],
        [0.022, 0],
      ],
      16,
    );
    addTube(
      [
        [0, 0, 0.02],
        [0.05, 0.055, 0.026],
        [0.062, 0.07, 0.026],
      ],
      0.005,
      7,
    );
    setPaint(blackPlastic, 0);
    addRevolved(
      [
        [0, 0.056],
        [0.011, 0.053],
        [0.012, 0.03],
      ],
      12,
      [0.062, 0.07, 0],
    );
    partTransform = null;
    setPaint(blackPlastic, 0);
    addTube(
      [
        [side * 0.668, 0.93, 0.3],
        [side * 0.668, 0.968, 0.3],
      ],
      0.005,
      6,
    );
    setPaint([0.03, 0.03, 0.032], 0);
    const pillarFrameX = (y) => side * (0.672 - (y - 0.93) * 0.24);
    addTube(
      [
        [pillarFrameX(0.93), 0.93, -0.4],
        [pillarFrameX(1.23), 1.23, -0.33],
      ],
      0.007,
      6,
    );
    addTube(
      [
        [pillarFrameX(0.93), 0.93, -0.63],
        [pillarFrameX(1.29), 1.29, -0.2],
        [pillarFrameX(1.315), 1.315, -0.13],
        [pillarFrameX(1.318), 1.318, 0.3],
      ],
      0.011,
      6,
    );
    setPaint(trimBeige, 2);
    addSurface(
      (u, v) => {
        const y = 0.88 + v * 0.46;
        const across = u * 2 - 1;
        return [pillarFrameX(y) + side * 0.012 - side * 0.05 * (1 - abs(across) ** 4) ** 0.5, y, 0.41 + across * 0.062];
      },
      10,
      5,
    );
    setPaint([0.03, 0.03, 0.032], 0);
    addBeveledBox([side * 0.675, 0.6, 0.425], [0.02, 0.32, 0.06], 0.012);
    setPaint([0.045, 0.045, 0.05], 0);
    partTransform = makeTransform([pillarFrameX(1.17) - side * 0.047, 1.17, 0.41], 0, (-side * PI) / 2);
    addBeveledBox([0, 0, 0], [0.02, 0.032, 0.007], 0.005);
    setPaint(chrome, 3);
    addRevolved(
      [
        [0, 0.012],
        [0.009, 0.011],
        [0.011, 0.006],
      ],
      12,
    );
    partTransform = null;
    setPaint([0.045, 0.045, 0.05], 0);
    addBeveledBox([side * 0.655, 0.5, 0.41], [0.012, 0.05, 0.022], 0.005);
    setPaint([0.07, 0.046, 0.034], 1);
    addSurface(
      (u, v) => {
        const y = 0.27 + v * 0.65;
        return [side * (0.71 - 0.035 * v ** 3), y, 0.45 + u * 0.65];
      },
      1,
      6,
      [0, 3, 1, 3],
    );
    setPaint([0.095, 0.062, 0.044], 1);
    partTransform = makeTransform([side * 0.697, 0.665, 0.74], 0, (-side * PI) / 2);
    addBeveledBox([0, 0, 0], [0.22, 0.13, 0.012], 0.012);
    partTransform = null;
    setPaint(blackPlastic, 0);
    addBeveledBox([side * 0.665, 0.915, 0.77], [0.035, 0.014, 0.33], 0.01);
    setPaint([0.034, 0.034, 0.037], 0);
    addBeveledBox([side * 0.69, 0.3, 0.02], [0.045, 0.022, 0.66], 0.012);
    addBeveledBox([side * 0.69, 0.3, 0.78], [0.045, 0.022, 0.34], 0.012);
    setPaint(chrome, 3);
    addBeveledBox([side * 0.668, 0.323, -0.1], [0.016, 0.002, 0.42], 0.001);
    setPaint([0.05, 0.05, 0.055], 0);
    addBeveledBox([side * 0.682, 0.43, -0.16], [0.022, 0.06, 0.27], 0.014);
    setPaint(blackPlastic, 0);
    addBeveledBox([side * 0.675, 0.49, -0.16], [0.02, 0.004, 0.255], 0.003);
    partTransform = makeTransform([side * 0.69, 0.45, 0.255], 0, (-side * PI) / 2);
    setPaint([0.03, 0.03, 0.033], 0);
    addRevolved(
      [
        [0, 0.014],
        [0.05, 0.014],
        [0.062, 0.008],
        [0.066, -0.01],
      ],
      20,
    );
    setPaint([0.075, 0.075, 0.08], 0);
    for (let grilleRow = -3; grilleRow < 4; grilleRow++) {
      addBeveledBox([0, grilleRow * 0.014, 0.015], [sqrt(0.05 * 0.05 - (grilleRow * 0.014) ** 2), 0.0022, 0.002], 0.001);
    }
    partTransform = null;
    setPaint([0.036, 0.036, 0.039], 0);
    addBeveledBox([side * 0.705, 0.6, -0.71], [0.025, 0.34, 0.12], 0.012);
    setPaint([0.07, 0.046, 0.034], 1);
    addBeveledBox([side * 0.7, 0.6, 1.33], [0.03, 0.34, 0.27], 0.02);
    addTube(
      [
        [pillarFrameX(0.93), 0.93, 0.95],
        [pillarFrameX(1.3), 1.3, 0.93],
        [pillarFrameX(1.31), 1.31, 0.45],
      ],
      0.01,
      6,
    );
    setPaint(trimBeige, 2);
    addSurface(
      (u, v) => {
        const y = 0.89 + v * 0.45;
        return [pillarFrameX(y) * (1 - 0.1 * u * u) - side * 0.02 * sin(u * PI), y, 0.94 + u * (0.6 - v * 0.33)];
      },
      6,
      6,
    );
  }
  setPaint([0.02, 0.02, 0.022], 2);
  setPaint([0.036, 0.036, 0.04], 2);
  addSurface((u, v) => [(u * 2 - 1) * 0.74, 0.29, -0.82 + v * 2.42], 1, 1);
  addSurface((u, v) => [(u * 2 - 1) * 0.74, 0.28 + v * 0.64, -0.8 + v * 0.08], 1, 1);
  addSurface((u, v) => [(u * 2 - 1) * 0.7, 0.28 + v * 0.17, -0.6 - v * 0.17], 1, 1);
  for (const side of [-1, 1]) {
    for (const [matZ, matHalfLength] of [
      [-0.27, 0.27],
      [0.68, 0.15],
    ]) {
      setPaint([0.022, 0.022, 0.024], 0);
      addBeveledBox([side * 0.4, 0.296, matZ], [0.235, 0.008, matHalfLength], 0.006);
      setPaint([0.05, 0.05, 0.054], 0);
      for (let ribIndex = 0; ribIndex < (matHalfLength > 0.2 ? 9 : 5); ribIndex++) {
        addBeveledBox([side * 0.4, 0.305, matZ - matHalfLength + 0.045 + ribIndex * 0.057], [0.2, 0.003, 0.006], 0.002);
      }
    }
  }
  for (const [pedalX, pedalY] of [
    [-0.5, 0.46],
    [-0.38, 0.46],
    [-0.25, 0.45],
  ]) {
    setPaint(blackPlastic, 0);
    addBeveledBox([pedalX, pedalY, -0.55], [pedalX > -0.3 ? 0.02 : 0.032, pedalX > -0.3 ? 0.05 : 0.028, 0.006], 0.004);
    addTube(
      [
        [pedalX, pedalY + 0.02, -0.56],
        [pedalX, pedalY + 0.18, -0.62],
      ],
      0.006,
      5,
    );
  }
  yield;
  const addFrontSeat = (seatX, seatZ, seatHalfWidth) => {
    const flatUv = [0, 0, 1, 1];
    const softSign = (amount) => abs(amount) ** 0.45 * Math.sign(amount);
    const stripeUv = (u, v, point) => [(point[0] - seatX + seatHalfWidth) / (2 * seatHalfWidth), sin(u * 2 * PI) < 0.05 ? v : 2.5];
    setPaint([0.13, 0.085, 0.058], 1);
    addSurface(
      (u, v) => {
        const across = u * 2 - 1;
        const edgeFalloff = 1 - abs(across) ** 6;
        return [
          seatX + across * seatHalfWidth,
          0.46 + 0.115 * edgeFalloff ** 0.5 + 0.03 * v - 0.018 * (1 - across * across) * sin(v * PI),
          seatZ - 0.28 + v * 0.54,
        ];
      },
      16,
      8,
      flatUv,
    );
    addSurface(
      (u, v) => {
        const angle = u * PI;
        const edgeFalloff = 1 - abs(v * 2 - 1) ** 6;
        return [
          seatX + (v * 2 - 1) * seatHalfWidth,
          0.42 + (sin(angle - PI / 2) * 0.5 + 0.5) * (0.04 + 0.115 * edgeFalloff ** 0.5),
          seatZ - 0.28 - 0.04 * cos(angle - PI / 2) * edgeFalloff,
        ];
      },
      6,
      12,
      [0, 2.5, 1, 2.5],
    );
    for (const side of [-1, 1]) {
      addSurface(
        (u, v) => [seatX + side * (seatHalfWidth + 0.008 * sin(u * PI)), 0.38 + u * (0.082 + 0.03 * v), seatZ - 0.285 + v * 0.545],
        4,
        1,
        [0, 2.5, 1, 2.5],
      );
    }
    addSurface((u, v) => [seatX + (u * 2 - 1) * seatHalfWidth, 0.38 + v * 0.06, seatZ - 0.272], 1, 1, [0, 2.5, 1, 2.5]);
    setPaint([0.03, 0.03, 0.033], 0);
    addBeveledBox([seatX, 0.365, seatZ - 0.01], [seatHalfWidth - 0.012, 0.026, 0.26], 0.012);
    for (const side of [-1, 1]) {
      setPaint([0.1, 0.1, 0.105], 3);
      addBeveledBox([seatX + side * (seatHalfWidth - 0.05), 0.318, seatZ], [0.014, 0.026, 0.27], 0.006);
    }
    setPaint([0.13, 0.085, 0.058], 1);
    const backrestZ = (y) => seatZ + 0.2 + (y - 0.55) * 0.32;
    addSurface(
      (u, v) => {
        const angle = u * 2 * PI;
        const capShrink = v < 0.86 ? 1 : sqrt(max(0, 1 - ((v - 0.86) / 0.14) ** 2));
        const y = v < 0.86 ? 0.44 + (v / 0.86) * 0.56 : 1 + sin((((v - 0.86) / 0.14) * PI) / 2) * 0.055;
        const capWidth = max(capShrink, 0.001);
        const sideCurve = softSign(cos(angle));
        const frontCurve = softSign(sin(angle));
        return [
          seatX + sideCurve * (seatHalfWidth - 0.02 * v * v) * (0.6 + 0.4 * capWidth),
          y,
          backrestZ(y) +
            0.01 +
            frontCurve * (frontCurve < 0 ? 0.075 : 0.055) * capWidth +
            (frontCurve < 0 ? 0.018 * (1 - sideCurve * sideCurve) * sin(min(1, v * 1.1) * PI) : 0),
        ];
      },
      32,
      16,
      stripeUv,
    );
    setPaint([0.1, 0.065, 0.045], 1);
    partTransform = makeTransform([seatX, 0.72, backrestZ(0.72) + 0.066], 0.31);
    addBeveledBox([0, 0, 0], [seatHalfWidth - 0.05, 0.11, 0.007], 0.007);
    partTransform = null;
    setPaint(blackPlastic, 0);
    partTransform = makeTransform([seatX + Math.sign(seatX) * (seatHalfWidth + 0.012), 0.45, seatZ + 0.2], 0, (Math.sign(seatX) * PI) / 2);
    addRevolved(
      [
        [0, 0.022],
        [0.03, 0.02],
        [0.034, 0],
      ],
      16,
    );
    partTransform = null;
  };
  addFrontSeat(-0.36, 0.3, 0.245);
  addFrontSeat(0.36, 0.3, 0.245);
  yield;
  for (const seatX of [-0.36, 0.36]) {
    setPaint([0.11, 0.072, 0.05], 1);
    partTransform = makeTransform([seatX, 1.135, 0.665], -0.2);
    addBeveledBox([0, 0, 0], [0.125, 0.056, 0.035], 0.028);
    partTransform = null;
    setPaint(chrome, 3);
    for (const side of [-1, 1]) {
      addTube(
        [
          [seatX + side * 0.06, 1.03, 0.655],
          [seatX + side * 0.06, 1.1, 0.66],
        ],
        0.005,
        6,
      );
    }
  }
  setPaint([0.12, 0.078, 0.053], 1);
  addSurface(
    (u, v) => {
      const across = u * 2 - 1;
      return [across * 0.69, 0.47 + 0.09 * (1 - abs(across) ** 10) ** 0.5 + 0.02 * v, 0.82 + v * 0.46];
    },
    14,
    4,
    [0, 0, 2, 1],
  );
  addSurface(
    (u, v) => {
      const across = u * 2 - 1;
      const angle = (v * PI) / 2;
      return [
        across * 0.69,
        0.29 + 0.18 * sin(angle) + 0.09 * (1 - abs(across) ** 10) ** 0.5 * v ** 4,
        0.84 - 0.045 * sin(v * PI) - 0.02 * v,
      ];
    },
    14,
    5,
    [0, 2.5, 1, 2.5],
  );
  addSurface(
    (u, v) => {
      const across = u * 2 - 1;
      return [
        across * 0.685,
        0.48 + v * 0.47,
        1.2 + v * 0.14 - 0.07 * (1 - abs(across) ** 10) ** 0.5 * sin(min(1, v * 1.02) * PI * 0.62 + 0.3),
      ];
    },
    16,
    7,
    [0, 0, 2, 1],
  );
  setPaint([0.05, 0.045, 0.04], 2);
  addSurface((u, v) => [(u * 2 - 1) * 0.7, 0.95 - 0.012 * v, 1.3 + v * 0.3], 2, 1);
  addSurface((u, v) => [(u * 2 - 1) * 0.74, 0.28 + v * 0.68, 1.585], 1, 1);
  for (const side of [-1, 1]) {
    setPaint(blackPlastic, 0);
    partTransform = makeTransform([side * 0.42, 0.947, 1.42], -PI / 2);
    addRevolved(
      [
        [0, 0.012],
        [0.06, 0.012],
        [0.075, 0],
      ],
      20,
    );
    partTransform = null;
  }
  setPaint(trimBeige, 2);
  for (const side of [-1, 1]) {
    addSurface(
      (u, v) => {
        const y = 0.93 + v * 0.4;
        return [side * (0.63 - (y - 0.93) * 0.3 - 0.05 * u), y, 1.5 - (y - 0.92) * 0.7 - 0.05 * (1 - u)];
      },
      2,
      4,
    );
  }
  addSurface((u, v) => [(u * 2 - 1) * 0.58, 1.28 + 0.06 * v, 1.22 - v * 0.16], 4, 3);
  yield;
  setPaint([0.02, 0.02, 0.022], 2);
  addSurface(
    (u, v) => {
      const beltCenter = [-0.552 + 0.464 * v, 1.15 - 0.53 * v, 0.405 - 0.045 * v];
      return [beltCenter[0] + (u - 0.5) * 0.03, beltCenter[1] + (u - 0.5) * 0.03, beltCenter[2] - 0.02 * sin(v * PI)];
    },
    1,
    8,
  );
  setPaint([0.03, 0.03, 0.033], 0);
  partTransform = makeTransform([-0.075, 0.585, 0.36], 0, 0, 0.6);
  addBeveledBox([0, 0, 0], [0.017, 0.034, 0.011], 0.006);
  setPaint([0.5, 0.02, 0.015], 0);
  addBeveledBox([0, 0.026, 0.008], [0.011, 0.006, 0.005], 0.002);
  partTransform = null;
  partTransform = makeTransform([0.33, 0.938, -0.47], -0.62, -0.42, 0.05);
  setPaint([1, 1, 1], 6);
  addDecal([0, 0, 0], 0.052, 0.039, 'stickyNote');
  partTransform = null;
  setPaint([0.62, 0.6, 0.56], 2);
  partTransform = makeTransform([0.03, 0.909, -0.5], -PI / 2 + 0.02, 0, 0.4);
  addSurface((u, v) => [(u * 2 - 1) * 0.055, (v * 2 - 1) * 0.05, 0.004 * sin(u * 9) * sin(v * 7)], 6, 6);
  partTransform = null;
  {
    const donutPath = [];
    for (let k = 0; k < 22; k++) {
      const angle = (k / 22) * 2 * PI;
      donutPath.push([0.03 + sin(angle) * 0.023, 0.927, -0.5 + cos(angle) * 0.023]);
    }
    setPaint([0.5, 0.27, 0.1], 2);
    addTube(donutPath, 0.0155, 10, 1);
    setPaint([0.85, 0.84, 0.8], 2);
    for (let k = 0; k < 22; k++) {
      donutPath[k][1] += 0.0035;
    }
    addTube(donutPath, 0.0137, 10, 1);
  }
  partId = 7;
  setPaint([0.5, 0.5, 0.45], 2);
  addTube(
    [
      [0, 0, 0],
      [0, -0.045, 0],
    ],
    0.0008,
    4,
  );
  setPaint([0.02, 0.24, 0.06], 2);
  {
    for (const side of [-1, 1]) {
      const treeVertices = [
        [0, -0.043],
        [0.012, -0.062],
        [0.007, -0.062],
        [0.02, -0.083],
        [0.012, -0.083],
        [0.029, -0.108],
        [0.005, -0.108],
        [0.005, -0.12],
        [-0.005, -0.12],
        [-0.005, -0.108],
        [-0.029, -0.108],
        [-0.012, -0.083],
        [-0.02, -0.083],
        [-0.007, -0.062],
        [-0.012, -0.062],
      ].map((outlinePoint) => addVertex([outlinePoint[0], outlinePoint[1], side * 0.0012], [0, 0, side]));
      for (const triangle of [
        [0, 1, 14],
        [2, 3, 12],
        [2, 12, 13],
        [4, 5, 10],
        [4, 10, 11],
        [6, 7, 8],
        [6, 8, 9],
      ]) {
        for (const cornerIndex of triangle) {
          indices.push(treeVertices[cornerIndex]);
        }
      }
    }
    setPaint([0.85, 0.8, 0.3], 2);
    addBeveledBox([0, -0.098, 0], [0.014, 0.004, 0.002], 0.001);
  }
  partId = 0;
  const geometry = new THREE.BufferGeometry();
  for (const [attributeName, attributeArray, itemSize] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['color', colors, 4],
    ['aT', partCoords, 3],
  ]) {
    geometry.setAttribute(attributeName, new THREE.BufferAttribute(new Float32Array(attributeArray), itemSize));
  }
  geometry.setIndex(indices);
  return geometry;
}

export function buildWindshieldGlassGeometry(THREE) {
  const positions = [];
  const glassCoords = [];
  const unusedList = [];
  for (const [y, side] of [
    [0.915, -1],
    [0.915, 1],
    [1.325, 1],
    [1.325, -1],
  ]) {
    const x = side * (0.655 - (y - 0.92) * 0.27);
    positions.push(x, y, -0.672 + (y - 0.92) * 1.2);
    glassCoords.push(x, (y - 0.913) * sqrt(1 + 1.44));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(glassCoords), 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  return geometry;
}
