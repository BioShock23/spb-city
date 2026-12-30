import { vectorLength } from '../../../shared/math/vector-length.ts';
import { queryElement } from '../../boot/page-context.ts';
import type { PlayerMode } from '../../player/placement.ts';

interface Joystick {
  x: number;
  y: number;
  /** сколько игрок уже ходил кругом в каждом режиме: потом верх экрана сжимается */
  ok: { [mode in PlayerMode]?: number };
  centerX?: number;
  centerY?: number;
  /** палец, который держит круг */
  id?: number | null;
  run?: boolean;
  pulledSince?: number;
}

export const joystick: Joystick = {
  x: 0,
  y: 0,
  ok: {},
};

/** джойстик ходьбы для касаний */
export type JoystickControl = ReturnType<typeof createJoystick>;

export function createJoystick() {
  const joystickElement = queryElement('#joy');
  const knobElement = joystickElement.firstElementChild as HTMLElement;
  const getJoystickCenter = () => {
    const bounds = joystickElement.getBoundingClientRect();
    return [bounds.left + bounds.width / 2, bounds.top + bounds.height / 2];
  };
  const grabJoystick = (pointerEvent: PointerEvent) => {
    if (!joystickElement.classList.contains('on')) {
      return false;
    }
    const center = getJoystickCenter();
    if (vectorLength(pointerEvent.clientX - center[0], pointerEvent.clientY - center[1]) < 76) {
      joystick.centerX = center[0];
      joystick.centerY = center[1];
      return true;
    }
    if (pointerEvent.clientX > innerWidth * 0.45 || pointerEvent.clientY < innerHeight * 0.5) {
      return false;
    }
    joystick.centerX = pointerEvent.clientX;
    joystick.centerY = pointerEvent.clientY;
    joystickElement.style.transform = `translate(${pointerEvent.clientX - center[0]}px,${pointerEvent.clientY - center[1]}px)`;
    return true;
  };
  const moveJoystick = (pointerEvent: PointerEvent) => {
    const dx = pointerEvent.clientX - joystick.centerX!;
    const dy = pointerEvent.clientY - joystick.centerY!;
    const pullLength = vectorLength(dx, dy);
    const knobRadius = 46;
    const pullScale = pullLength < 7 ? 0 : Math.min(1, pullLength / knobRadius) / pullLength;
    joystick.x = dx * pullScale;
    joystick.y = -dy * pullScale;
    joystick.run = pullLength > knobRadius * 1.45;
    const knobScale = Math.min(1, knobRadius / (pullLength || 1));
    knobElement.style.transform = `translate(${dx * knobScale}px,${dy * knobScale}px)`;
    joystickElement.classList.toggle('run', joystick.run);
    if (pullScale) {
      joystick.pulledSince = joystick.pulledSince || performance.now();
    }
  };
  const releaseJoystick = () => {
    joystick.id = null;
    joystick.x = joystick.y = 0;
    joystick.run = false;
    joystick.pulledSince = 0;
    joystickElement.style.transform = knobElement.style.transform = '';
    joystickElement.classList.remove('run');
  };
  return { grab: grabJoystick, move: moveJoystick, release: releaseJoystick };
}
