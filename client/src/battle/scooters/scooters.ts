import type { Park, Scooter, ServerMessage } from '../../net/protocol.ts';

interface ScootersParts {
  /** встать и сойти в самой игре, riding: стоит ли игрок на самокате */
  rider: { mount: () => boolean; dismount: () => void; riding: () => boolean };
  /** где оставить самокат, на котором едет игрок */
  place: () => Park;
  send: { mount: (number: number) => void; dismount: (place: Park) => void };
  say: (text: string) => void;
  now: () => number;
}

const ANSWER_TIME = 3000;

/**
 * Кто на каком самокате. Встаёт и сходит сразу, не дожидаясь сервера: самокат должен быть быстрее, чем бежать.
 * Если сервер отдал его другому, игрок сходит.
 */
export const createScooters = ({ rider, place, send, say, now }: ScootersParts) => {
  const scooters = new Map<number, Scooter>();
  let own = 0;
  let ridden: { number: number; asked: number; confirmed: boolean; way: number } | null = null;
  let left: { number: number; place: Park; charge: number } | null = null;

  const chargeOf = (number: number) => scooters.get(number)?.charge ?? 0;
  const chargeLeft = () => (ridden ? Math.max(0, chargeOf(ridden.number) - ridden.way) : 0);

  const release = () => {
    const spot = place();
    left = { number: ridden!.number, place: spot, charge: chargeLeft() };
    ridden = null;
    send.dismount(spot);
    rider.dismount();
  };

  const undo = (reason: string | null) => {
    ridden = null;
    rider.dismount();
    if (reason) say(reason);
  };

  const hear = (scooter: Scooter) => {
    const { number, driver } = scooter.place;
    scooters.set(number, scooter);
    if (left?.number === number && driver !== own) left = null;
    if (ridden?.number !== number) return;
    if (driver === own) Object.assign(ridden, { confirmed: true, way: 0 });
    else undo(ridden.confirmed ? null : driver ? 'Самокат уже заняли' : 'Самокат не завёлся');
  };

  return {
    /** Встаёт на этот самокат. Тот, с которого только что сошёл, ждёт слова сервера. */
    mount(number: number) {
      if (ridden || left?.number === number || !rider.mount()) return false;
      ridden = { number, asked: now(), confirmed: false, way: 0 };
      send.mount(number);
      return true;
    },
    leave: () => ridden && release(),
    receive(message: ServerMessage) {
      if (message.type === 'welcome') {
        own = message.id;
        if (message.back) {
          if (left) send.dismount(left.place);
          return;
        }
        scooters.clear();
        left = null;
        if (ridden) undo(null);
      } else if (message.type === 'scooters') message.scooters.forEach(hear);
    },
    /** way: сколько метров проехал с прошлого раза. */
    step(way: number) {
      if (!ridden) return;
      ridden.way += way;
      if (!rider.riding()) release();
      else if (!chargeLeft()) {
        release();
        say('Самокат разрядился');
      } else if (!ridden.confirmed && now() - ridden.asked > ANSWER_TIME) {
        send.dismount(place());
        undo('Самокат не завёлся');
      }
    },
    /** Самокат под игроком: номер и сколько метров осталось, или null. */
    get own() {
      return ridden && { number: ridden.number, charge: chargeLeft() };
    },
    /** Все, на которых никто не едет. */
    free: () =>
      [...scooters.values()].flatMap(({ place: { number, x, y, height, yaw, driver }, charge }) => {
        if (number === ridden?.number) return [];
        if (number === left?.number) return [{ number, charge: left.charge, ...left.place }];
        return driver ? [] : [{ number, x, y, height, yaw, charge }];
      }),
    /** Занятые другими: номер и кто едет. */
    taken: () => [...scooters.values()].flatMap(({ place: { number, driver } }) => (driver && driver !== own ? [{ number, rider: driver }] : [])),
  };
};
