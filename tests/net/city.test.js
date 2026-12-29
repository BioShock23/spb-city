import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createCity } from '../../src/net/city.js';

const OWN = 1;
const ANYA = 2;
const SCENE = { daytime: 'day', weather: 'clear', flooded: false, raised: false };
const cityOf = (by, scene = {}, salute = 0) => ({ by, scene: { ...SCENE, ...scene }, salute });

const createStand = () => {
  const stand = { sent: [], news: [], water: [], personal: false, now: 0, time: 100_000 };
  const game = {
    daytime: 'day', WX: { now: 'clear' }, flooded: false, bridgeRaised: false, saluteLeft: 0,
    PR: { day: { n: 'День' }, night: { n: 'Ночь' } },
    setTime: (key) => (game.daytime = key),
    setWeather: (kind) => (game.WX.now = kind),
    setFlood(on) {
      game.flooded = on;
      game.WX.now = on ? 'rain' : 'clear';
    },
    wl_: (level) => stand.water.push(level),
    raiseBridge: (raised) => (game.bridgeRaised = raised),
    playSalute: (seconds) => (game.saluteLeft = seconds),
  };
  const city = createCity({
    game,
    clock: { now: () => stand.time },
    peers: { own: OWN, name: (id) => (id === ANYA ? 'Аня' : 'Я') },
    send: (change) => stand.sent.push(change),
    tell: (text) => stand.news.push(text),
    personal: () => stand.personal,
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
  assert.deepEqual([game.WX.now, game.flooded, game.bridgeRaised, game.saluteLeft, water], ['storm', true, true, 30, [1]]);
  assert.deepEqual([sent, news], [[], []]);
});

test('Enter_EmptyCity_BringsOwnWeather', () => {
  const stand = createStand();
  stand.game.WX.now = 'fog';
  stand.city.enter([]);
  stand.wait();
  assert.deepEqual(stand.sent, [{ scene: { ...SCENE, weather: 'fog' }, salute: false }]);
});

test('Step_PlayerFlipsThroughTimes_SendsOnlyTheLast', () => {
  const { game, sent, wait } = entered();
  for (const daytime of ['dusk', 'white', 'night']) {
    game.daytime = daytime;
    wait(100);
  }
  assert.deepEqual(sent, []);
  wait();
  assert.deepEqual(sent.map(({ scene }) => scene.daytime), ['night']);
});

test('Receive_SomeoneChangesWeather_AppliesTellsAndDoesNotEcho', () => {
  const { game, city, sent, news, wait } = entered();
  city.receive(cityOf(ANYA, { daytime: 'night', weather: 'storm' }));
  wait();
  assert.deepEqual([game.daytime, game.WX.now, sent, news], ['night', 'storm', [], ['Аня: ночь, гроза']]);
});

test('Receive_ChangeRefused_ReturnsSharedWeatherAndExplains', () => {
  const { game, city, sent, news, wait } = entered(cityOf(ANYA, { weather: 'fog' }));
  game.WX.now = 'rain';
  wait();
  city.receive(cityOf(ANYA, { weather: 'fog' }));
  wait();
  assert.deepEqual([game.WX.now, sent.length, news], ['fog', 1, ['Погоду сейчас меняет Аня, подожди немного']]);
});

test('Receive_OwnChangeAccepted_SaysNothing', () => {
  const { game, city, news, wait } = entered();
  game.WX.now = 'rain';
  wait();
  city.receive(cityOf(OWN, { weather: 'rain' }));
  assert.deepEqual([game.WX.now, news], ['rain', []]);
});

test('Step_PersonalScreen_KeepsItsWeatherToItselfAndReturnsToShared', () => {
  const stand = entered();
  const { game, city, sent, wait } = stand;
  stand.personal = true;
  game.WX.now = 'snow';
  wait();
  city.receive(cityOf(ANYA, { weather: 'fog' }));
  assert.equal(game.WX.now, 'snow');
  stand.personal = false;
  wait();
  assert.deepEqual([game.WX.now, sent], ['fog', []]);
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
  stand.game.WX.now = 'fog';
  stand.wait();
  assert.deepEqual([stand.game.saluteLeft, stand.sent[0].salute], [30, false]);
});

test('Step_CinemaLoweredTheBridge_ReturnsItAsShared', () => {
  const stand = entered(cityOf(ANYA, { raised: true }));
  const calls = [];
  stand.game.raiseBridge = (raised) => calls.push(raised);
  stand.personal = true;
  stand.wait();
  stand.personal = false;
  stand.wait();
  assert.deepEqual([calls, stand.sent], [[true], []]);
});
