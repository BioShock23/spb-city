import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from 'three';
import { releaseBuffer } from '../../../shared/geometry/mesh-unpack.ts';

export const makeBlankTexture = () => {
  const texture = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  texture.needsUpdate = true;
  return texture;
};

/** место на общей картинке: лево, верх, право, низ в долях */
export type UvRect = number[];

export type PaintContext = OffscreenCanvasRenderingContext2D;

/** рисует надпись или картинку на холсте размером width на height */
export type PaintTexture = (context: PaintContext, width: number, height: number) => void;

export type TextureAtlas = ReturnType<typeof createTextureAtlas>;

/** общая картинка сценки: надписи раскладываются по строкам, рисуются отложенно */
export function createTextureAtlas(sceneId: string, buildSteps: (() => void)[]) {
  let canvas: OffscreenCanvas | null = null;
  let context = null as unknown as PaintContext;
  let nextX = 0;
  let nextY = 0;
  let rowHeight = 0;
  return {
    isEmpty: () => !canvas,
    height: () => (canvas ? Math.min(1024, Math.ceil((nextY + rowHeight + 2) / 64) * 64) : 1),
    paintTexture(texWidth: number, texHeight: number, paint: PaintTexture): UvRect {
      if (!canvas) {
        canvas = new OffscreenCanvas(1024, 1024);
        context = canvas.getContext('2d', {
          willReadFrequently: true,
        })!;
      }
      if (nextX + texWidth > 1024) {
        nextX = 0;
        nextY += rowHeight + 4;
        rowHeight = 0;
      }
      if (nextY + texHeight > 1024) {
        throw 'сцена ' + sceneId + ': текстура полна';
      }
      const slotX = nextX;
      const slotY = nextY;
      buildSteps.push(() => {
        context.save();
        context.beginPath();
        context.rect(slotX, slotY, texWidth, texHeight);
        context.clip();
        context.translate(slotX, slotY);
        paint(context, texWidth, texHeight);
        context.restore();
      });
      const uvRect = [nextX / 1024, nextY / 1024, (nextX + texWidth) / 1024, (nextY + texHeight) / 1024];
      nextX += texWidth + 4;
      rowHeight = Math.max(rowHeight, texHeight);
      return uvRect;
    },
    makeTexture(height: number) {
      const texture = new DataTexture(new Uint8Array(context.getImageData(0, 0, 1024, height).data.buffer), 1024, height, RGBAFormat);
      texture.onUpdate = () => {
        releaseBuffer(texture.image.data?.buffer);
        texture.image.data = null;
      };
      texture.magFilter = LinearFilter;
      texture.minFilter = LinearMipmapLinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = 8;
      texture.needsUpdate = true;
      return texture;
    },
    release() {
      if (canvas) {
        canvas.width = canvas.height = 1;
      }
    },
  };
}
