import { createMapPlace, drawTriangle, fillMark } from '../shared/map-place.ts';
import type { Viewer } from '../shared/map-place.ts';

const DOT = 9;
const BLUE = '#2f6bff';

interface Mark {
  x: number;
  y: number;
}

interface PoliceMarks {
  cops: Mark[];
  cars: (Mark & { yaw: number })[];
}

/** Полиция на карте вокруг игрока: пешие точками, машины треугольниками по ходу. Далёкие прижаты к краю карты. */
export const drawPolice = (canvas: CanvasRenderingContext2D, player: Viewer, { cops, cars }: PoliceMarks, scale: number, edge: number) => {
  const place = createMapPlace(player, scale, edge);

  const mark = (who: Mark, addShape: (point: number[]) => void) => {
    canvas.beginPath();
    addShape(place(who));
    fillMark(canvas, BLUE);
  };

  for (const cop of cops) mark(cop, ([x, y]) => canvas.arc(x, y, DOT, 0, 7));
  for (const car of cars) mark(car, (point: number[]) => drawTriangle(canvas, point, car.yaw - player.yaw));
};
