import { WEAPONS } from './catalog.js';
import { MARKS } from './crosshair.js';
import { STYLE } from './hud-style.js';
import { ICONS } from './icons.js';

const IDLE_AFTER = 2500;

const createElement = (tag, id, html = '') => {
  const element = Object.assign(document.createElement(tag), { id, hidden: true });
  element.innerHTML = html;
  return element;
};

const slotButton = (name, i) => (name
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

/** Экран оружия: холст, перекрестье, список оружия, счётчик патронов, метка ящика и предложение открыть его. */
export const createHud = () => {
  const { canvas, crosshair, list, counter, crate, loot } = createElements();
  let [selected, carried, changedAt, counted, marked] = [undefined, '', 0, '', ''];

  const showSlots = (slots) => {
    if (carried === slots.join()) return;
    [carried, selected] = [slots.join(), undefined];
    list.innerHTML = slots.map(slotButton).join('');
    list.prepend(counter);
  };

  return {
    canvas,
    list,
    loot,
    showWeapon(active) {
      canvas.hidden = crosshair.hidden = !active;
    },
    showList(visible, slots, name, now) {
      list.hidden = !visible;
      showSlots(slots);
      if (selected !== name) {
        [selected, changedAt] = [name, now];
        for (const button of list.querySelectorAll('button')) button.classList.toggle('on', button.dataset.weapon === name);
      }
      list.classList.toggle('idle', now - changedAt > IDLE_AFTER);
    },
    hideCounter() {
      counter.hidden = true;
    },
    showCounter(name, { loaded, reserve }, reloading) {
      counter.hidden = false;
      const text = `${loaded}/${reserve}/${reloading}/${name}`;
      if (counted === text) return;
      counted = text;
      counter.children[0].textContent = loaded;
      counter.children[1].textContent = `/ ${reserve}`;
      counter.classList.toggle('low', loaded <= WEAPONS[name].capacity * 0.25);
      counter.classList.toggle('none', reserve === 0);
      counter.classList.toggle('fill', reloading);
    },
    hideCrate() {
      crate.hidden = true;
    },
    showCrate(name, [across, up], distance) {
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
    showCrosshair(opacity, gap) {
      crosshair.style.opacity = opacity;
      crosshair.style.setProperty('--gap', `${gap.toFixed(1)}px`);
    },
  };
};
