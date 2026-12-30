import { BufferAttribute, BufferGeometry } from 'three';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { Vec2 } from '../../../shared/math/vec3.ts';

/** сторона карты берегов в метрах */
export const SHORE_SPAN = 1024;

const SHORE_WIDTH = 16;

/** дальше этого от центра карты берег на неё не попадает */
export const SHORE_REACH = SHORE_SPAN / 2 + SHORE_WIDTH;

/** полосы вдоль берегов, из которых рисуется карта с центром в заданной точке */
export type ShoreQuads = ReturnType<typeof createShoreQuads>;

export function createShoreQuads(centerX: number, centerY: number) {
  const positions: number[] = [];
  const segmentAttr: number[] = [];
  const kindAttr: number[] = [];
  const indices: number[] = [];
  const addQuad = (kind: number[], corners: number[][], segment: number[]) => {
    const baseVertex = positions.length / 3;
    for (const [x, y] of corners) {
      positions.push(x, y, 0);
      segmentAttr.push(...segment);
      kindAttr.push(kind[0], kind[1], 0, 0);
    }
    indices.push(baseVertex, baseVertex + 1, baseVertex + 2, baseVertex, baseVertex + 2, baseVertex + 3);
  };
  const addShoreSegment = (ax: number, ay: number, bx: number, by: number, kind: number) => {
    if (
      Math.min(ax, bx) > centerX + SHORE_REACH ||
      Math.max(ax, bx) < centerX - SHORE_REACH ||
      Math.min(ay, by) > centerY + SHORE_REACH ||
      Math.max(ay, by) < centerY - SHORE_REACH
    ) {
      return;
    }
    let dx = bx - ax;
    let dy = by - ay;
    const segmentLength = vectorLength(dx, dy);
    if (!(segmentLength < 0.05)) {
      dx *= SHORE_WIDTH / segmentLength;
      dy *= SHORE_WIDTH / segmentLength;
      addQuad(
        [kind, 0],
        [
          [ax - dx - dy, ay - dy + dx],
          [bx + dx - dy, by + dy + dx],
          [bx + dx + dy, by + dy - dx],
          [ax - dx + dy, ay - dy - dx],
        ],
        [ax, ay, bx, by],
      );
    }
  };
  const addBoxOutline = ([x, y, cosA, sinA, halfLength, halfWidth]: number[]) => {
    const corners = [
      [halfLength, halfWidth],
      [halfLength, -halfWidth],
      [-halfLength, -halfWidth],
      [-halfLength, halfWidth],
    ].map(([sx, sy]) => [x + cosA * sx - sinA * sy, y + sinA * sx + cosA * sy]);
    for (let i = 0; i < 4; i++) {
      addShoreSegment(...(corners[i] as Vec2), ...(corners[(i + 1) % 4] as Vec2), 0);
    }
  };
  const buildGeometry = () => {
    const geometry = new BufferGeometry()
      .setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
      .setAttribute('aA', new BufferAttribute(new Float32Array(segmentAttr), 4))
      .setAttribute('aB', new BufferAttribute(new Float32Array(kindAttr), 4));
    geometry.setIndex(new BufferAttribute(new Uint32Array(indices), 1));
    return geometry;
  };
  return { indices, addQuad, addShoreSegment, addBoxOutline, buildGeometry };
}
