import { CanvasTexture, LinearMipmapLinearFilter } from 'three';
import type { Vec2 } from '../../../shared/math/vec3.ts';

/** где в атласе лежит каждый рисунок: x, y, ширина, высота */
export const clothAtlasRects: Record<string, number[]> = {
  newYearBanner: [0, 136, 1024, 112],
  whiteNightsBanner: [0, 252, 1024, 112],
  windBanner: [0, 368, 1024, 112],
  shirt: [400, 0, 128, 128],
  jeans: [532, 0, 96, 128],
  sheet: [632, 0, 128, 128],
  towel: [764, 0, 90, 128],
  sock: [858, 0, 120, 128],
};

/** генератор: рисует атлас растяжек с лозунгами и белья */
export const paintClothAtlas = function* () {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d', {
    willReadFrequently: true,
  })!;
  const fillBox = (color: string, x: number, y: number, w: number, h: number) => {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  };
  yield;
  const drawBanner = (key: string, text: string, background: string, ink: string) => {
    const [x, y, w, h] = clothAtlasRects[key];
    fillBox(background, x, y, w, h);
    context.fillStyle = ink;
    context.font = '800 74px Unbounded,"Arial Black",Arial,sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, x + w / 2, y + h / 2 + 4, w - 60);
  };
  drawBanner('newYearBanner', 'С НОВЫМ ГОДОМ, ПЕТЕРБУРГ!', '#1f5a4a', '#fff4dc');
  yield;
  drawBanner('whiteNightsBanner', 'БЕЛЫЕ НОЧИ — СПАТЬ НЕКОГДА', '#24508f', '#ffffff');
  yield;
  drawBanner('windBanner', 'ВЕТЕР СЕГОДНЯ БЕСПЛАТНО', '#e8b23a', '#23201c');
  yield;
  context.lineWidth = 1;
  context.fillStyle = '#e9e4da';
  context.beginPath();
  for (const point of [
    [435, 4],
    [405, 22],
    [414, 52],
    [430, 46],
    [430, 124],
    [498, 124],
    [498, 46],
    [514, 52],
    [523, 22],
    [493, 4],
    [478, 14],
    [450, 14],
  ]) {
    context.lineTo(...(point as Vec2));
  }
  context.fill();
  fillBox('#cc3c34', 430, 60, 68, 14);
  fillBox('#cc3c34', 430, 84, 68, 14);
  yield;
  context.fillStyle = '#35527f';
  context.beginPath();
  for (const point of [
    [540, 2],
    [620, 2],
    [626, 126],
    [590, 126],
    [580, 44],
    [570, 126],
    [534, 126],
  ]) {
    context.lineTo(...(point as Vec2));
  }
  context.fill();
  fillBox('#c58b3b', 540, 10, 80, 3);
  fillBox('#eef0f4', 632, 0, 128, 128);
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      fillBox((i + j) % 2 ? '#9db7dd' : '#dfe6f2', 636 + i * 25, 4 + j * 25, 20, 20);
    }
  }
  fillBox('#e58a3c', 764, 0, 90, 128);
  for (const stripeY of [14, 28, 96, 110]) {
    fillBox('#fff1dd', 764, stripeY, 90, 7);
  }
  yield;
  for (const [sockX, sockColor] of [
    [866, '#7a4ea8'],
    [924, '#7a4ea8'],
  ] as [number, string][]) {
    context.fillStyle = sockColor;
    context.beginPath();
    for (const point of [
      [sockX, 4],
      [sockX + 26, 4],
      [sockX + 27, 72],
      [sockX + 46, 92],
      [sockX + 38, 108],
      [sockX + 4, 92],
    ]) {
      context.lineTo(...(point as Vec2));
    }
    context.fill();
    fillBox('#f0d24a', sockX, 20, 26, 8);
    fillBox('#f0d24a', sockX, 38, 26, 8);
  }
  yield;
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
};
