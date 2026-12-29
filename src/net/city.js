const PERSONAL = '.tour,.pho,.cine';
const SETTLE = 300;
const LAST_MOMENT = 1;
const WEATHER = { clear: 'ясно', cloud: 'облачно', rain: 'дождь', storm: 'гроза', fog: 'туман', snow: 'снегопад', aurora: 'северное сияние' };

const sameScene = (a, b) => ['daytime', 'weather', 'flooded', 'raised'].every((part) => a[part] === b[part]);
const same = (a, b) => !!a && !!b && a.salute === b.salute && sameScene(a.scene, b.scene);

/** Общая погода, время, вода, мост и салют. Экскурсия, снимок и кино меняют их только у себя. */
export const createCity = ({ game, clock, peers, send, tell, personal = () => document.body.matches(PERSONAL) }) => {
  let shared = null;
  let settled = null;
  let seen = null;
  let asked = null;
  let changed = 0;
  let away = false;
  let saluteLeft = 0;

  const read = () => ({
    scene: { daytime: game.daytime, weather: game.WX.now, flooded: game.flooded, raised: game.bridgeRaised },
    salute: game.saluteLeft > 0,
  });

  const settle = () => (settled = seen = read());

  const secondsLeft = (salute) => Math.max(0, (salute - clock.now()) / 1000);

  const apply = ({ scene, salute }, entering) => {
    if (game.flooded !== scene.flooded) {
      game.setFlood(scene.flooded);
      if (entering) game.wl_(scene.flooded ? 1 : 0);
    }
    if (game.daytime !== scene.daytime) game.setTime(scene.daytime);
    if (game.WX.now !== scene.weather) game.setWeather(scene.weather);
    if (entering || game.bridgeRaised !== scene.raised) game.raiseBridge(scene.raised);
    const left = secondsLeft(salute);
    if (left > LAST_MOMENT !== game.saluteLeft > 0) game.playSalute(left > LAST_MOMENT ? left : 0);
    settle();
  };

  const describe = (before, { scene, salute }) =>
    [
      before.scene.daytime !== scene.daytime && game.PR[scene.daytime].n.toLowerCase(),
      before.scene.weather !== scene.weather && WEATHER[scene.weather],
      before.scene.flooded !== scene.flooded && (scene.flooded ? 'наводнение' : 'вода уходит'),
      before.scene.raised !== scene.raised && (scene.raised ? 'мост разведён' : 'мост сведён'),
      !before.salute && secondsLeft(salute) > LAST_MOMENT && 'салют',
    ].filter(Boolean).join(', ');

  const tellAbout = (city) => {
    if (city.by === peers.own) return;
    const refused = asked && !same(asked, { scene: city.scene, salute: secondsLeft(city.salute) > 0 });
    const news = describe(settled ?? read(), city);
    const name = peers.name(city.by);
    if (refused) tell(name ? `Погоду сейчас меняет ${name}, подожди немного` : 'Погоду только что сменили, подожди немного');
    else if (news && name) tell(`${name}: ${news}`);
  };

  const receive = (city, entering = false) => {
    if (!entering) tellAbout(city);
    shared = city;
    asked = null;
    if (personal()) away = true;
    else apply(city, entering);
  };

  return {
    receive,
    /** Первый в пустом городе приносит свою погоду, остальные получают общую. */
    enter([city]) {
      shared = settled = seen = asked = null;
      if (city) receive(city, true);
    },
    step(now) {
      if (personal()) {
        away = true;
        changed = now;
        return;
      }
      const local = read();
      const endedByItself = settled?.salute && !local.salute && saluteLeft > 0 && saluteLeft < LAST_MOMENT;
      saluteLeft = game.saluteLeft;
      if (endedByItself) settled = { ...settled, salute: false };
      if (!same(local, seen)) [seen, changed] = [local, now];
      if (now - changed < SETTLE) return;
      if (away) {
        away = false;
        if (shared) apply(shared, true);
        return;
      }
      if (same(local, settled)) return;
      const startedNow = !settled?.salute;
      asked = settled && local;
      settled = local;
      send({ scene: local.scene, salute: local.salute && (startedNow || secondsLeft(shared?.salute ?? 0) > 0) });
    },
  };
};
