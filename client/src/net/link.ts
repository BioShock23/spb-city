// @ts-nocheck
import { decode, encode, VERSION } from './protocol.ts';

const FIRST_PAUSE = 1000;
const LONGEST_PAUSE = 15000;
const CLOGGED = 4096;
const LONGEST_SILENCE = 8000;

/** Соединение с сервером: здоровается, переподключается после обрыва, не копит устаревшие положения. */
export const createLink = ({ url, name, game = 'city', open = (address) => new WebSocket(address), onMessage, onClose }) => {
  let socket = null;
  let pause = FIRST_PAUSE;
  let ready = false;
  let heard = 0;

  const receive = ({ data }) => {
    heard = performance.now();
    const message = decode(data);
    if (message.type === 'refused') pause = message.reason === 'version' ? Infinity : LONGEST_PAUSE;
    if (message.type === 'welcome') [ready, pause] = [true, FIRST_PAUSE];
    onMessage(message);
  };

  const connect = () => {
    const current = open(url);
    socket = current;
    socket.binaryType = 'arraybuffer';
    socket.onopen = () => socket.send(encode.hello({ version: VERSION, name, game }));
    socket.onmessage = receive;
    socket.onclose = () => {
      if (socket !== current) return;
      socket = null;
      ready = false;
      onClose();
      if (pause === Infinity) return;
      setTimeout(connect, pause);
      pause = Math.min(Math.max(pause * 2, FIRST_PAUSE), LONGEST_PAUSE);
    };
  };
  connect();

  return {
    get ready() {
      return ready;
    },
    move: (motion) => ready && socket.bufferedAmount < CLOGGED && socket.send(encode.move(motion)),
    shoot: (shot) => ready && socket.send(encode.shoot(shot)),
    change: (city) => ready && socket.send(encode.change(city)),
    police: (officers) => ready && socket.bufferedAmount < CLOGGED && socket.send(encode.police({ officers })),
    reply: (shot) => ready && socket.send(encode.reply(shot)),
    ram: (blow) => ready && socket.send(encode.ram(blow)),
    wanted: (stars) => ready && socket.send(encode.wanted({ stars })),
    take: (cell) => ready && socket.send(encode.take(cell)),
    harm: (left) => ready && socket.send(encode.harm({ left })),
    vote: (go) => ready && socket.send(encode.ready({ ready: go })),
    board: (number) => ready && socket.send(encode.board({ number })),
    park: (place) => ready && socket.send(encode.park(place)),
    heal: (amount) => ready && socket.send(encode.heal({ amount })),
    lift: (number) => ready && socket.send(encode.lift({ number })),
    lead: (bots) => ready && socket.bufferedAmount < CLOGGED && socket.send(encode.lead({ bots })),
    botShoot: (id, shot) => ready && socket.send(encode.botshoot({ id, shot })),
    botTake: (id, cell) => ready && socket.send(encode.bottake({ id, cell })),
    /** Отключается и сразу здоровается заново: так игрок попадает в следующий бой. */
    again() {
      const current = socket;
      if (!current) return;
      pause = 0;
      current.onclose();
      current.close();
    },
    /** Заодно замечает, что сервер давно молчит, и подключается заново. */
    ping() {
      if (!ready) return;
      if (performance.now() - heard < LONGEST_SILENCE) {
        socket.send(encode.ping({ stamp: performance.now() }));
        return;
      }
      const silent = socket;
      silent.onclose();
      silent.close();
    },
  };
};
