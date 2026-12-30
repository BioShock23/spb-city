import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { chooseServer } from '../../src/net/address.ts';
import { createClock } from '../../src/net/clock.ts';
import { createLink } from '../../src/net/link.ts';
import type { TestContext } from 'node:test';

interface Socket {
  bufferedAmount: number;
  /** первые байты отправленного: номера сообщений */
  sent: number[];
  greeting?: string;
  code?: number | undefined;
  closed?: boolean;
  send: (bytes: Uint8Array) => void;
  close: () => void;
  onopen: () => void;
  onmessage: (event: { data: ArrayBuffer }) => void;
  onclose: () => void;
}

const examples = JSON.parse(readFileSync(new URL('../golden/net-protocol.json', import.meta.url), 'utf8'));
const buffer = (name: string) => Uint8Array.from(Buffer.from(examples[name], 'hex')).buffer;
const MOTION = { at: 0, mode: 'walk', stance: 'stand', weapon: 'empty', x: 0, y: 0, height: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, spin: 0 } as const;

const createStand = (context: TestContext) => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const [sockets, heard]: [Socket[], string[]] = [[], []];
  const open = () => {
    const socket: Socket = { bufferedAmount: 0, sent: [], send(bytes: Uint8Array) {
      if (bytes[0] === 1) socket.greeting = Buffer.from(bytes).toString('latin1');
      socket.sent.push(bytes[0]);
    }, close: (code?: number) => Object.assign(socket, { closed: true, code }) } as unknown as Socket;
    sockets.push(socket);
    return socket;
  };
  const link = createLink({ url: 'ws://x', name: 'Я', open: open as unknown as () => WebSocket, onMessage: ({ type }) => heard.push(type), onClose: () => heard.push('close') });
  const enter = () => {
    sockets.at(-1)!.onopen();
    sockets.at(-1)!.onmessage({ data: buffer('welcome') });
  };
  return { link, sockets, heard, enter, wait: (time: number) => context.mock.timers.tick(time) };
};

test('Move_BeforeWelcomeOrWhenClogged_IsNotSent', (context) => {
  const { link, sockets: [socket], enter } = createStand(context);
  link.move(MOTION);
  assert.deepEqual(socket.sent, []);
  enter();
  link.move(MOTION);
  socket.bufferedAmount = 10000;
  link.move(MOTION);
  assert.deepEqual(socket.sent, [1, 2]);
});

test('Close_ServerGone_ReconnectsWithGrowingPauses', (context) => {
  const { link, sockets, enter, wait } = createStand(context);
  enter();
  sockets[0].onclose();
  assert.equal(link.ready, false);
  wait(1000);
  assert.equal(sockets.length, 2);
  sockets[1].onclose();
  wait(1000);
  assert.equal(sockets.length, 2);
  wait(1000);
  assert.equal(sockets.length, 3);
  enter();
  sockets[2].onclose();
  wait(1000);
  assert.equal(sockets.length, 4);
});

test('Again_ServerGone_ConnectsAtOnceThenKeepsPauses', (context) => {
  // Arrange
  const { link, sockets, enter, wait } = createStand(context);
  enter();

  // Act
  link.again();
  wait(0);
  const atOnce = sockets.length;
  sockets.at(-1)!.onclose();
  wait(500);
  const tooSoon = sockets.length;
  wait(500);

  // Assert
  assert.deepEqual([atOnce, tooSoon, sockets.length], [2, 2, 3]);
});

test('Ping_ServerSilentTooLong_ConnectsAgainOnce', (context) => {
  let now = 0;
  context.mock.method(performance, 'now', () => now);
  const { link, sockets, heard, enter, wait } = createStand(context);
  enter();
  now = 4000;
  link.ping();
  assert.deepEqual([link.ready, sockets[0].sent], [true, [1, 3]]);
  now = 6000;
  link.ping();
  sockets[0].onclose();
  wait(1000);
  assert.deepEqual([link.ready, sockets[0].closed, sockets.length, heard], [false, true, 2, ['welcome', 'close']]);
});

test('Refused_OldVersion_StopsTrying', (context) => {
  const { sockets, wait } = createStand(context);
  sockets[0].onmessage({ data: Uint8Array.of(7, 0).buffer });
  sockets[0].onclose();
  wait(1e6);
  assert.equal(sockets.length, 1);
});

test('Clock_SlowAnswerAmongFast_TrustsTheFastest', () => {
  let local = 0;
  const clock = createClock(() => local);
  clock.start(5000);
  for (const [stamp, back, forth] of [[100, 20, 20], [200, 400, 10], [900, 10, 90]] as const) {
    local = stamp + forth + back;
    clock.learn({ stamp, time: 5000 + stamp + forth });
  }
  local = 2000;
  assert.equal(clock.now(), 7000);
});

test('ChooseServer_ByPage_LocalPublicOrAsked', () => {
  assert.equal(chooseServer({ hostname: 'localhost', search: '' }), 'ws://localhost:5190/play');
  assert.equal(chooseServer({ hostname: 'localhost', search: '?server=' }), '');
  assert.equal(chooseServer({ hostname: 'x.io', search: '?server=wss://play.x.io/play' }), 'wss://play.x.io/play');
  assert.equal(chooseServer({ hostname: 'x.io', search: '?server=javascript:1' }), '');
});

test('Hello_AfterLostLinkAndAfterAgain_ShowsSameTicketThenNewOne', (context) => {
  // Arrange
  const { link, sockets, enter, wait } = createStand(context);
  enter();

  // Act
  sockets[0].onclose();
  wait(1000);
  enter();
  link.again();
  wait(0);
  enter();

  // Assert
  const [first, second, third] = sockets.map(({ greeting }) => greeting);
  assert.equal(first, second);
  assert.notEqual(second, third);
  assert.equal(sockets[1].code, 1000);
});

test('Connect_ServerDoesNotGreet_TriesAgainWithoutFarewell', (context) => {
  // Arrange
  const { sockets, wait } = createStand(context);

  // Act
  wait(4000);
  wait(1000);

  // Assert
  assert.deepEqual([sockets.length, sockets[0].closed, sockets[0].code], [2, true, undefined]);
});
