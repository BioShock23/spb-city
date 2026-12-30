import { startBots } from '../battle/bots/index.ts';
import { createRound } from '../battle/round.ts';
import { createClock } from '../net/clock.ts';
import { createLink } from '../net/link.ts';
import type { ServerMessage } from '../net/protocol.ts';
import type { Town } from './town.ts';

interface SeatParts {
  url: string;
  town: Town;
  connect?: typeof createLink;
  local?: () => number;
}

/** Чаще, чем браузер: сервер рядом, и чужие движения выходят ровнее. */
const TELL_EVERY = 50;
/** Сервер отдаёт ботов людям, если погонщик молчит три секунды. */
const ALIVE_EVERY = 500;
const PING_EVERY = 2000;
const QUICK_PING = 100;
const QUICK_PINGS = 5;
const LONGEST_STEP = 0.1;

/** Место погонщика: ждёт бой, ведёт всех его ботов, а потом ждёт следующий. Боты те же, что в браузере. */
export const createSeat = ({ url, town: { game, world }, connect = createLink, local = () => performance.now() }: SeatParts) => {
  const clock = createClock(local);
  const round = createRound();
  let [previous, spoke, pinged, pings] = [0, 0, 0, 0];

  const receive = (message: ServerMessage) => {
    if (message.type === 'pong') return clock.learn(message);
    if (message.type === 'refused') throw new Error(`Сервер не пустил погонщика: ${message.reason}`);
    if (message.type === 'welcome') {
      clock.start(message.time);
      [previous, spoke, pinged, pings] = [local(), 0, 0, 0];
    }
    round.receive(message);
    bots.receive(message);
  };

  const net: { link: ReturnType<typeof createLink> | null } = { link: null };
  const bots = startBots(game, { round, net, now: clock.now, weapon: { world }, tellEvery: TELL_EVERY });
  net.link = connect({ url, name: '', game: 'battle', onMessage: receive, onClose: () => {} });

  return {
    bots: bots.bots,
    round,
    step() {
      const link = net.link!;
      if (!link.ready) return;
      const now = local();
      const dt = Math.min(LONGEST_STEP, (now - previous) / 1000);
      previous = now;
      if (now - pinged >= (pings < QUICK_PINGS ? QUICK_PING : PING_EVERY)) {
        [pinged, pings] = [now, pings + 1];
        link.ping();
      }
      if (now - spoke >= ALIVE_EVERY) {
        spoke = now;
        link.lead([]);
      }
      bots.step(now, dt);
    },
  };
};
