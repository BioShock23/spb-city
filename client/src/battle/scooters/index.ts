import { createLesson } from '../../shared/lesson.ts';
import { headingOf } from '../../shared/heading.ts';
import { clamp } from '../../shared/math.ts';
import { createBeams } from '../../weapon/crates/beams.ts';
import { createScooterLayer } from './layer.ts';
import { createRide, FULL, SPENT } from './ride.ts';
import { createScooterScreen } from './screen.ts';
import { createScooters } from './scooters.ts';
import { createScooterSound, hearScooter } from './sound.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Net } from '../../net/index.ts';
import type { Link } from '../../net/link.ts';
import type { Park } from '../../net/protocol.ts';
import type { Footwork } from '../../player/footwork.ts';
import type { DrawKit } from '../../world/instances.ts';
import type { Point } from '../../shared/point.ts';
import type { BattleRound } from '../round.ts';
import type { ShownScooter } from './layer.ts';
import type { Offer } from './screen.ts';

interface ScootersKit {
  round: BattleRound;
  net: { link?: Pick<Link, 'ready' | 'mount' | 'dismount'> | null; around: () => Pick<ReturnType<Net['around']>[number], 'id' | 'x' | 'y' | 'height' | 'vx' | 'vy' | 'yaw' | 'mode' | 'dead'>[] };
  footwork?: Footwork | null;
}

const KEY = 'KeyZ';
const REACH = 2.6;
const STEP_UP = 2;
const EYES = 1.72;
const LIMIT = 80;
const SEEN = 350;
const [BEAM_REACH, MOST_ON_MAP] = [70, 3];
const CYAN = [0.12, 0.8, 0.95];
const LEFT_ASIDE = 0.6;
/** Свой самокат выше и чуть впереди: иначе от первого лица не видно руля. */
const FIRST_PERSON = { tall: 1.34, ahead: 0.5 };
const OPEN = new Set(['flight', 'fight']);

const { cos, hypot, sin } = Math;
/** На телефоне сходит кнопка приседа, подсказка не нужна. */
const isTouch = () => matchMedia('(pointer:coarse)').matches;
const isTyped = (event: KeyboardEvent) => event.ctrlKey || event.metaKey || event.altKey || (event.target as Element).matches?.('input');

/** Самокаты боя: общие, как машины, но под игроком это те же ноги. Стрельба, ящики и лечение на них работают. */
export const startScooters = (game: Game, { round, net, footwork }: ScootersKit) => {
  if (!footwork) return {};
  const { player } = game;
  const draw = createScooterLayer(LIMIT);
  const showBeams = createBeams(LIMIT);
  const sound = createScooterSound(game);
  const headings = new Map<number, number>();
  let ride = createRide(0);
  const leaving = createLesson('scooter');
  let spot: Park = { x: 0, y: 0, height: 0, yaw: 0 };
  let before: Point = { x: 0, y: 0 };

  const distanceTo = ({ x, y }: Point) => hypot(x - player.x, y - player.y);
  const riding = () => footwork.stance === 'ride';

  /** Рядом с тем местом, где сошёл, а не под ногами, если там не стена и не вода. */
  const aside = (place: Park): Park => {
    const [x, y] = [place.x + cos(place.yaw) * LEFT_ASIDE, place.y - sin(place.yaw) * LEFT_ASIDE];
    return game.isInsideBuilding(x, y) || game.water(x, y) ? place : { ...place, x, y };
  };

  const scooters = createScooters({
    rider: {
      riding,
      mount: () => footwork.mount({ go: (...body) => ride.go(...body), get lean() { return ride.lean; }, leave: () => scooters.leave() }),
      dismount: footwork.dismount,
    },
    place: () => aside(spot),
    send: { mount: (number) => net.link?.mount(number), dismount: (place) => net.link?.dismount(place) },
    say: game.say,
    now: () => performance.now(),
  });

  const nearest = () => {
    if (!net.link?.ready || !footwork.able || game.mode !== 'walk' || round.result || !OPEN.has(round.phase!)) return null;
    const close = scooters.free().filter((one) => distanceTo(one) < REACH && Math.abs(one.height - player.g) < STEP_UP);
    return close.sort((a, b) => Number(b.charge > SPENT) - Number(a.charge > SPENT) || distanceTo(a) - distanceTo(b))[0] ?? null;
  };

  const markSpot = () => {
    if (!riding()) return;
    if (!player.air && !game.water(player.x, player.y)) spot = { x: player.x, y: player.y, height: player.g, yaw: ride.heading };
  };

  /** Встаёт или сходит. Отвечает, было ли что делать. */
  const press = () => {
    if (scooters.own) {
      markSpot();
      scooters.leave();
      leaving.learn();
      return true;
    }
    const scooter = nearest();
    if (!scooter || scooter.charge <= SPENT) return false;
    ride = createRide(player.yaw);
    spot = { x: player.x, y: player.y, height: player.g, yaw: player.yaw };
    before = { x: player.x, y: player.y };
    if (!scooters.mount(scooter.number)) return false;
    return true;
  };

  addEventListener('keydown', (event) => {
    if (event.code !== KEY || event.repeat || isTyped(event) || document.body.matches('.menu') || game.canBoard() || !press()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  const screen = createScooterScreen(press);

  const offer = (): Offer => {
    if (game.canBoard()) return null;
    if (scooters.own) return leaving.learned || isTouch() ? null : { kind: 'leave' };
    const scooter = nearest();
    if (!scooter) return null;
    return scooter.charge > SPENT ? { kind: 'mount', charge: scooter.charge / FULL } : { kind: 'empty' };
  };

  /** Чужие самокаты едут под своими игроками, руль смотрит по ходу. */
  const underOthers = (): (ShownScooter & { speed: number })[] => {
    const people = new Map(net.around().map((peer) => [peer.id, peer]));
    return scooters.taken().flatMap(({ number, rider }) => {
      const peer = people.get(rider);
      if (!peer || peer.mode !== 'walk' || peer.dead) return [];
      const speed = hypot(peer.vx, peer.vy);
      if (speed > 1 || !headings.has(number)) headings.set(number, headingOf(peer));
      return [{ number, x: peer.x, y: peer.y, height: peer.height, yaw: headings.get(number)!, speed }];
    });
  };

  const hear = (speed: number, dt: number) => {
    sound.own(scooters.own ? hearScooter(speed) : null, dt);
    const other = underOthers().sort((a, b) => distanceTo(a) - distanceTo(b))[0];
    const distance = other ? distanceTo(other) : 0;
    const right = other ? (other.x - player.x) * cos(player.yaw) - (other.y - player.y) * sin(player.yaw) : 0;
    sound.other(other ? hearScooter(other.speed, distance, clamp(right / Math.max(3, distance), -0.8, 0.8)) : null, dt);
  };

  const surfaceOf = ({ x, y, height }: ShownScooter) => game.ground(x, y, height + 1.5) ?? height;

  return {
    receive: scooters.receive,
    pause() {
      sound.own(null, 1);
      sound.other(null, 1);
      screen.showOffer(null);
    },
    step(_: number, dt: number) {
      const way = distanceTo(before);
      before = { x: player.x, y: player.y };
      markSpot();
      scooters.step(way);
      hear(dt ? way / dt : 0, dt);
      screen.showCharge(scooters.own ? scooters.own.charge / FULL : null);
      screen.showOffer(offer());
    },
    draw(kit: DrawKit) {
      const standing = scooters.free().filter((one) => distanceTo(one) < SEEN).map((one) => ({ ...one, height: surfaceOf(one) }));
      const own = scooters.own && riding() ? [{ number: scooters.own.number, x: player.x, y: player.y, height: player.eyeHeight - EYES, yaw: ride.heading, lean: ride.lean, ...FIRST_PERSON }] : [];
      draw(kit, [...own, ...underOthers(), ...standing]);
      const lit = scooters.own || game.mode !== 'walk' ? [] : standing.filter((one) => one.charge > SPENT && distanceTo(one) < BEAM_REACH);
      showBeams(kit, lit.map(({ x, y, height }) => ({ x, y, height, color: CYAN })));
    },
    drawMap(canvas: CanvasRenderingContext2D, scale: number, edge: number) {
      if (scooters.own || game.mode !== 'walk') return;
      const close = scooters.free().filter((one) => one.charge > SPENT && distanceTo(one) * scale < edge);
      screen.drawMap(canvas, player, close.sort((a, b) => distanceTo(a) - distanceTo(b)).slice(0, MOST_ON_MAP), scale, edge);
    },
  };
};
