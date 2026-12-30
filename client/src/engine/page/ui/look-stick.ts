import { vectorLength } from '../../shared/math/vector-length.ts';
import { gs } from './graphics-settings.ts';

/** стик обзора для касаний */
export type LookStick = ReturnType<typeof createLookStick>;

export function createLookStick(pad: HTMLElement, rotateView: (dx: number, dy: number, sensitivity?: number) => void) {
  const knob = pad.firstElementChild as HTMLElement;
  const STICK_RADIUS = 44;
  let pointerId: number | null = null;
  let centerX = 0;
  let centerY = 0;
  let targetX = 0;
  let targetY = 0;
  let x = 0;
  let y = 0;
  const release = () => {
    pointerId = null;
    targetX = targetY = 0;
    knob.style.transform = '';
    pad.classList.remove('run');
  };
  const moveStick = (pointer: PointerEvent) => {
    const dx = pointer.clientX - centerX;
    const dy = pointer.clientY - centerY;
    const distance = vectorLength(dx, dy);
    const push = distance < 6 ? 0 : Math.min(1, (distance - 6) / (STICK_RADIUS - 6));
    const clampScale = Math.min(1, STICK_RADIUS / (distance || 1));
    targetX = distance ? (dx / distance) * push * push * 0.55 + (dx / distance) * push * 0.45 : 0;
    targetY = distance ? (dy / distance) * push * push * 0.55 + (dy / distance) * push * 0.45 : 0;
    knob.style.transform = `translate(${dx * clampScale}px,${dy * clampScale}px)`;
  };
  return {
    get id() {
      return pointerId;
    },
    get on() {
      return pointerId != null;
    },
    off: release,
    set: moveStick,
    drag: (dx: number, dy: number) => {
      const sign = gs.inv ? -1 : 1;
      rotateView(dx * sign, dy * sign, 0.0046);
    },
    at(pointer: PointerEvent) {
      if (pointerId != null || !pad.classList.contains('on')) {
        return false;
      }
      const rect = pad.getBoundingClientRect();
      const middleX = rect.left + rect.width / 2;
      const middleY = rect.top + rect.height / 2;
      if (!rect.width || vectorLength(pointer.clientX - middleX, pointer.clientY - middleY) > rect.width * 0.6) {
        return false;
      }
      pointerId = pointer.pointerId;
      centerX = middleX;
      centerY = middleY;
      moveStick(pointer);
      return true;
    },
    step(dt: number) {
      const ease = 1 - Math.exp(-dt * 16);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      if (Math.abs(x) + Math.abs(y) < 0.002) {
        return;
      }
      const sign = gs.inv ? -1 : 1;
      rotateView(x * 2.6 * dt * sign, y * 1.5 * dt * sign, 1);
    },
  };
}
