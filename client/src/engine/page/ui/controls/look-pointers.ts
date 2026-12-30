import { hooks } from '../../../../game.ts';
import { gs } from '../graphics-settings.ts';
import { placementState, player } from '../../player/placement.ts';
import { carState } from '../../player/vehicle-modes.ts';
import { toggleHud } from '../hud.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import { joystick } from './joystick.ts';
import type { JoystickControl } from './joystick.ts';
import type { LookStick } from '../look-stick.ts';

/** поворачивает взгляд на сдвиг указателя */
export const turnView = (dx: number, dy: number, sensitivity = 0.0021) => {
  sensitivity *= gs.sens * hooks.player.lookSpeed();
  carState.look = 0;
  player.yaw += dx * sensitivity;
  player.pitch = clamp(player.pitch - dy * sensitivity, -1.5, 1.5);
};

/** мышь и касания по игре: захват курсора, джойстик, взгляд */
/** откуда тянут взгляд; третьим номер пальца, у мыши его нет */
export interface LookDrag {
  drag: [x: number, y: number, pointerId?: number] | null;
}

export interface PointerControls {
  joystickControl: JoystickControl;
  lookStick: LookStick;
  look: LookDrag;
}

export function setupLookPointers({ gameCanvas, joystickControl, lookStick, look }: PointerControls & { gameCanvas: HTMLElement }) {
  gameCanvas.addEventListener('pointerdown', (pointerEvent) => {
    if (placementState.playerMode != 'intro') {
      if (!placementState.isHudVisible && pointerEvent.pointerType != 'mouse') {
        toggleHud(true);
      }

      if (pointerEvent.pointerType == 'mouse') {
        if (!document.pointerLockElement && gameCanvas.requestPointerLock) {
          const lockRequest = gameCanvas.requestPointerLock();
          if (lockRequest && lockRequest.catch) {
            lockRequest.catch(() => {});
          }
        }
        look.drag = [pointerEvent.clientX, pointerEvent.clientY];
      } else if (joystickControl.grab(pointerEvent)) {
        if (joystick.id != null) {
          const previousCenter = [joystick.centerX, joystick.centerY];
          joystickControl.release();
          if (!joystickControl.grab(pointerEvent)) {
            [joystick.centerX, joystick.centerY] = previousCenter;
          }
        }
        joystick.id = pointerEvent.pointerId;
        joystickControl.move(pointerEvent);
      } else if (!lookStick.at(pointerEvent)) {
        look.drag = [pointerEvent.clientX, pointerEvent.clientY, pointerEvent.pointerId];
      }
    }
  });
  addEventListener('pointermove', (pointerEvent) => {
    if (document.pointerLockElement) {
      return turnView(pointerEvent.movementX, pointerEvent.movementY);
    }
    if (joystick.id === pointerEvent.pointerId) {
      joystickControl.move(pointerEvent);
    } else if (lookStick.id === pointerEvent.pointerId) {
      lookStick.set(pointerEvent);
    } else if (look.drag && (look.drag[2] === undefined || look.drag[2] == pointerEvent.pointerId)) {
      if (look.drag[2] !== undefined) {
        lookStick.drag(pointerEvent.clientX - look.drag[0], pointerEvent.clientY - look.drag[1]);
      } else {
        turnView(look.drag[0] - pointerEvent.clientX, look.drag[1] - pointerEvent.clientY, 0.004);
      }
      look.drag[0] = pointerEvent.clientX;
      look.drag[1] = pointerEvent.clientY;
    }
  });
  for (const eventName of ['pointerup', 'pointercancel'] as const) {
    addEventListener(eventName, (pointerEvent) => {
      if (joystick.id === pointerEvent.pointerId) {
        joystickControl.release();
      } else if (lookStick.id === pointerEvent.pointerId) {
        lookStick.off();
      } else if (!look.drag || look.drag[2] === undefined || look.drag[2] == pointerEvent.pointerId) {
        look.drag = null;
      }
    });
  }
}
