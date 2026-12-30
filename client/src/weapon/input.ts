import type { WeaponName } from './catalog.ts';
import type { Hud } from './hud.ts';

/** команды, в которые превращаются мышь и клавиши */
interface GunCommands {
  usable: () => boolean;
  /** открыто меню, мышь выбирает в нём, даже если руки пусты */
  busy: () => boolean;
  armed: () => boolean;
  current: () => WeaponName | null;
  pull: () => void;
  release: () => void;
  aim: (on: boolean) => void;
  letGo: () => void;
  reload: () => void;
  select: (name: WeaponName) => void;
  inspect: () => void;
  endInspection: () => void;
  slots: () => (WeaponName | null)[];
  /** открыть ящик под рукой, true: было что открывать */
  open: () => boolean;
  /** клавишу у находки отпустили */
  letGoLoot: () => void;
}

const [FIRE, AIM] = [0, 2];
const WHEEL_PAUSE = 160;
const WHEEL_STEP = 4;
const SLOT_KEY = /^Digit([1-9])$/;

const isTyped = (event: KeyboardEvent) => event.ctrlKey || event.metaKey || event.altKey || (event.target as Element).matches?.('input');

/** Превращает мышь и клавиши в команды оружия. */
export const listenInput = ({ usable, busy, armed, current, pull, release, aim, letGo, reload, select, inspect, endInspection, slots, open, letGoLoot }: GunCommands, { list, loot }: Pick<Hud, 'list' | 'loot'>) => {
  const inHands = () => document.pointerLockElement && (armed() || busy());

  addEventListener('pointerdown', (event) => {
    if ((event.button === FIRE || event.button === AIM) && event.pointerType === 'mouse' && inHands()) event.stopImmediatePropagation();
  }, true);
  addEventListener('mousedown', (event) => {
    if (!inHands()) return;
    if (event.button === FIRE) pull();
    if (event.button === AIM) aim(true);
  }, true);
  addEventListener('mouseup', (event) => {
    if (event.button === FIRE) release();
    if (event.button === AIM) aim(false);
  }, true);
  addEventListener('contextmenu', (event) => document.pointerLockElement && event.preventDefault(), true);
  addEventListener('blur', letGo);
  document.addEventListener('pointerlockchange', letGo);

  addEventListener('keydown', (event) => {
    if (event.repeat || isTyped(event) || !usable()) return;
    const name = slots()[(event.code.match(SLOT_KEY)?.[1] as unknown as number) - 1];
    if (name) select(name);
  });
  addEventListener('keydown', (event) => {
    if (event.code !== 'KeyR' || isTyped(event) || document.body.matches('.menu') || !armed()) return;
    event.stopImmediatePropagation();
    if (!event.repeat) reload();
  }, true);

  addEventListener('keydown', (event) => {
    if (event.code !== 'KeyE' || event.repeat || isTyped(event) || document.body.matches('.menu') || !open()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  addEventListener('keyup', (event) => event.code === 'KeyE' && letGoLoot());
  loot.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    open();
  });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, letGoLoot);

  addEventListener('keydown', (event) => {
    if (event.code === 'KeyX' && !event.repeat && !isTyped(event) && !document.body.matches('.menu') && armed()) inspect();
  });
  addEventListener('keyup', (event) => event.code === 'KeyX' && endInspection());

  let scrolled = 0;
  addEventListener('wheel', (event) => {
    if (!document.pointerLockElement || !usable() || Math.abs(event.deltaY) < WHEEL_STEP || event.timeStamp - scrolled < WHEEL_PAUSE) return;
    scrolled = event.timeStamp;
    const names = slots().filter(Boolean) as WeaponName[];
    const next = names.at((names.indexOf(current()!) + Math.sign(event.deltaY)) % names.length);
    if (next !== current()) select(next!);
  }, { passive: true });

  list.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button');
    if (!button) return;
    button.blur();
    if (button.dataset.weapon !== current()) select(button.dataset.weapon as WeaponName);
  });
};
