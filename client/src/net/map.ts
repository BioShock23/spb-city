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

/** Другие игроки на миникарте: ближайшие, далёкие прижаты к краю. В бою за край попадают только выстрелы, они показаны стрелкой. */
export const drawPeers = (canvas: CanvasRenderingContext2D, player: Viewer, marks: Mark[], scale: number, edge: number, battle = false) => {
  const place = createMapPlace(player, scale, edge);
  const far = ({ x, y }: Mark) => Math.hypot(x - player.x, y - player.y);
  const isOnMap = (mark: Mark) => far(mark) * scale <= edge;
  const shown = battle ? marks.filter((mark) => mark.loud || isOnMap(mark)) : marks;
  const nearest = [...shown].sort((a, b) => far(a) - far(b)).slice(0, battle ? Infinity : LIMIT);
  for (const mark of nearest.reverse()) {
    canvas.beginPath();
    if (mark.loud && !isOnMap(mark)) drawTriangle(canvas, place(mark), Math.atan2(mark.x - player.x, mark.y - player.y) - player.yaw);
    else if (mark.mode === 'car' && mark.yaw !== undefined) drawTriangle(canvas, place(mark), mark.yaw - player.yaw);
    else canvas.arc(...(place(mark) as Vec2), DOT, 0, 7);
    fillMark(canvas, mark.loud ? RED : GREEN);
  }
};
