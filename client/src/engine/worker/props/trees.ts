import { vectorLength } from '../../shared/math/vector-length.ts';
import type { Vec2 } from '../../shared/math/vec3.ts';

/** рисует атлас веток, листьев, хвои и цветов */
export function buildFoliageAtlas(atlasSize: number) {
  const cellSize = atlasSize / 4;
  const canvas = new OffscreenCanvas(atlasSize, atlasSize);
  const ctx = canvas.getContext('2d', {
    willReadFrequently: true,
  })!;
  let seed = 77;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const encodeColor = (normalX: number, normalY: number, light: number) => `rgb(${(128 + normalX * 127) | 0},${(128 + normalY * 127) | 0},${(light * 255) | 0})`;
  const drawInCell = (cellIndex: number, draw: () => void) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect((cellIndex % 4) * cellSize, (cellIndex >> 2) * cellSize, cellSize, cellSize);
    ctx.clip();
    ctx.translate((cellIndex % 4) * cellSize, ((cellIndex >> 2) + 1) * cellSize);
    ctx.scale(cellSize, -cellSize);
    draw();
    ctx.restore();
  };
  const leafShapes: Record<string, (path: OffscreenCanvasRenderingContext2D) => void> = {
    heart: (path) => {
      path.moveTo(0, 0.08);
      path.bezierCurveTo(0.16, -0.07, 0.54, 0.03, 0.47, 0.42);
      path.bezierCurveTo(0.4, 0.7, 0.13, 0.8, 0, 1);
    },
    birch: (path) => {
      path.moveTo(0, 0);
      path.lineTo(0.3, 0.24);
      path.bezierCurveTo(0.4, 0.4, 0.14, 0.75, 0, 1);
    },
    delta: (path) => {
      path.moveTo(0, 0.06);
      path.bezierCurveTo(0.3, -0.04, 0.52, 0.12, 0.42, 0.34);
      path.bezierCurveTo(0.32, 0.6, 0.1, 0.8, 0, 1);
    },
    maple: (path) => {
      for (const point of [
        [0, 0],
        [0.16, 0.07],
        [0.48, -0.06],
        [0.42, 0.14],
        [0.52, 0.2],
        [0.38, 0.28],
        [0.66, 0.5],
        [0.46, 0.5],
        [0.44, 0.62],
        [0.2, 0.5],
        [0.25, 0.76],
        [0.13, 0.74],
        [0, 1],
      ]) {
        path.lineTo(...(point as Vec2));
      }
    },
    ivy: (path) => {
      for (const point of [
        [0, 0.1],
        [0.2, -0.02],
        [0.44, 0.1],
        [0.32, 0.3],
        [0.54, 0.5],
        [0.26, 0.52],
        [0, 1],
      ]) {
        path.lineTo(...(point as Vec2));
      }
    },
  };
  const drawLeaf = (shape: string, x: number, y: number, angle: number, size: number, light: number, tiltRange = 0.5) => {
    const tiltX = (random() - 0.5) * 2 * tiltRange;
    const tiltY = (random() - 0.5) * 2 * tiltRange;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size * (0.7 + random() * 0.35), size);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (const half of [1, -1]) {
      ctx.save();
      ctx.scale(half, 1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      leafShapes[shape](ctx);
      ctx.closePath();
      ctx.fillStyle = encodeColor(tiltX + half * cos * 0.28, tiltY + half * sin * 0.28, Math.min(1, light * (half > 0 ? 1 : 0.9)));
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = encodeColor(tiltX, tiltY, light * 0.8);
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.moveTo(0, -0.18);
    ctx.lineTo(0, 0.9);
    ctx.stroke();
    if (cellSize > 300 && size > 0.045) {
      ctx.strokeStyle = encodeColor(tiltX, tiltY, light * 0.87);
      ctx.lineWidth = 0.022;
      ctx.beginPath();
      for (const side of [1, -1]) {
        for (let i = 0; i < 4; i++) {
          ctx.moveTo(0, 0.1 + i * 0.17);
          ctx.lineTo(side * (0.34 - 0.05 * i), 0.3 + i * 0.17);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  };
  const drawTwig = (x0: number, y0: number, x1: number, y1: number, width: number, light: number) => {
    const span = vectorLength(x1 - x0, y1 - y0) || 1;
    const normalX = -(y1 - y0) / span;
    const normalY = (x1 - x0) / span;
    ctx.lineCap = 'round';
    ctx.strokeStyle = encodeColor(0, 0, light);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    for (const side of [1, -1]) {
      ctx.strokeStyle = encodeColor(normalX * side * 0.9, normalY * side * 0.9, light);
      ctx.lineWidth = width * 0.55;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0 + normalX * side * width * 0.25, y0 + normalY * side * width * 0.25);
      ctx.lineTo(x1 + normalX * side * width * 0.25, y1 + normalY * side * width * 0.25);
      ctx.stroke();
    }
  };
  const drawLeafyBranch = (shape: string, leafCount: number, leafSize: number, droop = 0, unusedScale = 1) => {
    const twigs: number[][] = [];
    const growTwig = (x: number, y: number, angle: number, reach: number, width: number, depth: number) => {
      const endX = x - Math.sin(angle) * reach;
      const endY = y + Math.cos(angle) * reach - droop * reach * Math.abs(Math.sin(angle));
      if (
        !(endX < 0.06 || endX > 0.94 || endY > 0.95 || endY < 0.02) &&
        (drawTwig(x, y, endX, endY, width, 0.2), twigs.push([x, y, endX, endY, angle]), depth)
      ) {
        for (let i = 0; i < 3; i++) {
          growTwig(
            x + (endX - x) * (0.45 + 0.27 * i),
            y + (endY - y) * (0.45 + 0.27 * i),
            angle + (i % 2 ? 1 : -1) * (0.55 + random() * 0.6) + (i == 2 ? (random() - 0.5) * 1.1 : 0),
            reach * (0.62 + random() * 0.2),
            width * 0.65,
            depth - 1,
          );
        }
      }
    };
    growTwig(0.5, 0, (random() - 0.5) * 0.2, 0.4, 0.013, 4);
    for (let i = 0; i < leafCount; i++) {
      const twig = twigs[Math.min(twigs.length - 1, (random() ** 0.75 * twigs.length) | 0)];
      const t = random();
      const x = twig[0] + (twig[2] - twig[0]) * t;
      const y = twig[1] + (twig[3] - twig[1]) * t;
      if (vectorLength(x - 0.5, y - 0.5) > 0.49) {
        continue;
      }
      const light = 0.43 + 0.57 * (i / leafCount) ** 1.3 * (0.6 + random() * 0.45);
      drawLeaf(
        shape,
        x,
        y,
        twig[4] + (random() - 0.5) * 2.6 + droop * (random() < 0.6 ? 2.2 : 0),
        leafSize * (0.7 + random() * 0.55),
        light,
      );
    }
  };
  drawInCell(0, () => drawLeafyBranch('heart', 430, 0.066));
  drawInCell(1, () => drawLeafyBranch('heart', 300, 0.072));
  drawInCell(2, () => drawLeafyBranch('maple', 290, 0.094));
  drawInCell(3, () => drawLeafyBranch('maple', 210, 0.1));
  drawInCell(4, () => drawLeafyBranch('birch', 430, 0.052, 0.3));
  drawInCell(5, () => drawLeafyBranch('birch', 320, 0.055, 0.3));
  drawInCell(6, () => drawLeafyBranch('delta', 400, 0.064));
  drawInCell(7, () => drawLeafyBranch('heart', 210, 0.115));
  drawInCell(8, () => {
    const drawNeedleTwig = (x: number, y: number, angle: number, reach: number, width: number) => {
      const endX = x - Math.sin(angle) * reach;
      const endY = y + Math.cos(angle) * reach;
      const needleCount = (reach / 0.0085) | 0;
      for (let layer = 0; layer < 2; layer++) {
        for (let i = 0; i < needleCount; i++) {
          const t = i / needleCount;
          const side = i % 2 ? 1 : -1;
          const needleAngle = angle + side * (0.55 + random() * 0.45);
          const needleLength = 0.034 * (1 - t * 0.35) * (0.8 + random() * 0.4);
          const needleX = x + (endX - x) * t;
          const needleY = y + (endY - y) * t;
          ctx.strokeStyle = encodeColor(
            -Math.sin(needleAngle) * 0.5 + (random() - 0.5) * 0.4,
            Math.cos(needleAngle) * 0.5,
            0.42 + 0.45 * random() * (layer ? 1 : 0.5) + 0.1 * t,
          );
          ctx.lineWidth = 0.0062;
          ctx.beginPath();
          ctx.moveTo(needleX, needleY);
          ctx.lineTo(needleX - Math.sin(needleAngle) * needleLength, needleY + Math.cos(needleAngle) * needleLength);
          ctx.stroke();
        }
      }
      drawTwig(x, y, endX, endY, width, 0.18);
    };
    for (let i = 0; i < 15; i++) {
      const y = 0.03 + i * 0.056;
      const reach = 0.46 * Math.sin(Math.min(1, (1.02 - y) * 1.35) * 1.5) * (0.8 + random() * 0.25);
      for (const side of [1, -1]) {
        const angle = side * (0.95 - 0.3 * y + random() * 0.15);
        drawNeedleTwig(0.5, y, angle, reach, 0.006);
        if (reach > 0.2) {
          for (const fork of [1, -1]) {
            drawNeedleTwig(0.5 - Math.sin(angle) * reach * 0.5, y + Math.cos(angle) * reach * 0.5, angle + fork * 0.6, reach * 0.42, 0.004);
          }
        }
      }
    }
    drawNeedleTwig(0.5, 0, 0, 0.96, 0.014);
  });
  drawInCell(9, () => {
    drawLeafyBranch('heart', 95, 0.16);
    for (let cluster = 0; cluster < 9; cluster++) {
      const x = 0.2 + random() * 0.6;
      const y = 0.35 + random() * 0.42;
      const tilt = (random() - 0.5) * 0.9;
      for (let i = 0; i < 150; i++) {
        const t = random();
        const halfWidth = 0.055 * (1 - t * 0.8);
        const across = (random() - 0.5) * 2 * halfWidth;
        const along = t * 0.2;
        ctx.fillStyle = encodeColor((random() - 0.5) * 1.2, (random() - 0.5) * 1.2, 0.74 + 0.26 * random());
        ctx.beginPath();
        ctx.arc(x + across * Math.cos(tilt) - along * Math.sin(tilt), y + across * Math.sin(tilt) + along * Math.cos(tilt), 0.0075, 0, 7);
        ctx.fill();
      }
    }
  });
  const drawBareTree = (bend: number, depth: number, width: number) => {
    const growLimb = (x: number, y: number, angle: number, reach: number, width: number, depth: number) => {
      let tipX = x;
      let tipY = y;
      for (let i = 0; i < 4; i++) {
        const nextX = tipX - (Math.sin(angle) * reach) / 4;
        const nextY = tipY + (Math.cos(angle) * reach) / 4;
        if (nextX < 0.03 || nextX > 0.97 || nextY > 0.97 || nextY < 0.01) {
          return;
        }
        drawTwig(tipX, tipY, nextX, nextY, width, 0.22);
        tipX = nextX;
        tipY = nextY;
        angle += (random() - 0.5) * 0.28;
        if (bend) {
          angle += (angle > 0 ? 1 : -1) * bend * 0.22;
        }
        if (depth && i > 0 && random() < 0.93) {
          growLimb(
            tipX,
            tipY,
            angle + (i % 2 ? 1 : -1) * (0.4 + random() * 0.5),
            reach * (0.55 + random() * 0.25),
            Math.max(width * 0.66, 0.0045),
            depth - 1,
          );
        }
      }
      if (depth) {
        growLimb(tipX, tipY, angle, reach * 0.7, Math.max(width * 0.7, 0.0045), depth - 1);
      }
    };
    growLimb(0.5, 0, (random() - 0.5) * 0.15, 0.44, width, depth);
  };
  drawInCell(10, () => {
    drawBareTree(0, 4, 0.017);
  });
  drawInCell(11, () => {
    drawBareTree(0.9, 4, 0.012);
    drawBareTree(0.7, 3, 0.01);
  });
  drawInCell(12, () => {
    for (let i = 0; i < 150; i++) {
      const angle = random() * 6.28;
      const radius = Math.sqrt(random()) * 0.43;
      drawLeaf(
        'ivy',
        0.5 + Math.cos(angle) * radius,
        0.5 + Math.sin(angle) * radius,
        3.1 + (random() - 0.5) * 1.5,
        0.12 * (0.7 + random() * 0.6),
        0.5 + 0.5 * (i / 150),
        0.35,
      );
    }
  });
  drawInCell(13, () => {
    for (let i = 0; i < 520; i++) {
      const angle = random() * 6.28;
      const radius = 0.47 * Math.sqrt(random());
      drawLeaf(
        i % 3 ? 'heart' : 'maple',
        0.5 + Math.cos(angle) * radius,
        0.5 + Math.sin(angle) * radius,
        random() * 6.28,
        0.026 + random() * 0.02,
        0.5 + random() * 0.5,
        0.5,
      );
    }
  });
  drawInCell(14, () => {
    for (let i = 0; i < 620; i++) {
      const x = random();
      const y = random();
      const angle = random() * 6.28;
      const size = 0.07 + random() * 0.05;
      const light = 0.42 + 0.58 * (i / 620) * (0.7 + random() * 0.3);
      const savedSeed = seed;
      for (const wrapX of [0, x < 0.15 ? 1 : -1]) {
        for (const wrapY of [0, y < 0.15 ? 1 : -1]) {
          if (!((wrapX < 0 && x < 0.85) || (wrapY < 0 && y < 0.85))) {
            seed = savedSeed;
            drawLeaf('heart', x + wrapX, y + wrapY, angle, size, light, 0.6);
          }
        }
      }
    }
  });
  drawInCell(15, () => {
    for (let i = 0; i < 26; i++) {
      const x = 0.1 + random() * 0.8;
      const height = 0.35 + random() * 0.45;
      const lean = (random() - 0.5) * 0.16;
      drawTwig(x, 0, x + lean, height, 0.008, 0.5);
      for (let i = 0; i < 3; i++) {
        drawLeaf('birch', x + lean * 0.3 * i, height * 0.25 * i, (random() - 0.5) * 2.4, 0.16, 0.55 + random() * 0.2);
      }
      for (let i = 0; i < 6; i++) {
        const angle = i * 1.047 + random() * 0.3;
        ctx.fillStyle = encodeColor(Math.cos(angle) * 0.5, Math.sin(angle) * 0.5, 0.86 + random() * 0.14);
        ctx.beginPath();
        ctx.ellipse(x + lean + Math.cos(angle) * 0.032, height + Math.sin(angle) * 0.032, 0.034, 0.022, angle, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = encodeColor(0, 0, 0.74);
      ctx.beginPath();
      ctx.arc(x + lean, height, 0.018, 0, 7);
      ctx.fill();
    }
  });
  const pixels = ctx.getImageData(0, 0, atlasSize, atlasSize).data;
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;
    pixels[i] *= alpha;
    pixels[i + 1] *= alpha;
    pixels[i + 2] *= alpha;
  }
  canvas.width = 1;
  return new Uint8Array(pixels.buffer);
}
