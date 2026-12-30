import { addChurchWindow, addWindowedDrum, churchGold, greenRoof, plinthGranite, whiteStone } from './kit.ts';
import type { MeshBuilder, Color } from '../../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** параметры храма */
export interface ChurchSpec {
  /** купола: cl классический, by византийский, ru луковичный */
  style: string;
  wallColor: Color;
  roofColor?: Color;
  /** цвет полос кладки */
  band?: Color;
  wallHeight: number;
  dome: [material: number, color: Color];
  /** радиус барабана */
  r: number;
  drumHeight: number;
  domeCenterX?: number;
  naveWidthRatio?: number;
  /** 1 портики с двух сторон, 2 с одной */
  sidePorticos?: number;
  hasFiveDomes?: Flag;
  domeSpread?: number;
  smallDomeRatio?: number;
  bellTower?: [height: number, size: number, top?: string];
  /** цвет шатра колокольни */
  tent?: Color;
  /** две колокольни у входа */
  twin?: Flag;
  /** ярусов у колокольни */
  tiers?: number;
}

/** место храма, поворот, размеры и вид */
export type ChurchPlace = [x: number, y: number, heading: number, bodyLength: number, width: number, church: ChurchSpec];

/** купол по стилю: классический, византийский или луковичный */
const addChurchDome = (mesh: MeshBuilder, x: number, y: number, z: number, radius: number, church: ChurchSpec) => {
  const [domeMaterial, domeColor] = church.dome;
  if (church.style == 'cl') {
    mesh
      .dome(x, y, z, radius * 1.08, radius * 1.02, domeMaterial, domeColor, {
        segments: 28,
      })
      .lathe(
        x,
        y + radius * 0.98,
        z,
        [
          [radius * 0.24, 0],
          [radius * 0.24, radius * 0.42],
          [radius * 0.3, radius * 0.46],
        ],
        15,
        church.wallColor,
        {
          segments: 10,
        },
      )
      .onion(x, y + radius * 1.42, z, radius * 0.24, radius * 0.62, 11, churchGold)
      .cross(x, y + radius * 2, z, radius * 0.32);
  } else if (church.style == 'by') {
    mesh
      .dome(x, y, z, radius * 1.1, radius * 0.95, domeMaterial, domeColor, {
        segments: 30,
      })
      .lathe(
        x,
        y + radius * 0.93,
        z,
        [
          [0.35, 0],
          [0.25, 0.8],
        ],
        11,
        churchGold,
        {
          segments: 8,
        },
      )
      .cross(x, y + radius * 0.93 + 0.9, z, radius * 0.34);
  } else {
    mesh.onion(x, y, z, radius * 1.12, radius * 2.5, domeMaterial, domeColor).cross(x, y + radius * 2.45, z, radius * 0.26);
  }
};

/** типовой православный храм по параметрам: купола, колокольня */
export function addChurch(mesh: MeshBuilder, x: number, y: number, heading: number, bodyLength: number, width: number, church: ChurchSpec) {
  mesh.at(x, y, heading);
  const wallColor = church.wallColor;
  const wallHeight = church.wallHeight;
  const naveWidth = width * (church.naveWidthRatio || 0.62);
  const centerX = church.domeCenterX ?? bodyLength * 0.1;
  const transeptWidth = Math.min(bodyLength * 0.42, width * 0.8);
  mesh
    .box(0, 0, 0, bodyLength * 0.94, wallHeight, naveWidth, 15, wallColor)
    .box(0, 0, 0, bodyLength * 0.95, 1.2, naveWidth + 0.5, 2, plinthGranite)
    .box(0, wallHeight, 0, bodyLength * 0.96, 0.8, naveWidth + 1, 15, whiteStone)
    .box(0, wallHeight + 0.8, 0, bodyLength * 0.93, 0.5, naveWidth, 3, church.roofColor || greenRoof);
  if (width - naveWidth > 3) {
    mesh
      .box(centerX, 0, 0, transeptWidth, wallHeight + 0.6, width, 15, wallColor)
      .box(centerX, 0, 0, transeptWidth + 0.5, 1.2, width + 0.5, 2, plinthGranite)
      .box(centerX, wallHeight + 0.6, 0, transeptWidth + 1, 0.8, width + 1, 15, whiteStone)
      .box(centerX, wallHeight + 1.4, 0, transeptWidth - 1, 0.6, width - 1, 3, church.roofColor || greenRoof);
  }
  mesh.lathe(
    bodyLength * 0.46,
    0,
    0,
    [
      [naveWidth * 0.3, 0],
      [naveWidth * 0.3, wallHeight * 0.8],
      [naveWidth * 0.33, wallHeight * 0.84],
      [naveWidth * 0.3, wallHeight * 0.86],
      [0.1, wallHeight * 1.02],
    ],
    15,
    wallColor,
    {
      segments: 14,
      startAngle: -Math.PI / 2,
      arc: Math.PI,
    },
  );
  const windowRows =
    wallHeight > 12
      ? [
          [wallHeight * 0.14, wallHeight * 0.3],
          [wallHeight * 0.56, wallHeight * 0.26],
        ]
      : [[wallHeight * 0.24, wallHeight * 0.44]];
  const bayCount = Math.max(3, Math.round(bodyLength / 5.4));
  for (const [rowY, rowHeight] of windowRows) {
    for (let i = 0; i < bayCount; i++) {
      const x = -bodyLength * 0.44 + ((i + 0.5) * bodyLength * 0.88) / bayCount;
      if (!(width - naveWidth > 3 && Math.abs(x - centerX) < transeptWidth / 2 + 0.8)) {
        for (const side of [1, -1]) {
          addChurchWindow(mesh, x, rowY, side * (naveWidth / 2 + 0.02), 1.5, rowHeight, 0);
        }
      }
    }
    if (width - naveWidth > 3) {
      for (const side of [1, -1]) {
        for (const fraction of church.sidePorticos ? [-0.38, 0.38] : [-0.3, 0, 0.3]) {
          addChurchWindow(mesh, centerX + fraction * transeptWidth, rowY, side * (width / 2 + 0.02), 1.6, rowHeight, 0);
        }
      }
    }
  }
  if (church.band) {
    for (let y = wallHeight * 0.1; y < wallHeight; y += wallHeight * 0.16) {
      for (const side of [1, -1]) {
        mesh.box(0, y, (side * naveWidth) / 2, bodyLength * 0.945, 0.45, 0.16, 15, church.band);
        if (width - naveWidth > 3) {
          mesh.box(centerX, y, (side * width) / 2, transeptWidth + 0.1, 0.45, 0.16, 15, church.band);
        }
      }
    }
  }
  if (church.sidePorticos) {
    for (const side of church.sidePorticos > 1 ? [-1] : [1, -1]) {
      const porticoWidth = transeptWidth * 0.6;
      mesh.cols(
        centerX - porticoWidth / 2 + 0.6,
        side * (width / 2 + 2.2),
        centerX + porticoWidth / 2 - 0.6,
        side * (width / 2 + 2.2),
        4,
        0.4,
        0.5,
        wallHeight - 2.4,
        15,
        whiteStone,
      );
      mesh
        .box(centerX, 0, side * (width / 2 + 1.3), porticoWidth + 1, 0.4, 3.4, 2, plinthGranite)
        .box(centerX, wallHeight - 2, side * (width / 2 + 1.2), porticoWidth, 1.6, 2.8, 15, whiteStone)
        .addPediment(centerX, wallHeight - 0.4, side * (width / 2 + 1.2), porticoWidth + 1, 2.8, 3, 15, whiteStone);
    }
  }
  const drumBase = wallHeight + 1.6;
  const domeRadius = church.r;
  mesh
    .box(centerX, wallHeight, 0, domeRadius * 2.5, 2.4, domeRadius * 2.5, 15, wallColor)
    .box(centerX, wallHeight + 2.4, 0, domeRadius * 2.6, 0.4, domeRadius * 2.6, 15, whiteStone);
  addWindowedDrum(mesh, centerX, drumBase + 1, 0, domeRadius, church.drumHeight, wallColor, church.style == 'ru' ? 8 : 12);
  addChurchDome(mesh, centerX, drumBase + 1 + church.drumHeight, 0, domeRadius, church);
  if (church.hasFiveDomes) {
    const spread = church.domeSpread || width * 0.27;
    const smallRadius = domeRadius * (church.smallDomeRatio || 0.5);
    const smallHeight = church.drumHeight * 0.72;
    for (const sideX of [1, -1]) {
      for (const sideZ of [1, -1]) {
        const x = centerX + sideX * Math.min(spread, transeptWidth * 0.42 || spread);
        const z = sideZ * spread;
        mesh.box(x, wallHeight, z, smallRadius * 2.3, 1.4, smallRadius * 2.3, 15, wallColor);
        addWindowedDrum(mesh, x, wallHeight + 1.2, z, smallRadius, smallHeight, wallColor);
        addChurchDome(mesh, x, wallHeight + 1.2 + smallHeight, z, smallRadius, church);
      }
    }
  }
  if (church.bellTower) {
    const [towerHeight, towerWidth, towerTop] = church.bellTower;
    const towerX = -bodyLength * 0.47 + towerWidth / 2;
    let y = 0;
    let size = towerWidth;
    const tierCount = church.tiers || 3;
    for (let tier = 0; tier < tierCount; tier++) {
      const tierHeight = (towerHeight / tierCount) * (tier ? 1 : 1.15) * (tier == tierCount - 1 ? 0.85 : 1);
      const hasCornice = y + tierHeight > wallHeight + 2;
      mesh.box(towerX, y, 0, size, tierHeight, size, 15, wallColor);
      if (hasCornice) {
        mesh.box(towerX, y + tierHeight - 0.7, 0, size + 1, 0.7, size + 1, 15, whiteStone);
      }
      for (const side of [1, -1]) {
        addChurchWindow(mesh, towerX, y + tierHeight * 0.24, side * (size / 2 + 0.03), size * 0.24, tierHeight * 0.46, 0);
        addChurchWindow(mesh, towerX + side * (size / 2 + 0.03), y + tierHeight * 0.24, 0, size * 0.24, tierHeight * 0.46, 1);
        if (hasCornice) {
          for (const side2 of [1, -1]) {
            mesh.box(towerX + side2 * (size / 2 - 0.35), y, side * (size / 2), 0.7, tierHeight - 0.7, 0.3, 15, whiteStone);
          }
        }
      }
      y += tierHeight;
      size *= 0.8;
    }
    if (towerTop == 'sp') {
      mesh
        .lathe(
          towerX,
          y,
          0,
          [
            [size * 0.52, 0],
            [size * 0.36, size * 0.4],
            [size * 0.2, size * 0.6],
            [0.06, size * 3.4],
          ],
          church.dome[0],
          church.dome[1],
          {
            segments: 8,
            flat: 1,
          },
        )
        .cross(towerX, y + size * 3.4, 0, 1.3);
    } else if (towerTop == 'tent') {
      mesh
        .lathe(
          towerX,
          y,
          0,
          [
            [size * 0.55, 0],
            [size * 0.12, size * 2],
          ],
          church.dome[0] == 11 ? 3 : church.dome[0],
          church.tent || greenRoof,
          {
            segments: 8,
            flat: 1,
          },
        )
        .onion(towerX, y + size * 1.95, 0, size * 0.16, size * 0.5, 11, churchGold)
        .cross(towerX, y + size * 2.4, 0, 1.2);
    } else if (church.style == 'cl') {
      mesh
        .dome(towerX, y, 0, size * 0.5, size * 0.42, church.dome[0], church.dome[1], {
          segments: 16,
        })
        .lathe(
          towerX,
          y + size * 0.4,
          0,
          [
            [0.5, 0],
            [0.4, 1.4],
            [0.06, 4.6],
          ],
          11,
          churchGold,
          {
            segments: 8,
          },
        )
        .cross(towerX, y + size * 0.4 + 4.4, 0, 1.1);
    } else {
      addChurchDome(mesh, towerX, y, 0, size * 0.42, church);
    }
  }
  mesh.solid(0, 0, bodyLength * 0.94, naveWidth).solid(centerX, 0, transeptWidth, width);
  return mesh;
}
