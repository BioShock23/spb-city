import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Clock } from './clock.ts';
import type { Peers } from './peers.ts';
import type { Change, City, Scene } from './protocol.ts';

interface CityParts {
  game: Game;
  clock: Pick<Clock, 'now'>;
  peers: Pick<Peers, 'own' | 'name'>;
  send: (change: Change) => void;
  tell: (text: string) => void;
}

const SETTLE = 300;
const LAST_MOMENT = 1;
const WEATHER = { clear: 'ясно', cloud: 'облачно', rain: 'дождь', storm: 'гроза', fog: 'туман', snow: 'снегопад', aurora: 'северное сияние' };

const sameScene = (a: Scene, b: Scene) => (['daytime', 'weather', 'flooded', 'raised'] as const).every((part) => a[part] === b[part]);
const same = (a: Change | null | undefined, b: Change | null | undefined) => !!a && !!b && a.salute === b.salute && sameScene(a.scene, b.scene);

/** Общая погода, время, вода, мост и салют. */
export const createCity = ({ game, clock, peers, send, tell }: CityParts) => {
  let shared: City | null = null;
  let settled: Change | null = null;
  let seen: Change | null = null;
  let asked: Change | null = null;
  let changed = 0;
  let saluteLeft = 0;

  const read = (): Change => ({
    scene: { daytime: game.daytime, weather: game.weather.now, flooded: game.flooded, raised: game.bridgeRaised },
    salute: game.saluteLeft > 0,
  });

  const settle = () => (settled = seen = read());

  const secondsLeft = (salute: number) => Math.max(0, (salute - clock.now()) / 1000);

  const apply = ({ scene, salute }: City, entering: boolean) => {
    if (game.flooded !== scene.flooded) {
      game.setFlood(scene.flooded);
      if (entering) game.setFloodInstantly(scene.flooded ? 1 : 0);
    }
    if (game.daytime !== scene.daytime) game.setTime(scene.daytime);
    if (game.weather.now !== scene.weather) game.setWeather(scene.weather);
    if (entering || game.bridgeRaised !== scene.raised) game.raiseBridge(scene.raised);
    const left = secondsLeft(salute);
    if (left > LAST_MOMENT !== game.saluteLeft > 0) game.playSalute(left > LAST_MOMENT ? left : 0);
    settle();
  };

  const describe = (before: Change, { scene, salute }: City) =>
    [
      before.scene.daytime !== scene.daytime && game.timeOfDayPresets[scene.daytime].title.toLowerCase(),
      before.scene.weather !== scene.weather && WEATHER[scene.weather],
      before.scene.flooded !== scene.flooded && (scene.flooded ? 'наводнение' : 'вода уходит'),
      before.scene.raised !== scene.raised && (scene.raised ? 'мост разведён' : 'мост сведён'),
      !before.salute && secondsLeft(salute) > LAST_MOMENT && 'салют',
    ].filter(Boolean).join(', ');

  const tellAbout = (city: City) => {
    if (city.by === peers.own) return;
    const refused = asked && !same(asked, { scene: city.scene, salute: secondsLeft(city.salute) > 0 });
    const news = describe(settled ?? read(), city);
    const name = peers.name(city.by);
    if (refused) tell(name ? `Погоду сейчас меняет ${name}, подожди немного` : 'Погоду только что сменили, подожди немного');
    else if (news && name) tell(`${name}: ${news}`);
  };

  const receive = (city: City, entering = false) => {
    if (!entering) tellAbout(city);
    shared = city;
    asked = null;
    apply(city, entering);
  };

  return {
    receive,
    /** Первый в пустом городе приносит свою погоду, остальные получают общую. */
    enter([city]: readonly City[]) {
      shared = settled = seen = asked = null;
      if (city) receive(city, true);
    },
    step(now: number) {
      const local = read();
      const endedByItself = settled?.salute && !local.salute && saluteLeft > 0 && saluteLeft < LAST_MOMENT;
      saluteLeft = game.saluteLeft;
      if (endedByItself) settled = { ...settled!, salute: false };
      if (!same(local, seen)) [seen, changed] = [local, now];
      if (now - changed < SETTLE) return;
      if (same(local, settled)) return;
      const startedNow = !settled?.salute;
      asked = settled && local;
      settled = local;
      send({ scene: local.scene, salute: local.salute && (startedNow || secondsLeft(shared?.salute ?? 0) > 0) });
    },
  };
};
