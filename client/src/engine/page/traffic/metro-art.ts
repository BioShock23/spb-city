import { vectorLength } from '../../shared/math/vector-length.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Vec2 } from '../../shared/math/vec3.ts';

export const TAU = Math.PI * 2;

let artSeed = 1;

const artRandom = () => (artSeed = (artSeed * 16807) % 2147483647) / 2147483647;

/** оформление одной станции; цвета в долях от 0 до 1 */
export interface StationStyle {
  a?: number[];
  b?: number[];
  floorColor?: number[];
  accentColor?: number[];
  vaultColor?: number[];
  wallFriezeColor?: number[];
  columnBaseColor?: number[];
  medallionColor?: number[];
  wallPattern?: number;
  columnPattern?: number;
  floorPattern?: number;
  muralFinish?: number;
  hasNoLamps?: number;
  glass?: number;
  statue?: number;
  torch?: number;
  /** тема торцевого панно */
  end?: string;
  /** тема медальонов */
  medallion?: string;
  wall?: string;
}

/** оформление станций метро по названиям: цвета и декор */
export const metroStationStyles: Record<string, StationStyle> = {
  Пушкинская: {
    a: [0.66, 0.65, 0.62],
    wallPattern: 2,
    b: [0.7, 0.69, 0.66],
    floorColor: [0.2, 0.035, 0.03],
    accentColor: [0.66, 0.64, 0.6],
    floorPattern: 1,
    end: 'park',
    muralFinish: 1,
    torch: 1,
    statue: 1,
  },
  'Площадь Восстания': {
    a: [0.36, 0.07, 0.05],
    b: [0.36, 0.07, 0.05],
    columnPattern: 4,
    floorColor: [0.24, 0.05, 0.04],
    accentColor: [0.05, 0.05, 0.06],
    floorPattern: 1,
    medallion: 'scene',
    medallionColor: [0.42, 0.28, 0.1],
  },
  'Технологический институт': {
    a: [0.62, 0.6, 0.56],
    b: [0.7, 0.68, 0.63],
    floorColor: [0.3, 0.28, 0.26],
    accentColor: [0.08, 0.075, 0.075],
    medallion: 'head',
    medallionColor: [0.66, 0.63, 0.57],
  },
  Владимирская: {
    a: [0.64, 0.64, 0.63],
    b: [0.68, 0.69, 0.69],
    floorColor: [0.09, 0.08, 0.08],
    accentColor: [0.2, 0.19, 0.18],
  },
  Балтийская: {
    a: [0.42, 0.47, 0.5],
    b: [0.4, 0.46, 0.5],
    floorColor: [0.2, 0.2, 0.21],
    accentColor: [0.05, 0.06, 0.08],
    end: 'aurora',
    muralFinish: 0,
    medallion: 'anchor',
    medallionColor: [0.5, 0.52, 0.55],
  },
  Нарвская: {
    a: [0.55, 0.48, 0.38],
    b: [0.58, 0.5, 0.38],
    floorColor: [0.24, 0.07, 0.05],
    accentColor: [0.07, 0.06, 0.06],
    floorPattern: 1,
    medallion: 'work',
    medallionColor: [0.62, 0.58, 0.5],
  },
  'Кировский завод': {
    a: [0.36, 0.38, 0.4],
    b: [0.34, 0.36, 0.39],
    floorColor: [0.22, 0.05, 0.045],
    accentColor: [0.62, 0.6, 0.56],
    floorPattern: 1,
    medallion: 'gear',
    medallionColor: [0.72, 0.74, 0.77],
  },
  Автово: {
    a: [0.64, 0.63, 0.6],
    b: [0.66, 0.63, 0.58],
    columnPattern: 1,
    floorColor: [0.5, 0.47, 0.42],
    accentColor: [0.13, 0.05, 0.04],
    end: 'victory',
    muralFinish: 0,
  },
  Маяковская: {
    a: [0.5, 0.025, 0.018],
    wallPattern: 1,
    b: [0.5, 0.025, 0.018],
    floorColor: [0.2, 0.19, 0.19],
    accentColor: [0.08, 0.075, 0.075],
    floorPattern: 3,
    end: 'poet',
    muralFinish: 0,
  },
  Василеостровская: {
    a: [0.66, 0.65, 0.62],
    wallPattern: 3,
    wallFriezeColor: [0.03, 0.22, 0.25],
    b: [0.6, 0.6, 0.58],
    floorColor: [0.27, 0.27, 0.28],
    accentColor: [0.6, 0.6, 0.62],
    floorPattern: 3,
  },
  'Гостиный двор': {
    a: [0.67, 0.67, 0.66],
    b: [0.6, 0.6, 0.6],
    floorColor: [0.1, 0.1, 0.11],
    accentColor: [0.2, 0.2, 0.21],
    floorPattern: 3,
  },
  'Невский проспект': {
    a: [0.36, 0.06, 0.05],
    b: [0.62, 0.6, 0.56],
    columnPattern: 5,
    floorColor: [0.06, 0.065, 0.075],
    accentColor: [0.14, 0.15, 0.18],
  },
  Горьковская: {
    a: [0.6, 0.59, 0.57],
    b: [0.5, 0.45, 0.37],
    columnPattern: 3,
    floorColor: [0.28, 0.27, 0.26],
    accentColor: [0.2, 0.19, 0.18],
    floorPattern: 3,
    end: 'writer',
    muralFinish: 3,
  },
  Электросила: {
    a: [0.56, 0.56, 0.55],
    b: [0.56, 0.52, 0.46],
    floorColor: [0.24, 0.23, 0.23],
    accentColor: [0.1, 0.1, 0.1],
    end: 'electro',
    muralFinish: 0,
  },
  Приморская: {
    a: [0.4, 0.41, 0.41],
    b: [0.38, 0.39, 0.4],
    floorColor: [0.2, 0.2, 0.21],
    accentColor: [0.09, 0.09, 0.1],
    medallion: 'ship',
    medallionColor: [0.4, 0.3, 0.16],
  },
  'Крестовский остров': {
    a: [0.58, 0.53, 0.44],
    b: [0.64, 0.6, 0.52],
    floorColor: [0.3, 0.3, 0.3],
    accentColor: [0.2, 0.035, 0.03],
    floorPattern: 2,
    medallion: 'myth',
    medallionColor: [1, 1, 1],
  },
  Чкаловская: {
    a: [0.5, 0.52, 0.54],
    b: [0.4, 0.42, 0.45],
    floorColor: [0.26, 0.26, 0.27],
    accentColor: [0.7, 0.68, 0.6],
    floorPattern: 5,
    end: 'plane',
    muralFinish: 2,
    vaultColor: [0.52, 0.54, 0.56],
  },
  Спортивная: {
    a: [0.55, 0.46, 0.34],
    b: [0.4, 0.28, 0.18],
    floorColor: [0.3, 0.27, 0.23],
    accentColor: [0.14, 0.1, 0.07],
    end: 'olymp',
    muralFinish: 0,
    medallion: 'olymp',
    medallionColor: [1, 1, 1],
  },
  Достоевская: {
    a: [0.38, 0.37, 0.35],
    b: [0.24, 0.24, 0.25],
    floorColor: [0.26, 0.25, 0.24],
    accentColor: [0.1, 0.1, 0.1],
    end: 'yard',
    muralFinish: 0,
    vaultColor: [0.5, 0.47, 0.42],
  },
  Звенигородская: {
    a: [0.6, 0.61, 0.59],
    b: [0.1, 0.23, 0.16],
    floorColor: [0.13, 0.22, 0.16],
    accentColor: [0.3, 0.05, 0.04],
    end: 'guard',
    muralFinish: 0,
  },
  'Обводный канал': {
    a: [0.5, 0.46, 0.38],
    b: [0.5, 0.47, 0.42],
    floorColor: [0.3, 0.29, 0.27],
    accentColor: [0.12, 0.11, 0.1],
    wall: 'canal',
  },
  Адмиралтейская: {
    a: [0.42, 0.47, 0.51],
    b: [0.58, 0.48, 0.32],
    floorColor: [0.32, 0.32, 0.32],
    accentColor: [0.5, 0.36, 0.12],
    floorPattern: 4,
    end: 'admir',
    muralFinish: 0,
  },
  Международная: {
    a: [0.5, 0.45, 0.35],
    b: [0.62, 0.4, 0.12],
    columnPattern: 2,
    floorColor: [0.3, 0.3, 0.3],
    accentColor: [0.12, 0.11, 0.1],
    end: 'atlas',
    muralFinish: 0,
  },
  Бухарестская: {
    a: [0.44, 0.44, 0.44],
    wallPattern: 4,
    wallFriezeColor: [0.6, 0.42, 0.1],
    b: [0.44, 0.44, 0.44],
    columnPattern: 6,
    columnBaseColor: [0.36, 0.07, 0.05],
    floorColor: [0.3, 0.3, 0.3],
    accentColor: [0.06, 0.065, 0.075],
    end: 'romania',
    muralFinish: 0,
  },
  Волковская: {
    a: [0.4, 0.33, 0.5],
    b: [0.42, 0.35, 0.52],
    vaultColor: [0.55, 0.5, 0.6],
    floorColor: [0.28, 0.28, 0.28],
    accentColor: [0.34, 0.34, 0.34],
    floorPattern: 1,
  },
  Садовая: {
    a: [0.32, 0.08, 0.06],
    wallPattern: 3,
    wallFriezeColor: [0.62, 0.61, 0.58],
    b: [0.3, 0.08, 0.06],
    floorColor: [0.26, 0.07, 0.055],
    accentColor: [0.3, 0.3, 0.3],
  },
  Петроградская: {
    a: [0.5, 0.33, 0.18],
    wallPattern: 5,
    b: [0.5, 0.33, 0.18],
    floorColor: [0.24, 0.23, 0.23],
    accentColor: [0.1, 0.1, 0.1],
    floorPattern: 3,
    end: 'pair',
    muralFinish: 0,
  },
  Политехническая: {
    a: [0.56, 0.48, 0.37],
    b: [0.5, 0.43, 0.33],
    floorColor: [0.3, 0.3, 0.3],
    accentColor: [0.18, 0.17, 0.17],
  },
  Чернышевская: {
    a: [0.66, 0.65, 0.62],
    wallPattern: 2,
    b: [0.44, 0.45, 0.46],
    floorColor: [0.24, 0.24, 0.24],
    accentColor: [0.1, 0.1, 0.1],
    hasNoLamps: 1,
  },
  'Проспект Славы': {
    a: [0.68, 0.68, 0.67],
    b: [0.68, 0.68, 0.67],
    columnPattern: 4,
    columnBaseColor: [0.3, 0.05, 0.04],
    floorColor: [0.42, 0.42, 0.42],
    accentColor: [0.22, 0.22, 0.22],
    glass: 1,
    medallion: 'flag',
    medallionColor: [1, 1, 1],
  },
};

const MURAL_WIDTH = 1024;

const MURAL_HEIGHT = 768;

const paintPolygon = (ctx: CanvasRenderingContext2D, points: number[][], fill: string, stroke?: string, lineWidth = 3) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
};

const paintOval = (ctx: CanvasRenderingContext2D, x: number, y: number, radiusX: number, radiusY: number, fill: string | null, stroke?: string, lineWidth = 3, rotation = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, rotation, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
};

const verticalGradient = (ctx: CanvasRenderingContext2D, y0: number, y1: number, ...colors: string[]) => {
  const gradient = ctx.createLinearGradient(0, y0, 0, y1);
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
};

const paintPolyline = (ctx: CanvasRenderingContext2D, points: number[][], color: string, lineWidth: number) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
};

const paintSunburst = (ctx: CanvasRenderingContext2D, x: number, y: number, rays: number, evenColor: string, oddColor: string) => {
  for (let ray = 0; ray < rays; ray++) {
    const a0 = (ray / rays) * TAU;
    const a1 = ((ray + 1) / rays) * TAU;
    paintPolygon(
      ctx,
      [
        [x, y],
        [x + Math.cos(a0) * 1500, y + Math.sin(a0) * 1500],
        [x + Math.cos(a1) * 1500, y + Math.sin(a1) * 1500],
      ],
      ray % 2 ? evenColor : oddColor,
    );
  }
};

/** поза и одежда фигуры на панно; 0 вместо цвета: детали нет */
interface FigureStyle {
  /** 1 или -1: куда повёрнута */
  facing?: number;
  coat?: string;
  outlineColor?: string;
  leg?: string;
  skin?: string;
  isStriding?: Flag;
  boot?: string;
  highlightColor?: string;
  belt?: string;
  cross?: string | 0;
  arm?: string;
  hat?: string | 0;
  hair?: string | 0;
}

/** фигура человека в заданной позе и одежде */
function paintFigure(ctx: CanvasRenderingContext2D, x: number, footY: number, height: number, style: FigureStyle = {}) {
  const unit = height / 8;
  const facing = style.facing || 1;
  const point = (u: number, v: number): Vec2 => [x + u * unit * facing, footY - v * unit];
  const coatColor = style.coat || '#2c4a3a';
  const outlineColor = style.outlineColor || '#16241d';
  const legColor = style.leg || '#d8cdb4';
  const skinColor = style.skin || '#d9a988';
  paintPolygon(ctx, [point(-0.75, 3.4), point(-0.05, 3.4), point(-0.15, 0.35), point(-0.75, 0.35)], legColor, outlineColor, 2);
  paintPolygon(
    ctx,
    [point(0.05, 3.4), point(0.8, 3.4), point(style.isStriding ? 1.35 : 0.75, 0.35), point(style.isStriding ? 0.75 : 0.2, 0.35)],
    legColor,
    outlineColor,
    2,
  );
  paintPolygon(ctx, [point(-0.8, 1.6), point(-0.1, 1.6), point(-0.1, 0), point(-0.8, 0)], style.boot || '#1c1715');
  paintPolygon(
    ctx,
    [
      point(style.isStriding ? 0.55 : 0.15, 1.6),
      point(style.isStriding ? 1.15 : 0.8, 1.6),
      point(style.isStriding ? 1.6 : 1.05, 0),
      point(style.isStriding ? 0.75 : 0.15, 0),
    ],
    style.boot || '#1c1715',
  );
  paintPolygon(
    ctx,
    [point(-1.05, 6.3), point(1, 6.3), point(0.85, 4.4), point(1.2, 2.7), point(-1.25, 2.7), point(-0.85, 4.4)],
    coatColor,
    outlineColor,
    3,
  );
  paintPolygon(
    ctx,
    [point(0.1, 6.3), point(1, 6.3), point(0.85, 4.4), point(1.2, 2.7), point(0.25, 2.7)],
    style.highlightColor || 'rgba(255,255,255,.14)',
  );
  if (style.belt) {
    paintPolygon(ctx, [point(-0.9, 4.55), point(0.9, 4.55), point(0.9, 4.2), point(-0.9, 4.2)], style.belt);
  }
  if (style.cross) {
    paintPolyline(ctx, [point(-0.8, 6.1), point(0.8, 4.4)], style.cross, unit * 0.22);
  }
  if (style.arm == 'up') {
    paintPolyline(ctx, [point(0.8, 6), point(1.5, 7.2), point(1.35, 8.7)], coatColor, unit * 0.62);
    paintOval(ctx, ...point(1.35, 8.9), unit * 0.26, unit * 0.26, skinColor);
  } else if (style.arm == 'gun') {
    paintPolyline(ctx, [point(0.85, 5.9), point(1.25, 4.9), point(0.9, 4.5)], coatColor, unit * 0.55);
    paintPolyline(ctx, [point(1.05, 3.2), point(1.05, 9.2)], '#3a2616', unit * 0.2);
    paintPolyline(ctx, [point(1.05, 7), point(1.05, 9.9)], '#8d949b', unit * 0.11);
    paintOval(ctx, ...point(1.02, 4.6), unit * 0.24, unit * 0.24, skinColor);
  } else if (style.arm == 'point') {
    paintPolyline(ctx, [point(0.8, 6), point(1.9, 5.7), point(2.9, 6.1)], coatColor, unit * 0.6);
    paintOval(ctx, ...point(3.1, 6.15), unit * 0.26, unit * 0.22, skinColor);
  } else {
    paintPolyline(ctx, [point(0.85, 6), point(1.15, 4.7), point(0.95, 3.5)], coatColor, unit * 0.55);
    paintOval(ctx, ...point(0.93, 3.3), unit * 0.24, unit * 0.26, skinColor);
  }
  paintPolyline(ctx, [point(-0.9, 6), point(-1.2, 4.8), point(-1.05, 3.6)], coatColor, unit * 0.52);
  paintPolygon(ctx, [point(-0.25, 6.2), point(0.3, 6.2), point(0.25, 6.8), point(-0.2, 6.8)], skinColor);
  paintOval(ctx, ...point(0.08, 7.25), unit * 0.5, unit * 0.62, skinColor, outlineColor, 2);
  if (style.hat == 'tri') {
    paintPolygon(ctx, [point(-1, 7.55), point(1.05, 7.55), point(0.7, 8), point(0.05, 8.35), point(-0.65, 8)], '#1d1a1c', '#c9a548', 3);
  } else if (style.hat == 'cap') {
    paintPolygon(ctx, [point(-0.55, 7.6), point(0.65, 7.6), point(0.75, 8.05), point(-0.65, 8.05)], '#14213b');
    paintPolyline(ctx, [point(-0.5, 7.6), point(-1, 6.7)], '#14213b', unit * 0.13);
  } else if (style.hair) {
    paintPolygon(
      ctx,
      [point(-0.52, 6.9), point(-0.55, 7.6), point(-0.2, 8), point(0.4, 7.95), point(0.55, 7.6), point(-0.1, 7.55), point(-0.2, 6.9)],
      style.hair,
    );
  }
}

/** парусник с тремя мачтами и флагами */
const paintSailShip = (ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, sailColor = '#e9e2cf') => {
  paintPolygon(
    ctx,
    [
      [x - 60 * scale, y - 14 * scale],
      [x + 66 * scale, y - 18 * scale],
      [x + 48 * scale, y + 12 * scale],
      [x - 48 * scale, y + 12 * scale],
    ],
    '#4a2d18',
    '#24150b',
    2,
  );
  paintPolyline(
    ctx,
    [
      [x - 54 * scale, y - 4 * scale],
      [x + 56 * scale, y - 7 * scale],
    ],
    '#d6a53c',
    3 * scale,
  );
  for (const [mastX, mastHeight] of [
    [-34, 92],
    [2, 118],
    [36, 86],
  ]) {
    paintPolyline(
      ctx,
      [
        [x + mastX * scale, y - 14 * scale],
        [x + mastX * scale, y - mastHeight * scale],
      ],
      '#24150b',
      3 * scale,
    );
    for (const [lowShare, highShare, halfWidth] of [
      [0.24, 0.58, 26],
      [0.62, 0.92, 19],
    ]) {
      const yBottom = y - 14 * scale - (mastHeight - 14) * scale * lowShare;
      const yTop = y - 14 * scale - (mastHeight - 14) * scale * highShare;
      paintPolygon(
        ctx,
        [
          [x + (mastX - halfWidth) * scale, yBottom],
          [x + (mastX + halfWidth * 0.7) * scale, yBottom],
          [x + (mastX + halfWidth * 0.6 + 6) * scale, (yBottom + yTop) / 2],
          [x + (mastX + halfWidth * 0.6) * scale, yTop],
          [x + (mastX - halfWidth * 0.8) * scale, yTop],
        ],
        sailColor,
        '#8b7f66',
        1.5,
      );
    }
    paintPolygon(
      ctx,
      [
        [x + mastX * scale, y - mastHeight * scale],
        [x + (mastX + 16) * scale, y - (mastHeight - 4) * scale],
        [x + mastX * scale, y - (mastHeight - 8) * scale],
      ],
      '#c23327',
    );
  }
};

/** торцевые панно станций по темам */
const muralPainters: Record<string, (ctx: CanvasRenderingContext2D) => void> = {
  park(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = verticalGradient(ctx, 0, 470, '#7fa6c4', '#c9d6d2', '#f0dcb8');
    ctx.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    for (let cloud = 0; cloud < 9; cloud++) {
      paintOval(
        ctx,
        artRandom() * MURAL_WIDTH,
        60 + artRandom() * 150,
        70 + artRandom() * 120,
        14 + artRandom() * 20,
        'rgba(255,248,232,.33)',
      );
    }
    for (let tree = 0; tree < 60; tree++) {
      paintOval(
        ctx,
        artRandom() * MURAL_WIDTH,
        430 - artRandom() * 50,
        40 + artRandom() * 40,
        34 + artRandom() * 44,
        `hsl(${70 + artRandom() * 45},${22 + artRandom() * 14}%,${36 + artRandom() * 14}%)`,
      );
    }
    ctx.fillStyle = '#d9b768';
    ctx.fillRect(610, 340, 300, 92);
    ctx.fillStyle = '#efe7d2';
    for (let column = 0; column < 15; column++) {
      ctx.fillRect(618 + column * 20, 348, 8, 84);
    }
    ctx.fillRect(604, 332, 312, 12);
    paintPolygon(
      ctx,
      [
        [690, 332],
        [760, 296],
        [830, 332],
      ],
      '#e9dcbc',
    );
    ctx.fillStyle = '#6d8f7e';
    ctx.fillRect(604, 324, 312, 9);
    paintOval(ctx, 760, 298, 24, 22, '#6d8f7e');
    ctx.fillStyle = verticalGradient(ctx, 440, 620, '#a9bfc0', '#6f9198', '#3f6068');
    ctx.fillRect(0, 440, MURAL_WIDTH, 190);
    for (let ripple = 0; ripple < 70; ripple++) {
      ctx.fillStyle = `rgba(${artRandom() < 0.5 ? '240,225,190' : '40,70,70'},.22)`;
      ctx.fillRect(artRandom() * MURAL_WIDTH, 445 + artRandom() * 170, 50 + artRandom() * 130, 2 + artRandom() * 3);
    }
    for (let reed = 0; reed < 30; reed++) {
      paintOval(ctx, artRandom() * MURAL_WIDTH, 446 + artRandom() * 14, 50, 10, 'rgba(70,90,50,.5)');
    }
    ctx.fillStyle = verticalGradient(ctx, 600, MURAL_HEIGHT, '#76823c', '#3f4a22');
    ctx.beginPath();
    ctx.moveTo(0, 590);
    ctx.quadraticCurveTo(420, 660, MURAL_WIDTH, 600);
    ctx.lineTo(MURAL_WIDTH, MURAL_HEIGHT);
    ctx.lineTo(0, MURAL_HEIGHT);
    ctx.fill();
    for (const [trunkX, trunkWidth] of [
      [70, 20],
      [150, 14],
      [948, 22],
      [880, 13],
    ]) {
      ctx.fillStyle = '#e8e4da';
      paintPolygon(
        ctx,
        [
          [trunkX - trunkWidth / 2, 650],
          [trunkX + trunkWidth / 2, 650],
          [trunkX + trunkWidth * 0.3 + 8, 60],
          [trunkX - trunkWidth * 0.3 + 8, 60],
        ],
        '#ded9cc',
      );
      for (let knot = 0; knot < 20; knot++) {
        ctx.fillStyle = '#2b2824';
        ctx.fillRect(trunkX - trunkWidth / 2 + artRandom() * trunkWidth, 80 + artRandom() * 540, trunkWidth * 0.5, 3);
      }
      for (let leaf = 0; leaf < 70; leaf++) {
        paintOval(
          ctx,
          trunkX + (artRandom() - 0.5) * 230,
          60 + artRandom() * 230,
          16 + artRandom() * 20,
          9 + artRandom() * 12,
          `hsla(${38 + artRandom() * 40},55%,${42 + artRandom() * 18}%,.75)`,
        );
      }
    }
  },
  victory(ctx2: CanvasRenderingContext2D) {
    paintSunburst(ctx2, 512, 330, 40, '#d9a736', '#e9c35c');
    paintOval(ctx2, 512, 300, 235, 235, null, '#f6e19c', 10);
    for (const side of [-1, 1]) {
      for (let leafIndex = 0; leafIndex < 16; leafIndex++) {
        const angle = 1.9 - leafIndex * 0.17;
        const leafX = 512 + side * Math.cos(angle - 1.57 + 1.57) * 0 + side * (120 + leafIndex * 13);
        const leafY = 720 - leafIndex * 30;
        paintOval(ctx2, leafX, leafY, 34, 12, '#3e6b35', '#234220', 2, -side * (0.9 + leafIndex * 0.03));
        paintOval(ctx2, leafX + side * 22, leafY - 6, 30, 11, '#5b8b45', '#234220', 2, side * 0.5);
      }
    }
    paintPolygon(
      ctx2,
      [
        [420, 740],
        [446, 430],
        [470, 360],
        [560, 356],
        [590, 430],
        [624, 740],
      ],
      '#f3ead6',
      '#9a5a3a',
      4,
    );
    paintPolygon(
      ctx2,
      [
        [530, 360],
        [560, 356],
        [590, 430],
        [624, 740],
        [540, 740],
      ],
      '#dccbb0',
    );
    for (let fold = 0; fold < 6; fold++) {
      paintPolyline(
        ctx2,
        [
          [470 + fold * 20, 470],
          [446 + fold * 32, 738],
        ],
        '#c2ab8b',
        4,
      );
    }
    paintPolygon(
      ctx2,
      [
        [440, 300],
        [590, 296],
        [600, 440],
        [446, 440],
      ],
      '#b5302a',
      '#6d1a16',
      4,
    );
    paintPolyline(
      ctx2,
      [
        [455, 320],
        [400, 420],
        [470, 470],
      ],
      '#b5302a',
      42,
    );
    paintPolyline(
      ctx2,
      [
        [580, 312],
        [655, 255],
        [640, 140],
      ],
      '#b5302a',
      40,
    );
    paintOval(ctx2, 640, 118, 22, 24, '#dba67f');
    paintPolygon(
      ctx2,
      [
        [492, 300],
        [540, 300],
        [536, 250],
        [496, 250],
      ],
      '#dba67f',
    );
    paintOval(ctx2, 516, 212, 42, 52, '#e2b08a', '#7a4526', 3);
    paintPolygon(
      ctx2,
      [
        [470, 222],
        [472, 176],
        [500, 150],
        [545, 154],
        [566, 186],
        [560, 236],
        [546, 200],
        [500, 184],
      ],
      '#5a2f18',
    );
    paintOval(ctx2, 502, 214, 4, 4, '#2a160c');
    paintOval(ctx2, 532, 214, 4, 4, '#2a160c');
    paintPolyline(
      ctx2,
      [
        [508, 236],
        [526, 236],
      ],
      '#9a3a2c',
      4,
    );
    paintPolygon(
      ctx2,
      [
        [372, 470],
        [384, 360],
        [430, 352],
        [452, 470],
      ],
      '#f7f0e0',
      '#9a5a3a',
      3,
    );
    paintOval(ctx2, 408, 320, 28, 32, '#e2b08a', '#7a4526', 3);
    paintPolygon(
      ctx2,
      [
        [380, 318],
        [388, 288],
        [424, 284],
        [436, 312],
        [410, 302],
      ],
      '#8a5a2a',
    );
    paintPolyline(
      ctx2,
      [
        [384, 386],
        [350, 340],
      ],
      '#e2b08a',
      15,
    );
    paintPolygon(
      ctx2,
      [
        [640, 86],
        [690, 40],
        [720, 66],
        [760, 60],
        [720, 92],
        [676, 104],
      ],
      '#fbf7ec',
      '#7d8a92',
      3,
    );
    ctx2.fillStyle = '#8d2621';
    ctx2.fillRect(0, 0, MURAL_WIDTH, 24);
    ctx2.fillRect(0, MURAL_HEIGHT - 24, MURAL_WIDTH, 24);
    ctx2.fillRect(0, 0, 24, MURAL_HEIGHT);
    ctx2.fillRect(MURAL_WIDTH - 24, 0, 24, MURAL_HEIGHT);
  },
  aurora(ctx3: CanvasRenderingContext2D) {
    ctx3.fillStyle = verticalGradient(ctx3, 0, MURAL_HEIGHT, '#1b2b44', '#3a4f63', '#7b6a58');
    ctx3.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    for (const beamAngle of [-0.5, -0.2, 0.25]) {
      paintPolygon(
        ctx3,
        [
          [250, 330],
          [250 + Math.cos(beamAngle - 1.2) * 900 - 40, 330 + Math.sin(beamAngle - 1.2) * 900],
          [250 + Math.cos(beamAngle - 1.2) * 900 + 120, 330 + Math.sin(beamAngle - 1.2) * 900],
        ],
        'rgba(236,226,186,.2)',
      );
    }
    paintPolygon(
      ctx3,
      [
        [60, 340],
        [430, 332],
        [400, 392],
        [90, 392],
      ],
      '#5a6a74',
      '#1d2a34',
      4,
    );
    ctx3.fillStyle = '#4a5962';
    ctx3.fillRect(150, 296, 170, 42);
    for (const funnelX of [172, 222, 272]) {
      ctx3.fillStyle = '#6b7a80';
      ctx3.fillRect(funnelX, 220, 26, 82);
      ctx3.fillStyle = '#22292e';
      ctx3.fillRect(funnelX, 220, 26, 16);
    }
    for (const mastX of [130, 350]) {
      paintPolyline(
        ctx3,
        [
          [mastX, 332],
          [mastX, 176],
        ],
        '#22303a',
        5,
      );
    }
    paintPolyline(
      ctx3,
      [
        [340, 322],
        [440, 300],
      ],
      '#33424c',
      9,
    );
    ctx3.fillStyle = verticalGradient(ctx3, 385, 470, '#2b4257', '#1a2836');
    ctx3.fillRect(0, 388, MURAL_WIDTH, 90);
    ctx3.fillStyle = '#a5553c';
    ctx3.fillRect(620, 190, 404, 270);
    ctx3.fillStyle = '#e0cda2';
    for (let pilaster = 0; pilaster < 8; pilaster++) {
      ctx3.fillRect(636 + pilaster * 50, 200, 14, 250);
    }
    ctx3.fillStyle = '#e8a63a';
    for (let windowColumn = 0; windowColumn < 7; windowColumn++) {
      for (let windowRow = 0; windowRow < 3; windowRow++) {
        ctx3.fillRect(657 + windowColumn * 50, 222 + windowRow * 78, 24, 46);
      }
    }
    ctx3.fillStyle = '#d9c79c';
    ctx3.fillRect(612, 180, 412, 16);
    for (let statue = 0; statue < 9; statue++) {
      paintFigure(ctx3, 640 + statue * 46, 186, 56, {
        coat: '#c2b48c',
        leg: '#c2b48c',
        skin: '#c2b48c',
        boot: '#c2b48c',
        outlineColor: '#6a5e42',
      });
    }
    paintPolygon(
      ctx3,
      [
        [230, 60],
        [560, 20],
        [640, 86],
        [590, 150],
        [420, 140],
        [250, 210],
      ],
      '#a89878',
      '#5a4e3a',
      5,
    );
    paintPolygon(
      ctx3,
      [
        [300, 80],
        [540, 50],
        [600, 92],
        [420, 112],
      ],
      '#c2b492',
    );
    paintPolyline(
      ctx3,
      [
        [230, 40],
        [262, 600],
      ],
      '#3a2616',
      12,
    );
    ctx3.fillStyle = '#39332e';
    ctx3.fillRect(0, 690, MURAL_WIDTH, 78);
    for (let sailor = 0; sailor < 11; sailor++) {
      const isNavy = sailor % 3 != 1;
      paintFigure(ctx3, 60 + sailor * 88 + (sailor % 2) * 14, 744 - (sailor % 2) * 24, 360 + (sailor % 3) * 22, {
        coat: isNavy ? '#1f3357' : '#4d4438',
        highlightColor: 'rgba(255,240,200,.15)',
        outlineColor: '#0c1524',
        leg: isNavy ? '#15233d' : '#38322a',
        hat: isNavy ? 'cap' : 0,
        hair: isNavy ? 0 : '#2a1c12',
        arm: 'gun',
        isStriding: 1,
        belt: '#b88a3a',
        cross: isNavy ? 0 : '#7c6a4a',
      });
    }
  },
  poet(ctx4: CanvasRenderingContext2D) {
    ctx4.fillStyle = '#a3110c';
    ctx4.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    paintSunburst(ctx4, 250, 760, 26, '#a3110c', '#b91b12');
    paintPolygon(
      ctx4,
      [
        [330, 768],
        [360, 600],
        [430, 560],
        [420, 500],
        [396, 470],
        [380, 430],
        [352, 410],
        [374, 372],
        [372, 330],
        [356, 318],
        [372, 250],
        [420, 180],
        [520, 140],
        [620, 160],
        [680, 230],
        [690, 330],
        [668, 430],
        [640, 500],
        [660, 570],
        [800, 620],
        [860, 768],
      ],
      '#efe6d6',
      '#140807',
      8,
    );
    paintPolygon(
      ctx4,
      [
        [372, 250],
        [400, 176],
        [500, 120],
        [630, 140],
        [700, 230],
        [694, 340],
        [660, 330],
        [640, 250],
        [560, 222],
        [450, 228],
      ],
      '#140807',
    );
    paintPolygon(
      ctx4,
      [
        [356, 318],
        [372, 330],
        [374, 372],
        [430, 360],
        [440, 320],
        [400, 300],
      ],
      '#d5c5ab',
    );
    paintPolygon(
      ctx4,
      [
        [372, 306],
        [440, 296],
        [446, 310],
        [380, 322],
      ],
      '#140807',
    );
    paintOval(ctx4, 410, 330, 13, 9, '#140807');
    paintPolygon(
      ctx4,
      [
        [380, 430],
        [436, 424],
        [430, 436],
        [388, 444],
      ],
      '#7c0f0b',
    );
    paintPolygon(
      ctx4,
      [
        [520, 240],
        [640, 250],
        [668, 430],
        [640, 500],
        [560, 520],
        [600, 420],
        [560, 330],
      ],
      '#b9a488',
    );
    paintPolygon(
      ctx4,
      [
        [330, 768],
        [360, 600],
        [430, 560],
        [520, 640],
        [600, 560],
        [660, 570],
        [800, 620],
        [860, 768],
      ],
      '#140807',
    );
    paintPolygon(
      ctx4,
      [
        [430, 560],
        [520, 640],
        [600, 560],
        [640, 768],
        [430, 768],
      ],
      '#e8dcc8',
    );
    paintPolygon(
      ctx4,
      [
        [505, 640],
        [540, 640],
        [556, 768],
        [490, 768],
      ],
      '#a3110c',
    );
  },
  electro(ctx5: CanvasRenderingContext2D) {
    ctx5.fillStyle = verticalGradient(ctx5, 0, MURAL_HEIGHT, '#0f2a4a', '#1d4b6c', '#4d3a2a');
    ctx5.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    paintOval(ctx5, 512, 300, 360, 250, '#c98a2a', '#f0c35a', 8);
    const nodes: Vec2[] = [];
    for (let nodeIndex = 0; nodeIndex < 34; nodeIndex++) {
      const angle2 = artRandom() * TAU;
      const radiusShare = Math.sqrt(artRandom());
      nodes.push([512 + Math.cos(angle2) * radiusShare * 340, 300 + Math.sin(angle2) * radiusShare * 230]);
    }
    nodes.forEach((nodeA, indexA) =>
      nodes.forEach((nodeB, indexB) => {
        if (indexB > indexA && vectorLength(nodeA[0] - nodeB[0], nodeA[1] - nodeB[1]) < 130) {
          paintPolyline(ctx5, [nodeA, nodeB], '#7d1f16', 5);
        }
      }),
    );
    for (const node of nodes) {
      paintOval(ctx5, ...node, 17, 17, '#fff2b8', '#7d1f16', 4);
      paintOval(ctx5, ...node, 7, 7, '#e03a22');
    }
    paintPolygon(
      ctx5,
      [
        [0, 640],
        [300, 560],
        [724, 560],
        [1024, 640],
        [1024, 768],
        [0, 768],
      ],
      '#5f7480',
      '#24323b',
      5,
    );
    for (let pane = 0; pane < 11; pane++) {
      paintPolygon(
        ctx5,
        [
          [322 + pane * 36, 572],
          [340 + pane * 36, 572],
          [346 + pane * 36, 700],
          [316 + pane * 36, 700],
        ],
        '#c7e4ee',
        '#3d6b80',
        2,
      );
    }
    for (const pylonX of [90, 196, 830, 934]) {
      paintPolyline(
        ctx5,
        [
          [pylonX - 34, 650],
          [pylonX, 330],
          [pylonX + 34, 650],
        ],
        '#dfe6ea',
        8,
      );
      for (const crossbarY of [400, 450]) {
        paintPolyline(
          ctx5,
          [
            [pylonX - 50, crossbarY],
            [pylonX + 50, crossbarY],
          ],
          '#dfe6ea',
          7,
        );
      }
      for (const braceY of [520, 580]) {
        paintPolyline(
          ctx5,
          [
            [pylonX - 22, braceY],
            [pylonX + 26, braceY + 44],
          ],
          '#dfe6ea',
          5,
        );
      }
    }
    for (const wireY of [402, 452]) {
      paintPolyline(
        ctx5,
        [
          [0, wireY + 16],
          [90, wireY],
          [143, wireY + 18],
          [196, wireY],
          [330, wireY + 60],
        ],
        '#f0c35a',
        4,
      );
    }
  },
  olymp(ctx6: CanvasRenderingContext2D) {
    ctx6.fillStyle = '#c8733a';
    ctx6.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    for (let speckle = 0; speckle < 500; speckle++) {
      ctx6.fillStyle = `rgba(${artRandom() < 0.5 ? '90,40,15' : '240,170,110'},.12)`;
      ctx6.fillRect(artRandom() * MURAL_WIDTH, artRandom() * MURAL_HEIGHT, 30, 18);
    }
    const ink = '#22130c';
    for (const borderY of [40, MURAL_HEIGHT - 100]) {
      ctx6.fillStyle = ink;
      ctx6.fillRect(0, borderY - 12, MURAL_WIDTH, 8);
      ctx6.fillRect(0, borderY + 64, MURAL_WIDTH, 8);
      for (let meanderX = 0; meanderX < MURAL_WIDTH; meanderX += 64) {
        paintPolyline(
          ctx6,
          [
            [meanderX, borderY + 54],
            [meanderX, borderY + 6],
            [meanderX + 48, borderY + 6],
            [meanderX + 48, borderY + 42],
            [meanderX + 18, borderY + 42],
            [meanderX + 18, borderY + 24],
            [meanderX + 32, borderY + 24],
          ],
          ink,
          7,
        );
      }
    }
    const paintRunner = (baseX: number, baseY: number, scale: number) => {
      const point = (u: number, v: number): Vec2 => [baseX + u * scale, baseY - v * scale];
      paintPolygon(ctx6, [point(-16, 150), point(24, 160), point(30, 96), point(-14, 92)], ink);
      paintOval(ctx6, ...point(22, 190), 17 * scale, 21 * scale, ink);
      paintPolygon(ctx6, [point(6, 196), point(-14, 206), point(8, 218), point(34, 206)], ink);
      paintPolyline(ctx6, [point(8, 96), point(52, 72), point(34, 22), point(52, 8)], ink, 19 * scale);
      paintPolyline(ctx6, [point(0, 96), point(-34, 60), point(-84, 66), point(-96, 48)], ink, 17 * scale);
      paintPolyline(ctx6, [point(18, 150), point(56, 118), point(88, 142)], ink, 12 * scale);
      paintPolyline(ctx6, [point(-8, 148), point(-46, 130), point(-62, 164)], ink, 12 * scale);
      paintPolyline(ctx6, [point(-6, 140), point(16, 100)], '#c8733a', 2.5);
      paintPolyline(ctx6, [point(20, 190), point(32, 190)], '#c8733a', 3);
    };
    for (let runner = 0; runner < 4; runner++) {
      paintRunner(150 + runner * 235, 590, 1.75);
    }
    paintPolyline(
      ctx6,
      [
        [868, 240],
        [884, 150],
      ],
      ink,
      14,
    );
    paintPolygon(
      ctx6,
      [
        [862, 150],
        [906, 150],
        [916, 96],
        [892, 116],
        [884, 60],
        [868, 108],
        [850, 96],
      ],
      '#f0c98a',
      ink,
      4,
    );
    ctx6.fillStyle = ink;
    ctx6.fillRect(0, 598, MURAL_WIDTH, 10);
  },
  writer(ctx7: CanvasRenderingContext2D) {
    ctx7.fillStyle = '#9a9a9a';
    ctx7.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    for (let tileColumn = 0; tileColumn < 8; tileColumn++) {
      for (let tileRow = 0; tileRow < 6; tileRow++) {
        const shade = 130 + artRandom() * 46;
        ctx7.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx7.fillRect(tileColumn * 128 + 3, tileRow * 128 + 3, 122, 122);
      }
    }
    const profile = [
      [300, 768],
      [330, 620],
      [440, 560],
      [430, 500],
      [372, 496],
      [356, 470],
      [330, 462],
      [340, 430],
      [318, 416],
      [346, 350],
      [340, 300],
      [372, 200],
      [470, 140],
      [600, 140],
      [690, 210],
      [716, 330],
      [690, 450],
      [660, 540],
      [790, 600],
      [850, 768],
    ];
    paintPolygon(
      ctx7,
      profile.map(([x, y]) => [x + 14, y + 14]),
      '#4a4a4a',
    );
    paintPolygon(ctx7, profile, '#c9c9c9', '#6a6a6a', 5);
    paintPolygon(
      ctx7,
      [
        [372, 200],
        [470, 130],
        [610, 130],
        [704, 210],
        [724, 340],
        [694, 460],
        [650, 470],
        [640, 360],
        [600, 280],
        [480, 230],
        [380, 260],
      ],
      '#8b8b8b',
      '#5a5a5a',
      3,
    );
    for (let stripe = 0; stripe < 9; stripe++) {
      paintPolyline(
        ctx7,
        [
          [420 + stripe * 32, 176],
          [470 + stripe * 28, 232 + stripe * 24],
        ],
        '#6c6c6c',
        5,
      );
    }
    paintPolygon(
      ctx7,
      [
        [318, 440],
        [400, 424],
        [440, 470],
        [400, 486],
        [340, 480],
        [316, 470],
      ],
      '#6e6e6e',
      '#4a4a4a',
      3,
    );
    paintPolygon(
      ctx7,
      [
        [346, 318],
        [424, 304],
        [430, 324],
        [356, 334],
      ],
      '#6e6e6e',
    );
    paintOval(ctx7, 396, 348, 15, 10, '#5a5a5a');
    paintPolyline(
      ctx7,
      [
        [560, 360],
        [590, 400],
        [570, 440],
      ],
      '#7a7a7a',
      9,
    );
  },
  yard(ctx8: CanvasRenderingContext2D) {
    ctx8.fillStyle = verticalGradient(ctx8, 0, MURAL_HEIGHT, '#27303a', '#4c4a44', '#6d6250');
    ctx8.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    const paintHouse = (houseX: number, houseWidth: number, houseTop: number, wallColor: string) => {
      ctx8.fillStyle = wallColor;
      ctx8.fillRect(houseX, houseTop, houseWidth, MURAL_HEIGHT);
      for (let windowColumn2 = 0; windowColumn2 < houseWidth / 52 - 1; windowColumn2++) {
        for (let windowRow2 = 0; windowRow2 < 8; windowRow2++) {
          ctx8.fillStyle = artRandom() < 0.22 ? '#e2b45a' : '#1d2227';
          ctx8.fillRect(houseX + 22 + windowColumn2 * 52, houseTop + 34 + windowRow2 * 76, 24, 42);
        }
      }
    };
    paintHouse(0, 250, 120, '#74664c');
    paintHouse(230, 190, 220, '#8a7a5a');
    paintHouse(640, 200, 190, '#7a5d47');
    paintHouse(800, 224, 70, '#5d5648');
    ctx8.fillStyle = '#93866a';
    ctx8.fillRect(420, 300, 220, 468);
    paintPolygon(
      ctx8,
      [
        [470, 768],
        [470, 560],
        [490, 520],
        [530, 500],
        [570, 520],
        [590, 560],
        [590, 768],
      ],
      '#15181b',
    );
    paintOval(ctx8, 530, 150, 46, 46, '#e9dfb8');
    paintPolygon(
      ctx8,
      [
        [0, 700],
        [MURAL_WIDTH, 680],
        [MURAL_WIDTH, MURAL_HEIGHT],
        [0, MURAL_HEIGHT],
      ],
      '#57503f',
    );
    paintFigure(ctx8, 330, 742, 330, {
      coat: '#1c1d20',
      leg: '#2a2a2c',
      outlineColor: '#0c0c0d',
      hair: '#5a4632',
    });
    paintPolyline(
      ctx8,
      [
        [380, 600],
        [396, 742],
      ],
      '#0c0c0d',
      7,
    );
    paintPolyline(
      ctx8,
      [
        [700, 740],
        [700, 420],
      ],
      '#0f1113',
      12,
    );
    paintOval(ctx8, 700, 400, 26, 32, '#ffe2a0', '#0f1113', 6);
  },
  guard(ctx9: CanvasRenderingContext2D) {
    ctx9.fillStyle = verticalGradient(ctx9, 0, MURAL_HEIGHT, '#c9b98a', '#d9c890', '#8a8a5a');
    ctx9.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    for (let pine = 0; pine < 26; pine++) {
      paintPolygon(
        ctx9,
        [
          [pine * 42 - 10, 420],
          [pine * 42 + 14, 250 - artRandom() * 70],
          [pine * 42 + 40, 420],
        ],
        `hsl(${105 + artRandom() * 30},24%,${24 + artRandom() * 12}%)`,
      );
    }
    ctx9.fillStyle = '#7a5230';
    ctx9.fillRect(300, 300, 430, 130);
    for (let plank = 0; plank < 8; plank++) {
      paintPolyline(
        ctx9,
        [
          [300, 316 + plank * 16],
          [730, 316 + plank * 16],
        ],
        '#4c301a',
        4,
      );
    }
    paintPolygon(
      ctx9,
      [
        [280, 304],
        [515, 220],
        [750, 304],
      ],
      '#5a3a20',
      '#33200f',
      5,
    );
    ctx9.fillStyle = '#e9d9a2';
    for (let paintWindow = 0; paintWindow < 5; paintWindow++) {
      ctx9.fillRect(340 + paintWindow * 80, 340, 34, 46);
    }
    paintPolyline(
      ctx9,
      [
        [880, 430],
        [880, 70],
      ],
      '#3a2616',
      10,
    );
    paintPolygon(
      ctx9,
      [
        [884, 74],
        [1010, 96],
        [1000, 196],
        [884, 190],
      ],
      '#1f4f9a',
      '#e8d9a2',
      5,
    );
    paintPolyline(
      ctx9,
      [
        [884, 74],
        [1000, 196],
      ],
      '#e9e4d2',
      12,
    );
    paintPolyline(
      ctx9,
      [
        [1010, 96],
        [884, 190],
      ],
      '#e9e4d2',
      12,
    );
    ctx9.fillStyle = '#6d6a3c';
    ctx9.fillRect(0, 425, MURAL_WIDTH, MURAL_HEIGHT);
    for (let rearGuard = 0; rearGuard < 9; rearGuard++) {
      paintFigure(ctx9, 90 + rearGuard * 104, 640, 250, {
        coat: '#24508c',
        highlightColor: 'rgba(255,255,255,.13)',
        outlineColor: '#132a4c',
        leg: '#b0261e',
        hat: 'tri',
        arm: 'gun',
        cross: '#efe6cf',
        belt: '#efe6cf',
      });
    }
    for (let frontGuard = 0; frontGuard < 7; frontGuard++) {
      paintFigure(ctx9, 120 + frontGuard * 132, 752, 320, {
        coat: '#24508c',
        outlineColor: '#132a4c',
        leg: '#b0261e',
        hat: 'tri',
        arm: frontGuard == 3 ? 'up' : 'gun',
        cross: '#efe6cf',
        belt: '#c9a548',
      });
    }
    paintOval(ctx9, 560, 676, 46, 30, '#c9a548', '#6d1a16', 5);
    ctx9.fillStyle = '#b0261e';
    ctx9.fillRect(514, 676, 92, 52);
  },
  admir(ctx10: CanvasRenderingContext2D) {
    ctx10.fillStyle = verticalGradient(ctx10, 0, 470, '#e6c873', '#efdca4', '#c9d8d2');
    ctx10.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    for (let cloud2 = 0; cloud2 < 10; cloud2++) {
      paintOval(
        ctx10,
        artRandom() * MURAL_WIDTH,
        60 + artRandom() * 200,
        90 + artRandom() * 90,
        16 + artRandom() * 16,
        'rgba(255,246,220,.55)',
      );
    }
    ctx10.fillStyle = verticalGradient(ctx10, 440, 640, '#7fb0bd', '#3f7f98', '#28566c');
    ctx10.fillRect(0, 440, MURAL_WIDTH, 200);
    for (let wave = 0; wave < 60; wave++) {
      paintPolyline(
        ctx10,
        [
          [artRandom() * MURAL_WIDTH, 452 + artRandom() * 170],
          [artRandom() * MURAL_WIDTH * 0.02 + artRandom() * MURAL_WIDTH, 452 + artRandom() * 170],
        ].map((point2, pointIndex, pointList) => (pointIndex ? [pointList[0][0] + 50, pointList[0][1]] : point2)),
        'rgba(235,245,240,.5)',
        3,
      );
    }
    paintSailShip(ctx10, 690, 470, 1.55);
    paintSailShip(ctx10, 900, 500, 1.15, '#dcd2b8');
    paintSailShip(ctx10, 560, 452, 0.8);
    paintPolygon(
      ctx10,
      [
        [0, 640],
        [60, 420],
        [150, 560],
        [330, 560],
        [380, 430],
        [410, 640],
      ],
      '#8a5a2e',
      '#4a2d18',
      6,
    );
    for (let railPost = 0; railPost < 9; railPost++) {
      paintPolyline(
        ctx10,
        [
          [60 + railPost * 36, 610],
          [70 + railPost * 35, 400 + Math.abs(railPost - 4) * 8],
        ],
        '#5a3a1c',
        11,
      );
    }
    for (let rail = 0; rail < 4; rail++) {
      paintPolyline(
        ctx10,
        [
          [30, 460 + rail * 40],
          [392, 460 + rail * 40],
        ],
        '#a8733c',
        7,
      );
    }
    paintPolyline(
      ctx10,
      [
        [20, 650],
        [20, 270],
        [200, 300],
      ],
      '#4a2d18',
      12,
    );
    paintPolygon(
      ctx10,
      [
        [0, 620],
        [MURAL_WIDTH, 600],
        [MURAL_WIDTH, MURAL_HEIGHT],
        [0, MURAL_HEIGHT],
      ],
      '#8c7a4e',
    );
    for (let board = 0; board < 7; board++) {
      paintPolyline(
        ctx10,
        [
          [board * 170 - 40, MURAL_HEIGHT],
          [board * 150 + 20, 628],
        ],
        '#6b5a34',
        8,
      );
    }
    paintFigure(ctx10, 520, 746, 440, {
      coat: '#1f5a3c',
      highlightColor: 'rgba(255,240,190,.16)',
      outlineColor: '#0f2d1f',
      leg: '#1f5a3c',
      hat: 'tri',
      arm: 'point',
      belt: '#c9a548',
      cross: '#c9a548',
      hair: '#2a1c12',
    });
    paintFigure(ctx10, 330, 752, 330, {
      coat: '#8a2a22',
      outlineColor: '#4a1410',
      leg: '#e2d8bc',
      hat: 'tri',
    });
    paintFigure(ctx10, 800, 750, 320, {
      coat: '#2f4f7c',
      outlineColor: '#172a45',
      leg: '#e2d8bc',
      hat: 'tri',
      facing: -1,
    });
    paintFigure(ctx10, 930, 756, 300, {
      coat: '#9a7a44',
      outlineColor: '#5a4522',
      leg: '#6b5a34',
      facing: -1,
      hair: '#3a2616',
    });
  },
  atlas(ctx11: CanvasRenderingContext2D) {
    ctx11.fillStyle = '#10233f';
    ctx11.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    for (let star = 0; star < 240; star++) {
      paintOval(
        ctx11,
        artRandom() * MURAL_WIDTH,
        artRandom() * MURAL_HEIGHT,
        1.5 + artRandom() * 3,
        1.5 + artRandom() * 3,
        artRandom() < 0.5 ? '#f2d27a' : '#cfe0f2',
      );
    }
    for (let constellation = 0; constellation < 7; constellation++) {
      let starPoint: Vec2 = [80 + artRandom() * 860, 60 + artRandom() * 600];
      const chain = [starPoint];
      for (let link = 0; link < 4; link++) {
        starPoint = [starPoint[0] + (artRandom() - 0.5) * 190, starPoint[1] + (artRandom() - 0.5) * 150];
        chain.push(starPoint);
      }
      paintPolyline(ctx11, chain, 'rgba(242,210,122,.55)', 3);
      for (const vertex of chain) {
        paintOval(ctx11, ...vertex, 7, 7, '#f7e3a4');
      }
    }
    paintOval(ctx11, 512, 240, 214, 214, '#d9a43a', '#f7e3a4', 8);
    paintOval(ctx11, 512, 240, 196, 196, '#1f4f7c');
    for (const meridian of [0.34, 0.74]) {
      paintOval(ctx11, 512, 240, 196 * meridian, 196, null, '#f2d27a', 5);
    }
    for (const parallel of [-0.5, 0, 0.5]) {
      paintOval(ctx11, 512, 240 + parallel * 196, 196 * Math.sqrt(1 - parallel * parallel), 26, null, '#f2d27a', 5);
    }
    paintPolyline(
      ctx11,
      [
        [512, 20],
        [512, 460],
      ],
      '#f2d27a',
      5,
    );
    const skin = '#c98a58';
    const skinShadow = '#8a5230';
    const skinLight = '#e6b184';
    paintPolyline(
      ctx11,
      [
        [420, 520],
        [330, 420],
        [352, 330],
      ],
      skin,
      54,
    );
    paintPolyline(
      ctx11,
      [
        [604, 520],
        [694, 420],
        [672, 330],
      ],
      skinShadow,
      54,
    );
    paintPolyline(
      ctx11,
      [
        [414, 512],
        [330, 418],
        [350, 336],
      ],
      skinLight,
      16,
    );
    paintPolygon(
      ctx11,
      [
        [404, 488],
        [620, 488],
        [580, 640],
        [444, 640],
      ],
      skin,
      '#4a2812',
      5,
    );
    paintPolygon(
      ctx11,
      [
        [512, 488],
        [620, 488],
        [580, 640],
        [512, 640],
      ],
      skinShadow,
    );
    for (const ribY of [560, 592, 622]) {
      paintPolyline(
        ctx11,
        [
          [476, ribY],
          [548, ribY],
        ],
        '#6d3d20',
        5,
      );
    }
    paintOval(ctx11, 512, 470, 44, 48, skin, '#4a2812', 4);
    paintPolygon(
      ctx11,
      [
        [470, 470],
        [472, 430],
        [512, 416],
        [552, 430],
        [556, 470],
        [530, 446],
        [494, 446],
      ],
      '#3a1f10',
    );
    paintPolygon(
      ctx11,
      [
        [480, 484],
        [544, 484],
        [530, 530],
        [494, 530],
      ],
      '#3a1f10',
    );
    paintPolygon(
      ctx11,
      [
        [434, 630],
        [590, 630],
        [640, 768],
        [384, 768],
      ],
      '#e9dcc0',
      '#8a7a58',
      5,
    );
    paintPolyline(
      ctx11,
      [
        [450, 690],
        [330, 720],
        [340, 768],
      ],
      skin,
      60,
    );
    paintPolyline(
      ctx11,
      [
        [590, 690],
        [690, 740],
        [730, 768],
      ],
      skinShadow,
      60,
    );
    for (let drapeFold = 0; drapeFold < 5; drapeFold++) {
      paintPolyline(
        ctx11,
        [
          [460 + drapeFold * 30, 640],
          [430 + drapeFold * 44, 766],
        ],
        '#b9a67e',
        5,
      );
    }
  },
  romania(ctx12: CanvasRenderingContext2D) {
    ctx12.fillStyle = verticalGradient(ctx12, 0, 460, '#e8b04a', '#f3d58a', '#f6e6b8');
    ctx12.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    paintOval(ctx12, 770, 170, 74, 74, '#f7f0cf', '#d9832f', 6);
    for (const [ridgeY, ridgeColor, amplitude] of [
      [330, '#7a8fa8', 90],
      [400, '#5f8a78', 70],
      [480, '#6d9a4e', 50],
    ] as [number, string, number][]) {
      ctx12.beginPath();
      ctx12.moveTo(0, MURAL_HEIGHT);
      for (let ridgeX = 0; ridgeX <= MURAL_WIDTH; ridgeX += 16) {
        ctx12.lineTo(
          ridgeX,
          ridgeY + Math.sin(ridgeX * 0.009 + ridgeY) * amplitude + Math.sin(ridgeX * 0.021 + ridgeY * 2) * amplitude * 0.4,
        );
      }
      ctx12.lineTo(MURAL_WIDTH, MURAL_HEIGHT);
      ctx12.fillStyle = ridgeColor;
      ctx12.fill();
      ctx12.strokeStyle = '#3a3a2a';
      ctx12.lineWidth = 4;
      ctx12.stroke();
    }
    paintPolygon(
      ctx12,
      [
        [420, 768],
        [500, 600],
        [470, 540],
        [560, 490],
        [600, 500],
        [540, 560],
        [640, 620],
        [700, 768],
      ],
      '#4f9ab8',
      '#27566b',
      4,
    );
    for (let house = 0; house < 9; house++) {
      const houseX2 = 60 + house * 46;
      const houseY = 560 + (house % 3) * 52;
      ctx12.fillStyle = '#f3ead6';
      ctx12.fillRect(houseX2, houseY, 44, 40);
      paintPolygon(
        ctx12,
        [
          [houseX2 - 8, houseY],
          [houseX2 + 22, houseY - 40],
          [houseX2 + 52, houseY],
        ],
        '#b5402a',
        '#5a1f14',
        3,
      );
      ctx12.fillStyle = '#3a2a1c';
      ctx12.fillRect(houseX2 + 17, houseY + 14, 11, 26);
    }
    ctx12.fillStyle = '#f3ead6';
    ctx12.fillRect(770, 470, 130, 170);
    for (const towerX of [770, 835, 900]) {
      ctx12.fillStyle = '#e9dcc0';
      ctx12.fillRect(towerX - 18, 400, 36, 240);
      paintPolygon(
        ctx12,
        [
          [towerX - 26, 400],
          [towerX, 300],
          [towerX + 26, 400],
        ],
        '#2f6b5a',
        '#173a30',
        4,
      );
      paintPolyline(
        ctx12,
        [
          [towerX, 300],
          [towerX, 276],
        ],
        '#c9962f',
        5,
      );
    }
    for (let towerWindow = 0; towerWindow < 4; towerWindow++) {
      ctx12.fillStyle = '#3a2a1c';
      ctx12.fillRect(790 + towerWindow * 28, 520, 13, 40);
    }
    for (let flower = 0; flower < 26; flower++) {
      const flowerX = artRandom() * MURAL_WIDTH;
      const flowerY = 690 + artRandom() * 60;
      paintPolyline(
        ctx12,
        [
          [flowerX, flowerY + 26],
          [flowerX, flowerY],
        ],
        '#2f5a2a',
        5,
      );
      paintOval(ctx12, flowerX, flowerY, 13, 13, ['#d9432a', '#f2c23a', '#e88a3a'][flower % 3], '#5a1f14', 3);
    }
  },
  pair(ctx13: CanvasRenderingContext2D) {
    ctx13.fillStyle = '#12305e';
    ctx13.fillRect(0, 0, MURAL_WIDTH, MURAL_HEIGHT);
    for (let gridX = 0; gridX < MURAL_WIDTH; gridX += 42) {
      paintPolyline(
        ctx13,
        [
          [gridX, 0],
          [gridX, MURAL_HEIGHT],
        ],
        '#2f5f9e',
        9,
      );
    }
    for (let gridY = 0; gridY < MURAL_HEIGHT; gridY += 42) {
      paintPolyline(
        ctx13,
        [
          [0, gridY],
          [MURAL_WIDTH, gridY],
        ],
        '#23508c',
        6,
      );
    }
    const gold = '#dba53a';
    const goldOutline = '#8a5a18';
    const makePoint = (px: number, py: number) => [px, py];
    paintPolygon(
      ctx13,
      [
        [180, 768],
        [210, 640],
        [300, 590],
        [290, 540],
        [230, 250],
        [300, 170],
        [420, 160],
        [480, 220],
        [486, 290],
        [520, 350],
        [494, 366],
        [500, 400],
        [484, 420],
        [478, 470],
        [410, 480],
        [400, 560],
        [470, 610],
        [500, 768],
      ],
      gold,
      goldOutline,
      9,
    );
    paintPolygon(
      ctx13,
      [
        [222, 262],
        [236, 186],
        [330, 130],
        [450, 150],
        [540, 232],
        [486, 236],
        [300, 250],
      ],
      '#f0c868',
      goldOutline,
      7,
    );
    paintPolyline(
      ctx13,
      [
        [430, 290],
        [468, 286],
      ],
      goldOutline,
      9,
    );
    paintPolygon(
      ctx13,
      [
        [540, 768],
        [560, 650],
        [640, 600],
        [640, 540],
        [590, 500],
        [570, 330],
        [620, 240],
        [720, 210],
        [800, 250],
        [822, 320],
        [850, 378],
        [826, 392],
        [830, 424],
        [812, 444],
        [804, 490],
        [740, 500],
        [736, 580],
        [830, 630],
        [870, 768],
      ],
      gold,
      goldOutline,
      9,
    );
    paintPolygon(
      ctx13,
      [
        [570, 350],
        [590, 240],
        [700, 170],
        [806, 212],
        [826, 300],
        [760, 280],
        [700, 330],
        [690, 440],
        [640, 560],
        [560, 600],
        [540, 500],
      ],
      '#f0c868',
      goldOutline,
      7,
    );
    paintPolyline(
      ctx13,
      [
        [760, 322],
        [800, 318],
      ],
      goldOutline,
      9,
    );
  },
  plane(ctx14: CanvasRenderingContext2D) {
    for (let ray = 0; ray < 30; ray++) {
      const a0 = -Math.PI + (ray / 30) * Math.PI;
      const a1 = a0 + Math.PI / 30;
      paintPolygon(
        ctx14,
        [
          [512, 560],
          [512 + Math.cos(a0) * 1100, 560 + Math.sin(a0) * 1100],
          [512 + Math.cos(a1) * 1100, 560 + Math.sin(a1) * 1100],
        ],
        ['#7fc0e8', '#a9daf2', '#5fa6dc', '#d5eef7', '#f2dc9a'][ray % 5],
        '#1a1c20',
        5,
      );
    }
    paintOval(ctx14, 512, 560, 150, 150, '#f7c95a', '#1a1c20', 7);
    paintOval(ctx14, 512, 560, 90, 90, '#fbe6a0', '#1a1c20', 6);
    paintPolygon(
      ctx14,
      [
        [0, 560],
        [MURAL_WIDTH, 560],
        [MURAL_WIDTH, MURAL_HEIGHT],
        [0, MURAL_HEIGHT],
      ],
      '#3f7a54',
      '#1a1c20',
      7,
    );
    for (let road = 0; road < 8; road++) {
      paintPolyline(
        ctx14,
        [
          [512, 560],
          [road * 150 - 20, MURAL_HEIGHT],
        ],
        '#1a1c20',
        5,
      );
    }
    for (let field = 0; field < 4; field++) {
      paintPolygon(
        ctx14,
        [
          [508, 570 + field * 0],
          [232 + field * 140, MURAL_HEIGHT],
          [362 + field * 140, MURAL_HEIGHT],
        ],
        field % 2 ? '#68a86a' : '#8cc47c',
        '#1a1c20',
        5,
      );
    }
    paintPolygon(
      ctx14,
      [
        [512, 150],
        [548, 250],
        [552, 330],
        [536, 520],
        [512, 620],
        [488, 520],
        [472, 330],
        [476, 250],
      ],
      '#e8ecef',
      '#1a1c20',
      8,
    );
    paintPolygon(
      ctx14,
      [
        [548, 260],
        [960, 212],
        [980, 250],
        [552, 342],
      ],
      '#c33a2c',
      '#1a1c20',
      8,
    );
    paintPolygon(
      ctx14,
      [
        [476, 260],
        [64, 212],
        [44, 250],
        [472, 342],
      ],
      '#c33a2c',
      '#1a1c20',
      8,
    );
    for (const wingSide of [-1, 1]) {
      for (let strut = 1; strut < 5; strut++) {
        paintPolyline(
          ctx14,
          [
            [512 + wingSide * (40 + strut * 82), 256 - strut * 9],
            [512 + wingSide * (40 + strut * 82), 336 - strut * 19],
          ],
          '#1a1c20',
          5,
        );
      }
    }
    paintPolygon(
      ctx14,
      [
        [490, 520],
        [400, 580],
        [404, 602],
        [512, 590],
        [620, 602],
        [624, 580],
        [534, 520],
      ],
      '#c33a2c',
      '#1a1c20',
      7,
    );
    paintOval(ctx14, 512, 150, 34, 44, '#e2b08a', '#1a1c20', 7);
    paintPolygon(
      ctx14,
      [
        [476, 146],
        [484, 104],
        [512, 92],
        [540, 104],
        [548, 146],
        [512, 128],
      ],
      '#5a3a20',
      '#1a1c20',
      5,
    );
  },
};

/** сепия-фриз старого города с Невой для стены */
function paintCityPanorama(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = verticalGradient(ctx, 0, height, '#e2d3ae', '#efe2c0', '#d9c79c');
  ctx.fillRect(0, 0, width, height);
  const ink = '#6b5436';
  let x = 0;
  for (; x < width;) {
    const roll = artRandom();
    if (roll < 0.6) {
      const houseWidth = 90 + artRandom() * 170;
      const houseHeight = 60 + artRandom() * 70;
      const roofY = 176 - houseHeight;
      const wallColor = ['#c9ad7c', '#b99a6c', '#d6c092', '#a98a60'][(artRandom() * 4) | 0];
      ctx.fillStyle = wallColor;
      ctx.fillRect(x, roofY, houseWidth, houseHeight);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, roofY, houseWidth, houseHeight);
      paintPolygon(
        ctx,
        [
          [x - 3, roofY],
          [x + 10, roofY - 14],
          [x + houseWidth - 10, roofY - 14],
          [x + houseWidth + 3, roofY],
        ],
        '#8a6c48',
        ink,
        2,
      );
      const floors = Math.max(2, (houseHeight / 26) | 0);
      for (let floor = 0; floor < floors; floor++) {
        for (let windowIndex = 0; windowIndex < houseWidth / 18 - 1; windowIndex++) {
          ctx.fillStyle = '#5a4630';
          ctx.fillRect(x + 9 + windowIndex * 18, roofY + 8 + (floor * houseHeight) / floors, 8, (houseHeight / floors) * 0.55);
        }
      }
      for (let chimney = 0; chimney < houseWidth / 60; chimney++) {
        ctx.fillStyle = '#8a5e40';
        ctx.fillRect(x + 20 + chimney * 56, roofY - 26, 9, 14);
      }
      x += houseWidth + 4;
    } else if (roll < 0.82) {
      ctx.fillStyle = '#a8714e';
      ctx.fillRect(x, 120, 170, 56);
      for (let gable = 0; gable < 4; gable++) {
        paintPolygon(
          ctx,
          [
            [x + gable * 42, 120],
            [x + gable * 42, 98],
            [x + gable * 42 + 42, 120],
          ],
          '#8a5a40',
          ink,
          2,
        );
      }
      for (let factoryWindow = 0; factoryWindow < 7; factoryWindow++) {
        ctx.fillStyle = '#4a3826';
        ctx.fillRect(x + 10 + factoryWindow * 23, 134, 13, 28);
      }
      paintPolygon(
        ctx,
        [
          [x + 170 - 40, 120],
          [x + 170 - 34, 14],
          [x + 170 - 20, 14],
          [x + 170 - 14, 120],
        ],
        '#a8714e',
        ink,
        2,
      );
      for (let puff = 0; puff < 6; puff++) {
        paintOval(ctx, x + 170 - 10 + puff * 26, 16 - puff * 2 + artRandom() * 6, 20 + puff * 3, 8 + puff, 'rgba(120,105,85,.28)');
      }
      x += 180;
    } else {
      const churchX = x + 60;
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(x + 24, 110, 72, 66);
      paintOval(ctx, churchX, 106, 30, 28, '#7d8c86', ink, 2);
      paintPolyline(
        ctx,
        [
          [churchX, 78],
          [churchX, 52],
        ],
        ink,
        3,
      );
      paintPolyline(
        ctx,
        [
          [churchX - 7, 62],
          [churchX + 7, 62],
        ],
        ink,
        3,
      );
      x += 122;
    }
  }
  for (let bush = 0; bush < 120; bush++) {
    const bushX = artRandom() * width;
    paintOval(ctx, bushX, 168, 9 + artRandom() * 9, 10 + artRandom() * 9, 'rgba(110,110,60,.65)');
  }
  ctx.fillStyle = '#8d7a5e';
  ctx.fillRect(0, 176, width, 16);
  for (let post = 0; post < width; post += 16) {
    paintPolyline(
      ctx,
      [
        [post, 166],
        [post, 178],
      ],
      ink,
      2,
    );
  }
  paintPolyline(
    ctx,
    [
      [0, 166],
      [width, 166],
    ],
    ink,
    2,
  );
  ctx.fillStyle = verticalGradient(ctx, 192, height, '#9fa88e', '#76846f');
  ctx.fillRect(0, 192, width, height);
  for (let ripple = 0; ripple < 300; ripple++) {
    ctx.fillStyle = 'rgba(235,225,190,.3)';
    ctx.fillRect(artRandom() * width, 196 + artRandom() * 56, 30 + artRandom() * 50, 2);
  }
  for (let bridgeX = 300; bridgeX < width; bridgeX += 700) {
    ctx.beginPath();
    ctx.moveTo(bridgeX, 200);
    ctx.quadraticCurveTo(bridgeX + 100, 130, bridgeX + 200, 200);
    ctx.lineTo(bridgeX + 200, 184);
    ctx.quadraticCurveTo(bridgeX + 100, 112, bridgeX, 184);
    ctx.fillStyle = '#a08a66';
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.stroke();
  }
  for (let boat = 0; boat < 12; boat++) {
    const boatX = artRandom() * width;
    paintPolygon(
      ctx,
      [
        [boatX, 222],
        [boatX + 76, 222],
        [boatX + 64, 236],
        [boatX + 12, 236],
      ],
      '#6b4a2e',
      ink,
      2,
    );
    paintPolyline(
      ctx,
      [
        [boatX + 30, 222],
        [boatX + 30, 176],
      ],
      ink,
      2,
    );
  }
  for (let passerby = 0; passerby < 70; passerby++) {
    const passerbyX = artRandom() * width;
    paintFigure(ctx, passerbyX, 182, 20, {
      coat: '#4a3a2a',
      outlineColor: '#3a2c1e',
      leg: '#3a2c1e',
      boot: '#3a2c1e',
    });
  }
}

const grayColor = (level: number) => `rgb(${level},${level},${level})`;

/** круглый медальон с рельефом по теме станции */
function paintMedallion(ctx: CanvasRenderingContext2D, theme: string, variant: number) {
  const isColored = theme == 'myth' || theme == 'olymp' || theme == 'flag';
  paintOval(ctx, 128, 128, 124, 124, isColored ? '#c9a24a' : grayColor(150));
  paintOval(
    ctx,
    128,
    128,
    112,
    112,
    isColored ? ['#1f4f7c', '#2f6b5a'][variant % 2] : grayColor(196),
    isColored ? '#f2d998' : grayColor(110),
    5,
  );
  if (theme == 'head' || theme == 'writer') {
    const headKind = variant % 4;
    const profile = [
      [70, 214],
      [84, 176],
      [108, 166],
      [104, 148],
      [84, 146],
      [76, 134],
      [80, 122],
      [70, 114],
      [82, 96],
      [84, 72],
      [110, 44],
      [152, 46],
      [176, 74],
      [174, 116],
      [160, 150],
      [166, 172],
      [196, 214],
    ];
    paintPolygon(
      ctx,
      profile.map(([x, y]) => [x + 5, y + 5]),
      grayColor(95),
    );
    paintPolygon(ctx, profile, grayColor(228), grayColor(120), 3);
    paintPolygon(
      ctx,
      [
        [86, 72],
        [108, 40],
        [156, 40],
        [182, 76],
        [178, 120],
        [160, 126],
        [150, 90],
        [112, 72],
      ],
      grayColor(headKind % 2 ? 160 : 140),
      grayColor(110),
      2,
    );
    if (headKind) {
      paintPolygon(
        ctx,
        [
          [76, 134],
          [104, 126],
          [132, 130],
          [128, 170],
          [104, headKind > 2 ? 196 : 178],
          [84, 158],
        ],
        grayColor(150),
        grayColor(110),
        2,
      );
    }
    paintPolyline(
      ctx,
      [
        [88, 98],
        [106, 94],
      ],
      grayColor(110),
      5,
    );
  } else if (theme == 'anchor') {
    for (const [shift, shade] of [
      [5, 95],
      [0, 234],
    ]) {
      paintPolyline(
        ctx,
        [
          [128 + shift, 56 + shift],
          [128 + shift, 196 + shift],
        ],
        grayColor(shade),
        14,
      );
      paintPolyline(
        ctx,
        [
          [94 + shift, 86 + shift],
          [162 + shift, 86 + shift],
        ],
        grayColor(shade),
        11,
      );
      paintOval(ctx, 128 + shift, 48 + shift, 14, 14, null, grayColor(shade), 8);
      ctx.beginPath();
      ctx.arc(128 + shift, 136 + shift, 60, 0.25, Math.PI - 0.25);
      ctx.strokeStyle = grayColor(shade);
      ctx.lineWidth = 14;
      ctx.stroke();
      for (const side of [-1, 1]) {
        paintPolygon(
          ctx,
          [
            [128 + side * 66 + shift, 128 + shift],
            [128 + side * 76 + shift, 162 + shift],
            [128 + side * 44 + shift, 158 + shift],
          ],
          grayColor(shade),
        );
      }
    }
  } else if (theme == 'gear') {
    for (const [shift2, shade2] of [
      [6, 95],
      [0, 226],
    ]) {
      for (let tooth = 0; tooth < 12; tooth++) {
        const angle = (tooth / 12) * TAU + variant * 0.1;
        paintPolygon(
          ctx,
          [
            [128 + Math.cos(angle - 0.13) * 58 + shift2, 128 + Math.sin(angle - 0.13) * 58 + shift2],
            [128 + Math.cos(angle - 0.09) * 84 + shift2, 128 + Math.sin(angle - 0.09) * 84 + shift2],
            [128 + Math.cos(angle + 0.09) * 84 + shift2, 128 + Math.sin(angle + 0.09) * 84 + shift2],
            [128 + Math.cos(angle + 0.13) * 58 + shift2, 128 + Math.sin(angle + 0.13) * 58 + shift2],
          ],
          grayColor(shade2),
        );
      }
      paintOval(ctx, 128 + shift2, 128 + shift2, 64, 64, grayColor(shade2));
    }
    paintOval(ctx, 128, 128, 38, 38, grayColor(150), grayColor(110), 4);
    if (variant % 2) {
      paintPolyline(
        ctx,
        [
          [92, 164],
          [160, 96],
        ],
        grayColor(240),
        12,
      );
      paintPolygon(
        ctx,
        [
          [142, 82],
          [176, 116],
          [186, 104],
          [154, 72],
        ],
        grayColor(240),
      );
    } else {
      for (let spoke = 0; spoke < 6; spoke++) {
        paintPolyline(
          ctx,
          [
            [128, 128],
            [128 + Math.cos(spoke * 1.047) * 36, 128 + Math.sin(spoke * 1.047) * 36],
          ],
          grayColor(238),
          8,
        );
      }
    }
  } else if (theme == 'ship') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, TAU);
    ctx.clip();
    ctx.fillStyle = grayColor(170);
    ctx.fillRect(0, 168, 256, 90);
    for (let waveRow = 0; waveRow < 5; waveRow++) {
      for (let waveColumn = 0; waveColumn < 6; waveColumn++) {
        ctx.beginPath();
        ctx.arc(20 + waveColumn * 46 + (waveRow % 2) * 20, 184 + waveRow * 16, 16, Math.PI, TAU);
        ctx.strokeStyle = grayColor(120);
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }
    if (variant % 2) {
      paintSailShip(ctx, 132, 166, 1.05, grayColor(235));
    } else {
      paintPolygon(
        ctx,
        [
          [40, 146],
          [214, 140],
          [196, 174],
          [58, 174],
        ],
        grayColor(120),
        grayColor(80),
        3,
      );
      ctx.fillStyle = grayColor(226);
      ctx.fillRect(88, 112, 80, 32);
      for (const funnelX of [100, 124, 148]) {
        ctx.fillStyle = grayColor(205);
        ctx.fillRect(funnelX, 74, 13, 40);
      }
      for (const mastX of [76, 182]) {
        paintPolyline(
          ctx,
          [
            [mastX, 144],
            [mastX, 58],
          ],
          grayColor(95),
          4,
        );
      }
    }
    ctx.restore();
  } else if (theme == 'work' || theme == 'scene') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, TAU);
    ctx.clip();
    const figureStyle = {
      coat: grayColor(222),
      leg: grayColor(205),
      skin: grayColor(232),
      outlineColor: grayColor(110),
      boot: grayColor(150),
      highlightColor: grayColor(180),
      hair: grayColor(140),
    };
    ctx.fillStyle = grayColor(170);
    ctx.fillRect(0, 206, 256, 50);
    if (theme == 'scene') {
      for (let beam = 0; beam < 3; beam++) {
        paintPolyline(
          ctx,
          [
            [40 + beam * 70, 60],
            [90 + beam * 70, 200],
          ],
          grayColor(180),
          12,
        );
      }
      paintPolygon(
        ctx,
        [
          [60, 50],
          [170, 36],
          [196, 70],
          [80, 92],
        ],
        grayColor(238),
        grayColor(120),
        3,
      );
    }
    paintFigure(ctx, 88, 214, 138, {
      ...figureStyle,
      arm: variant % 2 ? 'up' : 'point',
      isStriding: variant % 3 == 1,
    });
    paintFigure(ctx, 170, 216, 130, {
      ...figureStyle,
      facing: -1,
      arm: variant % 3 ? 'gun' : 'up',
    });
    if (variant % 4 == 2) {
      paintFigure(ctx, 128, 220, 140, {
        ...figureStyle,
        arm: 'up',
      });
    }
    ctx.restore();
  } else if (theme == 'myth') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, TAU);
    ctx.clip();
    for (let wave = 0; wave < 9; wave++) {
      ctx.beginPath();
      for (let waveX = 0; waveX <= 256; waveX += 8) {
        ctx.lineTo(waveX, 160 + wave * 14 + Math.sin(waveX * 0.06 + wave) * 6);
      }
      ctx.strokeStyle = wave % 2 ? '#7fc0d2' : '#2a7a96';
      ctx.lineWidth = 9;
      ctx.stroke();
    }
    paintFigure(ctx, 128 - (variant % 2 ? 14 : -10), 232, 196, {
      coat: ['#e6d3a6', '#c96a3a', '#7fb0a0', '#d8b04a'][variant % 4],
      leg: '#e6d3a6',
      outlineColor: '#3a2616',
      hair: ['#6b3a1c', '#d9b45a', '#2a1c12'][variant % 3],
      arm: variant % 2 ? 'up' : 'point',
      facing: variant % 2 ? 1 : -1,
    });
    if (variant % 2) {
      paintPolyline(
        ctx,
        [
          [184, 40],
          [176, 220],
        ],
        '#f2d998',
        7,
      );
    } else {
      paintOval(ctx, 190, 84, 26, 26, '#f2d998', '#8a5a20', 3);
    }
    for (let lily = 0; lily < 7; lily++) {
      paintOval(ctx, 30 + lily * 34, 226, 13, 9, '#5a9a5a');
    }
    ctx.restore();
  } else if (theme == 'olymp') {
    paintOval(ctx, 128, 128, 110, 110, '#c8733a');
    const ink = '#22130c';
    const point = (u: number, v: number): Vec2 => [124 + u * 0.92, 206 - v * 0.92];
    if (variant % 2) {
      paintPolygon(ctx, [point(-16, 96), point(20, 96), point(26, 164), point(-22, 160)], ink);
      paintOval(ctx, ...point(4, 182), 15, 18, ink);
      paintPolyline(ctx, [point(-8, 96), point(-20, 48), point(-14, 4)], ink, 16);
      paintPolyline(ctx, [point(12, 96), point(40, 56), point(34, 4)], ink, 16);
      paintPolyline(ctx, [point(22, 154), point(62, 150), point(88, 128)], ink, 12);
      paintOval(ctx, ...point(92, 122), 17, 17, '#f0c98a', ink, 4);
      paintPolyline(ctx, [point(-18, 152), point(-52, 132)], ink, 12);
    } else {
      paintPolygon(ctx, [point(-14, 92), point(24, 96), point(22, 158), point(-18, 150)], ink);
      paintOval(ctx, ...point(16, 176), 15, 18, ink);
      paintPolyline(ctx, [point(8, 94), point(50, 72), point(34, 24), point(50, 8)], ink, 16);
      paintPolyline(ctx, [point(-4, 94), point(-38, 60), point(-78, 62)], ink, 15);
      paintPolyline(ctx, [point(18, 150), point(54, 122), point(80, 142)], ink, 11);
      paintPolyline(ctx, [point(-10, 146), point(-46, 128), point(-58, 158)], ink, 11);
    }
  } else if (theme == 'flag') {
    paintOval(ctx, 128, 128, 110, 110, '#e9d9a2');
    for (let tower = 0; tower < 3; tower++) {
      const towerX = 60 + tower * 56;
      const towerHeight = [70, 100, 70][tower];
      ctx.fillStyle = '#f3ead6';
      ctx.fillRect(towerX - 20, 206 - towerHeight, 48, towerHeight);
      paintPolygon(
        ctx,
        [
          [towerX - 24, 206 - towerHeight],
          [towerX - 26, 190 - towerHeight],
          [towerX + 4, 150 - towerHeight],
          [towerX + 34, 190 - towerHeight],
          [towerX + 32, 206 - towerHeight],
        ],
        variant % 2 ? '#d9a43a' : '#2f6b8a',
        '#5a3a20',
        3,
      );
      paintPolyline(
        ctx,
        [
          [towerX + 4, 150 - towerHeight],
          [towerX + 4, 130 - towerHeight],
        ],
        '#8a5a20',
        4,
      );
    }
    paintPolygon(
      ctx,
      [
        [20, 70],
        [120, 40],
        [236, 74],
        [236, 104],
        [120, 72],
        [20, 102],
      ],
      '#8a7a5c',
    );
  }
}

/** рисует панно, фриз или медальоны станции на канве */
export function paintStationArt(stationName: string, canvas: HTMLCanvasElement, artKind: string) {
  const ctx = canvas.getContext('2d')!;
  artSeed = 7919;
  for (const letter of stationName) {
    artSeed = ((artSeed * 31 + letter.charCodeAt(0)) % 2147483646) + 1;
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (artKind == 'end') {
    muralPainters[metroStationStyles[stationName].end!](ctx);
  } else if (artKind == 'wall') {
    paintCityPanorama(ctx, canvas.width, canvas.height);
  } else {
    for (let medallion = 0; medallion < 8; medallion++) {
      ctx.save();
      ctx.translate((medallion % 4) * 256, (medallion >> 2) * 256);
      paintMedallion(ctx, metroStationStyles[stationName].medallion!, medallion);
      ctx.restore();
    }
  }
}
