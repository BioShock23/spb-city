import { addPilasters, darkGlassColor, graniteRed } from './kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { addBalustrade, archOutline } from '../facade-kit/kit.ts';
import { addPortico } from '../facade-kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addRoofFigure } from '../../../shared/landmarks/statues.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** жёлтый дворец с портиком, аркадой крыльца и львами */
export function addLionPorticoPalace(mesh: MeshBuilder) {
  const facadeYellow = [236, 202, 120];
  const trimWhite = [244, 241, 230];
  const facadeStyle = {
    wallHeight: 15.6,
    depth: 0.35,
    wallColor: facadeYellow,
    w: trimWhite,
    bayWidth: 4.1,
    plinth: [0.9, graniteRed],
    floorRows: [
      [1.4, 1.3, 2.5, 0.65],
      [5.9, 1.4, 3.1, 0, 't'],
      [11.2, 1.2, 1.5],
    ],
    belt: [
      [4.9, 0.35, 0.25],
      [13.8, 0.35, 0.35],
      [14.6, 0.4, 0.8],
      [15, 0.35, 1.1],
    ],
  } satisfies FacadeSpec;
  const outline = [
    -499.2, -446, -490.8, -456.6, -489.6, -455.8, -470.8, -479.8, -473.8, -482.2, -459, -501.2, -456.2, -498.8, -437.4, -522.8, -438.4,
    -523.8, -429, -536, -422.4, -533, -422.2, -518.6, -423.8, -518.6, -422.6, -473.2, -421, -473.2, -420.4, -449.8, -422, -449.8, -420.8,
    -404.6, -419.2, -404.8, -418.8, -390.4, -423.6, -387.8, -435.8, -397.2, -435.2, -398.2, -451.8, -411, -454.8, -407.2, -473.8, -421.8,
    -470.8, -425.6, -487.6, -438.6, -488.2, -437.6, -499.2, -446,
  ];
  for (let i = 0; i < outline.length - 3; i += 2) {
    const wallLength = vectorLength(outline[i + 2] - outline[i], outline[i + 3] - outline[i + 1]);
    if (wallLength < 6) {
      continue;
    }
    const facade = buildFacade(
      mesh,
      [
        [outline[i], outline[i + 1]],
        [outline[i + 2], outline[i + 3]],
      ],
      facadeStyle,
    );
    if (Math.abs(wallLength - 23.7) < 1.2) {
      addPilasters(mesh, facade, 0.8, 5.3, 8.5, 0.35, trimWhite);
    }
  }
  alignToEdge(mesh, [-454.8, -407.2], [-473.8, -421.8]);
  const porchDepth = 2;
  addWallSlab(mesh, 0, 0, 24.4, 5.6, 0.3, porchDepth, facadeYellow);
  addWallSlab(mesh, 0, 5.5, 25, 0.55, 0.3, porchDepth + 0.3, trimWhite);
  addWallSlab(mesh, 0, 0, 24.6, 1, 0.3, porchDepth + 0.12, [150, 122, 112], 2);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 3.35;
    addFlatPolygon(mesh, archOutline(x, 1, 2.5, 4.1, 1.25, 6), porchDepth + 0.03, [74, 64, 52]);
    addFlatPolygon(mesh, archOutline(x, 1.3, 1.5, 2.9, 0.7), porchDepth + 0.05, darkGlassColor, 18, [2, 3]);
    for (const side of [1, -1]) {
      addWallSlab(mesh, x + side * 1.5, 3.6, 0.6, 0.28, porchDepth, porchDepth + 0.16, trimWhite);
    }
    addBalustrade(mesh, x - 1.2, x + 1.2, 6.05, porchDepth - 0.05, trimWhite, 0.9, 0.6);
  }
  addPortico(mesh, 0, 23.6, 8, 6.05, 8.3, 0.5, {
    z: 0.35,
    out: 1.2,
    g: 0,
    tympanumColor: facadeYellow,
    trimColor: trimWhite,
    step: 0,
    back: 3,
  });
  addWallSlab(mesh, 0, 16.4, 12, 1.1, -1.6, 2, facadeYellow);
  for (const side of [1, -1]) {
    addRoofFigure(mesh, side * 3.4, 17.5, 1.2, 1.5, 15, trimWhite, side > 0 ? 1 : 2);
  }
  mesh.box(0, 17.2, 1.2, 3.4, 0.5, 0.6, 15, trimWhite).ball(0, 18.7, 1.2, 1.25, 1.15, 0.28, 15, trimWhite, 10);
  for (const side of [1, -1]) {
    mesh.box(side * 3.4, 0, porchDepth + 2, 1.8, 1.5, 3.6, 2, [142, 96, 86]).solid(side * 3.4, porchDepth + 2, 1.8, 3.6);
    mesh.lion(side * 3.4, 1.5, porchDepth + 1.9, 1.2, -Math.PI / 2, 15, [232, 230, 222], {
      pose: 'stand',
    });
    mesh.ball(side * 3.4 + 0.35, 1.9, porchDepth + 3.4, 0.36, 0.36, 0.36, 15, [232, 230, 222], 9);
  }
  return mesh;
}
