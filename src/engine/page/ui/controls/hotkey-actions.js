import { timeOfDayPresets } from '../../render/time-of-day.js';
import { queryElement } from '../../boot/page-context.js';
import { dayStateState, setRain, setTimeOfDay } from '../../weather/day-state.js';
import { enterCity } from '../../boot/enter-city.js';
import { qualityLevelState } from '../../boot/quality-level.js';
import { placementState, player, requestMode } from '../../player/placement.js';
import { togglePalaceBridge } from '../../city/ground-height.js';
import { toggleFlood } from '../../water/flood.js';
import { roofModeState } from '../../player/roof-mode.js';
import { isCarEnabled, playerCar, returnCarToRoad } from '../../player/vehicle-modes.js';
import { movementState } from '../../player/movement.js';
import { showToast, toggleHud } from '../hud.js';
import { citySound } from '../../player/surroundings.js';
import { landmarkLabelsState } from '../landmark-labels.js';
import { doNearbyAction, riddenTram, tramModeState } from '../../player/tram-mode.js';
import { enterMetro, metroModeState } from '../../player/metro-mode.js';
import { toggleCityMap } from '../city-map.js';
import { openPhotoMode } from '../../photo/photo-session.js';
import { toggleFireworks } from '../../places/river-festival.js';

/** клавиши смены режима: машина, полёт, пешком, катер, крыши, параплан, скейт */
const pressModeHotkey = (keyCode) => {
  if (keyCode == 'KeyZ' && isCarEnabled) {
    enterCity();
    requestMode(placementState.playerMode == 'car' ? 'walk' : 'car');
  }
  if (keyCode == 'KeyF') {
    enterCity();
    requestMode(placementState.playerMode == 'fly' || placementState.playerMode == 'wing' ? 'walk' : 'fly');
  }
  if (keyCode == 'KeyG') {
    enterCity();
    requestMode('walk');
  }
  if (keyCode == 'KeyB') {
    enterCity();
    requestMode(placementState.playerMode == 'boat' ? 'walk' : 'boat');
  }
  if (keyCode == 'KeyK') {
    enterCity();
    requestMode(placementState.playerMode == 'roof' ? 'walk' : 'roof');
  }
  if (keyCode == 'KeyX') {
    enterCity();
    requestMode('wing');
  }
  if (keyCode == 'KeyI') {
    enterCity();
    requestMode('skate');
  }
};

/** клавиши города и интерфейса: карта, время, мост, салют, погода, звук, панели */
const pressCityHotkey = (keyCode) => {
  if (keyCode == 'KeyM') {
    toggleCityMap();
  }
  if (keyCode == 'KeyT') {
    const timeKeys = Object.keys(timeOfDayPresets);
    setTimeOfDay(timeKeys[(timeKeys.indexOf(dayStateState.timeOfDayKey) + 1) % timeKeys.length]);
    showToast(dayStateState.targetSky.n);
  }
  if (keyCode == 'KeyN') {
    togglePalaceBridge();
  }
  if (keyCode == 'KeyY') {
    toggleFireworks();
  }
  if (keyCode == 'KeyP' && placementState.hasEntered) {
    openPhotoMode();
  }
  if (keyCode == 'KeyR') {
    setRain();
  }
  if (keyCode == 'KeyU') {
    enterCity();
    toggleFlood();
  }
  if (
    keyCode == 'KeyL' &&
    (placementState.playerMode == 'fly' ||
      placementState.playerMode == 'top' ||
      placementState.playerMode == 'roof' ||
      placementState.playerMode == 'wing')
  ) {
    landmarkLabelsState.areLabelsOn = !landmarkLabelsState.areLabelsOn;
  }
  if (keyCode == 'KeyV') {
    citySound.start();
    queryElement('#bsnd').classList.toggle('on', citySound.toggle());
  }
  if (keyCode == 'KeyH') {
    toggleHud();
  }
  if (keyCode == 'KeyO') {
    qualityLevelState.graphicsPanel.open();
  }
};

/** клавиши действий на месте, true: нажатие потрачено и клавиша зажатой не считается */
const pressActionHotkey = (keyEvent, searchInput) => {
  const keyCode = keyEvent.code;
  if (placementState.playerMode == 'car') {
    if (keyCode == 'KeyQ' || keyCode == 'KeyE') {
      playerCar.sigSet(keyCode == 'KeyQ' ? 4 : 2);
      return true;
    }
    if (keyCode == 'Backspace') {
      keyEvent.preventDefault();
      returnCarToRoad();
      return true;
    }
  }
  if (
    keyCode == 'KeyE' &&
    (riddenTram ||
      tramModeState.tramNearby ||
      roofModeState.isNearColonnade ||
      placementState.playerMode == 'top' ||
      placementState.playerMode == 'sub' ||
      placementState.playerMode == 'roof')
  ) {
    keyEvent.preventDefault();
    doNearbyAction();
    return true;
  }
  if (keyCode == 'KeyE' && metroModeState.metroNearby) {
    keyEvent.preventDefault();
    enterMetro(metroModeState.metroNearby);
    return true;
  }
  if (keyCode == 'Slash' || (keyCode == 'Enter' && placementState.hasEntered)) {
    keyEvent.preventDefault();
    document.exitPointerLock();
    searchInput.focus();
  }
  if (keyCode == 'Space' && placementState.playerMode == 'walk') {
    player.jq = 1;
  }
  if (keyCode == 'KeyQ' && placementState.hasEntered) {
    enterCity();
    if (movementState.throwing) {
      movementState.throwing.toss();
    }
  }
  return false;
};

/** выполняет действие клавиши, true: нажатие потрачено и клавиша зажатой не считается */
export function pressHotkey(keyEvent, searchInput) {
  pressModeHotkey(keyEvent.code);
  pressCityHotkey(keyEvent.code);
  return pressActionHotkey(keyEvent, searchInput);
}
