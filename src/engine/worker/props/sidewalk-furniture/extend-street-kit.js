import { vectorLength } from '../../../shared/math/vector-length.js';

/** добавляет в набор кафе, клумбы, киоски, часы, ремонт */
export const extendStreetKit = (builder, addBox, snowBuilder, steamBuilder, kit) => {
  const { addCylinder, pan: addPanel, disc: addDisc } = kit.primitives;
  const addFineDetail = (drawDetail) => (builder.fn ? builder.fn(drawDetail) : drawDetail());
  const addBar = (from, to, radius, color, material = 9) => {
    const delta = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const barLength = vectorLength(...delta) || 1;
    const direction = delta.map((channel) => channel / barLength);
    const sideRaw = Math.abs(direction[2]) > 0.9 ? [1, 0, 0] : [-direction[1], direction[0], 0];
    const sideLength = vectorLength(...sideRaw);
    const side = sideRaw.map((channel) => channel / sideLength);
    const upAxis = [
      direction[1] * side[2] - direction[2] * side[1],
      direction[2] * side[0] - direction[0] * side[2],
      direction[0] * side[1] - direction[1] * side[0],
    ];
    for (const [faceAxis, widthAxis, faceSign] of [
      [side, upAxis, 1],
      [upAxis, side, -1],
      [side, upAxis, -1],
      [upAxis, side, 1],
    ].map(([axisA, axisB, sign], faceIndex) => [faceIndex < 2 ? axisA : axisA.map((channel) => -channel), axisB, sign])) {
      const barVertex = (point, widthSign) =>
        builder.addVertex(
          point[0] + (faceAxis[0] + widthAxis[0] * widthSign) * radius,
          point[2] + (faceAxis[2] + widthAxis[2] * widthSign) * radius,
          -(point[1] + (faceAxis[1] + widthAxis[1] * widthSign) * radius),
          material,
          faceAxis[0],
          faceAxis[2],
          -faceAxis[1],
          ...color,
        );
      builder.quad(barVertex(from, -1), barVertex(from, 1), barVertex(to, 1), barVertex(to, -1));
    }
  };
  const addRing = (x, y, z, yaw, radius, bandWidth, color, material = 9, segments = 10) => {
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const ringVertex = (angle, ringRadius) =>
      builder.addVertex(
        x + cosYaw * Math.cos(angle) * ringRadius,
        z + Math.sin(angle) * ringRadius,
        -(y + sinYaw * Math.cos(angle) * ringRadius),
        material,
        sinYaw,
        0.2,
        cosYaw,
        ...color,
      );
    for (let i = 0; i < segments; i++) {
      const fromAngle = (i / segments) * 2 * Math.PI;
      const toAngle = ((i + 1) / segments) * 2 * Math.PI;
      builder.quad(
        ringVertex(fromAngle, radius - bandWidth),
        ringVertex(toAngle, radius - bandWidth),
        ringVertex(toAngle, radius),
        ringVertex(fromAngle, radius),
      );
    }
  };
  const addFoliage = (x, y, z, radius, height, color, material, seed, sides = 6) => {
    const rings = [];
    for (let level = 0; level < 3; level++) {
      const ring = [];
      for (let k = 0; k < sides; k++) {
        const angle = ((k + level * 0.5) / sides) * 2 * Math.PI;
        const wobble = 0.82 + 0.36 * (Math.sin(k * 2.7 + level * 4.1 + seed * 40) * 0.5 + 0.5);
        const ringRadius = radius * [0.8, 1, 0.62][level] * wobble;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const shade = 0.62 + 0.2 * level + 0.16 * Math.sin(k * 5 + level * 3 + seed * 20);
        ring.push(
          builder.addVertex(
            x + cosA * ringRadius,
            z + height * [0, 0.45, 0.85][level] * wobble,
            -(y + sinA * ringRadius),
            material,
            cosA * 0.8,
            0.3 + level * 0.35,
            -sinA * 0.8,
            ...color.map((channel) => Math.min(255, channel * shade)),
          ),
        );
      }
      rings.push(ring);
    }
    const tipVertex = builder.addVertex(x, z + height, -y, material, 0, 1, 0, ...color);
    for (let k = 0; k < sides; k++) {
      const nextK = (k + 1) % sides;
      for (let level = 0; level < 2; level++) {
        builder.quad(rings[level][k], rings[level][nextK], rings[level + 1][nextK], rings[level + 1][k]);
      }
      builder.indices.push(rings[2][k], rings[2][nextK], tipVertex);
    }
  };
  const addUmbrella = (x, y, z, radius, rise, colorA, colorB, segments = 8, material = 9) => {
    for (let i = 0; i < segments; i++) {
      const fromAngle = (i / segments) * 2 * Math.PI;
      const toAngle = ((i + 1) / segments) * 2 * Math.PI;
      const midAngle = (fromAngle + toAngle) / 2;
      const color = i & 1 ? colorA : colorB;
      const cosMid = Math.cos(midAngle);
      const sinMid = Math.sin(midAngle);
      const umbrellaVertex = (angle, vertexRadius, vertexZ, normalUp = 0.8) =>
        builder.addVertex(
          x + Math.cos(angle) * vertexRadius,
          vertexZ,
          -(y + Math.sin(angle) * vertexRadius),
          material,
          cosMid * 0.6,
          normalUp,
          -sinMid * 0.6,
          ...color,
        );
      builder.quad(
        umbrellaVertex(fromAngle, radius, z),
        umbrellaVertex(toAngle, radius, z),
        umbrellaVertex(toAngle, 0.05, z + rise),
        umbrellaVertex(fromAngle, 0.05, z + rise),
      );
      builder.quad(
        umbrellaVertex(fromAngle, radius, z - 0.2, 0.1),
        umbrellaVertex(toAngle, radius, z - 0.2, 0.1),
        umbrellaVertex(toAngle, radius, z, 0.1),
        umbrellaVertex(fromAngle, radius, z, 0.1),
      );
    }
  };
  const foliageGreens = [
    [62, 98, 44],
    [78, 112, 50],
    [54, 88, 52],
  ];
  const flowerColors = [
    [206, 58, 74],
    [232, 176, 52],
    [226, 120, 160],
    [236, 232, 226],
    [150, 84, 180],
  ];
  const ironColor = [38, 42, 42];
  const localFrame = (originX, originY, yaw) => {
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    return (along, across) => [originX + cosYaw * along - sinYaw * across, originY + sinYaw * along + cosYaw * across];
  };
  const addChair = (x, y, z, yaw, color, material) => {
    const frame = localFrame(x, y, yaw);
    (kit.seats ||= []).push(x, y, z, -yaw);
    addBox(builder, x, y, z + 0.42, yaw, 0.2, 0.2, 0.04, color, material);
    addBox(builder, ...frame(0, -0.19), z + 0.46, yaw, 0.2, 0.02, 0.42, color, material);
    addFineDetail(() => {
      for (const legAlong of [-0.17, 0.17]) {
        addBar([...frame(legAlong, 0.17), z], [...frame(legAlong, -0.17), z + 0.44], 0.012, ironColor, material);
        addBar([...frame(legAlong, -0.2), z], [...frame(legAlong, 0.15), z + 0.43], 0.012, ironColor, material);
      }
    });
  };
  const umbrellaPalettes = [
    [
      [196, 44, 40],
      [240, 234, 222],
    ],
    [
      [34, 86, 66],
      [238, 232, 216],
    ],
    [
      [236, 228, 208],
      [222, 210, 186],
    ],
    [
      [36, 62, 112],
      [236, 234, 226],
    ],
  ];
  Object.assign(kit.primitives, {
    bar: addBar,
    ring: addRing,
    blob: addFoliage,
  });
  return Object.assign(kit, {
    cafe(x, y, z, yaw, seed, tableCount = 2) {
      const frame = localFrame(x, y, yaw);
      const [umbrellaColorA, umbrellaColorB] = umbrellaPalettes[(seed * 4) | 0];
      const chairColor = (seed * 13) % 1 < 0.5 ? [150, 96, 54] : [52, 58, 60];
      const halfSpan = (tableCount * 2.3) / 2;
      for (let i = 0; i < tableCount; i++) {
        const along = (i - (tableCount - 1) / 2) * 2.3;
        const roll = (seed * (i + 3) * 7) % 1;
        const tableSpot = frame(along, 0.1);
        addCylinder(...tableSpot, z + 0.72, 0.36, 0.36, 0.03, 10, [226, 218, 204], 29);
        addCylinder(...tableSpot, z, 0.03, 0.03, 0.72, 5, ironColor, 29, 0);
        addCylinder(...tableSpot, z, 0.2, 0.05, 0.05, 6, ironColor, 29, 0);
        addChair(...frame(along - 0.68, 0.1 + 0.1 * roll), z, yaw - Math.PI / 2 + 0.3 * (roll - 0.5), chairColor, 29);
        addChair(...frame(along + 0.68, 0.1 - 0.1 * roll), z, yaw + Math.PI / 2 + 0.4 * (roll - 0.5), chairColor, 29);
        if (roll > 0.4) {
          addChair(...frame(along + 0.1, -0.62), z, yaw + 0.3 * roll, chairColor, 29);
        }
        if (roll < 0.7) {
          addFineDetail(() => {
            addCylinder(...frame(along + 0.12, 0.18), z + 0.75, 0.04, 0.035, 0.1, 5, [240, 240, 236], 29);
            addCylinder(...frame(along - 0.14, 0), z + 0.75, 0.03, 0.02, 0.2, 5, [70, 110, 70], 29);
          });
        }
        if (!(tableCount < 3)) {
          i != 1;
        }
        addCylinder(...tableSpot, z, 0.025, 0.025, 2.55, 5, [210, 206, 196], 29, 0);
        addUmbrella(...tableSpot, z + 2.2, 1.28, 0.5, umbrellaColorA, umbrellaColorB, 8, 29);
      }
      for (const side of [-1, 1]) {
        const planterSpot = frame(side * (halfSpan + 0.25), 0);
        addBox(builder, ...planterSpot, z, yaw + Math.PI / 2, 0.75, 0.16, 0.55, seed < 0.5 ? [96, 70, 48] : [58, 62, 64], 29);
        for (let k = -1; k < 2; k++) {
          addFoliage(
            ...frame(side * (halfSpan + 0.25), k * 0.46),
            z + 0.5,
            0.17,
            0.3,
            foliageGreens[(k + 4 + ((seed * 9) | 0)) % 3],
            29,
            seed + k,
            5,
          );
        }
        for (const across of [-0.36, 0.36]) {
          const flowerSpot = frame(side * (halfSpan + 0.25), across);
          (kit.vases ||= []).push(flowerSpot[0], -flowerSpot[1], z + 0.52, 0.4, (seed * 5 + across + side * 0.2 + 1) % 1);
        }
      }
      const garland = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        const along = (t * 2 - 1) * (halfSpan + 0.25);
        garland.push([...frame(along, -0.95), z + 2.75 - 0.35 * Math.sin(((t * 3) % 1) * Math.PI)]);
      }
      for (const side of [-1, 1]) {
        addBar([...frame(side * (halfSpan + 0.25), -0.95), z], [...frame(side * (halfSpan + 0.25), -0.95), z + 2.8], 0.018, ironColor, 29);
      }
      addFineDetail(() => {
        for (let k = 0; k < 12; k++) {
          addBar(garland[k], garland[k + 1], 0.008, ironColor, 29);
          if (k) {
            addCylinder(garland[k][0], garland[k][1], garland[k][2] - 0.15, 0.045, 0.06, 0.13, 6, [255, 196, 110], 34);
          }
        }
      });
    },
    bikes(x, y, z, yaw, seed) {
      const bikeCount = 3 + ((seed * 3) | 0);
      const frame = localFrame(x, y, yaw);
      const bikeColors = [
        [190, 40, 44],
        [36, 92, 150],
        [230, 226, 218],
        [40, 44, 46],
        [60, 140, 110],
        [226, 140, 40],
      ];
      for (let i = 0; i < bikeCount; i++) {
        const along = (i - (bikeCount - 1) / 2) * 0.8;
        const roll = (seed * (i + 2) * 11) % 1;
        {
          const rackNear = frame(along, -0.32);
          const rackFar = frame(along, 0.32);
          addBar([...rackNear, z], [...rackNear, z + 0.8], 0.024, [150, 156, 158]);
          addBar([...rackFar, z], [...rackFar, z + 0.8], 0.024, [150, 156, 158]);
          addBar([...rackNear, z + 0.8], [...rackFar, z + 0.8], 0.024, [150, 156, 158]);
        }
        if (roll < 0.22) {
          continue;
        }
        const bikeYaw = yaw + Math.PI / 2 + 0.18 * (roll - 0.5);
        const wheelRadius = 0.34;
        const bikeFrame = localFrame(...frame(along + 0.13, 0), bikeYaw);
        const bikeColor = bikeColors[((roll * 47) % 6) | 0];
        const rearHub = [...bikeFrame(-0.52, 0), z + wheelRadius];
        const frontHub = [...bikeFrame(0.52, 0), z + wheelRadius];
        const crank = [...bikeFrame(-0.06, 0), z + 0.3];
        const seatPost = [...bikeFrame(-0.2, 0), z + 0.86];
        const handlebar = [...bikeFrame(0.36, 0), z + 0.92];
        for (const hub of [rearHub, frontHub]) {
          addRing(...hub, bikeYaw, wheelRadius, 0.045, [24, 24, 26], 29);
          addFineDetail(() => addRing(...hub, bikeYaw, 0.05, 0.05, [170, 172, 174], 29, 6));
        }
        addBar(rearHub, crank, 0.016, bikeColor, 29);
        addBar(crank, seatPost, 0.02, bikeColor, 29);
        addBar(rearHub, [...bikeFrame(-0.17, 0), z + 0.76], 0.013, bikeColor, 29);
        addBar([...bikeFrame(-0.17, 0), z + 0.76], [...bikeFrame(0.38, 0), z + 0.78], 0.02, bikeColor, 29);
        addBar(crank, [...bikeFrame(0.4, 0), z + 0.68], 0.021, bikeColor, 29);
        addBar(frontHub, handlebar, 0.018, bikeColor, 29);
        addBox(builder, ...bikeFrame(-0.21, 0), z + 0.86, bikeYaw, 0.13, 0.06, 0.05, [30, 30, 32], 29);
        addBar([...bikeFrame(0.34, -0.26), z + 0.98], [...bikeFrame(0.34, 0.26), z + 0.98], 0.014, [30, 30, 32], 29);
        if (roll > 0.7) {
          addBox(builder, ...bikeFrame(0.62, 0), z + 0.72, bikeYaw, 0.14, 0.17, 0.2, [142, 108, 70], 29);
        }
      }
    },
    chain(x, y, z, yaw, seed, postCount = 5) {
      const frame = localFrame(x, y, yaw);
      const spacing = 1.75;
      for (let i = 0; i < postCount; i++) {
        const postSpot = frame((i - (postCount - 1) / 2) * spacing, 0);
        addCylinder(...postSpot, z, 0.13, 0.11, 0.12, 7, ironColor, 9, 0);
        addCylinder(...postSpot, z + 0.12, 0.075, 0.055, 0.66, 7, ironColor, 9, 0);
        addCylinder(...postSpot, z + 0.78, 0.1, 0.04, 0.16, 7, ironColor);
        addFineDetail(() => {
          addCylinder(...postSpot, z + 0.75, 0.1, 0.1, 0.05, 7, ironColor);
        });
        if (i) {
          addFineDetail(() => {
            const prevAlong = (i - 1 - (postCount - 1) / 2) * spacing;
            let previousPoint = null;
            for (let k = 0; k <= 5; k++) {
              const t = k / 5;
              const point = [...frame(prevAlong + t * spacing, 0), z + 0.72 - 0.26 * (1 - (2 * t - 1) ** 2)];
              if (previousPoint) {
                addBar(previousPoint, point, 0.017, [56, 60, 60]);
              }
              previousPoint = point;
            }
          });
        }
      }
    },
    vase(x, y, z, yaw, seed) {
      (kit.vases ||= []).push(x, -y, z + 0.9, 0.55, seed);
      const stoneColor = seed < 0.5 ? [140, 96, 84] : [136, 134, 130];
      addBox(builder, x, y, z, yaw, 0.42, 0.42, 0.3, stoneColor);
      addCylinder(x, y, z + 0.3, 0.24, 0.15, 0.18, 10, stoneColor, 9, 0);
      addCylinder(x, y, z + 0.48, 0.16, 0.56, 0.34, 12, stoneColor, 9, 0);
      addCylinder(x, y, z + 0.82, 0.6, 0.6, 0.08, 12, stoneColor);
      addFoliage(x, y, z + 0.84, 0.42, 0.42, foliageGreens[(seed * 3) | 0], 29, seed, 7);
      for (let i = 0; i < 7; i++) {
        const angle = i * 0.898 + seed * 7;
        addFoliage(
          x + Math.cos(angle) * 0.49,
          y + Math.sin(angle) * 0.49,
          z + 0.74 + 0.06 * (i % 2),
          0.13,
          0.22,
          foliageGreens[(i + ((seed * 3) | 0)) % 3],
          29,
          seed + i,
          4,
        );
      }
      for (let i = 0; i < 7; i++) {
        const spread = Math.sqrt((i + 0.5) / 7);
        const angle = i * 2.4 + seed * 9;
        const radius = spread * 0.5;
        addFoliage(
          x + Math.cos(angle) * radius,
          y + Math.sin(angle) * radius,
          z + 1.16 - 0.3 * spread * spread,
          0.08,
          0.1,
          flowerColors[((seed * 5 + (i % 2)) % 5) | 0],
          29,
          seed + i,
          4,
        );
      }
      addCylinder(x, y, z + 0.9, 0.5, 0.25, 0.2, 8, [226, 230, 238], 30);
    },
    bed(x, y, z, yaw, seed) {
      const frame = localFrame(x, y, yaw);
      for (const along of [-1.1, 0, 1.1]) {
        (kit.vases ||= []).push(frame(along, 0)[0], -frame(along, 0)[1], z + 0.44, 0.34, seed);
      }
      addBox(builder, x, y, z, yaw, 1.7, 0.42, 0.42, [128, 124, 120]);
      addBox(builder, x, y, z + 0.42, yaw, 1.62, 0.34, 0.02, [62, 48, 36]);
      for (let i = 0; i < 9; i++) {
        const spot = frame(-1.44 + i * 0.36, 0.1 * Math.sin(i * 3 + seed * 9));
        addFoliage(...spot, z + 0.42, 0.23, 0.26, foliageGreens[i % 3], 29, seed + i, 5);
        addFoliage(spot[0], spot[1], z + 0.62, 0.13, 0.14, flowerColors[((seed * 5 + (i % 3 ? 1 : 0)) % 5) | 0], 29, seed * 3 + i, 4);
      }
      addBox(builder, x, y, z + 0.42, yaw, 1.6, 0.32, 0.12, [226, 230, 238], 30);
    },
    bowl(x, y, z, yaw, seed) {
      for (let i = 0; i < 5; i++) {
        (kit.vases ||= []).push(x + Math.cos(i * 1.257) * 0.52, -y - Math.sin(i * 1.257) * 0.52, z + 0.6, 0.5, (seed + i * 0.13) % 1);
      }
      addCylinder(x, y, z, 0.4, 0.5, 0.14, 12, [132, 128, 124], 9, 0);
      addCylinder(x, y, z + 0.14, 0.42, 1.05, 0.42, 14, [142, 138, 132], 9, 0);
      addFoliage(x, y, z + 0.5, 0.95, 0.42, foliageGreens[0], 29, seed, 9);
      for (let i = 0; i < 13; i++) {
        const spread = Math.sqrt((i + 0.5) / 13);
        const angle = i * 2.4 + seed * 9;
        addFoliage(
          x + Math.cos(angle) * spread * 0.95,
          y + Math.sin(angle) * spread * 0.95,
          z + 0.82 - 0.34 * spread * spread,
          0.2,
          0.2,
          flowerColors[i % 4 ? 2 : 0],
          29,
          seed + i,
          5,
        );
      }
    },
    ball(x, y, z, yaw, seed) {
      for (let i = 0; i < 54; i++) {
        const angle = i * 0.1164 + seed;
        const radius = 2.45 + 0.17 * (i % 4);
        addFoliage(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z + 0.02, 0.11, 0.17, flowerColors[3], 29, seed + i, 4);
      }
    },
    carpet(x, y, z, yaw, carpetLength, carpetWidth) {
      const frame = localFrame(x, y, yaw);
      const columns = Math.round(carpetLength / 0.9);
      const rows = Math.round(carpetWidth / 0.85);
      addBox(builder, x, y, z, yaw, carpetLength / 2 + 0.25, carpetWidth / 2 + 0.25, 0.16, [150, 146, 140]);
      for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) {
          const alongT = (i + 0.5) / columns;
          const sideT = ((j + 0.5) / rows - 0.5) * 2;
          const band = alongT * 3.4 - sideT * sideT * 0.55;
          const color =
            alongT < 0.24 && Math.abs(sideT) > 0.55
              ? [84, 30, 56]
              : alongT < 0.3 && Math.abs(sideT) > 0.3
                ? flowerColors[3]
                : [flowerColors[2], [176, 30, 40], flowerColors[2], flowerColors[3], [176, 30, 40], flowerColors[2]][
                    Math.max(0, (band * 1.9) | 0) % 6
                  ];
          const petalVertex = (offsetAlong, offsetAcross, lift, unused, shade) => {
            const spot = frame((alongT - 0.5) * carpetLength + offsetAlong, (sideT * carpetWidth) / 2 + offsetAcross);
            return builder.addVertex(spot[0], z + lift, -spot[1], 29, 0, 1, 0, ...color.map((channel) => channel * shade));
          };
          const halfCellLength = carpetLength / columns / 2;
          const halfCellWidth = carpetWidth / rows / 2;
          builder.quad(
            petalVertex(-halfCellLength, -halfCellWidth, 0.17, 0, 0.5),
            petalVertex(halfCellLength, -halfCellWidth, 0.17, 0, 0.5),
            petalVertex(halfCellLength, halfCellWidth, 0.17, 0, 0.5),
            petalVertex(-halfCellLength, halfCellWidth, 0.17, 0, 0.5),
          );
          for (let k = 0; k < 5; k++) {
            const jitter = ((i * 31 + j * 17 + k * 13) % 23) / 23;
            const flowerAlong = ((k % 3) - 1) * halfCellLength * 0.62 + (jitter - 0.5) * 0.12;
            const flowerAcross = (k > 2 ? 0.45 : k == 1 ? -0.1 : -0.5) * halfCellWidth + (((jitter * 7) % 1) - 0.5) * 0.14;
            const petalRadius = 0.2 + 0.05 * jitter;
            const center = petalVertex(flowerAlong, flowerAcross, 0.4 + 0.1 * jitter, 0, 1.08);
            const petals = [0, 1, 2, 3].map((k) =>
              petalVertex(
                flowerAlong + Math.cos(k * 1.571 + jitter * 6) * petalRadius,
                flowerAcross + Math.sin(k * 1.571 + jitter * 6) * petalRadius,
                0.18,
                0,
                0.72,
              ),
            );
            for (let k = 0; k < 4; k++) {
              builder.indices.push(petals[k], petals[(k + 1) % 4], center);
            }
          }
        }
      }
    },
    planter(x, y, z, yaw, seed) {
      addBox(builder, x, y, z, yaw, 0.3, 0.3, 0.52, seed < 0.5 ? [92, 66, 46] : [60, 64, 66]);
      addCylinder(x, y, z + 0.5, 0.035, 0.03, 0.7, 5, [86, 66, 50], 9, 0);
      addFoliage(x, y, z + 1.05, 0.42, 0.8, [58, 92, 50], 9, seed, 7);
    },
    kiosk(x, y, z, yaw, seed) {
      const frame = localFrame(x, y, yaw);
      const wallColor = [
        [52, 92, 84],
        [112, 40, 44],
        [226, 214, 190],
        [44, 62, 92],
      ][(seed * 4) | 0];
      const [awningColorA, awningColorB] = umbrellaPalettes[((seed * 8) | 0) % 4];
      addBox(builder, x, y, z, yaw, 1.15, 0.85, 2.5, wallColor);
      addBox(builder, x, y, z + 2.5, yaw, 1.3, 1, 0.14, [44, 48, 50]);
      addCylinder(x, y, z + 2.64, 0.9, 0.3, 0.32, 8, [60, 66, 66]);
      addPanel(...frame(0, -0.85), yaw, 0.86, z + 1.05, z + 2.05, 0.02, [255, 206, 132], 34);
      for (const side of [-0.3, 0.3]) {
        addBox(builder, ...frame(side, -0.88), z + 1.05, yaw, 0.018, 0.02, 1, [40, 44, 46]);
      }
      addBox(builder, ...frame(0, -1.02), z + 0.98, yaw, 0.95, 0.2, 0.05, [210, 204, 192]);
      for (let i = 0; i < 8; i++) {
        const along = -1.12 + i * 0.28;
        const stripeColor = i & 1 ? awningColorA : awningColorB;
        const awningVertex = (along, across, vertexZ) => {
          const spot = frame(along, across);
          return builder.addVertex(spot[0], vertexZ, -spot[1], 9, 0, 0.9, 0.3, ...stripeColor);
        };
        builder.quad(
          awningVertex(along, -1.62, z + 2.08),
          awningVertex(along + 0.28, -1.62, z + 2.08),
          awningVertex(along + 0.28, -0.85, z + 2.42),
          awningVertex(along, -0.85, z + 2.42),
        );
        builder.quad(
          awningVertex(along, -1.62, z + 1.93),
          awningVertex(along + 0.28, -1.62, z + 1.93),
          awningVertex(along + 0.28, -1.62, z + 2.08),
          awningVertex(along, -1.62, z + 2.08),
        );
      }
      for (const side of [1, -1]) {
        addPanel(
          ...frame(side * 1.15, 0),
          yaw + (side * Math.PI) / 2,
          0.55,
          z + 0.6,
          z + 2.1,
          0.03,
          [(seed * 255) | 0, ((seed * 907) % 255) | 0, ((seed * 3301) % 255) | 0],
          33,
        );
      }
      addFineDetail(() => {
        for (let i = 0; i < 4; i++) {
          addCylinder(
            ...frame(-0.6 + i * 0.18, -1.04),
            z + 1.03,
            0.05,
            0.04,
            0.13,
            6,
            [
              [240, 236, 226],
              [150, 96, 54],
            ][i & 1],
          );
        }
      });
      addCylinder(...frame(0.98, -1.25), z, 0.17, 0.2, 0.62, 7, [70, 74, 74], 9, 0);
    },
    clock(x, y, z, yaw, seed) {
      addCylinder(x, y, z, 0.2, 0.14, 0.5, 8, ironColor, 9, 0);
      addCylinder(x, y, z + 0.5, 0.075, 0.055, 2.7, 8, ironColor, 9, 0);
      addCylinder(x, y, z + 3.15, 0.12, 0.12, 0.08, 8, ironColor);
      addCylinder(x, y, z + 4.15, 0.12, 0.02, 0.3, 8, ironColor);
      for (const face of [0, Math.PI]) {
        addDisc(x, y, z + 3.7, yaw + face, 0.5, 0.1, ironColor, 18);
        const cosYaw = Math.cos(yaw + face);
        const sinYaw = Math.sin(yaw + face);
        const faceX = x + sinYaw * 0.115;
        const faceY = y - cosYaw * 0.115;
        const dialPoint = (radius, angle, depth) => [
          faceX + cosYaw * Math.sin(angle) * radius + sinYaw * depth,
          faceY + sinYaw * Math.sin(angle) * radius - cosYaw * depth,
          z + 3.7 + Math.cos(angle) * radius,
        ];
        const dialRim = [];
        for (let k = 0; k < 18; k++) {
          const angle = (k / 18) * 2 * Math.PI;
          dialRim.push(
            builder.addVertex(
              ...((point) => [point[0], point[2], -point[1]])(dialPoint(0.44, angle, 0)),
              34,
              sinYaw,
              0,
              cosYaw,
              236,
              226,
              196,
            ),
          );
        }
        for (let k = 1; k < 17; k++) {
          builder.indices.push(dialRim[0], dialRim[k], dialRim[k + 1]);
        }
        addFineDetail(() => {
          for (let k = 0; k < 12; k++) {
            addBar(
              dialPoint(k % 3 ? 0.38 : 0.34, (k / 12) * 2 * Math.PI, 0.012),
              dialPoint(0.41, (k / 12) * 2 * Math.PI, 0.012),
              0.011,
              [30, 30, 32],
            );
          }
        });
        addBar(dialPoint(-0.05, -1.05, 0.02), dialPoint(0.24, -1.05, 0.02), 0.018, [24, 24, 26]);
        addBar(dialPoint(-0.07, 1.1, 0.03), dialPoint(0.37, 1.1, 0.03), 0.013, [24, 24, 26]);
      }
      addBox(builder, x, y, z + 3.22, yaw, 0.1, 0.09, 0.96, ironColor);
    },
    vent(x, y, z, yaw, seed) {
      const wallColor = seed < 0.5 ? [196, 176, 136] : [176, 170, 158];
      const darkColor = [58, 60, 58];
      addCylinder(x, y, z, 1.55, 1.5, 0.5, 8, [128, 120, 114]);
      addCylinder(x, y, z + 0.5, 1.36, 1.36, 1.9, 8, wallColor, 9, 0);
      for (let i = 0; i < 8; i++) {
        const angle = ((i + 0.5) / 8) * 2 * Math.PI;
        const louverX = x + Math.cos(angle) * 1.26;
        const louverY = y + Math.sin(angle) * 1.26;
        addPanel(louverX, louverY, angle + Math.PI / 2, 0.36, z + 0.8, z + 2.15, 0.03, darkColor);
        addFineDetail(() => {
          for (let k = 0; k < 5; k++) {
            addPanel(louverX, louverY, angle + Math.PI / 2, 0.36, z + 0.86 + k * 0.26, z + 0.97 + k * 0.26, 0.07, [112, 114, 108]);
          }
        });
      }
      addCylinder(x, y, z + 2.4, 1.6, 1.66, 0.18, 8, wallColor);
      addCylinder(x, y, z + 2.58, 1.5, 0.9, 0.45, 8, [74, 96, 86], 9, 0);
      addCylinder(x, y, z + 3.03, 0.9, 0.14, 0.35, 8, [74, 96, 86]);
      addCylinder(x, y, z + 3.38, 0.06, 0.02, 0.5, 5, darkColor);
    },
    roadworks(x, y, z, yaw, seed) {
      const frame = localFrame(x, y, yaw);
      const red = [204, 46, 36];
      const white = [236, 234, 228];
      const addBarrier = (along, across, turn, halfWidth) => {
        const center = frame(along, across);
        const angle = yaw + turn;
        for (const railZ of [0.45, 0.85]) {
          for (let k = 0; k < 6; k++) {
            const offset = ((k - 2.5) * halfWidth) / 3;
            const spot = [center[0] + Math.cos(angle) * offset, center[1] + Math.sin(angle) * offset];
            addPanel(...spot, angle, halfWidth / 6, z + railZ, z + railZ + 0.2, 0.02, k & 1 ? red : white, 9, 1);
          }
        }
        for (const end of [-1, 1]) {
          const legSpot = [center[0] + Math.cos(angle) * halfWidth * end * 0.9, center[1] + Math.sin(angle) * halfWidth * end * 0.9];
          addBox(builder, ...legSpot, z, angle, 0.025, 0.025, 1.1, white);
          addBox(builder, ...legSpot, z, angle, 0.05, 0.25, 0.05, [50, 52, 54]);
        }
      };
      addBarrier(0, -0.95, 0, 1.25);
      addBarrier(0, 0.95, Math.PI, 1.25);
      addBarrier(1.4, 0, Math.PI / 2, 0.8);
      addBarrier(-1.4, 0, -Math.PI / 2, 0.8);
      addCylinder(...frame(0.55, 0.15), z, 0.75, 0.05, 0.5, 9, [150, 122, 84], 9, 0);
      addBox(builder, ...frame(-0.55, 0), z, yaw, 0.62, 0.5, 0.012, [24, 22, 20]);
      for (const [coneAlong, coneAcross] of [
        [-1.8, -1.1],
        [1.85, -1.05],
      ]) {
        const coneSpot = frame(coneAlong, coneAcross);
        addBox(builder, ...coneSpot, z, yaw, 0.19, 0.19, 0.04, [34, 34, 36]);
        addCylinder(...coneSpot, z + 0.04, 0.14, 0.09, 0.22, 8, [226, 92, 28], 9, 0);
        addCylinder(...coneSpot, z + 0.26, 0.09, 0.065, 0.13, 8, white, 9, 0);
        addCylinder(...coneSpot, z + 0.39, 0.065, 0.03, 0.2, 8, [226, 92, 28]);
      }
      addCylinder(...frame(-1.35, -0.95), z + 1.12, 0.07, 0.06, 0.14, 6, [255, 120, 30], 34);
    },
    aframe(x, y, z, yaw, seed) {
      const frame = localFrame(x, y, yaw);
      const posterColor = [(seed * 255) | 0, ((seed * 907) % 255) | 0, ((seed * 3301) % 255) | 0];
      for (const face of [0, Math.PI]) {
        const cosYaw = Math.cos(yaw + face);
        const sinYaw = Math.sin(yaw + face);
        const boardVertex = (across, up, depth, material, color) =>
          builder.addVertex(
            x + cosYaw * across + sinYaw * depth,
            z + up,
            -(y + sinYaw * across - cosYaw * depth),
            material,
            sinYaw * 0.95,
            0.25,
            cosYaw * 0.95,
            ...color,
            (across + 0.3) / 0.6,
            up / 1.05,
          );
        builder.quad(
          boardVertex(-0.33, 0, 0.3, 9, ironColor),
          boardVertex(0.33, 0, 0.3, 9, ironColor),
          boardVertex(0.33, 1.12, 0.02, 9, ironColor),
          boardVertex(-0.33, 1.12, 0.02, 9, ironColor),
        );
        builder.quad(
          boardVertex(-0.29, 0.08, 0.3, 33, posterColor),
          boardVertex(0.29, 0.08, 0.3, 33, posterColor),
          boardVertex(0.29, 1.06, 0.055, 33, posterColor),
          boardVertex(-0.29, 1.06, 0.055, 33, posterColor),
        );
      }
    },
    post(x, y, z, yaw, seed) {
      addBox(builder, x, y, z, yaw, 0.04, 0.04, 0.7, [60, 64, 68]);
      addBox(builder, x, y, z + 0.7, yaw, 0.25, 0.19, 0.62, [34, 78, 160]);
      addCylinder(x, y, z + 1.32, 0.24, 0.1, 0.1, 8, [34, 78, 160]);
      addPanel(x, y, yaw, 0.16, z + 1.08, z + 1.14, 0.2, [20, 24, 30]);
      addPanel(x, y, yaw, 0.18, z + 0.8, z + 0.98, 0.2, [236, 238, 240]);
    },
    steam(x, y, z, seed) {
      const steamVertex = (offsetX, offsetY, offsetZ, normal, u, v) =>
        steamBuilder.addVertex(x + offsetX, z + offsetZ, -(y + offsetY), 35, ...normal, (seed * 255) | 0, 0, 0, u, v);
      steamBuilder.quad(
        steamVertex(-0.55, -0.55, 0.03, [0, 1, 0], -1, -1),
        steamVertex(0.55, -0.55, 0.03, [0, 1, 0], 1, -1),
        steamVertex(0.55, 0.55, 0.03, [0, 1, 0], 1, 1),
        steamVertex(-0.55, 0.55, 0.03, [0, 1, 0], -1, 1),
      );
      for (const [axisX, axisY] of [
        [1, 0],
        [0, 1],
      ]) {
        steamBuilder.quad(
          steamVertex(-1.3 * axisX, -1.3 * axisY, 0.03, [axisY, 0, axisX], -1, 0),
          steamVertex(1.3 * axisX, 1.3 * axisY, 0.03, [axisY, 0, axisX], 1, 0),
          steamVertex(1.3 * axisX, 1.3 * axisY, 3.6, [axisY, 0, axisX], 1, 1),
          steamVertex(-1.3 * axisX, -1.3 * axisY, 3.6, [axisY, 0, axisX], -1, 1),
        );
      }
    },
  });
};
