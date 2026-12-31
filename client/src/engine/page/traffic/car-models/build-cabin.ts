import {
  PI,
  abs,
  addLoftSurface,
  addQuad,
  addSuperEllipsoid,
  chromeColor,
  claddingColor,
  defaultFrontPillar,
  defaultRearPillar,
  glassSealColor,
  linspace,
  max,
  min,
  sinCarModels,
  sqrt,
  underbodyColor,
} from './kit.ts';
import { clamp, lerp } from '../../../shared/math/scalar.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { CabinSpec, CarBodyModel, CarSpec, WindowOutline } from './build-car-body.ts';
import type { SurfaceAt, SurfaceMaterial } from './kit.ts';

/** кабина: крыша, стёкла, стойки, дворники, зеркала */
export function buildCabin(mesh: PropShape, spec: CarSpec, cab: CabinSpec, body: CarBodyModel) {
  const { isLow, paint, byDetail } = body;
  const { hoodBase, roofFront, roofRear } = cab;
  const trunkBase = cab.trunkBase;
  const beltHalfWidth = cab.beltHalfWidth;
  const roofHalfWidth = cab.roofHalfWidth;
  const frontPillar = cab.frontPillar || defaultFrontPillar;
  const rearPillar = cab.rearPillar || defaultRearPillar;
  const glassMaterial = [((cab.seatZ ?? 0) + 3) / 6, (cab.top || roofFront[1] + 0.05) / 3, cab.in || 0, 0.3];
  const cabinCenter = [0, hoodBase[1] + 0.1, (hoodBase[0] + trunkBase[0]) / 2];
  const sideRounding = cab.sideRounding ?? 0.03;
  const roofArc = cab.arc ?? 0.035;
  const roofDrop = 0.035;
  const roofRail = (t: number) => [
    roofHalfWidth,
    lerp(roofFront[1], roofRear[1], t) - roofDrop + roofArc * (1 - (2 * t - 1) ** 2),
    lerp(roofFront[0] - frontPillar[1], roofRear[0] + rearPillar[1], t),
  ];
  const beltHeight = cab.by ?? (hoodBase[1] + trunkBase[1]) / 2 - 0.05;
  const sidePoint = (along: number, up: number) => {
    const rail = roofRail(along);
    const baseZ = lerp(hoodBase[0] - frontPillar[0], trunkBase[0] + rearPillar[0], along);
    const baseY = lerp(min(hoodBase[1], beltHeight + 0.05), min(trunkBase[1], beltHeight + 0.08), along) - 0.03;
    const topRound = max(0, up - 0.84) / 0.16;
    return [
      lerp(beltHalfWidth, rail[0], up) + (cab.bow ?? 0.02) * sinCarModels(up * PI) - sideRounding * topRound * topRound,
      lerp(baseY, rail[1], up),
      lerp(baseZ, rail[2], up),
    ];
  };
  const makeScreen = (along: number, lowerCorner: number[], upperCorner: number[]) => (x: number, t: number) => {
    const edge = sidePoint(along, t);
    const y = lerp(lowerCorner[1], upperCorner[1], t);
    const z = lerp(lowerCorner[0], upperCorner[0], t);
    const x2 = x * x;
    return [x * edge[0], lerp(y, edge[1], x2), lerp(z, edge[2], x2)];
  };
  const windshield = makeScreen(0, hoodBase, roofFront);
  const rearScreen = makeScreen(1, trunkBase, roofRear);
  const windshieldWidth = cab.windshieldWidth ?? 0.9;
  const rearScreenWidth = cab.rearScreenWidth ?? 0.87;
  const screenRows = byDetail(linspace(0, 1, 4), [0, 0.5, 1], [0, 1]);
  const xSamples = (halfSpan: number) => byDetail(linspace(-halfSpan, halfSpan, 8), linspace(-halfSpan, halfSpan, 4), [-halfSpan, 0, halfSpan]);
  const sideRows = byDetail(linspace(0, 1, 10), linspace(0, 1, 6), [0, 1]);
  const pillarRows = byDetail([0, 0.2, 0.4, 0.6, 0.8, 0.86, 0.92, 0.97, 1], [0, 0.4, 0.84, 0.93, 1], [0, 0.86, 1]);
  const rearGlassRange = cab.rearGlassRange || [0.05, 0.96];
  const frontGlassRange = [0, 0.965];
  for (const [windowSurface, glassWidth, glassRange, isBlind] of [
    [windshield, windshieldWidth, frontGlassRange, 0],
    [rearScreen, rearScreenWidth, rearGlassRange, cab.blind],
  ] as [windowSurface: SurfaceAt, glassWidth: number, glassRange: number[], isBlind: number | undefined][]) {
    const rows = isBlind ? [0, 1] : screenRows.map((t: number) => lerp(glassRange[0], glassRange[1], t));
    if (isBlind) {
      addLoftSurface(mesh, xSamples(1), isLow ? [0, 1] : pillarRows, windowSurface, paint, cabinCenter);
    } else {
      addLoftSurface(mesh, xSamples(glassWidth), rows, windowSurface, glassMaterial, cabinCenter);
      for (const side of [1, -1]) {
        addLoftSurface(
          mesh,
          byDetail([glassWidth * side, ((glassWidth + 1) / 2) * side, side], [glassWidth * side, side], [glassWidth * side, side]),
          isLow ? [0, 1] : pillarRows,
          windowSurface,
          paint,
          cabinCenter,
        );
      }
      const addBand = (from: number, to: number, material: SurfaceMaterial) =>
        to > from + 0.001 && addLoftSurface(mesh, xSamples(glassWidth), [from, to], windowSurface, material, cabinCenter);
      addBand(glassRange[1], 1, windowSurface == windshield ? glassSealColor : paint);
      addBand(0, glassRange[0], paint);
      if (!isLow) {
        const addSeal = (x0: number, x1: number, t0: number, t1: number) =>
          addLoftSurface(
            mesh,
            abs(x1 - x0) > 0.2 ? xSamples(glassWidth) : [x0, x1],
            byDetail(linspace(t0, t1, t1 - t0 > 0.5 ? 4 : 1), [t0, t1], 0 as unknown as number[]),
            windowSurface,
            glassSealColor,
            cabinCenter,
            0.003,
          );
        for (const side of [1, -1]) {
          addSeal((glassWidth + 0.004) * side, (glassWidth - 0.03) * side, glassRange[0], glassRange[1]);
        }
        addSeal(-glassWidth, glassWidth, glassRange[0], glassRange[0] + 0.05);
        addSeal(-glassWidth, glassWidth, glassRange[1] - 0.045, glassRange[1]);
      }
    }
  }
  // The hero model has a real interior. Leave apertures in its door skins
  // instead of layering the window and its rubber backing on solid metal.
  if (!cab.clearPanes) for (const side of [1, -1]) {
    addLoftSurface(
      mesh,
      sideRows,
      pillarRows,
      (along: number, up: number) => {
        const point = sidePoint(along, up);
        return [side * point[0], point[1], point[2]];
      },
      paint,
      cabinCenter,
    );
  }
  const roofCrown = cab.crown ?? 0.045;
  addLoftSurface(
    mesh,
    byDetail(
      [-1, -0.97, -0.9, -0.78, -0.55, -0.28, 0, 0.28, 0.55, 0.78, 0.9, 0.97, 1],
      [-1, -0.93, -0.75, -0.4, 0, 0.4, 0.75, 0.93, 1],
      [-1, -0.7, 0, 0.7, 1],
    ),
    byDetail(linspace(0, 1, 10), linspace(0, 1, 6), [0, 0.5, 1]),
    (x: number, along: number) => {
      const edge = sidePoint(along, 1);
      const absX = abs(x);
      const bell = 4 * along * (1 - along);
      const bellRoot = sqrt(max(0, bell));
      return [
        x * edge[0],
        edge[1] + (roofDrop + roofCrown * bellRoot) * (1 - Math.pow(absX, 2 + 0.8 * bell)),
        lerp(windshield(x, 1)[2], rearScreen(x, 1)[2], along),
      ];
    },
    paint,
    [0, hoodBase[1], cabinCenter[2]],
  );
  const alongForZ = (z: number, up: number) => {
    const zFront = sidePoint(0, up)[2];
    const zRear = sidePoint(1, up)[2];
    return clamp((z - zFront) / (zRear - zFront), 0, 1);
  };
  const glassBottom = cab.glassBottom ?? 0.13;
  const glassTop = cab.glassTop ?? 0.84;
  const addWindow = (outline: WindowOutline, material: SurfaceMaterial, upFrom: number, upTo: number, inflate: number, segments: number) => {
    const edgeLine = (corner: WindowOutline) =>
      typeof corner[2] == 'number'
        ? (up: number) => lerp(corner[0] as number, corner[1] as number, clamp((up - glassBottom) / (glassTop - glassBottom), -0.2, 1.2))
        : 0;
    const frontEdge = edgeLine([outline[0], outline[1], 1]);
    const rearEdge = outline[4] || edgeLine([outline[2], outline[3], 1]);
    for (const side of [1, -1]) {
      addLoftSurface(
        mesh,
        linspace(0, 1, segments),
        isLow ? [upFrom, upTo] : byDetail([upFrom, ...linspace(upFrom, upTo, 5).slice(1, -1), upTo], [upFrom, (upFrom + upTo) / 2, upTo]),
        (u: number, up: number) => {
          const z = lerp((frontEdge as (up: number) => number)(up), (rearEdge as (up: number) => number)(up), u);
          const point = sidePoint(alongForZ(z, up), up);
          return [side * point[0], point[1], z];
        },
        material,
        cabinCenter,
        inflate,
      );
    }
  };
  const windows = cab.windows || [];
  if (cab.clearPanes) {
    for (const [bottom,top] of [[0,glassBottom],[glassTop,1]]) {
      for (const side of [-1,1]) addLoftSurface(mesh,sideRows,linspace(bottom,top,3),(along,t)=>{
        const [x,y,z]=sidePoint(along,t);
        return [side*x,y,z];
      },paint,cabinCenter);
    }
    const front=(up:number)=>sidePoint(0,up)[2],rear=(up:number)=>sidePoint(1,up)[2];
    let last=[front(glassBottom),front(glassTop)];
    for(const [a,b,c,d] of windows) {
      addWindow([last[0],last[1],a,b],glassSealColor,glassBottom,glassTop,0,2);
      last=[c as number,d as number];
    }
    addWindow([last[0],last[1],rear(glassBottom),rear(glassTop)],paint,glassBottom,glassTop,0,2);
  }
  if (windows.length) {
    if (isLow) {
      for (const glass of cab.mergedWindows || [
        [windows[0][0], windows[0][1], windows[windows.length - 1][2], windows[windows.length - 1][3]],
      ]) {
        addWindow(glass, glassMaterial, glassBottom, glassTop, 0.012, 1);
      }
    } else {
      const firstWindow = windows[0];
      const lastWindow = windows[windows.length - 1];
      const frameWidth = 0.022;
      if (!cab.clearPanes) for (const frame of cab.windowFrames || [
        [
          (firstWindow[0] as number) + frameWidth * 1.5,
          (firstWindow[1] as number) + frameWidth * 1.6,
          (lastWindow[2] as number) - frameWidth,
          (lastWindow[3] as number) - frameWidth,
          lastWindow[4] && ((t: number) => (lastWindow[4] as (up: number) => number)(t) - frameWidth),
        ],
      ]) {
        addWindow(frame, glassSealColor, glassBottom - 0.035, glassTop + 0.035, 0.004, byDetail(8, 4));
      }
      if (cab.chrome) {
        for (const chromeLine of cab.windowFrames || [[(firstWindow[0] as number) + frameWidth, firstWindow[1], lastWindow[2], lastWindow[3]]]) {
          addWindow(chromeLine, chromeColor, glassBottom - 0.05, glassBottom - 0.028, 0.007, byDetail(8, 4));
        }
      }
      for (const glass of windows) {
        addWindow(glass, glassMaterial, glassBottom, glassTop, 0.007, byDetail(4, 2));
      }
    }
  }
  if (!isLow) {
    if (cab.cowl !== 0) {
      addLoftSurface(
        mesh,
        xSamples(0.9),
        [0, 1],
        (u: number, t: number) => {
          const point = windshield(u, 0.02);
          return [point[0], point[1] + 0.012 - 0.012 * t, point[2] - 0.02 + 0.12 * t];
        },
        claddingColor,
        [0, 0.3, hoodBase[0]],
      );
    }
    for (const [from, to] of cab.wipers || [
      [-0.62, 0.05],
      [-0.02, 0.72],
    ]) {
      for (const [fromX, toX, width, lift] of [
        [from, to, 0.012, 0.03],
        [from + (to - from) * 0.1, from + (to - from) * 0.55, 0.02, 0.018],
      ]) {
        addLoftSurface(
          mesh,
          [0, 1],
          [0, 1],
          (u: number, t: number) => windshield(lerp(fromX, toX, u), 0.03 + 0.085 * u * (width < 0.015 ? 1 : 0.7) + width * t),
          underbodyColor,
          cabinCenter,
          lift,
        );
      }
    }
  }
  const mirrorZ = cab.mirrorZ ?? hoodBase[0] - frontPillar[0] - 0.12;
  const mirrorX = cab.mirrorX ?? beltHalfWidth + 0.13;
  const mirrorY = cab.mirrorY ?? hoodBase[1] + 0.12;
  const mirrorScale = cab.mirrorScale || 1;
  for (const side of [1, -1]) {
    if (isLow) {
      mesh.box(side * mirrorX, mirrorY - 0.07 * mirrorScale, mirrorZ, 0.2, 0.14 * mirrorScale, 0.1, cab.mirrorPaint || paint);
    } else {
      addSuperEllipsoid(
        mesh,
        side * mirrorX,
        mirrorY,
        mirrorZ,
        0.095,
        0.064 * mirrorScale,
        0.058,
        cab.mirrorPaint || paint,
        byDetail(12, 8),
        byDetail(6, 4),
        0.55,
        -0.012,
      );
      addQuad(
        mesh,
        [
          [side * -0.078, -0.047 * mirrorScale],
          [side * 0.078, -0.047 * mirrorScale],
          [side * 0.078, 0.047 * mirrorScale],
          [side * -0.078, 0.047 * mirrorScale],
        ].map(([dx, dy]) => [side * mirrorX + dx, mirrorY + dy, mirrorZ - 0.061]),
        [0, 0, -1],
        [0.62, 0.64, 0.68, 0.64],
      );
      mesh.box(side * (mirrorX - 0.13), mirrorY - 0.075 * mirrorScale, mirrorZ + 0.005, 0.17, 0.035, 0.06, glassSealColor);
      if (!spec.old) {
        mesh.box(side * (mirrorX + 0.035), mirrorY - 0.012, mirrorZ + 0.052, 0.12, 0.012, 0.012, [0.55, 0.24, 0.03, 0.5]);
      }
    }
  }
  body.windshield = windshield;
  body.rearScreen = rearScreen;
  body.cabinSidePoint = sidePoint;
  body.rail = roofRail;
  body.pan = addWindow;
  body.glassMaterial = glassMaterial;
  body.alongForZ = alongForZ;
  body.cabinCenter = cabinCenter;
  body.roofY = (z: number) => {
    const along = clamp((roofFront[0] - z) / (roofFront[0] - roofRear[0]), 0, 1);
    return roofRail(along)[1] + roofDrop + roofCrown * sqrt(4 * along * (1 - along));
  };
}
