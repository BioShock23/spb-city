import type { Flag } from '../math/scalar.ts';

/** чем рисуют предмет: кладёт бруски, тела вращения и оболочки в одну сетку; цвет: три доли и блеск */
export interface PropShape {
  /** возвращает номер вершины */
  addVertex(position: number[], normal: number[], color: number[]): number;
  indices: number[];
  /** брусок, y снизу; верх можно сузить */
  box(
    centerX: number,
    baseY: number,
    centerZ: number,
    width: number,
    height: number,
    depth: number,
    color: number[],
    topDepthScale?: number,
    topWidthScale?: number,
  ): void;
  /** тело вращения по профилю из пар: радиус и высота */
  cylinder(
    centerX: number,
    baseY: number,
    centerZ: number,
    profile: number[][],
    color: number[],
    segmentCount?: number,
    scaleX?: number,
    scaleZ?: number,
  ): void;
  /** оболочка по кольцам точек, колец одинаковой длины */
  loft(rings: number[][][], color: number[], withCaps?: Flag): void;
}

/** рисует предмет в переданную сетку */
export type DrawProp = (shape: PropShape) => void;
