import { wrapAngle } from '../shared/angles.ts';
import { toCamera } from '../shared/clip.ts';
import { clamp } from '../shared/math.ts';
import { approach } from '../shared/smoothing.ts';
import { WEAPONS } from './catalog.ts';
import { cellAt, layOut, scaleFor } from './search/layout.ts';
import { matrixOf } from './search/plane.ts';
import { createSearchScreen } from './search/screen.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { LyingBag } from './bags.ts';
import type { Pictured } from './bench/picture.ts';
import type { Thing } from './offers.ts';
import type { Cell, Layout } from './search/layout.ts';
import type { Plane } from './search/plane.ts';

interface SearchParts {
  /** детали модулей для значков, по названию находки */
  pictures: Record<string, () => Pictured>;
  /** сколько метров от глаз до стены в эту сторону */
  room: (eye: number[], direction: number[]) => number;
  /** плитки коснулись пальцем */
  onTouch: () => void;
}

/** что выбрано в меню: вещь, всё сразу или выход */
export type Choice = Thing | 'all' | 'close' | null;

export type Search = ReturnType<typeof createSearch>;

const [NEAREST, FARTHEST, TIGHTEST] = [1.35, 1.7, 0.6];
const WALL_GAP = 0.3;
/** Насколько середина меню ниже глаз, в долях расстояния, и насколько оно повёрнуто боком. */
const [BELOW, TILT] = [0.1, 0.16];
/** На узком экране внизу кнопки, там меню выше глаз. */
const BELOW_NARROW = -0.1;
const LEFT = 3.6;
const TURNED_AWAY = 1.25;
const STEER = 11;
const MARGIN = 30;

const eyeOf = ({ camera }: Pick<Game, 'camera'>) => camera.matrixWorld.elements.slice(12, 15);

/**
 * Обыск рюкзака: над ним прямо в городе висит чёрное меню с вещами. Мышь водит курсор по меню, а не поворачивает взгляд.
 * choice: что под курсором.
 */
export const createSearch = (game: Game, { pictures, room, onTouch }: SearchParts) => {
  let bag: LyingBag | null = null;
  let layout: Layout | null = null;
  let plane: Plane | null = null;
  let middle = [0, 0, 0];
  let things: Thing[] = [];
  let order: string[] = [];
  let pointer = [0, 0];
  let steer = [0, 0];

  const isOffered = ({ kind, index }: Cell) => kind !== 'thing' || things.some(({ id }) => id === order[index]);

  const near = () => {
    const cell = layout && cellAt(layout, pointer);
    return cell && isOffered(cell) ? cell : null;
  };

  const screen = createSearchScreen(pictures, (cell) => {
    if (!bag) return;
    pointer = [cell.x + cell.width / 2, cell.y + cell.height / 2];
    if (isOffered(cell)) onTouch();
  });

  addEventListener('pointermove', ({ movementX, movementY, pointerType }) => {
    if (!layout || pointerType === 'touch') return;
    pointer = [clamp(pointer[0] + movementX, -MARGIN, layout.width + MARGIN), clamp(pointer[1] + movementY, -MARGIN, layout.height + MARGIN)];
  });

  /** Меню стоит там, где рюкзак, но не вплотную к глазам и не внутри дома. */
  const stand = ({ x, y }: LyingBag, { width, height }: Layout) => {
    const { player, camera } = game;
    const below = innerWidth < innerHeight ? BELOW_NARROW : BELOW;
    const gap = Math.hypot(x - player.x, y - player.y);
    const yaw = gap > 0.5 ? Math.atan2(x - player.x, y - player.y) : player.yaw;
    const ahead = [Math.sin(yaw), 0, -Math.cos(yaw)];
    const eye = eyeOf(game);
    const away = Math.max(TIGHTEST, Math.min(clamp(gap, NEAREST, FARTHEST), room(eye, ahead) - WALL_GAP));
    const size = { width: innerWidth, height: innerHeight };
    const metres = (scaleFor({ width, height }, size) * away * 2) / (camera.projectionMatrix.elements[5] * size.height);
    middle = eye.map((value, i) => value + ahead[i] * away - (i === 1 ? below * away : 0));
    const right = [Math.cos(yaw + TILT) * metres, 0, Math.sin(yaw + TILT) * metres];
    const down = [0, -metres, 0];
    plane = { corner: middle.map((value, i) => value - (right[i] * width + down[i] * height) / 2), right, down };
    steer = [wrapAngle(yaw - player.yaw), -Math.atan(BELOW) - player.pitch];
  };

  /** Плитки остаются на местах, пока не появится новая вещь: под курсором ничего не прыгает. */
  const lay = () => {
    order = things.map(({ id }) => id);
    const guns = order.filter((id) => id in WEAPONS).length;
    layout = layOut(guns, order.length - guns, innerWidth < innerHeight);
    screen.open(layout, things);
  };

  const close = () => {
    if (!bag) return;
    [bag, layout, things] = [null, null, []];
    screen.close();
  };

  const isTurnedAway = () => {
    const eye = eyeOf(game);
    const [x, y, z] = toCamera(game.camera, middle.map((value, i) => value - eye[i]));
    return z > -0.1 || (Math.hypot(...steer) < 0.1 && Math.hypot(x, y) / -z > TURNED_AWAY);
  };

  /** Взгляд сам подходит к меню. */
  const lookAt = (dt: number) => {
    const share = approach(dt, STEER);
    const [yaw, pitch] = steer.map((value) => value * share);
    steer = [steer[0] - yaw, steer[1] - pitch];
    game.player.yaw += yaw;
    game.player.pitch += pitch;
  };

  return {
    get bag() {
      return bag;
    },
    get choice(): Choice {
      const cell = near();
      if (!cell) return null;
      return cell.kind === 'thing' ? things.find(({ id }) => id === order[cell.index])! : cell.kind;
    },
    /** Курсор сразу стоит на первой вещи. */
    open(next: LyingBag, inside: Thing[]) {
      [bag, things] = [next, inside];
      lay();
      stand(next, layout!);
      const [first] = layout!.cells;
      pointer = [first.x + first.width / 2, first.y + first.height / 2];
    },
    close,
    /** held: какая доля удержания клавиши прошла. */
    step(inside: Thing[], dt: number, held = 0) {
      if (!bag) return;
      things = inside;
      const walked = Math.hypot(bag.x - game.player.x, bag.y - game.player.y) > LEFT;
      if (!things.length || walked || isTurnedAway()) return close();
      if (things.some(({ id }) => !order.includes(id))) {
        lay();
        stand(bag, layout!);
      }
      lookAt(dt);
      screen.show({ pointer, near: near(), things, held });
    },
    /** Ставит меню на его место на экране, camera уже на месте кадра. */
    show() {
      if (bag) screen.place(matrixOf(game.camera, plane!, { width: innerWidth, height: innerHeight }));
    },
  };
};
