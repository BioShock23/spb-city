import { hooks } from '../../../game.js';
import { gs, renderPixelRatio, setSetting } from './graphics-settings.js';
import { createLookStick } from './look-stick.js';
import { createGraphicsPanel } from './graphics-panel.js';
import { queryElement } from '../boot/page-context.js';
import { isMobile, renderer, resizeRender } from '../render/webgl-renderer.js';
import { enterCity } from '../boot/enter-city.js';
import { applySettingChange, chooseQuality, frameCounters, qualityLevelState, requestedQuality } from '../boot/quality-level.js';
import { showToast, toggleHud, updateHud } from './hud.js';
import { drawCityMap, isMapOpen } from './city-map.js';
import { joystick, createJoystick } from './controls/joystick.js';
import { createSearchBox } from './controls/search-box.js';
import { setupActionButtons, setupMenuButtons, setupPanelButtons } from './controls/menu-buttons.js';
import { setupHoldButtons } from './controls/hold-buttons.js';
import { turnView, setupLookPointers } from './controls/look-pointers.js';
import { setupPointerRelease } from './controls/pointer-release.js';
import { setupHotkeys } from './controls/hotkeys.js';
import { setupMapGestures } from './controls/map-gestures.js';
import { setupBackButton } from './controls/back-button.js';
import { hideForbiddenButtons } from './controls/actions.js';
import { setupSavedWalk } from './controls/saved-walk.js';

export { joystick };

export let lookStick = null;

/** подписки кнопок, поиска, джойстика, мыши, клавиш, карты и кнопки назад: порядок вызовов задаёт порядок обработчиков */
export function setupControls() {
  qualityLevelState.graphicsPanel = createGraphicsPanel({
    touch: isMobile,
    getQualityLevel: () => requestedQuality,
    auto: () => qualityLevelState.frameGovernor.on,
    level: (level) => {
      chooseQuality(level);
      updateHud();
    },
    set: (settingKey, settingValue) => {
      setSetting(settingKey, settingValue, requestedQuality);
      if (settingKey == 'res') {
        qualityLevelState.resolutionScale = 1;
        qualityLevelState.economyLevel = 0;
        qualityLevelState.frameGovernor.reset();
      }
      applySettingChange(settingKey);
    },
    apply: applySettingChange,
    dpr: () => devicePixelRatio || 1,
    getSettingValue: (settingKey) => (settingKey == 'res' ? renderPixelRatio() : gs[settingKey]),
    hide: () => {
      toggleHud(false);
      showToast.wasHudHidden = 1;
    },
    watch: (isWatching) => {
      qualityLevelState.isWatchingStats = isWatching;
      renderer.info.autoReset = !isWatching;
    },
    stat: () => frameCounters,
  });
  const { searchInput, openResult, listen } = createSearchBox();
  setupActionButtons(openResult);
  listen();
  setupHoldButtons();
  setupMenuButtons();
  const gameCanvas = queryElement('#c');
  const joystickControl = createJoystick();
  const look = { drag: null };
  lookStick = createLookStick(queryElement('#eye'), turnView);
  hooks.offerLook(lookStick.drag);
  setupLookPointers({ gameCanvas, joystickControl, lookStick, look });
  setupPointerRelease({ joystickControl, lookStick, look });
  setupHotkeys(searchInput);
  addEventListener('resize', () => {
    resizeRender();
    if (isMapOpen) {
      drawCityMap();
    }
  });
  setupPanelButtons(gameCanvas);
  setupMapGestures();
  if (isMobile) {
    setupBackButton();
  }
  queryElement('#go').onclick = () => {
    enterCity(true);
  };
  if (hooks.allows('return')) {
    setupSavedWalk();
  }
  hideForbiddenButtons(hooks.allows);
}
