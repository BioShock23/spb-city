import { addStrokeText } from './kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { Vec2, Vec3 } from '../../../shared/math/vec3.ts';

const pavilionGlass = [40, 52, 64];

const pavilionFrame = [50, 54, 60];

const pavilionSteel = [196, 200, 204];

const metroBlue = [60, 120, 255];

const metroLight = [236, 240, 250];

export const constructionBounds = [-8475, 5206, -8300, 5338];

const addMetroEmblem = (mesh: MeshBuilder, x: number, y: number, z: number, size: number, material = 19, color = metroLight) => {
  const stroke = size * 0.075;
  for (const side of [-1, 1]) {
    let previous = null;
    for (let i = 0; i <= 7; i++) {
      const angle = ((-62 + i * 18.6) * Math.PI) / 180;
      const point = [x + side * Math.cos(angle) * size * 0.62, y + Math.sin(angle) * size * 0.62];
      if (previous) {
        mesh.bar(previous[0], previous[1], z, point[0], point[1], z, stroke * 1.25, material, color);
      }
      previous = point;
    }
    mesh.bar(x + side * size * 0.3, y + size * 0.54, z, x, y - size * 0.42, z, stroke * 1.1, material, color);
  }
};

/** павильоны Горного и Путиловской, стеклянная башня и стройка */
export function addNewMetroSites(mesh: MeshBuilder) {
  for (const [x, y, dirX, dirY, hasEmblem] of [
    [-3061.9, -757.5, -0.51, 0.86, 1],
    [-3026, -709.2, -0.87, -0.5, 0],
  ]) {
    const heading = (Math.atan2(dirX, -dirY) * 180) / Math.PI;
    const rustColor = [202, 112, 48];
    const roofHeightAt = (z: number) => 3.5 + (z + 8.4) * 0.215;
    mesh.at(x, y, heading);
    mesh.box(0, 0, 0, 8.6, 0.32, 16.6, 2, [150, 146, 140]);
    const roofPoint = (x: number, z: number, lift: number): Vec3 => [x, roofHeightAt(z) + lift, z];
    const roofCorners: Vec2[] = [
      [-5.1, -8.6],
      [5.1, -8.6],
      [5.1, 9.6],
      [-5.1, 9.6],
    ];
    mesh
      .face(
        roofCorners.map(([x, z]) => roofPoint(x, z, 0.5)),
        [0, 1, 0],
        15,
        rustColor,
      )
      .face(
        roofCorners.map(([x, z]) => roofPoint(x, z, 0)),
        [0, -1, 0],
        15,
        [150, 92, 48],
      );
    for (let i = 0; i < 4; i++) {
      const corner = roofCorners[i];
      const nextCorner = roofCorners[(i + 1) % 4];
      mesh.face(
        [roofPoint(...corner, 0), roofPoint(...nextCorner, 0), roofPoint(...nextCorner, 0.5), roofPoint(...corner, 0.5)],
        [
          [0, 0, -1],
          [1, 0, 0],
          [0, 0, 1],
          [-1, 0, 0],
        ][i],
        15,
        rustColor,
      );
    }
    for (const side of [-1, 1]) {
      mesh
        .face(
          [
            [side * 3.7, 0.9, -7.6],
            [side * 3.7, 0.9, 7.2],
            [side * 3.7, roofHeightAt(7.2), 7.2],
            [side * 3.7, roofHeightAt(-7.6), -7.6],
          ],
          [side, 0, 0],
          18,
          pavilionGlass,
        )
        .box(side * 3.7, 0.3, -0.2, 0.3, 0.7, 15, 2, [128, 124, 120]);
      for (let i = 0; i <= 7; i++) {
        const z = -7.6 + i * 2.11;
        mesh.box(side * 3.74, 0.9, z, 0.1, roofHeightAt(z) - 0.9, 0.09, 23, pavilionFrame);
      }
      for (const railY of [2.4, 3.6]) {
        mesh.box(side * 3.75, railY, railY < 3 ? 0 : 1.2, 0.07, 0.07, railY < 3 ? 14.8 : 12.2, 23, pavilionFrame);
      }
      for (let i = 0; i < 3; i++) {
        const z = -5.4 + i * 4.7;
        mesh
          .bar(side * 4.5, 0.3, z, side * 3.95, roofHeightAt(z - 1.6), z - 1.6, 0.13, 23, pavilionSteel)
          .bar(side * 4.5, 0.3, z, side * 3.95, roofHeightAt(z + 1.6), z + 1.6, 0.13, 23, pavilionSteel);
      }
      mesh.beam(side * 3.55, 0.3, 7.9, side * 4.1, roofHeightAt(8.5), 8.6, 0.45, 0.3, 0.75, 0.35, 23, [146, 150, 154]);
    }
    mesh.box(0, 0.32, 7.3, 6.5, 2.5, 0.12, 18, pavilionGlass).box(0, 2.8, 7.45, 6.6, 0.22, 0.5, 23, pavilionSteel);
    for (let i = 0; i <= 5; i++) {
      mesh.box(-3.2 + i * 1.28, 0.32, 7.42, 0.1, 2.5, 0.1, 23, pavilionFrame);
    }
    mesh.box(0, 1.35, 7.4, 6.3, 0.1, 0.05, 15, [226, 186, 40]);
    mesh.box(0, 3, 7.3, 6.9, 1.75, 0.16, 15, [150, 78, 36]);
    for (let i = 0; i < 9; i++) {
      mesh.box(0, 3.05 + i * 0.19, 7.42, 6.9, 0.08, 0.12, 15, rustColor);
    }
    mesh.box(0, 4.75, 7.25, 6.9, roofHeightAt(7.3) - 4.75, 0.1, 18, pavilionGlass);
    if (hasEmblem) {
      addMetroEmblem(mesh, 0, 3.9, 7.75, 1.5);
    } else {
      addStrokeText(mesh, 'ГОРНЫЙ ИНСТИТУТ', 0, 5.15, 7.5, 0.58, 0.445, 0.036, 19, [255, 176, 84]);
    }
    mesh.box(0, 0.3, -7.7, 7.4, roofHeightAt(-7.7) - 0.3, 0.2, 15, [150, 154, 156]).box(0, 0.3, 9.2, 8, 0.02, 2, 15, [60, 62, 66]);
  }
  {
    const towerCorners = [
      [-4801, -8898.2],
      [-4787.6, -8925],
      [-4755.8, -8927.6],
      [-4740, -8902.2],
      [-4753.6, -8874.2],
      [-4784.4, -8872],
    ];
    const cornerCount = 6;
    const towerX = -4770.4;
    const towerY = -8899.9;
    const wallHeights = [21.5, 21.5, 24.6, 21.5, 21.5, 21.5];
    const addTowerCap = (scale: number, capY: number, material: number, color: number[]) => {
      mesh.at(towerX, towerY, 0);
      const capRing = towerCorners.map(([px, py]) => [(px - towerX) * scale, -(py - towerY) * scale]);
      for (let i = 0; i < cornerCount; i += 2) {
        const first = capRing[i];
        const second = capRing[(i + 1) % cornerCount];
        const third = capRing[(i + 2) % cornerCount];
        mesh.face(
          [
            [0, capY, 0],
            [first[0], capY, first[1]],
            [second[0], capY, second[1]],
            [third[0], capY, third[1]],
          ],
          [0, 1, 0],
          material,
          color,
        );
      }
    };
    addTowerCap(1.1, 0.5, 2, [142, 138, 134]);
    addTowerCap(1, 21.4, 15, [120, 122, 126]);
    for (let wall = 0; wall < cornerCount; wall++) {
      const from = towerCorners[wall];
      const to = towerCorners[(wall + 1) % cornerCount];
      const wallLength = vectorLength(to[0] - from[0], to[1] - from[1]);
      const normalX = ((to[1] - from[1]) / wallLength) * -1;
      const normalY = (to[0] - from[0]) / wallLength;
      const midX = (from[0] + to[0]) / 2 - towerX;
      const midY = (from[1] + to[1]) / 2 - towerY;
      const outward = normalX * midX + normalY * midY > 0 ? 1 : -1;
      const heading = (Math.atan2(normalX * outward, -normalY * outward) * 180) / Math.PI;
      const wallHeight = wallHeights[wall];
      const isEntrance = wall == 1 || wall == 2;
      mesh.at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, heading);
      mesh.box(0, 0, 2.3, wallLength * 1.09, 0.5, 4.6, 2, [142, 138, 134]).box(0, 0, 5, wallLength * 1.12, 0.25, 1.2, 2, [150, 146, 142]);
      mesh.box(0, 0.5, -1.9, wallLength - 3, 3.6, 0.12, 18, pavilionGlass).box(0, 4.1, -0.6, wallLength, 0.5, 3.2, 15, pavilionFrame);
      for (let i = 0; i <= Math.round(wallLength / 5.2); i++) {
        mesh.box((i / Math.round(wallLength / 5.2) - 0.5) * (wallLength - 1.6), 0.5, -0.3, 1, 3.6, 1, 2, [118, 114, 112]);
      }
      mesh.face(
        [
          [-wallLength / 2, 4.6, 0],
          [wallLength / 2, 4.6, 0],
          [wallLength / 2, wallHeight, 0],
          [-wallLength / 2, wallHeight, 0],
        ],
        [0, 0, 1],
        18,
        pavilionGlass,
      );
      const mullions = Math.round(wallLength / 2.6);
      for (let i = 0; i <= mullions; i++) {
        mesh.box((i / mullions - 0.5) * wallLength, 4.6, 0.32, 0.07, wallHeight - 4.6, 0.07, 15, pavilionSteel);
      }
      for (let floor = 0; floor <= 5; floor++) {
        mesh.box(0, 4.6 + floor * 3.35, 0.32, wallLength, 0.09, 0.09, 15, pavilionSteel);
      }
      mesh.box(0, 17.9, 0.42, wallLength, 0.3, 0.16, 19, metroBlue);
      if (isEntrance) {
        mesh.box(0, 4.35, 1, wallLength * 0.8, 0.22, 0.16, 19, metroBlue);
      }
      if (wall == 2) {
        for (let i = 0; i < 24; i++) {
          mesh.box(0, 5.2 + i * 0.8, 0.5, wallLength, 0.12, 0.24, 15, pavilionSteel);
        }
      }
      if (wall == 1) {
        const shaftX = wallLength / 2 - 6.2;
        mesh.box(shaftX, 4.6, 0.35, 12.4, 20, 1.1, 18, pavilionGlass);
        for (let i = 0; i < 25; i++) {
          mesh.box(shaftX, 5 + i * 0.8, 0.95, 12.5, 0.12, 0.24, 15, pavilionSteel);
        }
        mesh.box(shaftX, 24.4, -5, 12.6, 0.3, 11.8, 15, pavilionSteel);
        addMetroEmblem(mesh, shaftX + 2.2, 21.6, 1.3, 3.6);
      }
      if (wall == 2) {
        mesh
          .box(0, 24.5, -5, wallLength, 0.3, 10.6, 15, pavilionSteel)
          .box(0, 21.4, -10.2, wallLength, 3.2, 0.2, 15, pavilionFrame)
          .box(wallLength / 2 - 3, 4.6, 0.8, 5.6, 21.6, 2.4, 15, pavilionFrame);
        for (let i = 0; i < 27; i++) {
          mesh.box(wallLength / 2 - 3, 4.9 + i * 0.8, 2.05, 5.8, 0.12, 0.24, 15, pavilionSteel);
        }
      }
      if (isEntrance) {
        mesh.box(0, 4.2, 1.9, 9, 0.28, 3.6, 15, pavilionFrame);
        for (let i = 0; i < 6; i++) {
          mesh.box((i - 2.5) * 1.4, 0.5, -1.75, 0.12, 2.7, 0.12, 15, pavilionSteel);
        }
        mesh.box(0, 3.3, -1.7, 9, 0.4, 0.1, 19, metroLight);
      }
    }
    for (let i = 0; i < 9; i++) {
      mesh.at(-4758 + i * 3.1, -8936 + i * 3.6, 0).ball(0, 0.1, 0, 0.32, 0.3, 0.32, 2, [190, 186, 180], 8);
    }
  }
  {
    const limestone = [214, 184, 142];
    const columnColor = [190, 160, 120];
    const frontStart = [-2842.8, -6659.2];
    const frontEnd = [-2797, -6682.4];
    const frontLength = 51.3;
    const heading = (Math.atan2(0.452, -0.892) * 180) / Math.PI;
    mesh.at((frontStart[0] + frontEnd[0]) / 2, (frontStart[1] + frontEnd[1]) / 2, heading);
    const pavilionHeight = 9.4;
    const leftX = -frontLength / 2;
    const rightX = frontLength / 2;
    const porchLeft = -14.5;
    const porchRight = 19.5;
    const porchWidth = porchRight - porchLeft;
    const porchCenter = (porchLeft + porchRight) / 2;
    mesh
      .box((leftX + porchLeft) / 2, 0.9, -6.6, porchLeft - leftX, pavilionHeight - 0.9, 13.2, 15, limestone)
      .box((porchRight + rightX) / 2, 0.9, -6.6, rightX - porchRight, pavilionHeight - 0.9, 13.2, 15, limestone)
      .box(porchCenter, 6.4, -6.6, porchWidth, pavilionHeight - 6.4, 13.2, 15, limestone)
      .box(porchCenter, 0.9, -8.7, porchWidth, 5.5, 9, 15, limestone)
      .box(0, 0, -6.6, frontLength + 0.5, 0.95, 13.6, 2, [150, 150, 150]);
    mesh.box(0, pavilionHeight, -6.6, frontLength - 0.4, 0.12, 12.8, 15, [92, 94, 96]);
    for (let i = 0; i < 7; i++) {
      mesh.box(porchCenter - porchWidth / 2 + 0.6 + (i * (porchWidth - 1.2)) / 6, 0.9, -0.65, 1.2, 5.5, 1.2, 15, columnColor);
    }
    mesh.box(porchCenter, 1, -4.1, porchWidth, 4.4, 0.1, 18, pavilionGlass);
    for (let i = 0; i <= 17; i++) {
      mesh.box(porchLeft + i * 2, 1, -4, 0.09, 4.4, 0.12, 15, pavilionFrame);
    }
    for (const [panelX, mirror] of [
      [porchCenter - porchWidth * 0.28, 1],
      [porchCenter + porchWidth * 0.2, -1],
    ]) {
      mesh.box(panelX, 1.2, -3.95, 5, 4.9, 0.12, 15, [70, 92, 128]);
      for (const [patchX, patchY, patchWidth, patchHeight, patchColor] of [
        [-1.4, 0.2, 1.4, 2, [214, 72, 38]],
        [0.6, 2.4, 1.7, 1.7, [206, 60, 34]],
        [1.7, 0.4, 0.8, 3, [30, 40, 66]],
        [-1.7, 3.2, 1, 1.3, [164, 178, 190]],
        [0.2, 0.5, 0.9, 1.2, [226, 120, 60]],
      ] satisfies [patchX: number, patchY: number, patchWidth: number, patchHeight: number, patchColor: number[]][]) {
        mesh.box(panelX + patchX * mirror, 1.2 + patchY, -3.86, patchWidth, patchHeight, 0.06, 15, patchColor);
      }
    }
    for (let step = 0; step < 5; step++) {
      mesh.box(porchCenter, 0, 0.35 + step * 0.36, porchWidth - 1, 0.9 - step * 0.18, 0.36, 2, [156, 152, 148]);
    }
    for (const railX of [porchLeft + 6, porchCenter, porchRight - 6]) {
      mesh.bar(railX, 1.8, 0, railX, 0.95, 2.1, 0.04, 23, pavilionSteel);
    }
    for (let i = 0; i < 9; i++) {
      mesh.box(porchLeft + 2 + i * 3.8, 6.33, -2, 0.16, 0.08, 3.4, 19, [255, 236, 200]);
    }
    addStrokeText(mesh, 'МЕТРОПОЛИТЕН', porchCenter - 6, 8.15, 0.04, 0.75, 0.85, 0.05, 15, [120, 96, 66]);
    addStrokeText(mesh, 'СТАНЦИЯ ПУТИЛОВСКАЯ', porchCenter + 1, 7, 0.04, 0.75, 0.85, 0.05, 15, [120, 96, 66]);
    mesh.bar(porchLeft - 1, pavilionHeight, -0.8, porchLeft - 1, pavilionHeight + 0.6, -0.8, 0.05, 23, pavilionFrame);
    addMetroEmblem(mesh, porchLeft - 1, pavilionHeight + 1.3, -0.8, 1.5, 19, [90, 140, 255]);
  }
  {
    const [minX, minY, maxX, maxY] = constructionBounds;
    const fenceColor = [186, 190, 192];
    const excavatorYellow = [226, 170, 30];
    const craneGreen = [70, 170, 70];
    const pitEdgeColor = [168, 164, 156];
    for (const [fenceX, fenceY, fenceLength, fenceHeading] of [
      [(minX + maxX) / 2, minY, maxX - minX, 0],
      [(minX + maxX) / 2, maxY, maxX - minX, 0],
      [minX, (minY + maxY) / 2, maxY - minY, 90],
      [maxX, (minY + maxY) / 2, maxY - minY, 90],
    ]) {
      mesh.at(fenceX, fenceY, fenceHeading);
      const gateWidth = fenceY == maxY ? 9 : 0;
      for (const side of gateWidth ? [-1, 1] : [0]) {
        const sectionLength = gateWidth ? (fenceLength - gateWidth) / 2 : fenceLength;
        const sectionCenter = (side * (sectionLength + gateWidth)) / 2;
        mesh.box(sectionCenter, 0.05, 0, sectionLength, 2.9, 0.06, 15, fenceColor).solid(sectionCenter, 0, sectionLength, 0.4);
        const panels = Math.round(sectionLength / 6);
        for (let i = 0; i <= panels; i++) {
          mesh.box(sectionCenter + (i / panels - 0.5) * sectionLength, 0, 0, 0.14, 3.1, 0.2, 15, [128, 132, 136]);
        }
      }
    }
    mesh.at(-8392, 5268, 0);
    const pitSegments = 44;
    const pitRadius = 43;
    for (let i = 0; i < pitSegments; i++) {
      const angle = ((i + 0.5) / pitSegments) * Math.PI * 2;
      for (const radius of [pitRadius, pitRadius + 1.6]) {
        const spot = mesh.w(Math.cos(angle) * radius, Math.sin(angle) * radius);
        const origin = [mesh.originX, mesh.originY];
        mesh
          .at(spot[0], -spot[1], 90 - (angle * 180) / Math.PI)
          .box(0, -0.1, 0, (2 * Math.PI * radius) / pitSegments + 0.1, 0.75, 0.35, 2, pitEdgeColor)
          .at(origin[0], origin[1], 0);
      }
    }
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 4; j++) {
        for (let k = 0; k < 4; k++) {
          mesh.bar(
            -8 + i * 2.6 + (k % 2) * 0.8,
            0,
            -6 + j * 2.6 + (k > 1 ? 0.8 : 0),
            -8 + i * 2.6 + (k % 2) * 0.8,
            2.2 + ((i * 7 + j) % 3) * 0.5,
            -6 + j * 2.6 + (k > 1 ? 0.8 : 0),
            0.045,
            15,
            [120, 72, 46],
          );
        }
      }
    }
    for (const [x, z, radius, height, color] of [
      [-58, 38, 8, 4, [150, 122, 86]],
      [-66, 20, 6, 3, [92, 90, 88]],
      [62, 46, 9, 4.4, [158, 128, 88]],
      [24, 14, 5, 1.8, [108, 94, 76]],
      [-22, 22, 6, 1.6, [112, 98, 80]],
      [72, 20, 5, 2.4, [128, 126, 122]],
    ] satisfies [x: number, z: number, radius: number, height: number, color: number[]][]) {
      mesh.lathe(
        x,
        0,
        z,
        [
          [radius, 0],
          [radius * 0.62, height * 0.55],
          [radius * 0.2, height * 0.95],
          [0.05, height],
        ],
        15,
        color,
        {
          segments: 14,
          scaleZ: 0.8,
        },
      );
    }
    const placeCrawler = (x: number, z: number, heading: number, color: number[]) => {
      const spot = mesh.w(x, z);
      mesh.at(spot[0], -spot[1], heading);
      for (const side of [-1, 1]) {
        mesh.box(0, 0.05, side * 1.7, 6, 1.1, 0.9, 15, [44, 44, 46]);
      }
      mesh.box(-0.6, 1.25, 0, 6.4, 2, 3.2, 15, color).box(1.9, 1.25, 1.1, 1.6, 2.4, 1.2, 18, pavilionGlass);
    };
    const resetSite = () => mesh.at(-8392, 5268, 0);
    for (const [x, z, heading] of [
      [6, -10, 20],
      [-26, -20, 200],
    ]) {
      placeCrawler(x, z, heading, excavatorYellow);
      mesh
        .box(3.9, 0.6, 0, 0.9, 25, 0.9, 15, excavatorYellow)
        .box(5, 0.2, 0, 0.5, 21, 0.5, 23, [150, 152, 156])
        .bar(-1, 3.2, 0, 3.8, 17, 0, 0.16, 15, excavatorYellow)
        .box(4.4, 24.6, 0, 2.2, 0.8, 1.1, 15, [60, 60, 62])
        .box(5, 5 + (x % 5), 0, 1.3, 1.7, 1.3, 15, [60, 60, 62]);
      resetSite();
    }
    for (const [x, z, heading, boomLength] of [
      [26, -34, 140, 38],
      [-52, -30, 30, 44],
    ]) {
      placeCrawler(x, z, heading, craneGreen);
      const boomX = (t: number) => 1.6 + t * boomLength * 0.42;
      const boomY = (t: number) => 2.6 + t * boomLength * 0.9;
      for (const offsetX of [-0.5, 0.5]) {
        for (const offsetZ of [-0.5, 0.5]) {
          mesh.bar(boomX(0) + offsetX, boomY(0), offsetZ, boomX(1) + offsetX * 0.4, boomY(1), offsetZ * 0.4, 0.07, 15, craneGreen);
        }
      }
      for (let i = 0; i < 16; i++) {
        for (const side of [-0.5, 0.5]) {
          mesh.bar(
            boomX(i / 16) + (i % 2 ? 0.5 : -0.5),
            boomY(i / 16),
            side * (1 - i / 28),
            boomX((i + 1) / 16) + (i % 2 ? -0.4 : 0.4),
            boomY((i + 1) / 16),
            side * (1 - i / 28),
            0.045,
            15,
            craneGreen,
          );
        }
      }
      mesh
        .bar(-3, 3.2, 0, boomX(1), boomY(1), 0, 0.05, 23, pavilionFrame)
        .bar(boomX(1), boomY(1), 0, boomX(1) + 0.2, 6, 0, 0.03, 23, pavilionFrame)
        .box(boomX(1) + 0.2, 5, 0, 0.5, 1, 0.4, 15, excavatorYellow);
      resetSite();
    }
    for (let i = 0; i < 7; i++) {
      for (let level = 0; level < 2; level++) {
        mesh
          .box(-70 + i * 6.2, level * 2.6, -60, 6, 2.55, 2.5, 15, i % 3 ? [226, 228, 228] : [44, 96, 170])
          .box(-70 + i * 6.2 + 1.4, level * 2.6 + 1, -58.72, 1.3, 1, 0.06, 18, pavilionGlass);
      }
    }
    for (const [truckX, truckZ, heading] of [
      [52, 8, 70],
      [58, -2, 64],
      [-60, -6, 100],
      [40, 52, 10],
    ]) {
      const spot = mesh.w(truckX, truckZ);
      mesh
        .at(spot[0], -spot[1], heading)
        .box(-1.2, 1.1, 0, 5, 1.6, 2.4, 15, [44, 86, 150])
        .box(2.7, 0.7, 0, 1.9, 2.2, 2.3, 15, [230, 232, 232])
        .box(3.66, 1.8, 0, 0.05, 0.9, 2, 18, pavilionGlass);
      for (const wheelX of [-2.9, -1.5, 2.7]) {
        for (const side of [-1, 1]) {
          mesh.box(wheelX, 0.05, side, 1, 1, 0.35, 15, [30, 30, 32]);
        }
      }
      resetSite();
    }
    for (let i = 0; i < 6; i++) {
      mesh.box(64 + (i % 2) * 3.2, 0.1 + (i >> 1) * 0.42, -38, 2.6, 0.36, 11, 15, i % 2 ? [130, 84, 56] : [168, 164, 156]);
    }
  }
}
