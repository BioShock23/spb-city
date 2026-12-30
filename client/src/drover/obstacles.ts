/** Преграды, которые в браузере строит воркер: в карте города их нет. */
export interface Obstacles {
  outlines: number[][];
  walls: number[][];
  tiles: ObstacleTile[];
}

export interface ObstacleTile {
  tile: number;
  origin: number[];
  /** по пять чисел: два конца и верх */
  fences: number[];
  /** по четыре числа: место от угла плитки, поворот и вид машины */
  cars: number[];
}
