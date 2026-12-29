import { addInscription } from '../../shared/geometry/lettering.js';
import { PI, extrudeOutline } from '../../shared/landmarks/fortress-details.js';

const ISLANDS_DEGREES_PER_RADIAN = 180 / PI;

const { PI: parkPI, cos: parkCos, sin: parkSin, hypot: parkHypot, atan2: parkAtan2 } = Math;

const mastWhite = [234, 236, 238];

const addWallBetween = (mesh, from, to) => {
  mesh.at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (parkAtan2(to[1] - from[1], to[0] - from[0]) * 180) / parkPI);
  return parkHypot(to[0] - from[0], to[1] - from[1]);
};

/** американские горки по точкам пути с мёртвой петлёй */
function addRollerCoaster(mesh, trackPoints, trackColor, supportColor, loop) {
  mesh.at(0, 0, 0);
  const pointCount = trackPoints.length / 3;
  const coordinateAt = (index, axis) => trackPoints[(((index % pointCount) + pointCount) % pointCount) * 3 + axis];
  const path = [];
  const catmullRom = (p0, p1, p2, p3, t) =>
    0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  for (let i = 0; i < pointCount; i++) {
    const steps = Math.max(
      1,
      Math.round(
        parkHypot(
          coordinateAt(i + 1, 0) - coordinateAt(i, 0),
          coordinateAt(i + 1, 1) - coordinateAt(i, 1),
          coordinateAt(i + 1, 2) - coordinateAt(i, 2),
        ) / 2.5,
      ),
    );
    if (loop && loop[0] == i) {
      const dx = coordinateAt(i + 1, 0) - coordinateAt(i, 0);
      const dy = coordinateAt(i + 1, 1) - coordinateAt(i, 1);
      const span = parkHypot(dx, dy);
      const loopRadius = loop[1];
      const loopBaseZ = coordinateAt(i, 2);
      for (let k = 0; k < 36; k++) {
        const angle = (k / 36) * parkPI * 2;
        const sideShift = (k / 36 - 0.5) * 2.4;
        path.push([
          coordinateAt(i, 0) + dx * (0.5 + (parkSin(angle) * loopRadius * 0.82) / span) - (dy / span) * sideShift,
          coordinateAt(i, 1) + dy * (0.5 + (parkSin(angle) * loopRadius * 0.82) / span) + (dx / span) * sideShift,
          loopBaseZ + loopRadius - parkCos(angle) * loopRadius,
          -parkSin(angle),
          parkCos(angle),
        ]);
      }
      continue;
    }
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      path.push([
        ...[0, 1, 2].map((axis) =>
          axis == 2
            ? coordinateAt(i, 2) + (coordinateAt(i + 1, 2) - coordinateAt(i, 2)) * t * t * (3 - 2 * t)
            : catmullRom(coordinateAt(i - 1, axis), coordinateAt(i, axis), coordinateAt(i + 1, axis), coordinateAt(i + 2, axis), t),
        ),
        0,
        1,
      ]);
    }
  }
  const pathLength = path.length;
  const frames = path.map(
    (point, i) => {
      const previous = path[(i + pathLength - 1) % pathLength];
      const next = path[(i + 1) % pathLength];
      const chord = [next[0] - previous[0], next[1] - previous[1], next[2] - previous[2]];
      const flatLength = parkHypot(chord[0], chord[1]) || 1;
      const chordLength = parkHypot(...chord) || 1;
      const isLooping = point[3] || point[4] != 1;
      const normalX = isLooping ? path.loopDirection[1] : -chord[1] / flatLength;
      const normalY = isLooping ? -path.loopDirection[0] : chord[0] / flatLength;
      return [normalX, normalY, chord.map((component) => component / chordLength)];
    },
    (path.loopDirection = loop
      ? [coordinateAt(loop[0] + 1, 0) - coordinateAt(loop[0], 0), coordinateAt(loop[0] + 1, 1) - coordinateAt(loop[0], 1)].map(
          (component, i, direction) => component / parkHypot(...direction),
        )
      : [1, 0]),
  );
  const railPoint = (index, lateral, lift) => {
    index %= pathLength;
    const point = path[index];
    const [normalX, normalY, tangent] = frames[index];
    const up = [normalY * tangent[2], -normalX * tangent[2], normalX * tangent[1] - normalY * tangent[0]];
    const upSign = up[2] * (point[4] || 1) < 0 && !point[3] ? -1 : 1;
    const sign =
      point[3] || point[4] != 1
        ? up[0] * -point[3] * 0 +
          (up[2] * point[4] + (up[0] * path.loopDirection[0] + up[1] * path.loopDirection[1]) * point[3] > 0 ? 1 : -1)
        : upSign;
    return [
      point[0] + normalX * lateral + up[0] * lift * sign,
      point[2] + up[2] * lift * sign,
      -(point[1] + normalY * lateral + up[1] * lift * sign),
    ];
  };
  for (let i = 0; i < pathLength; i++) {
    for (const [lateral, lift, railRadius, sides] of [
      [0, -0.5, 0.3, 4],
      [0.6, 0, 0.09, 3],
      [-0.6, 0, 0.09, 3],
    ]) {
      const from = railPoint(i, lateral, lift);
      const to = railPoint(i + 1, lateral, lift);
      mesh.bar(...from, ...to, railRadius, 17, trackColor);
    }
    if (!(i & 1)) {
      const leftRail = railPoint(i, -0.6, 0);
      const rightRail = railPoint(i, 0.6, 0);
      const spine = railPoint(i, 0, -0.5);
      mesh.bar(...leftRail, ...spine, 0.06, 17, trackColor).bar(...spine, ...rightRail, 0.06, 17, trackColor);
    }
  }
  for (let i = 0, supportCounter = 0; i < pathLength; i++) {
    const point = path[i];
    if (
      point[3] ||
      ++supportCounter % 5 ||
      point[2] < 3 ||
      path.some((other, j) => other[2] < point[2] - 2 && parkHypot(other[0] - point[0], other[1] - point[1]) < 1.8)
    ) {
      continue;
    }
    const [normalX, normalY] = frames[i];
    const topZ = point[2] - 0.7;
    if (topZ > 13) {
      for (const side of [1, -1]) {
        mesh.bar(
          point[0],
          topZ,
          -point[1],
          point[0] + normalX * side * topZ * 0.2,
          0,
          -point[1] - normalY * side * topZ * 0.2,
          0.3,
          17,
          supportColor,
        );
      }
    } else {
      mesh.bar(point[0], topZ, -point[1], point[0], 0, -point[1], 0.24, 17, supportColor);
    }
  }
  if (loop) {
    const loopTopIndex = path.findIndex((point) => point[3]) + 18;
    const loopTop = path[loopTopIndex];
    const [normalX, normalY] = frames[loopTopIndex];
    for (const offset of [-6, 6]) {
      for (const side of [1, -1]) {
        const legPoint = path[loopTopIndex + offset];
        mesh.bar(
          legPoint[0],
          legPoint[2],
          -legPoint[1],
          legPoint[0] + normalX * side * 9,
          0,
          -legPoint[1] - normalY * side * 9,
          0.32,
          17,
          supportColor,
        );
      }
    }
  }
}

/** Диво-остров, Сытный рынок, церковь, ворота и мелкие памятники */
export function addIslandLandmarks(mesh) {
  mesh.at(-3725, 3765);
  {
    const steelColor = [196, 202, 210];
    for (let i = 0; i < 26; i++) {
      for (let face = 0; face < 4; face++) {
        const angle = (face * parkPI) / 2 + parkPI / 4;
        const nextAngle = angle + parkPI / 2;
        const towerRadius = 1.7;
        const y = i * 3;
        mesh.bar(
          parkCos(angle) * towerRadius,
          y,
          parkSin(angle) * towerRadius,
          parkCos(nextAngle) * towerRadius,
          y + 3,
          parkSin(nextAngle) * towerRadius,
          0.07,
          17,
          steelColor,
        );
        if (!(i % 5)) {
          mesh.bar(
            parkCos(angle) * towerRadius,
            y,
            parkSin(angle) * towerRadius,
            parkCos(angle) * towerRadius,
            Math.min(78, y + 15),
            parkSin(angle) * towerRadius,
            0.16,
            17,
            steelColor,
          );
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const angle = (i * parkPI) / 6;
      mesh
        .bar(0, 42.5, 0, parkCos(angle) * 8, 43.4, parkSin(angle) * 8, 0.14, 17, [220, 180, 60])
        .bar(parkCos(angle) * 8, 43.4, parkSin(angle) * 8, parkCos(angle) * 9, 37, parkSin(angle) * 9, 0.03, 17, steelColor)
        .box(parkCos(angle) * 9, 36.4, parkSin(angle) * 9, 1, 0.8, 0.6, 17, [190, 44, 40]);
    }
    mesh
      .lathe(
        0,
        78,
        0,
        [
          [2.6, 0],
          [2.6, 0.5],
          [0.1, 3],
        ],
        17,
        [220, 180, 60],
        {
          segments: 12,
        },
      )
      .round(0, 0, 3);
  }
  addRollerCoaster(mesh, firstCoasterTrack, [34, 44, 74], [164, 176, 60]);
  addRollerCoaster(mesh, loopCoasterTrack, [62, 150, 206], mastWhite, [23, 13.5]);
  mesh.at(165.3, 1904.8, 0);
  {
    const brownColor = [122, 98, 80];
    const greyColor = [120, 120, 118];
    mesh
      .lathe(
        0,
        3.4,
        0,
        [
          [22.6, 0],
          [27.6, 1.5],
          [28.4, 2],
        ],
        43,
        greyColor,
        {
          segments: 60,
          uv: 'turn',
          uRepeats: 60,
          vRepeats: 3,
        },
      )
      .lathe(
        0,
        5.4,
        0,
        [
          [28.4, 0],
          [28.9, 0.5],
          [28.2, 1.3],
          [25.6, 2.1],
          [21.5, 2.8],
        ],
        43,
        brownColor,
        {
          segments: 60,
          uv: 'turn',
          uRepeats: 30,
          vRepeats: 2,
        },
      )
      .lathe(
        0,
        8.2,
        0,
        [
          [21.5, 0],
          [16.5, 0.9],
        ],
        18,
        [44, 50, 58],
        {
          segments: 60,
          uv: 'turn',
          uRepeats: 60,
          vRepeats: 1,
        },
      )
      .lathe(
        0,
        9.1,
        0,
        [
          [16.5, 0],
          [9, 0.9],
          [0.05, 1.3],
        ],
        43,
        greyColor,
        {
          segments: 48,
          uv: 'turn',
          uRepeats: 24,
          vRepeats: 5,
        },
      );
    for (let i = 0; i < 20; i++) {
      const angle = ((i + 0.5) * parkPI) / 10;
      mesh.bar(
        parkCos(angle) * 23.5,
        1.6,
        parkSin(angle) * 23.5,
        parkCos(angle) * 27.4,
        4.8,
        parkSin(angle) * 27.4,
        0.28,
        17,
        greyColor,
        0.42,
      );
    }
  }
  mesh.at(-2273.7, 4203.6, 247.3);
  {
    const pinkColor = [190, 166, 156];
    const whiteColor = [232, 230, 226];
    mesh
      .box(0, 0, 2, 22, 0.9, 4.6, 2, [150, 146, 140])
      .box(0, 0, 4.6, 20, 0.45, 1.2, 2, [150, 146, 140])
      .cols(-9.4, 3.4, 9.4, 3.4, 8, 0.9, 0.52, 9, 15, whiteColor)
      .box(0, 9.9, 1.8, 21.4, 1.4, 4, 15, whiteColor)
      .box(0, 11.3, 1.8, 22.2, 0.35, 4.8, 15, whiteColor)
      .addPediment(0, 11.65, 1.6, 21.8, 4.7, 4.2, 15, pinkColor);
    for (const side of [1, -1]) {
      mesh
        .bar(side * 11.3, 11.7, 3.9, 0, 16.6, 3.9, 0.28, 15, whiteColor)
        .tube(
          [
            [side * 0.5, 12.6, 3.9, 0.16],
            [side * 1.1, 13.4, 3.95, 0.18],
            [side * 0.7, 14.3, 3.95, 0.14],
            [side * 1, 15, 3.9, 0.1],
          ],
          15,
          whiteColor,
          {
            segments: 6,
          },
        )
        .tube(
          [
            [side * 1.2, 12.5, 3.9, 0.2],
            [side * 3, 13, 3.95, 0.24],
            [side * 5, 12.4, 3.9, 0.1],
          ],
          15,
          whiteColor,
          {
            segments: 6,
          },
        );
    }
    for (let i = -1; i < 2; i++) {
      mesh.bar(i * 0.25, 12.7, 3.95, i * 0.25, 14.6, 3.95, 0.05, 15, whiteColor).box(i * 3.9, 0.9, 0.1, 1.7, 3.2, 0.2, 15, [96, 84, 78]);
    }
    mesh.solid(0, 2, 22, 4.6);
  }
  {
    const colonnadeWhite = [236, 234, 226];
    const pedimentYellow = [232, 206, 140];
    addWallBetween(mesh, [-616.8, 4529], [-606.6, 4548.4]);
    mesh
      .box(0, 0, 1.7, 23, 1.6, 3.6, 2, [176, 170, 160])
      .cols(-9.6, 2.7, 9.6, 2.7, 8, 1.6, 0.58, 9.6, 15, colonnadeWhite)
      .box(0, 11.2, 1.4, 22.4, 1.6, 3.6, 15, colonnadeWhite)
      .box(0, 12.8, 1.4, 23, 0.4, 4.2, 15, colonnadeWhite);
    for (let i = 0; i < 24; i++) {
      mesh.box(-10.6 + i * 0.92, 13.2, 2.9, 0.3, 0.8, 0.3, 15, colonnadeWhite);
    }
    mesh.box(0, 14, 2.9, 22.4, 0.25, 0.45, 15, colonnadeWhite).solid(0, 1.7, 23, 3.6);
    addWallBetween(mesh, [-630.6, 4559.6], [-640, 4541.6]);
    mesh
      .box(0, 0, 1.8, 18, 1.2, 4.4, 2, [176, 170, 160])
      .cols(-7.4, 3, 7.4, 3, 6, 1.2, 0.58, 9.8, 15, colonnadeWhite)
      .box(0, 11, 1.5, 17, 1.5, 3.8, 15, colonnadeWhite)
      .addPediment(0, 12.5, 1.5, 17.4, 3.2, 4.2, 15, pedimentYellow)
      .solid(0, 1.8, 18, 4.4);
  }
  {
    const marketWall = [208, 198, 190];
    const marketRed = [204, 160, 150];
    const marketWidth = addWallBetween(mesh, [-320, 1956], [-364.2, 2045]);
    for (let i = 0; i <= 16; i++) {
      const x = (i / 16 - 0.5) * (marketWidth - 1.2);
      if (Math.abs(x) > 5) {
        mesh.box(x, 0, 0.1, 1.2, 8.3, 0.5, 15, marketRed);
      }
    }
    mesh.box(0, 8.3, 0.2, marketWidth + 0.6, 0.4, 0.9, 15, marketRed);
    mesh
      .box(0, 5.9, 0.5, 8.4, 6.8, 1.6, 15, marketWall)
      .arch(0, 0, 0.7, 8.4, 5.9, 2, 3.4, 5.2, 15, marketRed, {
        trimColor: marketRed,
      })
      .box(0, 12.7, 0.5, 9.2, 0.5, 2.6, 15, marketRed)
      .box(0, 8.8, 1.34, 2, 2.9, 0.1, 18, [52, 62, 74])
      .box(0, 0, 0.12, 3.4, 5, 0.1, 18, [40, 40, 42])
      .box(0, 0, 1.9, 3.4, 0.35, 0.8, 2, [150, 146, 140]);
    for (const side of [1, -1]) {
      mesh.box(side * 3.4, 5.9, 0.6, 1.5, 6.8, 1.7, 15, marketRed);
    }
    const clockArch = [];
    for (let i = 0; i <= 10; i++) {
      clockArch.push([parkCos((i * parkPI) / 10) * 1.6, 3.7 + parkSin((i * parkPI) / 10) * 1.45]);
    }
    extrudeOutline(mesh, clockArch, 1.1, 1.3, [226, 206, 70]);
    addInscription(mesh, 'СЫТНЫЙ', [0, 4.25, 1.33], [1, 0, 0], [0, 0, 1], 0.38, 17, [70, 60, 40]);
    addInscription(mesh, 'РЫНОК', [0, 3.8, 1.33], [1, 0, 0], [0, 0, 1], 0.38, 17, [70, 60, 40]);
  }
  mesh.at(-855, 4663, -26.6);
  {
    const churchRed = [176, 84, 66];
    const churchWhite = [234, 230, 222];
    const churchRoof = [92, 122, 108];
    const spireSilver = [206, 210, 214];
    const addChurchBlock = (x, z, width, depth, height) =>
      mesh
        .box(x, 0, z, width + 0.3, 1, depth + 0.3, 2, [104, 106, 108])
        .box(x, 1, z, width, height - 1, depth, 22, churchRed)
        .box(x, height, z, width + 0.7, 0.45, depth + 0.7, 15, churchWhite)
        .solid(x, z, width, depth);
    addChurchBlock(2.15, -0.3, 6.7, 18.4, 6);
    addChurchBlock(0.7, -0.7, 15.4, 9.2, 6);
    mesh
      .beam(2.15, 6.45, -0.3, 2.15, 8.6, -0.3, 3.6, 9.4, 0.6, 5, 3, churchRoof)
      .beam(0.7, 6.45, -0.7, 0.7, 8.6, -0.7, 7.9, 4.9, 4, 0.6, 3, churchRoof);
    addChurchBlock(-8.8, -1.5, 3.4, 3.4, 11.6);
    mesh.beam(-8.8, 12, -1.5, -8.8, 18.6, -1.5, 1.75, 1.75, 0.06, 0.06, 17, spireSilver).cross(-8.8, 18.5, -1.5, 0.8);
    for (const side of [1, -1]) {
      mesh
        .box(-8.8, 8, -1.5 + side * 1.72, 1.3, 2.6, 0.08, 18, [40, 40, 44])
        .box(-8.8 + side * 1.72, 8, -1.5, 0.08, 2.6, 1.3, 18, [40, 40, 44]);
    }
    mesh
      .lathe(
        2.15,
        8,
        -0.5,
        [
          [2.1, 0],
          [2.1, 3.2],
          [2.5, 3.3],
          [2.5, 3.6],
        ],
        22,
        churchRed,
        {
          segments: 8,
          flat: 1,
        },
      )
      .lathe(
        2.15,
        11.6,
        -0.5,
        [
          [2.5, 0],
          [0.06, 7.4],
        ],
        17,
        spireSilver,
        {
          segments: 8,
          flat: 1,
        },
      )
      .cross(2.15, 18.9, -0.5, 0.9);
    for (let i = 0; i < 8; i++) {
      const angle = ((i + 0.5) * parkPI) / 4;
      mesh.lathe(
        2.15,
        8.7,
        -0.5,
        [
          [2.02, 0],
          [2.02, 2],
        ],
        18,
        [44, 48, 56],
        {
          segments: 1,
          startAngle: angle - 0.17,
          arc: 0.34,
        },
      );
    }
    const addLancetWindow = (x, z, normalX, normalZ) => {
      for (const [halfWidth, height, offset, material, color] of [
        [0.75, 3.2, 0.06, 15, churchWhite],
        [0.5, 3, 0.1, 18, [44, 48, 56]],
      ]) {
        const windowVertex = (u, y) =>
          mesh.addVertex(
            x + normalZ * u + normalX * offset,
            y,
            z - normalX * u + normalZ * offset,
            normalX,
            0,
            normalZ,
            material,
            color,
            u,
            y,
          );
        const rise = 0.12 * (material == 18);
        const bottomLeft = windowVertex(-halfWidth, 1.7 + rise);
        const bottomRight = windowVertex(halfWidth, 1.7 + rise);
        const topRight = windowVertex(halfWidth, 1.7 + height * 0.66);
        const apex = windowVertex(0, 1.7 + height);
        const topLeft = windowVertex(-halfWidth, 1.7 + height * 0.66);
        mesh.indices.push(bottomLeft, bottomRight, topRight, bottomLeft, topRight, apex, bottomLeft, apex, topLeft);
      }
    };
    for (const side of [1, -1]) {
      for (const x of [0.2, 4.1]) {
        addLancetWindow(x, -0.3 + side * 9.2, 0, side);
      }
      for (const x of [-4.8, -2.7, 7]) {
        addLancetWindow(x, -0.7 + side * 4.6, 0, side);
      }
      for (const z of [-3.2, -0.7, 1.8]) {
        if (side > 0) {
          addLancetWindow(8.4, z, 1, 0);
        }
      }
      for (const x of [-7.2, 6.6]) {
        addLancetWindow(2.15 + side * 3.35, x, side, 0);
      }
    }
    addLancetWindow(-10.5, -1.5, -1, 0);
  }
  for (const [mastX, mastY] of [
    [336.5, 4423],
    [306, 4392.5],
    [334.5, 4369],
    [365.5, 4399.5],
  ]) {
    mesh.at(mastX, mastY, 45.8);
    mesh
      .lathe(
        0,
        -4,
        0,
        [
          [3.4, 0],
          [3.1, 11.4],
          [3.4, 11.5],
          [3.4, 12],
        ],
        2,
        [184, 150, 134],
        {
          segments: 16,
        },
      )
      .lathe(
        0,
        -4,
        0,
        [
          [0.05, 12],
          [3.4, 12],
        ].reverse(),
        2,
        [184, 150, 134],
        {
          segments: 16,
        },
      )
      .lathe(
        0,
        8,
        0,
        [
          [0.5, 0],
          [0.5, 1],
          [0.3, 1.2],
          [0.22, 13.6],
          [0.03, 15],
        ],
        17,
        mastWhite,
        {
          segments: 8,
        },
      );
    for (const crossY of [17.4, 20]) {
      mesh
        .box(0, crossY, 0, crossY < 19 ? 3.6 : 2.4, 0.22, 0.22, 17, mastWhite)
        .box(0, crossY, 0, 0.22, 0.22, crossY < 19 ? 3.6 : 2.4, 17, mastWhite);
    }
  }
  {
    const gateStone = [158, 153, 144];
    const gateShade = [112, 108, 102];
    const gateGlass = [40, 44, 50];
    const middlePier = [-827.6, 2233.4];
    const addOwl = (x, y, z) =>
      mesh
        .box(x, y - 0.5, z - 0.1, 1, 0.5, 1, 37, gateShade)
        .lathe(
          x,
          y,
          z,
          [
            [0.3, 0],
            [0.4, 0.4],
            [0.4, 1],
            [0.27, 1.35],
            [0.31, 1.6],
            [0.2, 1.86],
            [0.03, 1.9],
          ],
          2,
          gateShade,
          {
            segments: 9,
          },
        )
        .beam(x - 0.17, y + 1.75, z, x - 0.24, y + 2.05, z, 0.14, 0.14, 0.03, 0.03, 2, gateShade)
        .beam(x + 0.17, y + 1.75, z, x + 0.24, y + 2.05, z, 0.14, 0.14, 0.03, 0.03, 2, gateShade);
    for (const [from, to, mirror] of [
      [[-879.8, 2275.2], middlePier, 1],
      [middlePier, [-807.4, 2259], -1],
    ]) {
      const spanLength = addWallBetween(mesh, from, to);
      const towerX = mirror * (spanLength / 2 - 5);
      mesh
        .box(towerX, 28.3, -1.4, 9.6, 1.6, 3.4, 15, gateStone)
        .addPediment(towerX, 29.9, -1.4, 9.6, 6.4, 3.4, 15, gateStone)
        .bar(towerX - 5, 29.8, 0.35, towerX, 36.5, 0.35, 0.24, 15, gateShade)
        .bar(towerX + 5, 29.8, 0.35, towerX, 36.5, 0.35, 0.24, 15, gateShade);
      for (let i = -1; i < 2; i++) {
        mesh.box(towerX + i * 1.3, 30.2, 0.32, 0.8, 2.2, 0.06, 18, gateGlass);
      }
      for (let i = 0; i < (mirror > 0 ? 4 : 2); i++) {
        mesh
          .box(towerX - mirror * (12 + i * 9), 28.3, -1.6, 3.4, 2.6, 3, 15, gateStone)
          .addPediment(towerX - mirror * (12 + i * 9), 30.9, -1.6, 4, 2.2, 3.4, 17, [176, 184, 190])
          .box(towerX - mirror * (12 + i * 9), 28.9, -0.08, 2, 1.5, 0.06, 18, gateGlass);
      }
      if (mirror < 0) {
        mesh
          .arch(4, 0, 0.35, 7.4, 5.8, 1, 3.2, 4.6, 37, gateStone, {
            trimColor: gateShade,
          })
          .box(4, 0, 0.1, 3.2, 4.6, 0.1, 15, [92, 62, 40])
          .addPediment(4, 5.8, 0.35, 6.4, 2.8, 1, 37, gateStone)
          .box(4, 0, 1, 4.2, 0.3, 1.4, 2, gateShade);
        addOwl(4 - 2.6, 3.2, 1.2);
        addOwl(4 + 2.6, 3.2, 1.2);
      }
    }
    mesh.at(...middlePier, 0);
    mesh.lathe(
      0,
      15.4,
      0,
      [
        [0.4, -1.6],
        [2.5, -0.1],
        [2.6, 0.2],
        [0.1, 0.2],
      ],
      15,
      gateStone,
      {
        segments: 14,
      },
    );
    for (let i = 0; i < 14; i++) {
      const angle = (i * parkPI) / 7;
      const nextAngle = angle + parkPI / 7;
      mesh
        .bar(
          parkCos(angle) * 2.45,
          16.7,
          parkSin(angle) * 2.45,
          parkCos(nextAngle) * 2.45,
          16.7,
          parkSin(nextAngle) * 2.45,
          0.05,
          17,
          gateGlass,
        )
        .bar(parkCos(angle) * 2.45, 15.5, parkSin(angle) * 2.45, parkCos(angle) * 2.45, 16.7, parkSin(angle) * 2.45, 0.04, 17, gateGlass);
    }
    mesh.at(-1293.4, 1617.5);
    const domeGreen = [36, 88, 54];
    mesh.lathe(
      0,
      26.6,
      0,
      [
        [4.7, -1],
        [4.7, 3],
        [5.5, 3.2],
        [5.5, 3.8],
        [4.9, 3.9],
        [4.5, 5.6],
        [3.5, 7.2],
        [2, 8.2],
        [1.4, 8.4],
        [1.4, 8.8],
        [0.05, 8.9],
      ],
      17,
      domeGreen,
      {
        segments: 20,
      },
    );
    for (let i = 0; i < 8; i++) {
      const angle = (i * parkPI) / 4;
      mesh.bar(parkCos(angle) * 1.3, 35.4, parkSin(angle) * 1.3, parkCos(angle) * 1.6, 36.9, parkSin(angle) * 1.6, 0.05, 17, gateGlass);
    }
  }
  {
    const ochreColor = [228, 176, 70];
    const whiteTrim = [238, 236, 228];
    const facadeWidth = addWallBetween(mesh, [579, 3583.2], [609.8, 3596]);
    mesh.box(0, 0, 0.12, facadeWidth, 13, 0.3, 15, ochreColor).box(0, 12.7, 0.3, facadeWidth + 0.8, 0.5, 1.2, 15, ochreColor);
    for (let i = 0; i <= 10; i++) {
      const x = (i / 10 - 0.5) * (facadeWidth - 1.4);
      mesh.box(x, 0, 0.45, 1, 12.7, 0.5, 15, ochreColor);
      if (i < 10) {
        for (const [windowY, windowHeight] of [
          [0.8, 1.2],
          [3, 3.5],
          [7.4, 4.2],
        ]) {
          const bayX = x + (facadeWidth - 1.4) / 20;
          mesh.box(bayX, windowY, 0.29, 2, windowHeight, 0.06, 15, whiteTrim);
          for (const offsetX of [-0.47, 0.47]) {
            for (let pane = 0; pane < (windowHeight > 2 ? 2 : 1); pane++) {
              mesh.box(
                bayX + offsetX,
                windowY + 0.1 + (pane * windowHeight) / 2,
                0.34,
                0.82,
                windowHeight / (windowHeight > 2 ? 2 : 1) - 0.2,
                0.04,
                18,
                [46, 54, 62],
              );
            }
          }
        }
      }
    }
  }
  mesh.at(-832.5, 5171.5, 45);
  {
    const pavilionStone = [178, 175, 168];
    mesh.lathe(
      0,
      3.4,
      0,
      [
        [15.6, 0],
        [16.4, 0.2],
        [16.4, 2.7],
        [15.9, 2.8],
        [0.05, 2.9],
      ],
      15,
      pavilionStone,
      {
        segments: 6,
        flat: 1,
        startAngle: parkPI / 6,
      },
    );
    for (let i = 0; i < 9; i++) {
      mesh.box(-4.8 + i * 1.2, 3.4, 15.9, 0.14, 3.6, 0.2, 17, [150, 130, 90]);
    }
    mesh.box(0, 3.4, 13.6, 9.8, 3.5, 4.4, 18, [96, 104, 100]).box(0, 6.9, 13.5, 10.4, 0.4, 5, 15, pavilionStone);
  }
}

const firstCoasterTrack = [
  -3677, 3788, 4, -3640, 3780, 17, -3598, 3771, 33, -3575, 3771, 31, -3563, 3778, 24, -3559, 3786, 16, -3559, 3809, 3, -3564, 3816, 6,
  -3576, 3827, 13, -3590, 3829.4, 18, -3610, 3829.8, 5, -3628, 3830, 12, -3655, 3813, 3.5, -3668, 3807, 10, -3683, 3799, 4, -3693, 3792, 8,
  -3702, 3779, 13, -3705, 3762, 4, -3707, 3748, 9, -3711, 3737, 13, -3721, 3728, 10, -3733, 3723, 7, -3740, 3719, 9, -3745, 3714, 11, -3747,
  3705, 12, -3746, 3697, 10, -3741, 3692, 7, -3727, 3689, 4, -3714, 3688, 3, -3709, 3691, 3, -3703, 3732, 8, -3696, 3774, 3, -3692, 3783, 3,
  -3684, 3787, 3,
];

const loopCoasterTrack = [
  -3896, 3809, 3, -3894, 3804, 4, -3897, 3799, 6, -3914, 3790, 9, -3911, 3785.5, 10, -3901, 3789, 8, -3890, 3787, 5, -3880, 3779, 8, -3872,
  3768, 12, -3871, 3760, 10, -3874, 3752, 5, -3883, 3741, 4, -3894, 3732, 11, -3904, 3723, 16, -3909, 3720.4, 12, -3913, 3719.2, 7, -3917,
  3718.4, 4, -3951, 3718, 3.2, -3955, 3713, 7, -3959, 3701, 17, -3963, 3696, 22, -3968, 3693, 27, -3980, 3690, 35, -3990, 3690.4, 38, -3998,
  3695, 37, -4002, 3705, 32, -4004, 3715, 22, -4009, 3728, 12, -4006, 3740, 5, -3998, 3752, 2.6, -3993, 3758, 2, -3930, 3810, 1.6, -3932,
  3817, 1.6, -3917, 3829, 1.6, -3904, 3837, 2, -3897, 3838, 3, -3888, 3833, 4, -3882, 3825, 5, -3885, 3818, 4, -3891, 3812.6, 3,
];
