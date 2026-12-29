import { addBalustrade, addColumn, addPediment, addWindow, archOutline, statuePatina, trimWhite } from './kit.js';
import { addRoofFigure } from '../../../shared/landmarks/statues.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { GILT_COLOR, addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.js';

export const addUrn = (builder, x, y, z, scale, color = statuePatina) =>
  builder.lathe(
    x,
    y,
    z,
    [
      [0.3 * scale, 0],
      [0.13 * scale, 0.3 * scale],
      [0.44 * scale, 0.75 * scale],
      [0.5 * scale, 1.1 * scale],
      [0.3 * scale, 1.3 * scale],
      [0.38 * scale, 1.5 * scale],
      [0.16 * scale, 1.72 * scale],
      [0.01, 2 * scale],
    ],
    15,
    color,
    {
      segments: 7,
    },
  );

export const addRoofStatue = (builder, x, y, z, statueHeight, color = statuePatina, pose = 0, material = 15) =>
  addRoofFigure(builder, x, y, z, statueHeight, material, color, pose);

/** фасады Зимнего: арки, колонны, окна, статуи на крыше */
export function buildWinterPalaceFacades(builder, edges) {
  if (!edges || !edges.length) {
    return builder;
  }
  const wallGreen = [92, 143, 122];
  const plinthColor = [206, 200, 188];
  const wallDepth = 0.36;
  const pedestalHeight = 1.5;
  const firstFloorTop = 8;
  const upperColumnBase = 10.6;
  const corniceBase = 19.9;
  const roofBase = 22.1;
  const isConvexTurn = (edge, nextEdge) =>
    (edge[2] - edge[0]) * (nextEdge[3] - nextEdge[1]) - (edge[3] - edge[1]) * (nextEdge[2] - nextEdge[0]) > 0;
  let ornamentCounter = 0;
  edges.forEach((edge, edgeIndex) => {
    const [x0, y0, x1, y1] = edge;
    const edgeLength = vectorLength(x1 - x0, y1 - y0);
    if (edgeLength < 1) {
      return;
    }
    const isStartConvex = isConvexTurn(edges[(edgeIndex + edges.length - 1) % edges.length], edge);
    const isEndConvex = isConvexTurn(edge, edges[(edgeIndex + 1) % edges.length]);
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    const halfLength = edgeLength / 2;
    const isMainFront = edgeLength > 70;
    const isPlainFront = x0 + x1 > -160 && midX > -80 && midX < -5 && midY > 165 && midY < 255;
    builder.at(midX, midY, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI);
    const windowOffsets = [];
    const columnOffsets = [];
    const pediments = [];
    const archOffsets = [];
    if (isMainFront) {
      for (const side of [1, -1]) {
        pediments.push([side * 31, 5]);
        archOffsets.push(side * 9.8);
        columnOffsets.push(
          side * 37.4,
          side * 36.1,
          side * 33.2,
          side * 28.8,
          side * 24.6,
          side * 13.6,
          side * 12.2,
          side * 7.2,
          side * 5.8,
        );
      }
      archOffsets.push(0);
      for (const side of [1, -1]) {
        windowOffsets.push(side * 34.9, side * 31, side * 26.7, side * 22.3, side * 19, side * 15.7);
      }
    } else if (!(edgeLength < 3.2)) {
      const bayCount = Math.max(1, Math.round((edgeLength - 1) / 4.15));
      const bayWidth = (edgeLength - 1.6) / bayCount;
      const hasDenseColumns = midY > 195 || edgeLength < 17;
      for (let i = 0; i < bayCount; i++) {
        windowOffsets.push(-halfLength + 0.8 + (i + 0.5) * bayWidth);
      }
      if (edgeLength > 5.6 && !isPlainFront) {
        for (let i = 0; i <= bayCount; i++) {
          if ((i == 0 && !isStartConvex) || (i == bayCount && !isEndConvex) || (i && i < bayCount && !hasDenseColumns && i % 3)) {
            continue;
          }
          const x = -halfLength + 0.8 + i * bayWidth;
          columnOffsets.push(i == 0 ? x + 0.15 : i == bayCount ? x - 0.15 : x);
        }
        if (edgeLength > 14 && isStartConvex && isEndConvex && bayCount > 2) {
          for (const side of [1, -1]) {
            columnOffsets.push(side * (halfLength - 2.15));
          }
        }
        if (edgeLength > 11 && edgeLength < 17 && isStartConvex && isEndConvex) {
          pediments.push([0, 4.6]);
        }
      }
    }
    const arches = archOffsets.map((x) => [x, x ? 4 : 5.6, x ? 7.7 : 8.7]).sort((archA, archB) => archA[0] - archB[0]);
    let segmentStart = -halfLength - (isStartConvex ? wallDepth : 0);
    const wallEnd = halfLength + (isEndConvex ? wallDepth : 0);
    const addWallStrip = (fromX, toX, bottom, stripHeight, color, faces) =>
      toX - fromX > 0.02 && addWallSlab(builder, (fromX + toX) / 2, bottom, toX - fromX, stripHeight, 0, wallDepth, color, faces, 1);
    for (const [archX, archWidth] of [...arches, [wallEnd, 0]]) {
      addWallStrip(segmentStart, archX - archWidth / 2, 0, firstFloorTop, wallGreen);
      if (archX - archWidth / 2 - segmentStart > 0.1) {
        addWallSlab(
          builder,
          (segmentStart + archX - archWidth / 2) / 2,
          0,
          archX - archWidth / 2 - segmentStart,
          0.95,
          0,
          wallDepth + 0.14,
          plinthColor,
          2,
          3,
        );
      }
      segmentStart = archX + archWidth / 2;
    }
    for (const [from, to] of isMainFront
      ? [
          [-halfLength - wallDepth, -11.8],
          [-7.8, -2.8],
          [2.8, 7.8],
          [11.8, halfLength + wallDepth],
        ]
      : [[-halfLength - (isStartConvex ? wallDepth : 0), wallEnd]]) {
      addWallStrip(from, to, firstFloorTop, 1.1, wallGreen);
    }
    addWallSlab(
      builder,
      (wallEnd - halfLength - (isStartConvex ? wallDepth : 0)) / 2,
      9.1,
      wallEnd + halfLength + (isStartConvex ? wallDepth : 0),
      roofBase - 10.1,
      0,
      wallDepth,
      wallGreen,
      15,
      1,
    );
    for (const [archX, archWidth, archTop] of arches) {
      const radius = archWidth / 2;
      const soffitZ = wallDepth + 0.02;
      const arcSegments = 8;
      for (let i = 0; i < arcSegments; i++) {
        const fromAngle = (i / arcSegments) * Math.PI;
        const toAngle = ((i + 1) / arcSegments) * Math.PI;
        const arcPoints = [
          [archX + Math.cos(fromAngle) * radius, archTop - radius + Math.sin(fromAngle) * radius],
          [archX + Math.cos(toAngle) * radius, archTop - radius + Math.sin(toAngle) * radius],
        ];
        const archVertex = (point, y, z, normal) =>
          builder.addVertex(point[0], y ?? point[1], z, ...(normal || [0, 0, 1]), 15, trimWhite, point[0], y ?? point[1]);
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
      const gateBackColor = [20, 22, 24];
      const addGatePanel = (left, right, bottom, topY) =>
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
      {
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
      }
      addMedallion(builder, archX, archTop + 0.2, wallDepth + 0.25, 0.65, 0.55);
      for (const side of [1, -1]) {
        addColumn(builder, archX + side * (radius + 0.28), 0, wallDepth + 0.1, 0.24, archTop - radius, trimWhite, GILT_COLOR, 5);
      }
    }
    const addCornice = (y, corniceHeight, depth, color = trimWhite) =>
      addWallSlab(
        builder,
        (wallEnd - halfLength - (isStartConvex ? wallDepth : 0)) / 2,
        y,
        wallEnd + halfLength + (isStartConvex ? wallDepth : 0) + (depth - wallDepth) * 2 * (isStartConvex && isEndConvex ? 1 : 0),
        corniceHeight,
        0,
        depth,
        color,
        15,
        6 | (isStartConvex || isEndConvex ? 1 : 0),
      );
    if (!isMainFront) {
      addCornice(firstFloorTop, 0.45, wallDepth + 0.14);
    } else {
      let cursor = -halfLength - wallDepth;
      for (const [columnX, columnWidth] of [...arches, [halfLength + wallDepth, 0]]) {
        addWallSlab(
          builder,
          (cursor + columnX - columnWidth / 2) / 2,
          firstFloorTop,
          columnX - columnWidth / 2 - cursor,
          0.45,
          0,
          wallDepth + 0.14,
          trimWhite,
        );
        cursor = columnX + columnWidth / 2;
      }
    }
    addCornice(9.1, 0.5, wallDepth + 0.42);
    addCornice(9.6, 0.28, wallDepth + 0.1);
    addCornice(corniceBase, 0.5, wallDepth + 0.16);
    addCornice(21.1, 0.45, wallDepth + 0.5);
    addCornice(21.55, 0.55, wallDepth + 0.8);
    const pilasterFront = wallDepth + 0.58;
    columnOffsets.sort((a, b) => a - b);
    for (const x of columnOffsets) {
      addWallSlab(builder, x, 0, 1.14, pedestalHeight, wallDepth, pilasterFront + 0.6, trimWhite, 15, 3);
      addColumn(builder, x, pedestalHeight, pilasterFront, 0.46, firstFloorTop - pedestalHeight);
      addColumn(builder, x, upperColumnBase, pilasterFront, 0.46, corniceBase - upperColumnBase);
      addWallSlab(builder, x, firstFloorTop, 1.2, 1.1, wallDepth, pilasterFront + 0.6, trimWhite);
      addWallSlab(builder, x, 9.1, 1.5, 0.5, wallDepth, pilasterFront + 0.85, trimWhite);
      addWallSlab(builder, x, 9.6, 1.2, 1, wallDepth, pilasterFront + 0.6, trimWhite, 15, 3);
      addWallSlab(builder, x, corniceBase, 1.2, 1.2, wallDepth, pilasterFront + 0.6, trimWhite, 15, 5);
      addWallSlab(builder, x, 21.1, 1.6, 1, wallDepth, pilasterFront + 0.95, trimWhite);
    }
    windowOffsets.forEach((windowX, i) => {
      const wallZ = wallDepth;
      const alternate = (i + (edgeIndex & 1)) % 2;
      if (!isMainFront || Math.abs(windowX) > 14) {
        addWindow(builder, windowX, 2.3, 1.75, 3.9, wallZ, {
          r: 0.6,
          uv: [3, 6],
          sill: 1,
        });
        addMedallion(builder, windowX, 6.75, wallZ + 0.12, 0.62, 0.42);
        addFlatPolygon(builder, archOutline(windowX, 0.12, 1.3, 0.75, 0.6, 4), wallDepth + 0.16, [34, 36, 40]);
      }
      addWindow(builder, windowX, 11, 1.65, 3.7, wallZ, {
        uv: [2, 5],
        sill: 1,
      });
      addWallSlab(builder, windowX, 14.9, 2.7, 0.26, wallZ, wallZ + 0.4, trimWhite);
      addPediment(builder, windowX, 15.16, 2.8, 0.85, wallZ, wallZ + 0.34, trimWhite, !alternate);
      addMedallion(builder, windowX, 15.45, wallZ + 0.34, 0.6, 0.4);
      addWindow(builder, windowX, 16.9, 1.5, 2.1, wallZ, {
        r: 0.3,
        uv: [3, 4],
      });
      addMedallion(builder, windowX, 19.3, wallZ + 0.1, 0.6, 0.36);
      addMedallion(builder, windowX, 16.35, wallZ + 0.06, 0.5, 0.24);
    });
    if (isMainFront) {
      for (const x of [0, 3.9, -3.9, 9.8, -9.8]) {
        addWindow(builder, x, 10.7, x ? 2 : 2.3, 4.6, wallDepth, {
          r: x ? 1 : 1.15,
          uv: [2, 5],
          frameWidth: 0.34,
        });
        addMedallion(builder, x, 15.7, wallDepth + 0.12, 0.8, 0.5);
        addWindow(builder, x, 16.8, x ? 1.9 : 2.2, 2.5, wallDepth, {
          r: 0.5,
          uv: [4, 5],
        });
        addMedallion(builder, x, 19.6, wallDepth + 0.1, 0.8, 0.4);
      }
    }
    for (const [x, width] of pediments) {
      addPediment(builder, x, 21.9, width, 1.5, wallDepth - 0.6, wallDepth + 1.25, trimWhite, 1);
      addPediment(builder, x, 21.9, width - 0.9, 1.1, wallDepth, wallDepth + 1.3, [196, 206, 194], 1);
      addMedallion(builder, x, 21.6, wallDepth + 1.3, 0.85, 1.05, GILT_COLOR, 0.25, 8);
    }
    if (isMainFront) {
      addWallSlab(builder, 0, roofBase, 14.6, 1.2, -0.6, wallDepth + 0.7, trimWhite, 15, 3);
      addPediment(builder, 0, roofBase + 1.2, 15.2, 3.6, -0.6, wallDepth + 1, trimWhite);
      addFlatPolygon(
        builder,
        [
          [-5.6, roofBase + 1.6],
          [5.6, roofBase + 1.6],
          [0, roofBase + 4.2],
        ],
        wallDepth + 1.04,
        wallGreen,
      );
      addMedallion(builder, 0, roofBase + 2.5, wallDepth + 1.05, 0.95, 0.95, [30, 32, 34], 0.05, 12);
      for (const [offsetX, offsetY, handWidth] of [
        [0, 0.62, 0.09],
        [0.42, 0.12, 0.09],
      ]) {
        builder.bar(
          0,
          roofBase + 2.5,
          wallDepth + 1.16,
          offsetX,
          roofBase + 2.5 + offsetY,
          wallDepth + 1.16,
          handWidth * 0.6,
          15,
          GILT_COLOR,
        );
      }
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        addWallSlab(
          builder,
          Math.cos(angle) * 0.76,
          roofBase + 2.44 + Math.sin(angle) * 0.76,
          0.12,
          0.12,
          wallDepth + 1.05,
          wallDepth + 1.12,
          GILT_COLOR,
          15,
          0,
        );
      }
      for (const side of [1, -1]) {
        addRoofStatue(builder, side * 4.4, roofBase + 2.6, 0, 1.35, statuePatina, side > 0 ? 1 : 0);
      }
      builder
        .lathe(
          0,
          roofBase + 4.7,
          0,
          [
            [1.1, 0],
            [0.9, 0.5],
            [1.05, 1],
            [0.7, 1.6],
            [0.15, 1.9],
          ],
          15,
          statuePatina,
          {
            segments: 10,
          },
        )
        .bar(0, roofBase + 6.4, 0, 0, roofBase + 13, 0, 0.09, 17, [214, 216, 214], 0.05);
    }
    const statueOffsets = columnOffsets.filter(
      (offset, index) =>
        !columnOffsets.some((other, otherIndex) => otherIndex < index && Math.abs(other - offset) < 2) &&
        !pediments.some((pediment) => Math.abs(pediment[0] - offset) < pediment[1] / 2) &&
        !(isMainFront && Math.abs(offset) < 8),
    );
    const solidSpans = [
      ...statueOffsets.map((offset) => [offset - 0.5, offset + 0.5]),
      ...pediments.map((pediment) => [pediment[0] - pediment[1] / 2, pediment[0] + pediment[1] / 2]),
    ];
    if (isMainFront) {
      solidSpans.push([-7.4, 7.4]);
    }
    solidSpans.sort((a, b) => a[0] - b[0]);
    let cursor = -halfLength;
    for (const [spanStart, spanEnd] of [...solidSpans, [halfLength, halfLength]]) {
      if (spanStart - cursor > 3.4 && !isPlainFront) {
        const middle = (spanStart + cursor) / 2;
        addBalustrade(builder, cursor, middle - 0.35, roofBase, 0.3);
        addBalustrade(builder, middle + 0.35, spanStart, roofBase, 0.3);
        builder.box(middle, roofBase, 0.3, 0.7, 1.15, 0.7, 15, trimWhite);
        addUrn(builder, middle, roofBase + 1.15, 0.3, 0.95);
      } else {
        addBalustrade(builder, cursor, spanStart, roofBase, 0.3);
      }
      cursor = Math.max(cursor, spanEnd);
    }
    for (const x of statueOffsets) {
      builder.box(x, roofBase, 0.35, 1, 1.3, 1, 15, trimWhite);
      if (ornamentCounter++ % 3 == 1) {
        addUrn(builder, x, roofBase + 1.3, 0.35, 1.15);
      } else {
        addRoofStatue(builder, x, roofBase + 1.3, 0.35, 1.5, statuePatina, ornamentCounter % 4);
      }
    }
    if (columnOffsets.length) {
      const addCollider = (fromX, toX) => {
        const start = builder.w(fromX, 1.5);
        const end = builder.w(toX, 1.5);
        builder.solids.push([start[0], -start[1], end[0], -end[1]]);
      };
      if (isMainFront) {
        addCollider(-halfLength, -12.6);
        addCollider(-7, halfLength);
      } else {
        addCollider(columnOffsets[0] - 0.6, columnOffsets[columnOffsets.length - 1] + 0.6);
      }
    }
  });
  return builder;
}
