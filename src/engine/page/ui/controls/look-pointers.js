import { hooks } from '../../../../game.js';
import { gs } from '../graphics-settings.js';
import { placementState, player } from '../../player/placement.js';
import { carState } from '../../player/vehicle-modes.js';
import { movementState } from '../../player/movement.js';
import { toggleHud } from '../hud.js';
import { stopTrailer, trailerSessionState } from '../../cinema/trailer-session.js';
import { photoSessionState } from '../../photo/photo-session.js';
import { cityTour, stopTour } from '../../tour/city-tour.js';
import { clamp } from '../../../shared/math/scalar.js';
import { joystick } from './joystick.js';

/** поворачивает взгляд на сдвиг указателя */
export const turnView = (dx, dy, sensitivity = 0.0021) => {
  sensitivity *= gs.sens * hooks.player.lookSpeed();
  carState.look = 0;
  player.yaw += dx * sensitivity;
  player.pitch = clamp(player.pitch - dy * sensitivity, -1.5, 1.5);
};

/** мышь и касания по игре: захват курсора, джойстик, взгляд, фоторежим */
export function setupLookPointers({ gameCanvas, joystickControl, lookStick, look }) {
  gameCanvas.addEventListener('pointerdown', (pointerEvent) => {
    if (trailerSessionState.trailer && trailerSessionState.trailer.on) {
      return stopTrailer();
    }
    if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      return photoSessionState.photoMode.down(pointerEvent);
    }
    if (placementState.playerMode != 'intro') {
      if (!placementState.isHudVisible && pointerEvent.pointerType != 'mouse') {
        toggleHud(true);
      }
      if (cityTour) {
        if (cityTour.go == null) {
          stopTour(1);
        }
        return;
      }
      if (pointerEvent.pointerType == 'mouse') {
        if (document.pointerLockElement && pointerEvent.button == 0 && movementState.throwing) {
          movementState.throwing.toss();
        }
        if (!document.pointerLockElement && gameCanvas.requestPointerLock) {
          const lockRequest = gameCanvas.requestPointerLock();
          if (lockRequest && lockRequest.catch) {
            lockRequest.catch(() => {});
          }
        }
        look.drag = [pointerEvent.clientX, pointerEvent.clientY];
      } else if (joystickControl.grab(pointerEvent)) {
        if (joystick.id != null) {
          const previousCenter = [joystick.ox, joystick.oy];
          joystickControl.release();
          if (!joystickControl.grab(pointerEvent)) {
            [joystick.ox, joystick.oy] = previousCenter;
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
    if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      return photoSessionState.photoMode.move(pointerEvent);
    }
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
  gameCanvas.addEventListener(
    'wheel',
    (wheelEvent) => {
      if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
        wheelEvent.preventDefault();
        photoSessionState.photoMode.wheel(wheelEvent);
      }
    },
    {
      passive: false,
    },
  );
  for (const eventName of ['pointerup', 'pointercancel']) {
    addEventListener(eventName, (pointerEvent) => {
      if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
        photoSessionState.photoMode.up(pointerEvent);
      }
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
