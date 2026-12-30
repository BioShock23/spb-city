import { alignToEdge, darkGlass } from './kit.ts';
import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { archOutline } from '../facade-kit/kit.ts';
import type { MeshBuilder, Color } from '../../../shared/geometry/mesh-builder.ts';

interface WingSpec {
  wallHeight: number;
  wallColor: Color;
  /** выступ за линию стены */
  out?: number;
  windowBottom?: number;
  plinthColor?: Color;
  bayWidth?: number;
  /** высота карниза */
  top?: number;
  extraDepth?: number;
  pierColor?: Color;
}

/** Большой дом на Литейном: крылья и две башни */
export function buildBolshoyDom(builder: MeshBuilder) {
  const darkGranite = [146, 124, 116];
  const lightGranite = [188, 172, 154];
  const portalColor = [92, 78, 74];
  const plinthColor = [126, 108, 102];
  const pilasterColor = [178, 158, 144];
  const addWing = (from: number[], to: number[], wing: WingSpec) => {
    const {
      wallHeight,
      wallColor,
      out: outset = 0.5,
      windowBottom = 5.6,
      plinthColor: baseColor = plinthColor,
      bayWidth = 3.3,
      top: corniceHeight = 1.6,
      extraDepth = 0,
      pierColor = wallColor,
    } = wing;
    const wingLength = alignToEdge(builder, from, to, outset);
    const bayCount = Math.max(1, Math.round((wingLength - 0.6) / bayWidth));
    const bayStep = (wingLength - 0.6) / bayCount;
    addWallSlab(builder, 0, 0, wingLength + (extraDepth ? 0.4 : 0), wallHeight, -outset - 0.3 - extraDepth, 0, wallColor, 15, 3);
    addFlatPolygon(
      builder,
      [
        [-wingLength / 2 + 0.3, windowBottom],
        [wingLength / 2 - 0.3, windowBottom],
        [wingLength / 2 - 0.3, wallHeight - corniceHeight],
        [-wingLength / 2 + 0.3, wallHeight - corniceHeight],
      ],
      0.04,
      darkGlass,
      18,
      [bayCount * 2, Math.round((wallHeight - windowBottom) / 1.7)],
      191,
    );
    for (let i = 0; i <= bayCount; i++) {
      addWallSlab(
        builder,
        (i - bayCount / 2) * bayStep,
        windowBottom,
        i % bayCount ? bayStep * 0.42 : bayStep * 0.5,
        wallHeight - corniceHeight - windowBottom,
        0,
        0.55,
        pierColor,
        15,
        1,
      );
    }
    for (let y = windowBottom + 2.5; y < wallHeight - corniceHeight - 1; y += 3.5) {
      addWallSlab(builder, 0, y, wingLength - 0.6, 1.05, 0, 0.2, wallColor, 15, 2);
    }
    addWallSlab(builder, 0, wallHeight - corniceHeight, wingLength + 0.3, corniceHeight, 0, 0.75, wallColor);
    addWallSlab(builder, 0, 0, wingLength + 0.4, windowBottom, 0, 0.8, baseColor, 2);
    for (let i = 0; i < bayCount; i++) {
      addFlatPolygon(builder, archOutline((i + 0.5 - bayCount / 2) * bayStep, 1.6, 1.25, 2.4), 0.84, darkGlass, 18, [2, 3]);
    }
    return wingLength;
  };
  const addWingAlias = (from: number[], to: number[], wing: WingSpec) => addWing(from, to, wing);
  addWingAlias([1863.4, 1096], [1861.2, 1062.4], {
    wallHeight: 30.4,
    wallColor: darkGranite,
    pierColor: pilasterColor,
    out: 0.9,
  });
  addWingAlias([1863.7, 1045], [1863.2, 1011], {
    wallHeight: 30.4,
    wallColor: darkGranite,
    pierColor: pilasterColor,
    out: 0.9,
  });
  const centerLength = addWingAlias([1861, 1062.4], [1860.6, 1045.2], {
    wallHeight: 30.4,
    wallColor: darkGranite,
    pierColor: pilasterColor,
    out: 0.5,
    extraDepth: 3,
  });
  for (const x of [-5, 0, 5]) {
    addWallSlab(builder, x, 0, 3, 5, 0, 1, portalColor, 2);
    addFlatPolygon(builder, archOutline(x, 0, 2.1, 4), 1.04, [58, 44, 36]);
  }
  addWallSlab(builder, 0, 5, centerLength + 1, 0.6, 0, 1.6, darkGranite);
  for (const side of [1, -1]) {
    const towerY = side > 0 ? 1103 : 1004;
    builder.at(1870, towerY, 0);
    builder.box(0, 0, 0, 15.2, 36, 14.8, 15, lightGranite).box(0, 0, 0, 16.2, 5.4, 15.8, 2, plinthColor);
    builder.at(1870, towerY, 0);
    for (let face = 0; face < 4; face++) {
      builder.at(1870, towerY, face * 90);
      const halfDepth = face % 2 ? 7.6 : 7.4;
      if ((face == 0 && side > 0) || (face == 2 && side < 0)) {
        builder.at(1870, towerY, face * 90);
      }
      for (const x of [-3.1, 3.1]) {
        addFlatPolygon(builder, archOutline(x, 6.6, 4.2, 26.6), halfDepth + 0.05, darkGlass, 18, [4, 18], 191);
        for (let i = 0; i < 7; i++) {
          addWallSlab(builder, x, 9.2 + i * 3.7, 4.2, 0.8, halfDepth, halfDepth + 0.2, lightGranite, 15, 2);
        }
      }
      for (const x of [-3.2, 3.2]) {
        addFlatPolygon(builder, archOutline(x, 1.6, 1.4, 2.4), halfDepth + 0.54, darkGlass, 18, [2, 3]);
      }
    }
    const wingFrom = side > 0 ? [1897, 1110.6] : [1876, 996];
    const wingTo = side > 0 ? [1876.6, 1110.6] : [1893.4, 996];
    addWingAlias(wingFrom, wingTo, {
      wallHeight: 33.6,
      wallColor: lightGranite,
      extraDepth: 9,
      top: 4.2,
    });
    for (let i = 0; i < 4; i++) {
      addFlatPolygon(builder, archOutline((i - 1.5) * 4.2, 30.4, 2.2, 1.5), 0.8, darkGlass, 18, [2, 1]);
    }
    if (side > 0) {
      addWingAlias([1943.6, 1106], [1897, 1106.8], {
        wallHeight: 30.6,
        wallColor: lightGranite,
        out: 0.7,
      });
    } else {
      addWingAlias([1893.4, 999.4], [1940.4, 998.6], {
        wallHeight: 30.6,
        wallColor: lightGranite,
        out: 0.7,
      });
    }
  }
  addWingAlias([1971.4, 1108], [1943.6, 1108.4], {
    wallHeight: 30.6,
    wallColor: lightGranite,
  });
  addWingAlias([1940.6, 995.2], [1968.6, 994.6], {
    wallHeight: 30.6,
    wallColor: lightGranite,
  });
  builder.at(1870, 1103, 0).bar(0, 35.8, 0, 0, 50, 0, 0.12, 23, [80, 80, 82]);
  return builder;
}
