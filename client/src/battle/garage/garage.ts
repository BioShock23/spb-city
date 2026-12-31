import type { Fleet } from '../../engine/page/player/car-drive/fleet.ts';
import type { Park, Parked, ServerMessage } from '../../net/protocol.ts';

interface GarageParts {
  fleet: Pick<Fleet, 'set' | 'isBeside' | 'board' | 'placeOf' | 'driven'> & Partial<Pick<Fleet,'handoff'>>;
  driving: () => boolean;
  getOut: () => void;
  send: { board: (number: number) => void; park: (place: Park) => void };
  say: (text: string) => void;
  now: () => number;
}

const ANSWER_TIME = 3000;

/**
 * Кто за рулём общих машин. Садит и высаживает только по слову сервера.
 * driving() говорит, ведёт ли игрок машину, getOut() высаживает, send: { board(number), park(place) }.
 */
export const createGarage = ({ fleet, driving, getOut, send, say, now }: GarageParts) => {
  const cars = new Map<number, Parked>();
  let own = 0;
  let asked: { number: number; at: number } | null = null;
  let seat = 0;
  let handoff = 0;
  let left: { number: number; place: Park } | null = null;

  const driverOf = (number: number) => cars.get(number)?.driver ?? 0;

  const show = () => fleet.set([...cars.values()].map((car) => (car.number === left?.number ? { ...car, ...left.place, driver: 0 } : car)));

  const release = (number: number, place: Park) => {
    left = { number, place };
    send.park(place);
  };

  const forget = () => {
    cars.clear();
    asked = left = null;
    seat = handoff = 0;
    if (driving()) getOut();
    fleet.set([]);
  };

  const answer = () => {
    const { number } = asked!;
    const driver = driverOf(number);
    if (!driver || left?.number === number) return;
    asked = null;
    if (driver !== own) say('Машину уже заняли');
    else if (fleet.isBeside(number) && fleet.board(number)) seat = number;
  };

  const settle = () => {
    if (left && driverOf(left.number) !== own) left = null;
    if (asked) answer();
    if (seat && driverOf(seat) !== own) {
      seat = handoff = 0;
      if (driving()) getOut();
    }
    const stray = !seat && !left && [...cars.values()].find(({ driver }) => driver === own);
    if (stray) {
      const { number, x, y, height, yaw } = stray;
      release(number, { x, y, height, yaw });
    }
  };

  return {
    /** Просит у сервера машину. Сразу не садит, поэтому всегда false. */
    ask(number: number) {
      if (asked) return false;
      asked = { number, at: now() };
      send.board(number);
      return false;
    },
    /** Номер машины, которую ведёт этот игрок, или 0. */
    numberOf: (driver: number) => [...cars.values()].find((car) => car.driver === driver)?.number ?? 0,
    receive(message: ServerMessage) {
      if (message.type === 'welcome') {
        own = message.id;
        if (!message.back) forget();
        else if (left) send.park(left.place);
      } else if (message.type === 'cars') {
        for (const car of message.cars) {
          const old = driverOf(car.number);
          if (old && old !== own && car.driver === own && !asked && fleet.handoff) {
            // The car assignment arrives just before the seat roster.
            // Retain the fleet number instead of treating it as a stray car.
            handoff = seat = car.number;
          }
          cars.set(car.number,car);
        }
        settle();
        show();
      } else if (message.type === 'died' && message.id === own && driving()) getOut();
    },
    step() {
      if (handoff) {
        if (!driving()) return;
        fleet.handoff!(handoff);
        handoff = 0;
      }
      if (seat && fleet.driven !== seat) {
        const number = seat;
        seat = 0;
        release(number, fleet.placeOf(number) ?? cars.get(number)!);
        show();
      }
      if (asked && now() - asked.at > ANSWER_TIME) {
        asked = null;
        say('Не получилось сесть, попробуй ещё раз');
      }
    },
  };
};
