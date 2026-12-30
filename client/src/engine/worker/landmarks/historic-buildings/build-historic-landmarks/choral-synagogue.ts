import { addChurchWindow, addWindowedDrum } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** Большая хоральная синагога */
export const addChoralSynagogue = (mesh: MeshBuilder) => {
  const synagogueWall = [202, 152, 124];
  const synagogueTrim = [232, 214, 190];
  mesh.at(-1343.6, -1595.8, 22.7);
  mesh
    .box(0, 0, 0, 50, 14, 30, 15, synagogueWall)
    .box(4, 0, 0, 22, 15, 42, 15, synagogueWall)
    .box(0, 14, 0, 51, 0.8, 31, 15, synagogueTrim)
    .box(4, 15, 0, 23, 0.8, 43, 15, synagogueTrim);
  for (let bandY = 1.6; bandY < 13.6; bandY += 1.7) {
    for (const side of [1, -1]) {
      mesh
        .box(0, bandY, side * 15, 50.1, 0.5, 0.14, 15, synagogueTrim)
        .box(4, bandY, side * 21, 22.1, 0.5, 0.14, 15, synagogueTrim)
        .box(side * 25, bandY, 0, 0.14, 0.5, 30.1, 15, synagogueTrim);
    }
  }
  for (const side of [1, -1]) {
    for (let i = 0; i < 6; i++) {
      const x = [-22, -17, -12, 18.5, 22][i];
      if (x !== undefined) {
        addChurchWindow(mesh, x, 4, side * 15.1, 1.6, 6, 0, synagogueTrim);
      }
    }
    for (const x of [-3, 4, 11]) {
      addChurchWindow(mesh, x, 4, side * 21.1, 1.8, 7, 0, synagogueTrim);
    }
  }
  for (const side of [1, -1]) {
    mesh
      .box(-23, 0, side * 10, 6, 20, 6, 15, synagogueWall)
      .box(-23, 20, side * 10, 6.8, 0.8, 6.8, 15, synagogueTrim)
      .onion(-23, 20.8, side * 10, 2.6, 5.6, 17, [88, 112, 104], {
        withoutCross: 1,
      });
  }
  mesh.arch(-25.6, 0, 0, 2, 1, 1, 0.6, 0.8, 15, synagogueTrim).box(-25.1, 0.4, 0, 0.3, 8.4, 5, 18, [60, 46, 38]);
  addWindowedDrum(mesh, 3, 15.7, 0, 6.2, 11.3, synagogueWall, 12);
  mesh.onion(3, 27, 0, 7.4, 14, 17, [88, 112, 104], {
    segments: 32,
    withoutCross: 1,
  });
  mesh.solid(0, 0, 50, 30).solid(4, 0, 22, 42);
};
