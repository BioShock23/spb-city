import { createMapPlace, drawTriangle, fillMark } from '../shared/map-place.ts';
import type { Vec2 } from '../engine/shared/math/vec3.ts';
import type { Viewer } from '../shared/map-place.ts';

/** игрок на миникарте, loud: выдал себя выстрелом */
export interface Mark {
  id: number;
  x: number;
  y: number;
  mode?: string;
  yaw?: number;
  loud?: boolean;
}

const DOT = 9;
const GREEN = '#25a55f';
const RED = '#e0503a';
const LIMIT = 12;

/** Другие игроки на миникарте: ближайшие, далёкие прижаты к краю. */
export const drawPeers = (canvas: CanvasRenderingContext2D, player: Viewer, marks: Mark[], scale: number, edge: number, limit = LIMIT) => {
  const place = createMapPlace(player, scale, edge);
  const far = ({ x, y }: Mark) => Math.hypot(x - player.x, y - player.y);
  const nearest = [...marks].sort((a, b) => far(a) - far(b)).slice(0, limit);
  for (const mark of nearest.reverse()) {
    canvas.beginPath();
    if (mark.mode === 'car' && mark.yaw !== undefined) drawTriangle(canvas, place(mark), mark.yaw - player.yaw);
    else canvas.arc(...(place(mark) as Vec2), DOT, 0, 7);
    fillMark(canvas, mark.loud ? RED : GREEN);
  }
};
