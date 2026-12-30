/** цвета и ширина дорог на карте, дороги от дворов до проспектов */
export interface MapPalette {
  ground: string;
  buildings: string;
  /** обводка домов, с ней видны и дворы */
  outline?: string;
  water: string;
  roads: string[];
  roadWidths: number[];
}

export const CITY_PALETTE: MapPalette = {
  ground: '#23262a',
  buildings: '#34383d',
  water: '#41698a',
  roads: ['#5b5e62', '#8d8877', '#d8c9a0', '#d9a441'],
  roadWidths: [7, 11, 16, 22],
};

/** Дома светлее улиц, а яркие цвета остаются меткам. */
export const BATTLE_PALETTE: MapPalette = {
  ground: '#2a2e33',
  buildings: '#69717a',
  outline: '#1d2024',
  water: '#1f4a63',
  roads: ['#3b4147', '#434a51', '#4c535b', '#4c535b'],
  roadWidths: [5, 8, 12, 16],
};

/** Точек холста на пиксель экрана: в этих точках заданы размеры меток. */
const DOTS_PER_PIXEL = 2.24;

const [ON_FOOT, DRIVING, IN_THE_AIR] = [110, 170, 320];
const HIGH = 60;

/** Сколько метров от игрока до края миникарты в бою. */
export const battleReach = (mode: string | undefined, height: number) => (height > HIGH ? IN_THE_AIR : mode === 'car' ? DRIVING : ON_FOOT);

/** Сторона холста под размер миникарты на экране. */
export const minimapSize = (width: number) => Math.round(width * DOTS_PER_PIXEL);

/** Сторона подложки: круг миникарты и запас, чтобы не рисовать дома заново на каждом шагу. */
export const backSize = (size: number) => Math.round(size * 1.6);

/** Где на краю миникарты север, если игрок смотрит в сторону yaw. */
export const northPlace = (yaw: number, edge: number) => [-Math.sin(yaw) * edge, -Math.cos(yaw) * edge];
