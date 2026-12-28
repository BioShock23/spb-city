import { WEAPONS } from './catalog.js';
import { MARKS } from './crosshair.js';
import { STYLE } from './hud-style.js';
import { CRATE_ICON, ICONS } from './icons.js';

const IDLE_AFTER = 2500;

const createElement = (tag, id, html = '') => {
  const element = Object.assign(document.createElement(tag), { id, hidden: true });
  element.innerHTML = html;
  return element;
};

const weaponButton = ([name, { title }], i) => `<button data-weapon="${name}" aria-label="${title}">${ICONS[name]}<kbd>${i + 1}</kbd></button>`;

const createElements = () => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const canvas = createElement('canvas', 'gun');
  const crosshair = createElement('div', 'aim', MARKS);
  const list = createElement('div', 'arms', Object.entries(WEAPONS).map(weaponButton).join(''));
  const counter = createElement('div', 'ammo', '<b></b><span></span>');
  const crate = createElement('div', 'crate', `${CRATE_ICON}<span></span>`);
  list.prepend(counter);
  document.getElementById('snap').after(canvas, crosshair, list, crate);
  return { canvas, crosshair, list, counter, crate };
};

/** Экран оружия: холст, перекрестье, список оружия, счётчик патронов и метка ящика. */
export const createHud = () => {
  const { canvas, crosshair, list, counter, crate } = createElements();
  const buttons = list.querySelectorAll('button');
  let [selected, changedAt, counted] = [undefined, 0, ''];

  return {
    canvas,
    list,
    showWeapon(active) {
      canvas.hidden = crosshair.hidden = !active;
    },
    showList(visible, name, now) {
      list.hidden = !visible;
      if (selected !== name) {
        [selected, changedAt] = [name, now];
        for (const button of buttons) button.classList.toggle('on', button.dataset.weapon === name);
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
    showCrate([across, up], distance) {
      crate.hidden = false;
      crate.style.transform = `translate(${((across + 1) / 2) * innerWidth}px,${((1 - up) / 2) * innerHeight}px) translate(-50%,-100%)`;
      crate.children[1].textContent = `${Math.round(distance)} м`;
    },
    showCrosshair(opacity, gap) {
      crosshair.style.opacity = opacity;
      crosshair.style.setProperty('--gap', `${gap.toFixed(1)}px`);
    },
  };
};
