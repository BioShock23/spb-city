import { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** сетка корабля с алыми парусами: корпус, мачты, паруса, команда */
export function buildScarletSailsShip() {
  const ship = new MeshBuilder();
  const hullColor = [52, 36, 28];
  const goldColor = [196, 150, 72];
  const woodColor = [126, 88, 54];
  const ironColor = [30, 28, 28];
  const sailScarlet = [206, 14, 24];
  const lampGlow = [255, 206, 140];
  const halfBeamAt = (x: number) => 4.1 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x + 1) / (x > -1 ? 17.6 : 19), x > -1 ? 2.6 : 4.5)), 0.6);
  const deckHeightAt = (x: number) => 1.5 + Math.pow((x + 1) / 17, 2) * 1.5;
  const hullSections = [];
  for (let i = 0; i <= 22; i++) {
    const x = -16 + (i * 32) / 22;
    const beam = Math.max(0.14, halfBeamAt(x));
    hullSections.push([x, beam * 0.93, beam, deckHeightAt(x) + 0.9]);
  }
  ship.hull(hullSections, -2.1, hullColor, {
    belowWaterlineColor: [70, 34, 26],
    deck: woodColor,
  });
  for (const side of [1, -1]) {
    for (let i = 0; i < 22; i++) {
      const section = hullSections[i];
      const nextSection = hullSections[i + 1];
      ship
        .bar(
          section[0],
          section[3] - 1.05,
          side * (section[2] + 0.02),
          nextSection[0],
          nextSection[3] - 1.05,
          side * (nextSection[2] + 0.02),
          0.17,
          15,
          goldColor,
        )
        .bar(section[0], section[3], side * section[2], nextSection[0], nextSection[3], side * nextSection[2], 0.1, 15, goldColor);
    }
    for (let i = 0; i < 8; i++) {
      const x = -10.5 + i * 2.7;
      ship.box(x, deckHeightAt(x) - 0.75, side * (halfBeamAt(x) + 0.02), 0.7, 0.62, 0.12, 18, ironColor);
    }
  }
  ship.box(-15.9, 0.5, 0, 0.3, 2.8, 4.6, 15, hullColor);
  for (let i = 0; i < 5; i++) {
    ship.box(-16.08, 1.6, -1.7 + i * 0.85, 0.08, 0.8, 0.6, 19, lampGlow);
  }
  ship.box(-16.1, 2.75, 0, 0.1, 0.22, 4.4, 11, [255, 190, 70]);
  ship
    .box(-10, deckHeightAt(-10) + 0.9, 0, 5, 1.5, 4, 15, woodColor)
    .box(-10, deckHeightAt(-10) + 2.4, 0, 5.4, 0.16, 4.4, 15, goldColor)
    .box(1, deckHeightAt(1) + 0.9, 0, 3, 0.8, 2.2, 15, woodColor);
  ship.bar(14, 3.2, 0, 24, 7.2, 0, 0.26, 15, woodColor, 0.12);
  const bowspritTip = [23.6, 7.1];
  const addSquareSail = (mastX: number, lowY: number, highY: number, halfWidthLow: number, halfWidthHigh: number, billow: number) => {
    for (const layer of [0, 1]) {
      const verts = [];
      for (let row = 0; row <= 5; row++) {
        for (let col = 0; col <= 7; col++) {
          const u = (col / 7) * 2 - 1;
          const v = row / 5;
          const halfWidth = halfWidthLow + (halfWidthHigh - halfWidthLow) * v;
          const bulge = (1 - u * u) * Math.sin(Math.PI * (0.12 + 0.8 * v));
          const sag = (1 - v) * (1 - u * u) * -0.5 + (1 - v) * 0.5;
          verts.push(
            ship.addVertex(
              mastX + billow * bulge + layer * 0.03,
              lowY + (highY - lowY) * v + sag * 0.7,
              u * halfWidth,
              1,
              -0.25 * (0.5 - v) * 2,
              ((u * billow * 1.1) / halfWidth) * 2,
              26,
              sailScarlet,
              u * halfWidth,
              v,
            ),
          );
        }
      }
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 7; col++) {
          const base = row * 8 + col;
          ship.addQuad(verts[base], verts[base + 1], verts[base + 7 + 2], verts[base + 7 + 1]);
        }
      }
    }
  };
  const addJib = (head: number[], tack: number[], clew: number[]) => {
    let previous = null;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const belly = Math.sin(Math.PI * t) * 0.7;
      const leftPoint = [head[0] + (tack[0] - head[0]) * t, head[1] + (tack[1] - head[1]) * t];
      const rightPoint = [clew[0] + (tack[0] - clew[0]) * t, clew[1] + (tack[1] - clew[1]) * t];
      const strip = [
        ship.addVertex(leftPoint[0], leftPoint[1], 0, 0.2, 0, 1, 26, sailScarlet, 0, t),
        ship.addVertex((leftPoint[0] + rightPoint[0]) / 2, (leftPoint[1] + rightPoint[1]) / 2, belly, 0.2, 0, 1, 26, sailScarlet, 2, t),
        ship.addVertex(rightPoint[0], rightPoint[1], 0, 0.2, 0, 1, 26, sailScarlet, 4, t),
      ];
      if (previous) {
        ship.addQuad(previous[0], previous[1], strip[1], strip[0]);
        ship.addQuad(previous[1], previous[2], strip[2], strip[1]);
      }
      previous = strip;
    }
  };
  const addRope = (from: number[], to: number[]) => ship.bar(from[0], from[1], from[2] || 0, to[0], to[1], to[2] || 0, 0.045, 23, ironColor);
  for (const [mastX, mastHeight] of [
    [6.4, 28],
    [-4.4, 30],
  ]) {
    const deckY = deckHeightAt(mastX);
    ship
      .bar(mastX, deckY, 0, mastX, deckY + 15, 0, 0.34, 15, woodColor, 0.26)
      .bar(mastX, deckY + 14, 0, mastX, deckY + mastHeight, 0, 0.2, 15, woodColor, 0.07)
      .box(mastX, deckY + 12.6, 0, 1.7, 0.2, 2.2, 15, woodColor);
    const sailScale = mastHeight > 29 ? 1.05 : 1;
    for (const [lowOffset, highOffset, halfWidthLow, halfWidthHigh, billow] of [
      [5.2, 11.4, 6.9, 7.2, 1.9],
      [12.2, 17.6, 6.6, 5.9, 1.7],
      [18.2, 22.4, 5.4, 4.6, 1.25],
      [22.9, 26, 4.1, 3.2, 0.8],
    ]) {
      addSquareSail(mastX + 0.5, deckY + lowOffset * sailScale, deckY + highOffset * sailScale, halfWidthLow, halfWidthHigh, billow);
      ship.bar(
        mastX + 0.45,
        deckY + highOffset * sailScale + 0.12,
        -halfWidthHigh - 0.7,
        mastX + 0.45,
        deckY + highOffset * sailScale + 0.12,
        halfWidthHigh + 0.7,
        0.13,
        15,
        woodColor,
        0.13,
      );
    }
    ship.bar(mastX + 0.45, deckY + 5 * sailScale, -7.4, mastX + 0.45, deckY + 5 * sailScale, 7.4, 0.05, 23, ironColor);
    for (const side of [1, -1]) {
      for (const shroudOffset of [-2.4, -1.2, 0]) {
        addRope(
          [mastX + shroudOffset, deckHeightAt(mastX + shroudOffset) + 0.9, side * halfBeamAt(mastX + shroudOffset)],
          [mastX, deckY + 12.8, side * 0.6],
        );
      }
      for (let k = 1; k < 7; k++) {
        const t = k / 7.5;
        const z = side * (halfBeamAt(mastX) * (1 - t) + 0.6 * t);
        const y = deckHeightAt(mastX) + 0.9 + t * (deckY + 11.9 - deckHeightAt(mastX) - 0.9);
        addRope([mastX - 2.4 * (1 - t), y, z], [mastX, y, z]);
      }
    }
    ship.box(mastX - 0.75, deckY + mastHeight - 0.6, 0, 1.5, 0.8, 0.03, 26, sailScarlet);
  }
  addJib([22.6, 6.8], [7.2, 23.5], [13, 6]);
  addJib([18.6, 5.4], [7, 17.8], [9.6, 5]);
  addJib([-5, 6.4], [-5.2, 20], [-15.6, 8.4]);
  ship.bar(-4.8, deckHeightAt(-4) + 4, 0, -16.6, deckHeightAt(-4) + 5.6, 0, 0.14, 15, woodColor, 0.1);
  addRope(bowspritTip, [6.4, 28]);
  addRope([20, 5.7], [6.4, 17]);
  addRope([6.4, 28], [-4.4, 30.5]);
  addRope([-4.4, 30.5], [-15.6, 3.6]);
  addRope([6.4, 14], [-4.4, 3]);
  for (const [stayFrom, stayTo, lampCount] of [
    [bowspritTip, [6.4, 28], 16],
    [[6.4, 28], [-4.4, 30.5], 9],
    [[-4.4, 30.5], [-15.6, 3.6], 20],
  ] satisfies [stayFrom: number[], stayTo: number[], lampCount: number][]) {
    for (let i = 1; i < lampCount; i++) {
      const t = i / lampCount;
      ship.ball(
        stayFrom[0] + (stayTo[0] - stayFrom[0]) * t,
        stayFrom[1] + (stayTo[1] - stayFrom[1]) * t - 0.12,
        0,
        0.1,
        0.1,
        0.1,
        19,
        lampGlow,
        5,
      );
    }
  }
  for (let i = 1; i < 22; i += 2) {
    for (const side of [1, -1]) {
      ship.ball(hullSections[i][0], hullSections[i][3] + 0.22, side * hullSections[i][2], 0.09, 0.09, 0.09, 19, lampGlow, 5);
    }
  }
  for (const [sailorX, sailorZ] of [
    [-12, 1.2],
    [-7, -1.4],
    [2.5, 1.6],
    [9, -1],
    [11, 0.8],
  ]) {
    ship.man(sailorX, deckHeightAt(sailorX) + 0.9, sailorZ, 1.1, 15, [42, 52, 74]);
  }
  return ship;
}
