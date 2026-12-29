// @ts-nocheck
import { WEAPONS } from './catalog.ts';
import { MARKS } from './crosshair.ts';
import { BATTLE_STYLE, STYLE } from './hud-style.ts';
import { ICONS } from './icons.ts';

const IDLE_AFTER = 2500;

const CROSS = '<svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>';

const createElement = (tag: string, id: string, html = '') => {
  const element = Object.assign(document.createElement(tag), { id, hidden: true });
  element.innerHTML = html;
  return element;
};

const slotButton = (name: number, i: number) => (name
  ? `<button data-weapon="${name}" aria-label="${WEAPONS[name].title}">${ICONS[name]}<kbd>${i + 1}</kbd></button>`
  : `<div class="free" aria-label="Свободное место"><i></i><kbd>${i + 1}</kbd></div>`);

const createElements = () => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const canvas = createElement('canvas', 'gun');
  const crosshair = createElement('div', 'aim', MARKS);
  const list = createElement('div', 'arms');
  const counter = createElement('div', 'ammo', '<b></b><span></span>');
  const crate = createElement('div', 'crate', '<i></i><span></span>');
  const loot = createElement('button', 'loot', '<kbd>E</kbd><span></span>');
  document.getElementById('snap').after(canvas, crosshair, list, crate, loot);
  return { canvas, crosshair, list, counter, crate, loot };
};

/** Запас аптечек под списком оружия. */
const createKitsRow = () => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: BATTLE_STYLE }));
  const row = createElement('div', 'kits', `<span>Лечиться</span>${CROSS}<b></b><kbd>4</kbd>`);
  row.setAttribute('aria-label', 'Аптечки');
  return row;
};

/** Экран оружия: холст, перекрестье, список оружия, счётчик патронов, метка ящика и предложение открыть его. */
export const createHud = () => {
  const { canvas, crosshair, list, counter, crate, loot } = createElements();
  let kits = null;
  const fit = createElement('div', 'fit', '<span>обвес</span><kbd>X</kbd>');
  let [selected, carried, changedAt, counted, marked] = [undefined, '', 0, '', ''];

  const showSlots = (slots: number[]) => {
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
      canvas.hidden = crosshair.hidden = !active;
    },
    showList(visible: boolean, slots, name, now: number) {
      list.hidden = !visible;
      showSlots(slots);
      if (selected !== name) {
        [selected, changedAt] = [name, now];
        for (const button of list.querySelectorAll('button')) button.classList.toggle('on', button.dataset.weapon === name);
      }
      list.classList.toggle('idle', now - changedAt > IDLE_AFTER);
    },
    /** Напоминает, что на это оружие вешаются модули. */
    showFit(visible: boolean) {
      fit.hidden = !visible;
    },
    showKits({ count, offered }) {
      if (!kits) list.append((kits = createKitsRow()));
      kits.hidden = !count;
      kits.classList.toggle('hurt', offered);
      const number = kits.querySelector('b');
      if (number.textContent !== `${count}`) number.textContent = count;
    },
    hideCounter() {
      counter.hidden = true;
    },
    showCounter(name, { loaded, reserve }, reloading: boolean, capacity = WEAPONS[name].capacity) {
      counter.hidden = false;
      const text = `${loaded}/${reserve}/${reloading}/${name}/${capacity}`;
      if (counted === text) return;
      counted = text;
      counter.children[0].textContent = loaded;
      counter.children[1].textContent = `/ ${reserve}`;
      counter.classList.toggle('low', loaded <= capacity * 0.25);
      counter.classList.toggle('none', reserve === 0);
      counter.classList.toggle('fill', reloading);
    },
    hideCrate() {
      crate.hidden = true;
    },
    showCrate(name: string, [across, up], distance: number) {
      crate.hidden = false;
      if (marked !== name) crate.children[0].innerHTML = ICONS[(marked = name)];
      crate.style.transform = `translate(${((across + 1) / 2) * innerWidth}px,${((1 - up) / 2) * innerHeight}px) translate(-50%,-100%)`;
      crate.children[1].textContent = `${Math.round(distance)} м`;
    },
    hideLoot() {
      loot.hidden = true;
    },
    /** ready: ящик можно открыть, иначе это просто новость. */
    showLoot(text, ready) {
      loot.hidden = false;
      loot.classList.toggle('news', !ready);
      if (loot.children[1].textContent !== text) loot.children[1].textContent = text;
    },
    showCrosshair(opacity: number, gap: number) {
      crosshair.style.opacity = opacity;
      crosshair.style.setProperty('--gap', `${gap.toFixed(1)}px`);
    },
  };
};
