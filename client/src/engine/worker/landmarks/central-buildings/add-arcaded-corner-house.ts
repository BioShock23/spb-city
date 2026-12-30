import { addRailingPanel, graniteRed } from './kit.ts';
import { addPortico } from '../facade-kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import { addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** жёлтый дом с закруглённым углом и двумя портиками */
export function addArcadedCornerHouse(mesh: MeshBuilder) {
  const facadeYellow = [234, 208, 136];
  const trimWhite = [240, 237, 226];
  const facadeStyle = {
    wallHeight: 14.1,
    depth: 0.35,
    wallColor: facadeYellow,
    w: trimWhite,
    bayWidth: 3.6,
    plinth: [0.7, graniteRed],
    floorRows: [
      [0.9, 2.1, 3.2, 1.05],
      [5.7, 1.3, 2.7, 0, 'b'],
      [10.2, 1.2, 1.5],
    ],
    belt: [
      [4.6, 0.35, 0.25],
      [12.6, 0.35, 0.35],
      [13.3, 0.35, 0.8],
      [13.65, 0.3, 1.05],
    ],
  } satisfies FacadeSpec;
  const mainStart = [701.6, 341.8];
  const mainEnd = [779.8, 319];
  buildFacade(mesh, [mainStart, mainEnd], facadeStyle);
  alignToEdge(mesh, mainStart, mainEnd);
  addPortico(mesh, -3, 24.5, 8, 5, 6.9, 0.44, {
    z: 0.35,
    out: 0.95,
    tympanumColor: facadeYellow,
    trimColor: trimWhite,
    step: 0,
    back: 3,
  });
  addWallSlab(mesh, -3, 4.5, 25.4, 0.5, 0.3, 1.7, trimWhite, 15, 3);
  const cornerPath = [mainEnd, [782.6, 319.6], [785.4, 320.6], [787.8, 322.4], [789.4, 325.2], [789.6, 328], [789.2, 331]];
  let cornerLength = 0;
  for (let i = 0; i < 6; i++) {
    cornerLength += vectorLength(cornerPath[i + 1][0] - cornerPath[i][0], cornerPath[i + 1][1] - cornerPath[i][1]);
  }
  const bayWidth = cornerLength / 5;
  buildFacade(mesh, cornerPath, {
    ...facadeStyle,
    depth: 0.5,
    bayWidth,
    startMargin: 0,
    endMargin: 0,
    cols: [0, cornerLength, 5.1, 7.4, 0.3, bayWidth],
  }).strip(0.5, 1.6, 4.7, 5, trimWhite);
  for (let i = 0; i < 6; i++) {
    const segmentLength = vectorLength(cornerPath[i + 1][0] - cornerPath[i][0], cornerPath[i + 1][1] - cornerPath[i][1]);
    const ux = (cornerPath[i + 1][0] - cornerPath[i][0]) / segmentLength;
    const uz = (cornerPath[i + 1][1] - cornerPath[i][1]) / segmentLength;
    const centerX = (cornerPath[i][0] + cornerPath[i + 1][0]) / 2 + uz * 1.5;
    const centerZ = (cornerPath[i][1] + cornerPath[i + 1][1]) / 2 - ux * 1.5;
    mesh.at(centerX, centerZ, (Math.atan2(uz, ux) * 180) / Math.PI);
    addRailingPanel(mesh, -segmentLength * 0.62, segmentLength * 0.62, 5, 0, 0.95);
  }
  buildFacade(
    mesh,
    [
      [789.2, 331],
      [782.6, 347.6],
    ],
    facadeStyle,
  );
  const sideStart = [784.2, 348.4];
  const sideEnd = [776, 369.6];
  buildFacade(mesh, [sideStart, sideEnd], facadeStyle);
  alignToEdge(mesh, sideStart, sideEnd);
  addPortico(mesh, 0, 21.6, 6, 5, 6.9, 0.5, {
    z: 0.35,
    out: 1.1,
    tympanumColor: facadeYellow,
    trimColor: trimWhite,
    step: 0,
    back: 3,
  });
  addWallSlab(mesh, 0, 4.5, 22.4, 0.5, 0.3, 1.9, trimWhite, 15, 3);
  return mesh;
}
