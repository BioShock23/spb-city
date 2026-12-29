import { addColumn, trimWhite } from '../kit.ts';
import { GILT_COLOR, addFlatPolygon, addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { wallDepth } from './dimensions.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { FacadeLayout } from './facade-layout.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

/** скруглённый верх проёма с белой каймой */
const addArchCurve = (builder: MeshBuilder, archX: number, archTop: number, radius: number) => {
  const soffitZ = wallDepth + 0.02;
  const arcSegments = 8;
  for (let i = 0; i < arcSegments; i++) {
    const fromAngle = (i / arcSegments) * Math.PI;
    const toAngle = ((i + 1) / arcSegments) * Math.PI;
    const arcPoints = [
      [archX + Math.cos(fromAngle) * radius, archTop - radius + Math.sin(fromAngle) * radius],
      [archX + Math.cos(toAngle) * radius, archTop - radius + Math.sin(toAngle) * radius],
    ];
    const archVertex = (point: number[], y: number | null, z: number, normal?: number[]) =>
      builder.addVertex(point[0], y ?? point[1], z, ...((normal || [0, 0, 1]) as Vec3), 15, trimWhite, point[0], y ?? point[1]);
    builder.addQuad(
      archVertex(arcPoints[0], null, soffitZ),
      archVertex(arcPoints[0], 9.1, soffitZ),
      archVertex(arcPoints[1], 9.1, soffitZ),
      archVertex(arcPoints[1], null, soffitZ),
    );
    const soffitNormal = [-Math.cos(fromAngle), -Math.sin(fromAngle), 0];
    builder.addQuad(
      archVertex(arcPoints[0], null, 0.05, soffitNormal),
      archVertex(arcPoints[0], null, soffitZ, soffitNormal),
      archVertex(arcPoints[1], null, soffitZ, soffitNormal),
      archVertex(arcPoints[1], null, 0.05, soffitNormal),
    );
    const rimPoints = [fromAngle, toAngle].map((angle) => [
      archX + Math.cos(angle) * (radius + 0.45),
      archTop - radius + Math.sin(angle) * (radius + 0.45),
    ]);
    builder.addQuad(
      archVertex(arcPoints[0], null, soffitZ + 0.2),
      archVertex(rimPoints[0], null, soffitZ + 0.2),
      archVertex(rimPoints[1], null, soffitZ + 0.2),
      archVertex(arcPoints[1], null, soffitZ + 0.2),
    );
  }
};

/** тёмная глубина проёма, у левых ворот с калиткой */
const addGateBack = (builder: MeshBuilder, archX: number, archTop: number, radius: number) => {
  const gateBackColor = [20, 22, 24];
  const addGatePanel = (left: number, right: number, bottom: number, topY: number) =>
    addFlatPolygon(
      builder,
      [
        [left, bottom],
        [right, bottom],
        [right, topY],
        [left, topY],
      ],
      0.06,
      gateBackColor,
    );
  if (archX < -1) {
    addGatePanel(archX - radius, archX - 1.2, 0, archTop);
    addGatePanel(archX + 1.2, archX + radius, 0, archTop);
    addGatePanel(archX - 1.2, archX + 1.2, 3, archTop);
  } else {
    addGatePanel(archX - radius, archX + radius, 0, archTop);
  }
};

/** решётка ворот */
const addGateBars = (builder: MeshBuilder, archX: number, archWidth: number, archTop: number, radius: number) => {
  const ironColor = [30, 32, 34];
  const gateZ = wallDepth + 0.45;
  const doorBottom = archX < -1 ? 3.3 : 0.15;
  for (let barOffset = -radius + 0.2; barOffset <= radius - 0.19; barOffset += 0.42) {
    const barTop = archTop - radius + Math.sqrt(Math.max(0, radius * radius - barOffset * barOffset)) - 0.7;
    if ((archX < -1 && Math.abs(barOffset) < 1.3) || barTop > 0.3) {
      const barBottom = archX < -1 && Math.abs(barOffset) < 1.3 ? doorBottom : 0.15;
      addWallSlab(
        builder,
        archX + barOffset,
        barBottom,
        0.08,
        Math.max(0.2, barTop - barBottom),
        gateZ - 0.04,
        gateZ + 0.04,
        ironColor,
        23,
        0,
      );
    }
  }
  for (const railY of [doorBottom, archTop - radius - 0.2]) {
    addWallSlab(builder, archX, railY, archWidth - 0.2, 0.14, gateZ - 0.04, gateZ + 0.05, ironColor, 23, 0);
  }
};

/** золотой двуглавый орёл на воротах */
const addGateEagle = (builder: MeshBuilder, archX: number, archTop: number) => {
  const gateZ = wallDepth + 0.45;
  const eagleScale = archX ? 0.8 : 1;
  const eagleY = archTop - (archX ? 2.1 : 2.4);
  for (const side of [1, -1]) {
    addFlatPolygon(
      builder,
      ((wing) => [wing[0], ...(side > 0 ? wing.slice(1) : wing.slice(1).reverse())])(
        [
          [0, 0.1],
          [0, -0.55],
          [0.35, -0.75],
          [0.3, -0.2],
          [0.75, -0.35],
          [1.05, 0.1],
          [1.15, 0.7],
          [0.7, 0.5],
          [0.3, 0.5],
          [0.42, 1],
          [0.12, 1.05],
          [0, 0.8],
        ].map(([px, py]) => [archX + side * px * eagleScale, eagleY + py * eagleScale]),
      ),
      gateZ + 0.07,
      GILT_COLOR,
    );
  }
  addMedallion(builder, archX, eagleY + 1.35 * eagleScale, gateZ + 0.06, 0.25 * eagleScale, 0.25 * eagleScale);
};

/** трое ворот главного фасада */
export const addGates = (builder: MeshBuilder, { arches }: FacadeLayout) => {
  for (const [archX, archWidth, archTop] of arches) {
    const radius = archWidth / 2;
    addArchCurve(builder, archX, archTop, radius);
    addGateBack(builder, archX, archTop, radius);
    addGateBars(builder, archX, archWidth, archTop, radius);
    addGateEagle(builder, archX, archTop);
    addMedallion(builder, archX, archTop + 0.2, wallDepth + 0.25, 0.65, 0.55);
    for (const side of [1, -1]) {
      addColumn(builder, archX + side * (radius + 0.28), 0, wallDepth + 0.1, 0.24, archTop - radius, trimWhite, GILT_COLOR, 5);
    }
  }
};
