import { cityEnabled } from '../../../shared/driving/enabled.js';
import { playerCar } from '../../player/vehicle-modes.js';
import { queryElement } from '../../boot/page-context.js';
import { enterCity } from '../../boot/enter-city.js';
import { placementState } from '../../player/placement.js';
import { movementState } from '../../player/movement.js';

export const buttonPointers = {};

/** экранные кнопки, которые держат нажатой клавишу, и кнопка броска */
export function setupHoldButtons() {
  for (const [buttonSelector, keyCode] of [
    ['#jump', 'Space'],
    ['#down', 'Down'],
    ['#gas', 'Gas'],
    ['#brk', 'Brake'],
    ['#hrn', 'Horn'],
    ['#hbr', 'Space'],
  ]) {
    const holdButton = queryElement(buttonSelector);
    const releaseButton = () => {
      setTimeout(
        () => {
          if (!isPressed) {
            delete placementState.pressedKeys[keyCode];
          }
        },
        Math.max(0, pressedAt + 160 - performance.now()),
      );
      isPressed = 0;
    };
    let isPressed = 0;
    let pressedAt = 0;
    holdButton.addEventListener('pointerdown', (pointerEvent) => {
      pointerEvent.preventDefault();
      enterCity();
      const keys = placementState.pressedKeys;
      if (cityEnabled && keyCode === 'Brake' && playerCar?.isReady && !isPressed && !keys.KeyS && !keys.ArrowDown)
        playerCar.carState.brakeHold = false;
      keys[keyCode] = 1;
      buttonPointers[keyCode] = pointerEvent.pointerId;
      isPressed = 1;
      pressedAt = performance.now();
      try {
        holdButton.setPointerCapture(pointerEvent.pointerId);
      } catch {}
    });
    holdButton.addEventListener('pointerup', releaseButton);
    holdButton.addEventListener('pointercancel', releaseButton);
    holdButton.oncontextmenu = (menuEvent) => menuEvent.preventDefault();
  }
  {
    const throwButton = queryElement('#thr');
    throwButton.addEventListener('pointerdown', (pointerEvent) => {
      pointerEvent.preventDefault();
      enterCity();
      if (movementState.throwing) {
        movementState.throwing.toss();
      }
    });
    throwButton.oncontextmenu = (menuEvent) => menuEvent.preventDefault();
  }
}
