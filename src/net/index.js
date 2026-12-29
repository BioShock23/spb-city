import { everyFrame } from '../shared/frame.js';
import { SCREENS } from '../ui/screens.js';
import { createCars } from './cars.js';
import { createClock } from './clock.js';
import { createFigures } from './figures.js';
import { createLabels } from './labels.js';
import { createLink } from './link.js';
import { drawPeers } from './map.js';
import { askNickname } from './nickname.js';
import { createPeers } from './peers.js';
import { createSelf } from './self.js';
import { createStatus } from './status.js';
import { STYLE } from './style.js';

const PING_EVERY = 2000;
const QUICK_PINGS = 5;
const QUICK_PAUSE = 250;

/** Мультиплеер: рассказывает серверу о своём движении и рисует остальных. Без сервера игра идёт как одиночная. */
export const startNet = (game, url) => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const nickname = askNickname();
  const [clock, peers, self, status] = [createClock(), createPeers(), createSelf(game), createStatus()];
  const [figures, cars, labels] = [createFigures(game), createCars(game), createLabels(game)];
  const state = { once: false, refused: null, pings: 0, pinged: 0 };
  let link = null;

  const receive = (message) => {
    if (message.type === 'pong') clock.learn(message);
    else if (message.type === 'refused') state.refused = message.reason;
    else if (message.type === 'welcome') {
      clock.start(message.time);
      Object.assign(state, { once: true, refused: null, pings: 0, pinged: 0 });
      self.forget();
    }
    status.tell(peers.receive(message));
  };

  const checkClock = (now) => {
    if (now - state.pinged < (state.pings < QUICK_PINGS ? QUICK_PAUSE : PING_EVERY)) return;
    Object.assign(state, { pinged: now, pings: state.pings + 1 });
    link.ping();
  };

  const send = (now) => {
    if (document.body.matches(SCREENS)) return;
    const motion = self.report(now, clock.now());
    if (motion) link.move(motion);
  };

  const draw = (dt) => {
    const shown = peers.step(clock.now(), dt);
    figures.show(shown.filter(({ mode }) => mode !== 'car'));
    cars.show(shown.filter(({ mode }) => mode === 'car'));
    labels.show(shown);
  };

  let previous = performance.now();
  everyFrame((now) => {
    const dt = Math.min(0.1, Math.max(0, now - previous) / 1000);
    previous = now;
    if (!link) {
      if (game.mode === 'intro' || !document.body.classList.contains('play')) return;
      link = createLink({ url, name: nickname(), onMessage: receive, onClose: peers.clear });
    }
    if (link.ready) {
      checkClock(now);
      send(now);
    }
    draw(dt);
    status.show({ ...state, online: peers.online, ready: link.ready });
  });

  return {
    peers,
    clock,
    drawMap: (canvas, scale, edge) => drawPeers(canvas, game.pl, peers.marks(), scale, edge),
  };
};
