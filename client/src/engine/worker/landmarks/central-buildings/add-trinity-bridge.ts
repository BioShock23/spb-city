import { alignToEdge } from '../famous-buildings/kit.ts';
import { withPlacement } from '../../../shared/landmarks/statues/kit.ts';
import { addEagleStatue } from '../facade-kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** Троицкий мост: опоры, арки, торшеры и обелиски с орлами */
export function addTrinityBridge(mesh: MeshBuilder) {
  const bridgeLength = alignToEdge(mesh, [751, 848], [543, 1337]);
  const bridgeGreen = [84, 112, 98];
  const bridgeGreenLight = [104, 132, 114];
  const pierGranite = [156, 140, 130];
  const obeliskGranite = [150, 148, 144];
  const spanCount = 7;
  const firstPier = 22;
  const lastPier = 508;
  const spanLength = (lastPier - firstPier) / spanCount;
  const deckHeight = (distance: number) => 8 * (1 - ((2 * (distance + 22.6)) / 554.3 - 1) ** 2);
  const sideSign = mesh.w(0, 10)[0] > mesh.w(0, 0)[0] ? 1 : -1;
  const lampRows = [10.75 * sideSign, -11.85 * sideSign];
  for (let i = 0; i <= spanCount; i++) {
    const distance = firstPier + i * spanLength;
    const pierX = distance - bridgeLength / 2;
    const deckY = deckHeight(distance);
    const pierOffset = -0.55 * sideSign;
    mesh.box(pierX, -4, pierOffset, 4.6, 4.9, 27, 2, pierGranite).box(pierX, 0.9, pierOffset, 3.8, 0.4, 25.6, 2, pierGranite);
    if (deckY > 2.6) {
      mesh.box(pierX, 1.3, pierOffset, 2.2, deckY - 2.5, 23, 17, bridgeGreen);
    }
    for (const lampZ of lampRows) {
      mesh
        .box(pierX, deckY - 1.4, lampZ, 2, 2.9, 1.2, 17, bridgeGreenLight)
        .box(pierX, deckY + 1.5, lampZ, 1.5, 0.3, 1.5, 17, bridgeGreen)
        .lathe(
          pierX,
          deckY + 1.8,
          lampZ,
          [
            [0.5, 0],
            [0.32, 0.5],
            [0.24, 3],
            [0.4, 3.2],
            [0.2, 3.5],
            [0.12, 4.8],
          ],
          17,
          bridgeGreen,
          {
            segments: 7,
          },
        )
        .ball(pierX, deckY + 6.9, lampZ, 0.36, 0.42, 0.36, 19, [240, 232, 206], 5);
      for (const side of [1, -1]) {
        mesh
          .bar(pierX, deckY + 5, lampZ, pierX + side * 1, deckY + 5.3, lampZ, 0.12, 17, bridgeGreen)
          .ball(pierX + side * 1.05, deckY + 5.7, lampZ, 0.3, 0.34, 0.3, 19, [240, 232, 206], 5);
      }
    }
    if (i < spanCount) {
      const archHeight = (distance2: number) => {
        const spanShare = ((distance2 - distance) / spanLength) * 2 - 1;
        return Math.max(0.7, (deckHeight(distance2) - 1.75) * (1 - spanShare * spanShare) + 0.9 * spanShare * spanShare);
      };
      for (const [ribZ, isOuter] of [
        [lampRows[0], 1],
        [lampRows[1], 1],
        [-0.6, 0],
      ]) {
        for (let i = 0; i < 10; i++) {
          const from = distance + 1 + ((spanLength - 2) * i) / 10;
          const to = distance + 1 + ((spanLength - 2) * (i + 1)) / 10;
          mesh.bar(
            from - bridgeLength / 2,
            archHeight(from),
            ribZ,
            to - bridgeLength / 2,
            archHeight(to),
            ribZ,
            isOuter ? 0.42 : 0.36,
            17,
            bridgeGreenLight,
          );
          if (isOuter) {
            const deckFrom = deckHeight(from) - 1.2;
            const deckTo = deckHeight(to) - 1.2;
            if (i && deckFrom - archHeight(from) > 0.35) {
              mesh.bar(from - bridgeLength / 2, archHeight(from), ribZ, from - bridgeLength / 2, deckFrom, ribZ, 0.15, 17, bridgeGreen);
            }
            if (deckFrom - archHeight(from) > 0.6 || deckTo - archHeight(to) > 0.6) {
              if (i < 10 / 2) {
                mesh.bar(from - bridgeLength / 2, deckFrom, ribZ, to - bridgeLength / 2, archHeight(to), ribZ, 0.1, 17, bridgeGreen);
              } else {
                mesh.bar(from - bridgeLength / 2, archHeight(from), ribZ, to - bridgeLength / 2, deckTo, ribZ, 0.1, 17, bridgeGreen);
              }
            }
          }
        }
      }
    }
  }
  for (const side of [1, -1]) {
    const obeliskX = 9 - bridgeLength / 2;
    const obeliskZ = -0.55 * sideSign + side * 13.4;
    const bankY = deckHeight(0);
    mesh
      .box(obeliskX, -2, obeliskZ, 3, bankY + 2.5, 3, 2, obeliskGranite)
      .box(obeliskX, bankY + 0.5, obeliskZ, 2.4, 1.5, 2.4, 16, obeliskGranite)
      .box(obeliskX, bankY + 2, obeliskZ, 2.7, 0.3, 2.7, 16, obeliskGranite)
      .beam(obeliskX, bankY + 2.3, obeliskZ, obeliskX, bankY + 10.4, obeliskZ, 0.85, 0.85, 0.52, 0.52, 16, obeliskGranite)
      .box(obeliskX, bankY + 10.4, obeliskZ, 1.5, 0.35, 1.5, 23, bridgeGreenLight)
      .ball(obeliskX, bankY + 11.1, obeliskZ, 0.42, 0.42, 0.42, 11, [255, 190, 70], 10);
    withPlacement(mesh, obeliskX, obeliskZ, Math.PI / 2, () => addEagleStatue(mesh, 0, bankY + 11.4, 0, 1.9, 23, [60, 64, 56]));
    mesh.box(obeliskX, bankY + 6.4, obeliskZ, 1.75, 0.3, 1.75, 23, [74, 82, 70]);
  }
  return mesh;
}
