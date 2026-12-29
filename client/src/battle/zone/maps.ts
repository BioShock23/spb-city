// @ts-nocheck
import { nearestInside } from './circle.ts';

const EDGE = '#4db8ff';
const NEXT = '#fff';
const OUTSIDE = 'rgba(38,120,220,.27)';
const WHOLE = Math.PI * 2;

const ring = (canvas, [x, y]: number[], radius: number, { color, width, dash = [] }) => {
  canvas.beginPath();
  canvas.arc(x, y, radius, 0, WHOLE);
  canvas.setLineDash(dash);
  Object.assign(canvas, { strokeStyle: color, lineWidth: width });
  canvas.stroke();
  canvas.setLineDash([]);
};

const line = (canvas, from: number[], to: number[], { color, width, dash = [] }) => {
  canvas.beginPath();
  canvas.moveTo(...from);
  canvas.lineTo(...to);
  canvas.setLineDash(dash);
  Object.assign(canvas, { strokeStyle: color, lineWidth: width });
  canvas.stroke();
  canvas.setLineDash([]);
};

const shadeOutside = (canvas, [x, y]: number[], radius: number, [left, top, width, height]) => {
  canvas.beginPath();
  canvas.rect(left, top, width, height);
  canvas.arc(x, y, radius, 0, WHOLE, true);
  canvas.fillStyle = OUTSIDE;
  canvas.fill('evenodd');
};

/** Переводит место в городе в точку миникарты без прижимания к краю: круг больше самой миникарты. */
export const createMiniPlace = (player, scale: number) => {
  const [s, c] = [Math.sin(player.yaw), Math.cos(player.yaw)];
  return ({ x, y }) => {
    const [dx, dy] = [(x - player.x) * scale, (player.y - y) * scale];
    return [dx * c + dy * s, dy * c - dx * s];
  };
};

export const drawMini = (canvas, { player, circle, next, outside }, scale: number, edge: number) => {
  const place = createMiniPlace(player, scale);
  const reach = edge * 1.6;
  canvas.save();
  shadeOutside(canvas, place(circle), circle.radius * scale, [-reach, -reach, reach * 2, reach * 2]);
  ring(canvas, place(circle), circle.radius * scale, { color: EDGE, width: 5 });
  if (next) ring(canvas, place(next), next.radius * scale, { color: NEXT, width: 2.5 });
  if (outside) line(canvas, [0, 0], place(nearestInside(player, next ?? circle)), { color: NEXT, width: 3, dash: [9, 7] });
  canvas.restore();
};

const drawPlaneMark = (canvas, [x, y], yaw, size: number) => {
  canvas.save();
  canvas.translate(x, y);
  canvas.rotate(yaw);
  canvas.scale(size, size);
  canvas.beginPath();
  for (const [left, top, width, height] of [[-1.2, -9, 2.4, 17], [-10, -4.5, 20, 3.6], [-4, 5.2, 8, 2.4]]) canvas.rect(left, top, width, height);
  Object.assign(canvas, { fillStyle: '#fff', strokeStyle: '#14171a', lineWidth: 2.4 / size, lineJoin: 'round' });
  canvas.stroke();
  canvas.fill();
  canvas.restore();
};

/** Начало и конец пути самолёта. */
export const flightEnds = ({ x, y, vx, vy, since, until }) => {
  const seconds = (until - since) / 1000;
  return [{ x, y }, { x: x + vx * seconds, y: y + vy * seconds }];
};

export const drawBig = ({ canvas, toMap, scale }, { player, circle, next, outside, flight, plane }) => {
  const { width, height } = canvas.canvas;
  const dot = Math.max(1, globalThis.devicePixelRatio ?? 1);
  const place = ({ x, y }) => toMap(x, y);
  canvas.save();
  canvas.setTransform(1, 0, 0, 1, 0, 0);
  shadeOutside(canvas, place(circle), circle.radius * scale, [0, 0, width, height]);
  ring(canvas, place(circle), circle.radius * scale, { color: EDGE, width: 3 * dot });
  if (next) ring(canvas, place(next), next.radius * scale, { color: NEXT, width: 2 * dot });
  if (outside) line(canvas, place(player), place(nearestInside(player, next ?? circle)), { color: NEXT, width: 2 * dot, dash: [7 * dot, 6 * dot] });
  if (plane) {
    const [start, end] = flightEnds(flight);
    line(canvas, place(start), place(plane), { color: 'rgba(255,255,255,.4)', width: 2 * dot });
    line(canvas, place(plane), place(end), { color: '#ffce54', width: 3 * dot, dash: [10 * dot, 7 * dot] });
    drawPlaneMark(canvas, place(plane), plane.yaw, 1.4 * dot);
  }
  canvas.restore();
};
