/** холст витрины: в воркере OffscreenCanvas */
type Canvas2d = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;


export const shopWindowsState = {
  shopArtSeed: 1,
};

export const paintRect = (ctx: Canvas2d, color: string, x: number, y: number, width: number, height: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
};

export const paintEllipse = (ctx: Canvas2d, color: string, x: number, y: number, radiusX: number, radiusY = radiusX) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, 7);
  ctx.fill();
};

export const shopArtRandom = () => (shopWindowsState.shopArtSeed = (shopWindowsState.shopArtSeed * 16807) % 2147483647) / 2147483647;

export const pickRandom = <T>(list: T[]) => list[(shopArtRandom() * list.length) | 0];

export const goodsColors = ['#7a3b2e', '#2f4b5e', '#b08d4a', '#4c5a3a', '#8c8577', '#5b2f45', '#c9bda0', '#33393f'];

/** шкаф с корешками книг */
export const paintBookshelves = (ctx: Canvas2d, x: number, y: number, width: number, height: number, shelves: number) => {
  paintRect(ctx, '#4a2f1c', x, y, width, height);
  const shelfHeight = height / shelves;
  for (let shelf = 0; shelf < shelves; shelf++) {
    paintRect(ctx, '#1d120b', x + 2, y + shelf * shelfHeight + 2, width - 4, shelfHeight - 3);
    for (let bookX = x + 3; bookX < x + width - 5;) {
      const bookWidth = 2 + shopArtRandom() * 3;
      const bookHeight = shelfHeight * (0.55 + 0.3 * shopArtRandom());
      if (shopArtRandom() < 0.88) {
        paintRect(ctx, pickRandom(goodsColors), bookX, y + shelf * shelfHeight + shelfHeight - 1 - bookHeight, bookWidth, bookHeight);
      }
      bookX += bookWidth + 0.4;
    }
  }
};

export const paintDress = (ctx: Canvas2d, x: number, y: number, height: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - height * 0.12, y);
  ctx.lineTo(x + height * 0.12, y);
  ctx.lineTo(x + height * 0.09, y + height * 0.35);
  ctx.lineTo(x + height * 0.24, y + height);
  ctx.lineTo(x - height * 0.24, y + height);
  ctx.lineTo(x - height * 0.09, y + height * 0.35);
  ctx.fill();
};

export const paintBouquet = (ctx: Canvas2d, x: number, y: number, radius: number, color: string) => {
  for (let blossom = 0; blossom < 14; blossom++) {
    const angle = shopArtRandom() * 6.3;
    const distance = radius * Math.sqrt(shopArtRandom());
    paintEllipse(ctx, blossom % 4 ? color : '#4a7a3a', x + Math.cos(angle) * distance, y + Math.sin(angle) * distance * 0.8, radius * 0.24);
  }
};

export const blossomColors = ['#d8404a', '#f2c14e', '#f3f0ea', '#c46ac8', '#e88a3a', '#e86a9a', '#6a8ad8'];

const paintCafeTable = (ctx: Canvas2d, x: number) => {
  paintRect(ctx, '#5c3a1f', x - 22, 88, 44, 4);
  paintRect(ctx, '#2a2a2a', x - 2, 90, 4, 36);
  paintEllipse(ctx, '#f3f0ea', x - 8, 86, 5, 2.5);
  paintEllipse(ctx, '#ffd9a0', x + 6, 82, 3, 5);
};

const paintSeatedGuest = (ctx: Canvas2d, x: number, shirtColor: string, facing: number) => {
  paintEllipse(ctx, '#b98a6a', x, 52, 7, 9);
  paintEllipse(ctx, pickRandom(['#2a1d14', '#5a3a1f', '#c9a24a']), x - facing, 46, 8, 6);
  ctx.fillStyle = shirtColor;
  ctx.beginPath();
  ctx.roundRect(x - 11, 62, 22, 36, 7);
  ctx.fill();
  paintRect(ctx, '#22252c', x - 9, 94, (26 * facing > 0 as boolean, 18), 9);
  paintRect(ctx, '#22252c', x + facing * 9 - 3, 100, 6, 26);
  paintRect(ctx, '#5c3a1f', x - facing * 13 - 1.5, 70, 3, 56);
};

const cafeScenePainter = (leftShirt: string, rightShirt: string) => (ctx: Canvas2d) => {
  paintSeatedGuest(ctx, 26, leftShirt, 1);
  paintSeatedGuest(ctx, 102, rightShirt, -1);
  paintCafeTable(ctx, 64);
};

/** рисунки витрин: книги, платья, кафе, цветы, прилавки */
export const shopWindowPainters = [
  (ctx: Canvas2d) => {
    for (let shelf = 0; shelf < 3; shelf++) {
      paintRect(ctx, '#6b4527', 14, 72 + shelf * 18, 100, 3);
    }
    paintBookshelves(ctx, 14, 60, 100, 66, 3);
  },
  (ctx2: Canvas2d) => {
    paintRect(ctx2, '#c9a54a', 10, 44, 108, 3);
    paintRect(ctx2, '#8a8a8a', 12, 44, 3, 82);
    paintRect(ctx2, '#8a8a8a', 113, 44, 3, 82);
    for (let hanger = 0; hanger < 12; hanger++) {
      paintDress(ctx2, 20 + hanger * 8, 47, 50, pickRandom(goodsColors.concat(blossomColors)));
    }
  },
  cafeScenePainter('#7c2f35', '#3b5168'),
  cafeScenePainter('#2a2d33', '#a8654a'),
  (ctx3: Canvas2d) => {
    for (let pot = 0; pot < 3; pot++) {
      paintRect(ctx3, '#a5583a', 14 + pot * 36, 98, 26, 28);
      paintBouquet(ctx3, 27 + pot * 36, 76, 22, blossomColors[pot * 2]);
    }
  },
  (ctx4: Canvas2d) => {
    paintRect(ctx4, '#8a5b32', 14, 84, 100, 5);
    paintRect(ctx4, '#5c3a1f', 20, 89, 88, 38);
    for (let item = 0; item < 7; item++) {
      paintEllipse(ctx4, pickRandom(blossomColors), 24 + item * 13, 77, 5, 7);
    }
  },
  (ctx5: Canvas2d) => {
    paintRect(ctx5, '#6b7a80', 10, 78, 108, 48);
    for (let fruit = 0; fruit < 9; fruit++) {
      paintEllipse(ctx5, pickRandom(['#d8404a', '#e88a3a', '#7aa03a', '#f2c14e']), 18 + fruit * 11.5, 74, 8);
    }
  },
  cafeScenePainter('#40533c', '#c8bfae'),
];
