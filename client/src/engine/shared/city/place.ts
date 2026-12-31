export type PlaceName = 'spb' | 'izhevsk';

export interface Place {
  title: string;
  /** точка отсчёта: где на Земле лежит origin */
  lon: number;
  lat: number;
  /** куда эта точка попадает в мире игры, в метрах */
  origin: readonly [x: number, y: number];
}

/** Города лежат в одном мире далеко друг от друга, поэтому памятники одного не попадают в другой, а игроки разных городов не видят друг друга. */
const PLACES: Record<PlaceName, Place> = {
  spb: { title: 'Петербург', lon: 30.3158, lat: 59.93905, origin: [0, 0] },
  izhevsk: { title: 'Ижевск', lon: 53.206, lat: 56.852, origin: [46000, 0] },
};

declare global {
  /** Какой город открыт. У воркера адреса страницы нет, ему это говорит страница. */
  var __SPB_PLACE__: PlaceName | undefined;
}

const isPlace = (name: string | null): name is PlaceName => Object.hasOwn(PLACES, name ?? '');

/** Город выбирает только ссылка ?city=…, кнопки для этого нет. Бой и замер идут только в Петербурге. */
export const choosePlace = ({ search }: Pick<Location, 'search'>): PlaceName => {
  const address = new URLSearchParams(search);
  const asked = address.has('battle') || address.has('bench') || address.has('race') ? null : address.get('city');
  return isPlace(asked) ? asked : 'spb';
};

export const placeName = globalThis.__SPB_PLACE__ ?? (globalThis.location?.search ? choosePlace(location) : 'spb');
export const place = PLACES[placeName];
export const isPetersburg = placeName === 'spb';
