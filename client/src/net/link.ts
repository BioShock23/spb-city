import { decode, encode, VERSION } from './protocol.ts';
import type { BotStep, Change, Game, Lift, Motion, Officer, Pack, Park, Ram, Reply, ServerMessage, Shot, Take, Weapon } from './protocol.ts';

interface LinkOptions {
  url: string;
  name: string;
  game?: Game;
  open?: (address: string) => WebSocket;
  onMessage: (message: ServerMessage) => void;
  onClose: () => void;
}

export type Link = ReturnType<typeof createLink>;

const FIRST_PAUSE = 1000;
const LONGEST_PAUSE = 15000;
const CLOGGED = 4096;
const LONGEST_SILENCE = 8000;

/** Соединение с сервером: здоровается, переподключается после обрыва, не копит устаревшие положения. */
export const createLink = ({ url, name, game = 'city', open = (address: string) => new WebSocket(address), onMessage, onClose }: LinkOptions) => {
  let socket: WebSocket | null = null;
  let pause = FIRST_PAUSE;
  let ready = false;
  let heard = 0;

  const receive = ({ data }: MessageEvent<ArrayBuffer>) => {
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
    socket.onopen = () => socket!.send(encode.hello({ version: VERSION, name, game }));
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
    move: (motion: Motion) => ready && socket!.bufferedAmount < CLOGGED && socket!.send(encode.move(motion)),
    shoot: (shot: Shot) => ready && socket!.send(encode.shoot(shot)),
    change: (city: Change) => ready && socket!.send(encode.change(city)),
    police: (officers: Officer[]) => ready && socket!.bufferedAmount < CLOGGED && socket!.send(encode.police({ officers })),
    reply: (shot: Reply) => ready && socket!.send(encode.reply(shot)),
    ram: (blow: Ram) => ready && socket!.send(encode.ram(blow)),
    wanted: (stars: number) => ready && socket!.send(encode.wanted({ stars })),
    take: (cell: Take) => ready && socket!.send(encode.take(cell)),
    harm: (left: number) => ready && socket!.send(encode.harm({ left })),
    vote: (go: boolean) => ready && socket!.send(encode.ready({ ready: go })),
    board: (number: number) => ready && socket!.send(encode.board({ number })),
    park: (place: Park) => ready && socket!.send(encode.park(place)),
    mount: (number: number) => ready && socket!.send(encode.mount({ number })),
    dismount: (place: Park) => ready && socket!.send(encode.dismount(place)),
    heal: (amount: number) => ready && socket!.send(encode.heal({ amount })),
    lift: (number: number, pack: Pack, left: Weapon) => ready && socket!.send(encode.lift({ number, pack, left })),
    pack: (pack: Pack) => ready && socket!.send(encode.pack(pack)),
    lead: (bots: BotStep[]) => ready && socket!.bufferedAmount < CLOGGED && socket!.send(encode.lead({ bots })),
    botShoot: (id: number, shot: Shot) => ready && socket!.send(encode.botshoot({ id, shot })),
    botLift: (id: number, lift: Lift) => ready && socket!.send(encode.botlift({ id, lift })),
    botPack: (id: number, pack: Pack) => ready && socket!.send(encode.botpack({ id, pack })),
    botBoard: (id: number, number: number) => ready && socket!.send(encode.botboard({ id, number })),
    botPark: (id: number, place: Park) => ready && socket!.send(encode.botpark({ id, place })),
    /** Отключается и сразу здоровается заново: так игрок попадает в следующий бой. */
    again() {
      const current = socket;
      if (!current) return;
      pause = 0;
      (current.onclose as () => void)();
      current.close();
    },
    /** Заодно замечает, что сервер давно молчит, и подключается заново. */
    ping() {
      if (!ready) return;
      if (performance.now() - heard < LONGEST_SILENCE) {
        socket!.send(encode.ping({ stamp: performance.now() }));
        return;
      }
      const silent = socket!;
      (silent.onclose as () => void)();
      silent.close();
    },
  };
};
