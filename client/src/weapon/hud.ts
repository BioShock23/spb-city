import { WEAPONS } from './catalog.ts';
import { MARKS } from './crosshair.ts';
import { BATTLE_STYLE, STYLE } from './hud-style.ts';
import { ICONS } from './icons.ts';
import { switchClass, write } from '../shared/write.ts';
import type { WeaponName } from './catalog.ts';
import type { Kits } from './crates/kits.ts';
import type { Rounds } from './magazine.ts';

export type Hud = ReturnType<typeof createHud>;

const IDLE_AFTER = 2500;

const CROSS = '<svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>';

/** Ключ: на оружие есть что повесить. */
const PARTS = '<svg viewBox="0 0 24 24"><path d="M22.700 19l-9.100-9.100c.9-2.300.4-5-1.500-6.900-2-2-5-2.400-7.400-1.300L9 6 6 9 1.600 4.700C.4 7.100.9 10.100 2.900 12.100c1.900 1.900 4.600 2.400 6.900 1.500l9.100 9.100c.4.4 1 .4 1.400 0l2.300-2.300c.5-.4.5-1.100.1-1.400z"/></svg>';

const createElement = (tag: string, id: string, html = '') => {
  const element = Object.assign(document.createElement(tag), { id, hidden: true });
  element.innerHTML = html;
  return element;
};

const slotButton = (name: WeaponName | null, i: number) => (name
  ? `<button data-weapon="${name}" aria-label="${WEAPONS[name].title}">${ICONS[name]}<kbd>${i + 1}</kbd></button>`
  : `<div class="free" aria-label="Свободное место"><i></i><kbd>${i + 1}</kbd></div>`);

const createElements = () => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const canvas = createElement('canvas', 'gun') as HTMLCanvasElement;
  const crosshair = createElement('div', 'aim', MARKS);
  const list = createElement('div', 'arms');
  const counter = createElement('div', 'ammo', '<b></b><span></span>');
  const crate = createElement('div', 'crate', '<i></i><span></span>');
  const loot = createElement('button', 'loot', '<kbd>E</kbd><span></span>');
  document.getElementById('snap')!.after(canvas, crosshair, list, crate, loot);
  return { canvas, crosshair, list, counter, crate, loot };
};

/** Запас аптечек под списком оружия. */
const createKitsRow = () => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: BATTLE_STYLE }));
  const row = createElement('div', 'kits', `${CROSS}<b></b><kbd>4</kbd>`);
  row.setAttribute('aria-label', 'Аптечки');
  return row;
};

/** Экран оружия: холст, перекрестье, список оружия, счётчик патронов, метка ящика и предложение открыть его. */
export const createHud = () => {
  const { canvas, crosshair, list, counter, crate, loot } = createElements();
  let kits: HTMLElement | null = null;
  const fit = createElement('div', 'fit', `${PARTS}<kbd>X</kbd>`);
  fit.setAttribute('aria-label', 'Обвес');
  let [selected, carried, changedAt, counted, marked]: [WeaponName | null | undefined, string, number, string, string] = [undefined, '', 0, '', ''];

  const showSlots = (slots: (WeaponName | null)[]) => {
    if (carried === slots.join()) return;
    [carried, selected] = [slots.join(), undefined];
    list.innerHTML = slots.map(slotButton).join('');
    list.prepend(counter);
    counter.after(fit);
    if (kits) list.append(kits);
  };

  return {
    canvas,
    list,
    loot,
    showWeapon(active: boolean) {
      write(canvas, 'hidden', !active);
      write(crosshair, 'hidden', !active);
    },
    showList(visible: boolean, slots: (WeaponName | null)[], name: WeaponName | null, now: number) {
      write(list, 'hidden', !visible);
      showSlots(slots);
      if (selected !== name) {
        [selected, changedAt] = [name, now];
        for (const button of list.querySelectorAll('button')) button.classList.toggle('on', button.dataset.weapon === name);
      }
      switchClass(list, 'idle', now - changedAt > IDLE_AFTER);
    },
    /** Напоминает, что на это оружие вешаются модули. fresh: для него есть новая находка. */
    showFit(visible: boolean, fresh = false) {
      write(fit, 'hidden', !visible);
      switchClass(fit, 'fresh', fresh);
    },
    showKits({ count, offered }: Pick<Kits, 'count' | 'offered'>) {
      if (!kits) list.append((kits = createKitsRow()));
      write(kits, 'hidden', !count);
      switchClass(kits, 'hurt', offered);
      write(kits.querySelector('b')!, 'textContent', `${count}`);
    },
    hideCounter() {
      write(counter, 'hidden', true);
    },
    showCounter(name: WeaponName, { loaded, reserve }: Rounds, reloading: boolean, capacity = WEAPONS[name].capacity) {
      write(counter, 'hidden', false);
      const text = `${loaded}/${reserve}/${reloading}/${name}/${capacity}`;
      if (counted === text) return;
      counted = text;
      counter.children[0].textContent = loaded as unknown as string;
      counter.children[1].textContent = `/ ${reserve}`;
      counter.classList.toggle('low', loaded <= capacity * 0.25);
      counter.classList.toggle('none', reserve === 0);
      counter.classList.toggle('fill', reloading);
    },
    hideCrate() {
      write(crate, 'hidden', true);
    },
    showCrate(name: WeaponName, [across, up]: number[], distance: number) {
      write(crate, 'hidden', false);
      if (marked !== name) crate.children[0].innerHTML = ICONS[(marked = name)];
      crate.style.transform = `translate(${((across + 1) / 2) * innerWidth}px,${((1 - up) / 2) * innerHeight}px) translate(-50%,-100%)`;
      write(crate.children[1], 'textContent', `${Math.round(distance)} м`);
    },
    hideLoot() {
      write(loot, 'hidden', true);
    },
    /** ready: находку можно взять, иначе это просто новость. */
    showLoot(text: string, { ready = true }: { ready?: boolean } = {}) {
      write(loot, 'hidden', false);
      switchClass(loot, 'news', !ready);
      write(loot.children[1], 'textContent', text);
    },
    showCrosshair(opacity: number, gap: number) {
      crosshair.style.opacity = opacity as unknown as string;
      crosshair.style.setProperty('--gap', `${gap.toFixed(1)}px`);
    },
  };
};
