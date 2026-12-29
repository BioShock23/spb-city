import { createMapPlace, drawTriangle, fillMark } from '../shared/map-place.js';

const DOT = 9;
const GREEN = '#25a55f';
const LIMIT = 12;

/** Другие игроки на миникарте: ближайшие, далёкие прижаты к краю. */
export const drawPeers = (canvas, player, marks, scale, edge) => {
  const place = createMapPlace(player, scale, edge);
  const far = ({ x, y }) => Math.hypot(x - player.x, y - player.y);
  const nearest = [...marks].sort((a, b) => far(a) - far(b)).slice(0, LIMIT);
  for (const mark of nearest.reverse()) {
    canvas.beginPath();
    if (mark.mode === 'car' && mark.yaw !== undefined) drawTriangle(canvas, place(mark), mark.yaw - player.yaw);
    else canvas.arc(...place(mark), DOT, 0, 7);
    fillMark(canvas, GREEN);
  }
};
