import { addRoofStatue } from '../facade-kit/build-winter-palace-facades.ts';
import { addWindow, archOutline } from '../facade-kit/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { gildedColor, shopGlass } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** Казанский собор с куполом и колоннадами */
export function buildKazanCathedral(builder: MeshBuilder) {
  const lightStone = [172, 158, 132];
  const midStone = [156, 142, 118];
  const darkStone = [138, 126, 106];
  const roofGray = [104, 112, 112];
  const domeGreen = [104, 136, 128];
  const colonnadeZ = -78;
  builder.at(489.2, -538.2, -16.5);
  builder
    .box(0, 0, 0, 74, 17, 19, 15, midStone)
    .box(0, 0, 0, 21, 17, 54, 15, midStone)
    .box(0, 17, 0, 76, 2.4, 21, 15, lightStone)
    .box(0, 17, 0, 23, 2.4, 56, 15, lightStone)
    .box(0, 19.4, 0, 70, 3, 15, 15, midStone)
    .box(0, 19.4, 0, 16, 3, 50, 15, midStone)
    .box(0, 22.4, 0, 72, 0.3, 17, 3, roofGray)
    .box(0, 22.4, 0, 18, 0.3, 52, 3, roofGray);
  for (const side of [1, -1]) {
    builder
      .lathe(
        side * 37,
        0,
        0,
        [
          [9.4, 0],
          [9.4, 17],
          [10, 17.4],
          [10, 19],
        ],
        15,
        midStone,
        {
          segments: 24,
        },
      )
      .dome(side * 37, 19, 0, 9, 3, 3, roofGray);
    for (const front of [1, -1]) {
      for (let i = 0; i < 5; i++) {
        const x = side * (14 + i * 4.8);
        builder.at(489.2, -538.2, -16.5 + (front > 0 ? 0 : 180));
        addWindow(builder, x, 4, 2, 7.4, 9.5, {
          r: 1,
          frameColor: lightStone,
          uv: [3, 6],
        });
        addWallSlab(builder, x + 2.4, 1.2, 1, 15.6, 9.5, 9.8, lightStone);
      }
    }
    builder.at(489.2, -538.2, -16.5);
  }
  for (const turn of [0, 180]) {
    builder.at(489.2, -538.2, -16.5 + turn);
    builder.box(0, 0, 32, 25, 1.2, 12, 2, [150, 136, 122]).box(0, 0, 38.8, 22, 0.7, 1.8, 2, [150, 136, 122]);
    for (const rowZ of [36.4, 32]) {
      for (let i = 0; i < 6; i++) {
        builder.shaft((i - 2.5) * 4.2, 1.2, rowZ, 0.76, 13, 15, lightStone, {
          isFluted: 1,
        });
      }
    }
    addWallSlab(builder, 0, 1.2, 21, 13.6, 27, 27.1, darkStone);
    addFlatPolygon(builder, archOutline(0, 1.2, 4.4, 8.6), 27.2, lightStone);
    addFlatPolygon(builder, archOutline(0, 1.2, 3.4, 8), 27.26, [72, 78, 66], 23);
    for (const x of [-7.4, 7.4]) {
      addFlatPolygon(builder, archOutline(x, 3, 2.8, 6, 1.4), 27.2, [104, 96, 82]);
      addRoofStatue(builder, x, 3, 27.7, 2.6, [82, 84, 72], x > 0);
    }
    for (const x of [-7.4, 0, 7.4]) {
      addWallSlab(builder, x, 11, 4.4, 1.8, 27.1, 27.3, lightStone);
    }
    builder
      .box(0, 14.2, 32, 24.4, 1.1, 11.4, 15, lightStone)
      .box(0, 15.3, 32, 24, 1.4, 11, 15, midStone)
      .box(0, 16.7, 32, 25.6, 0.7, 12.6, 15, lightStone);
    builder.addPediment(0, 17.4, 32, 25.6, 4.8, 12.6, 15, lightStone);
    addFlatPolygon(
      builder,
      [
        [-10.2, 17.9],
        [10.2, 17.9],
        [0, 21.7],
      ],
      38.34,
      midStone,
    );
    addMedallion(builder, 0, 19.3, 38.36, 0.75, 0.75, gildedColor, 0.15, 12);
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * 6.2832;
      const unused = 0;
      builder.beam;
      const rayVertex = (rayRadius: number, rayAngle: number) =>
        builder.addVertex(
          Math.cos(rayAngle) * rayRadius,
          19.3 + Math.sin(rayAngle) * rayRadius * 0.75,
          38.42,
          0,
          0,
          1,
          11,
          gildedColor,
          0,
          0,
        );
      builder.indices.push(rayVertex(0.8, angle - 0.09), rayVertex(0.8, angle + 0.09), rayVertex(2.1, angle));
    }
  }
  builder.at(489.2, -538.2, -16.5);
  builder.lathe(
    0,
    22,
    0,
    [
      [10.6, 0],
      [10.6, 2.2],
      [9, 2.3],
      [9, 13.6],
      [10, 14],
      [10, 15.4],
      [9.5, 15.6],
      [9.5, 16.8],
    ],
    15,
    lightStone,
    {
      segments: 40,
    },
  );
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const between = angle + Math.PI / 16;
    builder.box(Math.cos(angle) * 9.2, 24.2, Math.sin(angle) * 9.2, 0.9, 11.6, 0.9, 15, midStone);
    builder.lathe(
      0,
      26.4,
      0,
      [
        [9.1, 0],
        [9.1, 7],
      ],
      18,
      shopGlass,
      {
        segments: 2,
        startAngle: between - 0.1,
        arc: 0.2,
      },
    );
  }
  {
    const domeProfile = [];
    for (let i = 0; i <= 9; i++) {
      const angle = (i / 9) * 1.36;
      domeProfile.push([Math.cos(angle) * 9.3, Math.sin(angle) * 10.4]);
    }
    builder.lathe(0, 38.8, 0, domeProfile, 17, domeGreen, {
      segments: 32,
    });
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * 6.2832;
      for (let k = 0; k < 9; k++) {
        builder.bar(
          Math.cos(angle) * domeProfile[k][0],
          38.85 + domeProfile[k][1],
          Math.sin(angle) * domeProfile[k][0],
          Math.cos(angle) * domeProfile[k + 1][0],
          38.85 + domeProfile[k + 1][1],
          Math.sin(angle) * domeProfile[k + 1][0],
          0.17,
          17,
          [128, 158, 150],
        );
      }
    }
  }
  builder
    .lathe(
      0,
      48.7,
      0,
      [
        [2.3, 0],
        [2.1, 0.8],
        [1.7, 1],
        [1.7, 4],
        [2.1, 4.3],
        [1.2, 5.4],
      ],
      15,
      lightStone,
      {
        segments: 12,
      },
    )
    .onion(0, 54, 0, 1.5, 3, 11, gildedColor);
  const innerRadius = 45;
  const outerRadius = 57;
  const fromAngle = 0.16;
  const toAngle = 1.31;
  for (const side of [1, -1]) {
    for (let i = 0; i <= 12; i++) {
      const angle = fromAngle + 0.04 + (i / 12) * (toAngle - fromAngle - 0.06);
      for (const radius of [innerRadius, innerRadius + 4, outerRadius - 4, outerRadius]) {
        builder.shaft(side * Math.cos(angle) * radius, 1.1, colonnadeZ + Math.sin(angle) * radius, 0.64, 12.5, 15, lightStone, {
          isFluted: 1,
        });
      }
    }
    const arcOptions = {
      segments: 22,
      startAngle: side > 0 ? fromAngle : Math.PI - toAngle,
      arc: toAngle - fromAngle,
    };
    builder
      .lathe(
        0,
        0,
        colonnadeZ,
        [
          [outerRadius + 1.6, 0],
          [outerRadius + 1.6, 1.1],
          [innerRadius - 1.6, 1.1],
          [innerRadius - 1.6, 0],
        ],
        2,
        [150, 136, 122],
        arcOptions,
      )
      .lathe(
        0,
        13.6,
        colonnadeZ,
        [
          [innerRadius - 0.8, 0],
          [outerRadius + 0.8, 0],
          [outerRadius + 0.8, 1.4],
          [outerRadius + 0.6, 1.5],
          [outerRadius + 0.6, 2.6],
          [outerRadius + 1.5, 2.8],
          [outerRadius + 1.5, 3.4],
          [innerRadius - 1.5, 3.4],
          [innerRadius - 1.5, 2.8],
          [innerRadius - 0.6, 2.6],
          [innerRadius - 0.6, 1.5],
          [innerRadius - 0.8, 1.4],
          [innerRadius - 0.8, 0],
        ],
        15,
        lightStone,
        arcOptions,
      );
    for (const radius of [innerRadius - 0.8, outerRadius + 0.8]) {
      builder.lathe(
        0,
        18.4,
        colonnadeZ,
        [
          [radius - 0.2, -1.4],
          [radius + 0.2, -1.4],
          [radius + 0.2, 0],
          [radius - 0.2, 0],
          [radius - 0.2, -1.4],
        ],
        15,
        midStone,
        arcOptions,
      );
    }
    const pavilionX = side * 51;
    const pavilionZ = colonnadeZ + 2.5;
    for (const sideX of [-1, 1]) {
      for (const sideZ of [-1, 1]) {
        builder.box(pavilionX + sideX * 7, 0, pavilionZ + sideZ * 4.6, 3.2, 14.2, 3.2, 15, midStone);
      }
    }
    for (const side of [-1, 1]) {
      builder.cols(pavilionX - 3.4, pavilionZ + side * 4.9, pavilionX + 3.4, pavilionZ + side * 4.9, 3, 1.1, 0.66, 12.8, 15, lightStone);
      builder.at(489.2, -538.2, -16.5);
      for (let i = 0; i < 7; i++) {
        builder.man(pavilionX + (i - 3) * 1.2, 17.2, pavilionZ + side * 5.85, 0.75, 15, lightStone);
      }
    }
    builder
      .box(pavilionX, 0, pavilionZ, 18.4, 1.1, 13.2, 2, [150, 136, 122])
      .box(pavilionX, 13.9, pavilionZ, 17.8, 2.4, 12.8, 15, lightStone)
      .box(pavilionX, 16.3, pavilionZ, 18.8, 0.6, 13.8, 15, lightStone)
      .box(pavilionX, 16.9, pavilionZ, 16.6, 2.8, 11.4, 15, midStone)
      .box(pavilionX, 19.7, pavilionZ, 17.4, 0.5, 12.2, 15, lightStone);
    for (const side of [-1, 1]) {
      builder.solid(pavilionX + side * 7, pavilionZ, 3.4, 12.6);
    }
  }
  builder.solid(0, 0, 76, 21).solid(0, 0, 23, 56);
  return builder;
}
