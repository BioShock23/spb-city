import { everyFrame } from '../shared/frame.js';
import { createCars } from './cars.js';
import { createCity } from './city.js';
import { createClock } from './clock.js';
import { createFight } from './fight.js';
import { createForce } from './force.js';
import { createFigures } from './figures.js';
import { createLabels } from './labels.js';
import { createLink } from './link.js';
import { drawPeers } from './map.js';
import { askNickname } from './nickname.js';
import { createOfficers } from './officers.js';
import { createPeers } from './peers.js';
import { createRams } from './rams.js';
import { createSelf } from './self.js';
import { createStatus } from './status.js';
import { STYLE } from './style.js';

const WHOLE = 100;
const PING_EVERY = 2000;
const QUICK_PINGS = 5;
const QUICK_PAUSE = 250;

/** Мультиплеер: рассказывает серверу о своём движении и рисует остальных. Без сервера игра идёт как одиночная. */
export const startNet = (game, { url, weapon, health, people, police, crash, onStruck, mode = 'city', onMessage = () => {} }) => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const bleed = ({ x, y, height, yaw }) =>
    people.pools.add({ x: x - Math.sin(yaw) * 1.1, y: height, z: -y + Math.cos(yaw) * 1.1, size: 1.1, delay: 0, grow: 5 });
  const nickname = askNickname();
  const [clock, peers, self, status] = [createClock(), createPeers(), createSelf(game, () => (weapon?.usable() && weapon.state.name) || 'empty'), createStatus({ battle: mode === 'battle' })];
  const [figures, cars, labels] = [createFigures(game, { onFall: bleed }), createCars(game), createLabels(game)];
  const state = { once: false, refused: null, pings: 0, pinged: 0, stars: 0 };
  let link = null;
  const send = { shoot: (shot) => link?.shoot(shot), harm: (left) => link?.harm(Math.ceil(left)), reply: (shot) => link?.reply(shot) };
  const city = createCity({ game, clock, peers, send: (change) => link.change(change), tell: status.tell });
  const felled = () => {
    fight.felled();
    police()?.accuse('police');
  };
  const officers = createOfficers(game, { onFall: bleed, onKill: felled });
  const force = createForce({ police, send: (list) => link.police(list) });
  const fight = createFight({ game, weapon, health, peers, figures, cars, officers, police, send, onStruck });

  const rams = createRams({
    game, crash, health,
    numberOf: (body) => police()?.chase.units.find((unit) => unit.body === body)?.number,
    bodyOf: (number) => police()?.chase.units.find((unit) => unit.number === number)?.body,
    nudge: ({ target, officer }, push) => (officer ? officers.nudge(target, officer, push) : peers.nudge(target, push)),
    send: (blow) => link.ram(blow),
  });

  const openCrate = ({ column, row, by, until }, fresh = true) =>
    weapon?.openCrate({ column, row }, until - clock.now(), fresh && by === peers.own);

  const receive = (message) => {
    onMessage(message);
    if (message.type === 'taken') openCrate(message);
    if (message.type === 'pong') clock.learn(message);
    else if (message.type === 'refused') state.refused = message.reason;
    else if (message.type === 'welcome') {
      clock.start(message.time);
      Object.assign(state, { once: true, refused: null, pings: 0, pinged: 0, stars: 0 });
      self.forget();
      fight.begin();
      if (health.state.value < WHOLE) send.harm(health.state.value);
    }
    if (message.type === 'police') officers.receive(message);
    else if (message.type === 'rammed') rams.receive(message);
    else if (message.type === 'left') officers.forget(message.id);
    fight.receive[message.type]?.(message);
    status.tell(peers.receive(message));
    if (message.type === 'welcome') {
      city.enter(message.city);
      message.crates.forEach((crate) => openCrate(crate, false));
    } else if (message.type === 'city') city.receive(message);
  };

  const drop = () => {
    peers.clear();
    officers.clear();
  };

  const checkClock = (now) => {
    if (now - state.pinged < (state.pings < QUICK_PINGS ? QUICK_PAUSE : PING_EVERY)) return;
    Object.assign(state, { pinged: now, pings: state.pings + 1 });
    link.ping();
  };

  const report = (now) => {
    const motion = self.report(now, clock.now());
    if (motion) link.move(motion);
  };

  const tellStars = () => {
    const stars = police()?.state.level ?? 0;
    if (stars === state.stars) return;
    state.stars = stars;
    link.wanted(stars);
  };

  const draw = (dt) => {
    const shown = peers.step(clock.now(), dt);
    figures.show(shown.filter(({ mode }) => mode !== 'car'), peers.online > 0);
    cars.show(shown.filter(({ mode }) => mode === 'car'));
    labels.show(shown);
    officers.step(clock.now(), dt);
  };

  let previous = performance.now();
  everyFrame((now) => {
    const dt = Math.min(0.1, Math.max(0, now - previous) / 1000);
    previous = now;
    if (!link) {
      if (game.mode === 'intro' || !document.body.classList.contains('play')) return;
      link = createLink({ url, name: nickname(), game: mode, onMessage: receive, onClose: drop });
    }
    if (link.ready) {
      checkClock(now);
      report(now);
      tellStars();
      rams.step();
      if (peers.online) force.step(now, clock.now());
      if (mode === 'city') city.step(now);
    }
    draw(dt);
    fight.step(dt);
    status.show({ ...state, kills: fight.kills, online: peers.online, ready: link.ready });
  });

  return {
    peers,
    clock,
    figures,
    /** Связь с сервером или null, пока игрок не вошёл в город. */
    get link() {
      return link;
    },
    targets: () => [...figures.targets(), ...officers.targets()],
    rams,
    shot: fight.shot,
    /** Просит сервер отдать ящик. Без связи отвечает false. */
    takeCrate(cell) {
      if (!link?.ready) return false;
      link.take(cell);
      return true;
    },
    felled: fight.felled,
    replied: (shot) => peers.online && fight.replied(shot),
    officers: officers.all,
    lights: officers.lights,
    hurt: send.harm,
    drawMap: (canvas, scale, edge) => drawPeers(canvas, game.pl, peers.marks(), scale, edge),
  };
};
