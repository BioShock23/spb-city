import type { StationPlan } from './station-plan.ts';

/** торцевые стены над путями и тоннели в обе стороны */
export const addTunnelPortals = ({ mesh, white, inset, endWallHeight }: StationPlan, side: number) => {
  const sideX = (platformX: number) => side * (platformX - inset);
  for (const endSide of [1, -1]) {
    const tunnelArch = [];
    for (let archStep = 0; archStep <= 14; archStep++) {
      const archAngle = Math.PI * (1 - archStep / 14);
      tunnelArch.push([11.35 - inset + Math.cos(archAngle) * 1.95, 2.2 + Math.sin(archAngle) * 1.75]);
    }
    for (let segment = 0; segment < 14; segment++) {
      mesh.quad(
        [
          [side * tunnelArch[segment][0], tunnelArch[segment][1], endSide * 60],
          [side * tunnelArch[segment + 1][0], tunnelArch[segment + 1][1], endSide * 60],
          [side * tunnelArch[segment + 1][0], endWallHeight, endSide * 60],
          [side * tunnelArch[segment][0], endWallHeight, endSide * 60],
        ],
        [0, 0, -endSide],
        1,
        white,
        [
          [tunnelArch[segment][0], tunnelArch[segment][1]],
          [tunnelArch[segment + 1][0], tunnelArch[segment + 1][1]],
          [tunnelArch[segment + 1][0], endWallHeight],
          [tunnelArch[segment][0], endWallHeight],
        ],
      );
    }
    const platformEdge = 9.42 - inset;
    mesh.quad(
      [
        [side * 4.3, 0, endSide * 60],
        [side * platformEdge, 0, endSide * 60],
        [side * platformEdge, endWallHeight, endSide * 60],
        [side * 4.3, endWallHeight, endSide * 60],
      ],
      [0, 0, -endSide],
      1,
      white,
      [
        [4.3, 0],
        [platformEdge, 0],
        [platformEdge, endWallHeight],
        [4.3, endWallHeight],
      ],
    );
    const portal = [[9.42 - inset, -1.25], [9.42 - inset, 2.2], ...tunnelArch, [13.28 - inset, 2.2], [13.28 - inset, -1.25]].map(
      ([px, py]) => [side * px, py],
    );
    mesh.sweep(portal, endSide * 60, endSide * 400, 9, [0.23, 0.22, 0.2], sideX(11.35), 1.2, 34);
  }
};

/** лампы на стенах тоннелей */
export const addTunnelLamps = ({ mesh, inset }: StationPlan, side: number) => {
  const sideX = (platformX: number) => side * (platformX - inset);
  for (let lampIndex = 0; lampIndex < 34; lampIndex++) {
    const lampZ = 65 + lampIndex * 10;
    for (const lampSide of [1, -1]) {
      mesh.box(sideX(13.16), 2.35, lampSide * lampZ, 0.1, 0.16, 0.42, 4, [1, 0.82, 0.55]);
    }
  }
};
