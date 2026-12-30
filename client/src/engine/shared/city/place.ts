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

/** Бой пока идёт только в Петербурге. */
const fromAddress = () => {
  if (!globalThis.location?.search) return null;
  const address = new URLSearchParams(location.search);
  return address.has('battle') ? null : address.get('city');
};

const isPlace = (name: string | null | undefined): name is PlaceName => Object.hasOwn(PLACES, name ?? '');

const asked = globalThis.__SPB_PLACE__ ?? fromAddress();

export const placeName: PlaceName = isPlace(asked) ? asked : 'spb';
export const place = PLACES[placeName];
export const isPetersburg = placeName === 'spb';
