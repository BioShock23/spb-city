import { qualityLevelState } from '../../boot/quality-level.js';
import { placementState } from '../../player/placement.js';
import { toggleHud } from '../hud.js';
import { isMapOpen, toggleCityMap } from '../city-map.js';
import { pressHotkey } from './hotkey-actions.js';

/** клавиатура: кому достаётся нажатие и какие клавиши зажаты */
export function setupHotkeys(searchInput) {
  addEventListener('keydown', (keyEvent) => {
    if (keyEvent.target == searchInput || qualityLevelState.graphicsPanel.own(keyEvent)) {
      return;
    }
    const keyCode = keyEvent.code;

    if (!(keyCode == 'Escape' && (placementState.isHudVisible ? qualityLevelState.graphicsPanel.esc() : (toggleHud(true), 1)))) {
      if (keyCode == 'Escape' && isMapOpen) {
        return toggleCityMap(false);
      }
      if (!(keyEvent.ctrlKey || keyEvent.metaKey || keyEvent.altKey)) {
        if (['Space', 'ArrowUp', 'ArrowDown'].includes(keyCode)) {
          keyEvent.preventDefault();
        }
        if (!keyEvent.repeat && pressHotkey(keyEvent, searchInput)) {
          return;
        }
        placementState.pressedKeys[keyCode] = true;
      }
    }
  });
  addEventListener('keyup', (keyEvent) => {
    placementState.pressedKeys[keyEvent.code] = false;
  });
  addEventListener('blur', () => (placementState.pressedKeys = {}));
}
