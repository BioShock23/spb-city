import { makeImpulse } from './impulse.ts';
import type { Space } from './space.ts';

/** двор-колодец гудит плотно, улица отвечает от фасадов напротив, с открытого места доходит только далёкий раскат */
const PLACES = {
  yard: { level: 1.2, seconds: 1.2, decay: 1.15, delay: 0.012, bright: 0.75, dark: 0.12, echoes: [[0.021, 1.6, -0.7], [0.034, 1.4, 0.8], [0.055, 1, -0.3], [0.081, 0.8, 0.5]] },
  street: { level: 0.95, seconds: 1.5, decay: 1.4, delay: 0.045, bright: 0.4, dark: 0.05, echoes: [[0.062, 1.8, -0.9], [0.088, 1.6, 0.9], [0.17, 1, -0.6], [0.235, 0.8, 0.7], [0.34, 0.5, 0]] },
  open: { level: 0.42, seconds: 2.3, decay: 2.2, delay: 0.26, bright: 0.1, dark: 0.02, echoes: [[0.42, 0.9, 0.6], [0.66, 0.7, -0.7], [1.05, 0.5, 0.3]] },
  hall: { level: 1.1, seconds: 2.1, decay: 2.0, delay: 0.02, bright: 0.45, dark: 0.1, echoes: [[0.03, 1, -0.5], [0.05, 1, 0.5], [0.12, 0.7, 0]] },
};
const TURN = 0.35;
const UNHEARD = 0.01;
const FADED = 2;

/** эхо места: звук входит в input, отзвук идёт в output, place(доли) переводит его с улицы во двор и обратно; незвучащие места отключены и не считаются */
export function createEcho(context: AudioContext, output: AudioNode) {
  const input = context.createGain();
  const rooms = Object.entries(PLACES).map(([name, { level, ...shape }]) => {
    const [left, right] = makeImpulse(shape, context.sampleRate);
    const buffer = context.createBuffer(2, left.length, context.sampleRate);
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    const send = context.createGain();
    const room = context.createConvolver();
    send.gain.value = 0;
    room.buffer = buffer;
    send.connect(room);
    room.connect(output);
    return { name, level, send, isOn: false, usedAt: 0 };
  });
  return {
    input,
    place(shares: Space) {
      const now = context.currentTime;
      for (const room of rooms) {
        const share = shares[room.name as keyof Space];
        const isHeard = share > UNHEARD;
        if (isHeard) room.usedAt = now;
        if (isHeard && !room.isOn) input.connect(room.send);
        if (room.isOn && now - room.usedAt > FADED) input.disconnect(room.send);
        room.isOn = now - room.usedAt <= FADED && (isHeard || room.isOn);
        room.send.gain.setTargetAtTime(isHeard ? room.level * share : 0, now, TURN);
      }
    },
  };
}
