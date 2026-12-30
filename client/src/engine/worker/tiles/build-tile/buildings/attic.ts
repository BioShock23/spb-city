import { hash01 } from '../../../../shared/city/grid.ts';
import { buildingSeed } from '../../../geometry/buildings/kit.ts';
import type { BuildingParts } from '../buildings.ts';

/** аттик над карнизом с гребнем или тумбами */
export function addAttic({ facade, edge, building, bayWindows, mesh }: Pick<BuildingParts, 'facade' | 'edge' | 'building' | 'bayWindows' | 'mesh'>) {
  const { color, turretEdge, baseStyle, eaveY, buildingIndex } = building;
  const { isShopFront, width, normalX, normalY } = edge;
  const { grid, pointAt, vertexAt, dirX, dirY } = facade;
  const tint = color.map((channel: number) => channel * 0.55 + 100);
  if (
    !bayWindows.length &&
    isShopFront &&
    turretEdge < 0 &&
    baseStyle < 2 &&
    width > 13 &&
    eaveY > 9 &&
    hash01(buildingSeed(buildingIndex), 35) < 0.32
  ) {
    const atticBays = grid.bayCount % 2 ? 3 : grid.bayCount > 7 ? 4 : 2;
    const addAtticBlock = (start: number, span: number, front: number, back: number, y: number, height: number, color: number[]) => {
      const backStart = pointAt(start, back);
      const backEnd = pointAt(start + span, back);
      const frontEnd = pointAt(start + span, front);
      const frontStart = pointAt(start, front);
      const addFace = (from: number[], to: number[], normal: number[]) =>
        mesh.quad(
          vertexAt(from, y, normal, color),
          vertexAt(to, y, normal, color),
          vertexAt(to, y + height, normal, color),
          vertexAt(from, y + height, normal, color),
        );
      addFace(backStart, backEnd, [normalX, 0, -normalY]);
      addFace(frontEnd, frontStart, [-normalX, 0, normalY]);
      addFace(backEnd, frontEnd, [dirX, 0, -dirY]);
      addFace(frontStart, backStart, [-dirX, 0, dirY]);
      const up = [0, 1, 0];
      mesh.quad(
        vertexAt(backStart, y + height, up, color),
        vertexAt(backEnd, y + height, up, color),
        vertexAt(frontEnd, y + height, up, color),
        vertexAt(frontStart, y + height, up, color),
      );
    };
    const atticWidth = Math.min(atticBays * grid.bayWidth + 0.5, width * 0.6);
    const atticStart = (width - atticWidth) / 2;
    const atticHeight = 0.9 + hash01(buildingSeed(buildingIndex), 36) * 0.6;
    const trimColor = [212, 206, 192];
    addAtticBlock(atticStart, atticWidth, -0.5, 0.12, eaveY - 0.1, atticHeight + 0.1, tint);
    addAtticBlock(atticStart - 0.1, atticWidth + 0.2, -0.58, 0.24, eaveY + atticHeight, 0.14, trimColor);
    if (hash01(buildingSeed(buildingIndex), 37) < 0.5) {
      const crestWidth = atticWidth * 0.42;
      addAtticBlock((width - crestWidth) / 2, crestWidth, -0.45, 0.1, eaveY + atticHeight + 0.14, 0.55, tint);
      addAtticBlock((width - crestWidth) / 2 - 0.08, crestWidth + 0.16, -0.52, 0.2, eaveY + atticHeight + 0.69, 0.1, trimColor);
    } else {
      for (const pedestalAt of [atticStart - 0.05, atticStart + atticWidth - 0.65]) {
        addAtticBlock(pedestalAt, 0.7, -0.5, 0.2, eaveY + atticHeight + 0.14, 0.4, trimColor);
      }
    }
  }
}
