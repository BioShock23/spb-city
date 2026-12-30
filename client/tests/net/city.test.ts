import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createCity } from '../../src/net/city.ts';
import type { Game } from '../../src/engine/page/boot/startup/game-object.ts';
import type { Change, City, Scene } from '../../src/net/protocol.ts';

const OWN = 1;
const ANYA = 2;
const SCENE = { daytime: 'day', weather: 'clear', flooded: false, raised: false };
const cityOf = (by: number, scene = {}, salute = 0): City => ({ by, scene: { ...SCENE, ...scene } as Scene, salute });

const createStand = () => {
  const stand = { sent: [] as Change[], news: [] as string[], water: [] as number[], now: 0, time: 100_000 };
  const game = {
    daytime: 'day', weather: { now: 'clear' }, flooded: false, bridgeRaised: false, saluteLeft: 0,
    timeOfDayPresets: { day: { n: 'День' }, night: { title: 'Ночь' } },
    setTime: (key: string) => (game.daytime = key),
    setWeather: (kind: string) => (game.weather.now = kind),
    setFlood(on: boolean) {
      game.flooded = on;
      game.weather.now = on ? 'rain' : 'clear';
    },
    setFloodInstantly: (level: number) => stand.water.push(level),
    raiseBridge: (raised: boolean) => (game.bridgeRaised = raised),
    playSalute: (seconds: number) => (game.saluteLeft = seconds),
  };
  const city = createCity({
    game: game as unknown as Game,
    clock: { now: () => stand.time },
    peers: { own: OWN, name: (id: number) => (id === ANYA ? 'Аня' : 'Я') },
    send: (change) => stand.sent.push(change),
    tell: (text) => stand.news.push(text),
  });
  const wait = (time = 400) => {
    for (const end = stand.now + time; stand.now < end; stand.now += 50) city.step(stand.now);
  };
  return Object.assign(stand, { game, city, wait });
};

const entered = (city = cityOf(OWN)) => {
  const stand = createStand();
  stand.city.enter([city]);
  stand.wait();
  return stand;
};

test('Enter_CityHasWeather_TakesItSilentlyAndWaterIsAlreadyHigh', () => {
  const { game, sent, news, water } = entered(cityOf(ANYA, { weather: 'storm', flooded: true, raised: true }, 130_000));
  assert.deepEqual([game.weather.now, game.flooded, game.bridgeRaised, game.saluteLeft, water], ['storm', true, true, 30, [1]]);
  assert.deepEqual([sent, news], [[], []]);
});

test('Enter_EmptyCity_BringsOwnWeather', () => {
  const stand = createStand();
  stand.game.weather.now = 'snow';
  stand.city.enter([]);
  stand.wait();
  assert.deepEqual(stand.sent, [{ scene: { ...SCENE, weather: 'snow' }, salute: false }]);
});

test('Step_PlayerFlipsThroughTimes_SendsOnlyTheLast', () => {
  const { game, sent, wait } = entered();
  for (const daytime of ['dusk', 'white', 'night']) {
    game.daytime = daytime;
    wait(100);
  }
  assert.deepEqual(sent, []);
  wait();
  assert.deepEqual(sent.map(({ scene }) => (scene as Scene).daytime), ['night']);
});

test('Receive_SomeoneChangesWeather_AppliesTellsAndDoesNotEcho', () => {
  const { game, city, sent, news, wait } = entered();
  city.receive(cityOf(ANYA, { daytime: 'night', weather: 'storm' }));
  wait();
  assert.deepEqual([game.daytime, game.weather.now, sent, news], ['night', 'storm', [], ['Аня: ночь, гроза']]);
});

test('Receive_ChangeRefused_ReturnsSharedWeatherAndExplains', () => {
  const { game, city, sent, news, wait } = entered(cityOf(ANYA, { weather: 'snow' }));
  game.weather.now = 'rain';
  wait();
  city.receive(cityOf(ANYA, { weather: 'snow' }));
  wait();
  assert.deepEqual([game.weather.now, sent.length, news], ['snow', 1, ['Погоду сейчас меняет Аня, подожди немного']]);
});

test('Receive_OwnChangeAccepted_SaysNothing', () => {
  const { game, city, news, wait } = entered();
  game.weather.now = 'rain';
  wait();
  city.receive(cityOf(OWN, { weather: 'rain' }));
  assert.deepEqual([game.weather.now, news], ['rain', []]);
});

test('Step_SaluteEndsByItself_IsNotSentButStoppedByHandIs', () => {
  const { game, sent, wait } = entered(cityOf(ANYA, {}, 130_000));
  game.saluteLeft = 0.5;
  wait();
  game.saluteLeft = 0;
  wait();
  assert.deepEqual(sent, []);
  const other = entered(cityOf(ANYA, {}, 130_000));
  other.game.saluteLeft = 0;
  other.wait();
  assert.deepEqual(other.sent, [{ scene: SCENE, salute: false }]);
});

test('Step_WeatherChangesAfterSharedSaluteIsOver_DoesNotStartItAgain', () => {
  const stand = entered(cityOf(ANYA, {}, 130_000));
  stand.time = 140_000;
  stand.game.weather.now = 'snow';
  stand.wait();
  assert.deepEqual([stand.game.saluteLeft, stand.sent[0].salute], [30, false]);
});
