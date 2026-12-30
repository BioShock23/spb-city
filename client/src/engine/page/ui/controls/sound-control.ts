import { queryElement } from '../../boot/page-context.ts';
import { citySound } from '../../player/surroundings.ts';
import { showToast } from '../hud.ts';

const STEP = 10;

const percent = () => Math.round(citySound.volume.level * 100);

const show = () => {
  const slider = queryElement<HTMLInputElement>('#loud');
  slider.value = String(percent());
  slider.style.setProperty('--v', `${percent()}%`);
  queryElement('#vol output').textContent = `${percent()}%`;
  queryElement('#bsnd').classList.toggle('on', citySound.on);
};

export const toggleSound = () => {
  citySound.toggle();
  show();
};

/** громкость на шаг тише или громче, по клавишам */
export const shiftVolume = (direction: 1 | -1) => {
  citySound.setVolume((percent() + direction * STEP) / 100);
  citySound.volume.keep();
  show();
  showToast(citySound.on ? `Громкость ${percent()}%` : 'Звук выключен');
};

export function setupSoundControl() {
  const slider = queryElement<HTMLInputElement>('#loud');
  slider.oninput = () => {
    citySound.setVolume(Number(slider.value) / 100);
    show();
  };
  slider.onchange = () => {
    citySound.volume.keep();
    slider.blur();
  };
  show();
}
