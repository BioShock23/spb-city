import { hooks } from '../../../../game.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { distanceOutsideCity } from '../../city/bounds.ts';
import { addressInFront, isWaterAt, streetNameAt } from '../../city/ground-height.ts';
import { isAirborne } from '../../player/air-modes.ts';
import { waterPlaceName } from '../../player/boat-mode.ts';
import { metroModeState } from '../../player/metro-mode.ts';
import { placementState, player } from '../../player/placement.ts';
import { VIEWPOINTS } from '../../city/viewpoints.ts';
import { drawCityMap, drawMinimap, isMapOpen } from '../../ui/city-map.ts';
import { joystick } from '../../ui/controls.ts';
import { hudState, updateHud, updatePlaceNote } from '../../ui/hud.ts';
import { floodState } from '../../water/flood.ts';
import { queryElement } from '../page-context.ts';
import { formatAddress } from './caption-text.ts';

/** подсказка джойстика гаснет, когда игрок освоил ход в этом режиме */
function learnJoystick() {
  const mode = placementState.playerMode;
  if (vectorLength(joystick.x, joystick.y) > 0.2 && !(joystick.ok[mode]! > 1.5)) {
    joystick.ok[mode] = (joystick.ok[mode] || 0) + 0.22;
    if (joystick.ok[mode] > 1.5) {
      document.body.classList.add('fam');
      updateHud();
    }
  }
}

const isOnRiver = () => floodState.waterLevel < 0.9 || isWaterAt(player.x, player.y);

/** где игрок: улица, крыша, станция, вода */
function describePlace(metroLabel: string[] | false | null | undefined) {
  if (metroLabel) {
    return metroLabel[0];
  }
  if (placementState.playerMode == 'roof') {
    return 'На крыше';
  }
  if (placementState.playerMode == 'top') {
    return 'Колоннада Исаакиевского собора';
  }
  if (placementState.playerMode == 'boat' && isOnRiver()) {
    return waterPlaceName();
  }
  return (
    streetNameAt(player.x, player.y) ||
    VIEWPOINTS.find((viewpoint) => vectorLength(viewpoint[1] - player.x, viewpoint[2] - player.y) < 130)?.[0] ||
    streetNameAt(player.x, player.y, 130)
  );
}

function describeRoofAddress() {
  const houseAddress = addressInFront(player.x, player.y);
  return houseAddress
    ? ['', [houseAddress[1], houseAddress[0] || streetNameAt(player.x, player.y)].filter(Boolean).join(' · ')]
    : ['', streetNameAt(player.x, player.y) || ''];
}

/** вторая строка: [адрес дома, дополнение] */
function describeDetails(metroLabel: string[] | false | null | undefined) {
  if (metroLabel) {
    return ['', metroLabel[1]];
  }
  switch (placementState.playerMode) {
    case 'roof':
      return describeRoofAddress();
    case 'walk':
    case 'tram':
      return addressInFront(player.x, player.y);
    case 'boat':
      return floodState.waterLevel > 0.9 && !isWaterAt(player.x, player.y) ? addressInFront(player.x, player.y) : '';
    default:
      return '';
  }
}

function showPlaceCaption() {
  if (placementState.playerMode == 'sub' && hudState.wasInMetroTrain != !!metroModeState.metro!.in) {
    hudState.wasInMetroTrain = !!metroModeState.metro!.in;
    updateHud();
  }
  const metroLabel = placementState.playerMode == 'sub' && metroModeState.metro!.label();
  const placeName = describePlace(metroLabel);
  const addressParts = describeDetails(metroLabel);
  const isOutside = () => distanceOutsideCity(player.x, player.y) > 0;
  queryElement('#street').textContent =
    isAirborne(placementState.playerMode) && player.eyeHeight > 90
      ? Math.round(player.eyeHeight) + (isOutside() ? ' м над полями' : ' м над городом')
      : placeName || (isOutside() && !isWaterAt(player.x, player.y) ? 'За городом' : '');
  queryElement('#house').textContent = formatAddress(placeName, addressParts);
}

/** подписи и миникарта, несколько раз в секунду */
export function stepCaptions() {
  learnJoystick();
  if (performance.now() > hudState.placeNoteHoldUntil) {
    updatePlaceNote();
  }
  if (placementState.hasEntered) {
    showPlaceCaption();
    drawMinimap();
    if (isMapOpen && hooks.battle) {
      drawCityMap();
    }
  }
}
