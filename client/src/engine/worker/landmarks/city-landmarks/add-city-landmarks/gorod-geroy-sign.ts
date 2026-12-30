import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { AddSignText } from './sign-text.ts';
/** надпись «Город-герой Ленинград» на крыше у площади Восстания */
export function addGorodGeroySign(mesh: MeshBuilder, addSignText: AddSignText) {
  mesh.at(2606.8, -848.6, -35.7);
  const slogan = 'ГОРОД-ГЕРОЙ ЛЕНИНГРАД';
  const letterStep = 2.75;
  const sloganWidth = slogan.length * letterStep;
  const sloganY = 26.7;
  addSignText(slogan, sloganY, 0, 3.3, letterStep, 0.25, 19, [232, 228, 214]);
  for (let x = -sloganWidth / 2; x < sloganWidth / 2; x += 5.5) {
    mesh
      .bar(x, sloganY - 4, -0.3, x, sloganY + 3.4, -0.3, 0.06, 23, [70, 72, 74])
      .bar(x, sloganY + 2.6, -0.3, x, sloganY - 2.5, -3.4, 0.05, 23, [70, 72, 74]);
  }
  for (const rail of [-0.7, 1.6]) {
    mesh.bar(-sloganWidth / 2, sloganY + rail, -0.3, sloganWidth / 2, sloganY + rail, -0.3, 0.05, 23, [70, 72, 74]);
  }
  mesh.bar(-0.35, sloganY + 1.6, -0.3, -0.35, sloganY + 4.2, -0.3, 0.05, 23, [70, 72, 74]);
}
