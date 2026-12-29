import { vectorLength } from '../../../shared/math/vector-length.js';
import { trailerSessionState } from '../../cinema/trailer-session.js';
import { distanceOutsideCity } from '../../city/bounds.js';
import { addressInFront, isWaterAt, streetNameAt } from '../../city/ground-height.js';
import { photoSessionState } from '../../photo/photo-session.js';
import { waterPlaceName } from '../../player/boat-mode.js';
import { metroModeState } from '../../player/metro-mode.js';
import { placementState, player } from '../../player/placement.js';
import { vehicleModesState } from '../../player/vehicle-modes.js';
import { cityTour } from '../../tour/city-tour.js';
import { VIEWPOINTS } from '../../tour/viewpoints.js';
import { drawMinimap } from '../../ui/city-map.js';
import { joystick } from '../../ui/controls.js';
import { hudState, updateHud, updatePlaceNote } from '../../ui/hud.js';
import { floodState } from '../../water/flood.js';
import { queryElement } from '../page-context.js';

const isShooting = () =>
  (trailerSessionState.trailer && trailerSessionState.trailer.on) || (photoSessionState.photoMode && photoSessionState.photoMode.on);

/** подсказка джойстика гаснет, когда игрок освоил ход в этом режиме */
function learnJoystick() {
  const mode = placementState.playerMode;
  if (vectorLength(joystick.x, joystick.y) > 0.2 && !(joystick.ok[mode] > 1.5)) {
    joystick.ok[mode] = (joystick.ok[mode] || 0) + 0.22;
    if (joystick.ok[mode] > 1.5) {
      document.body.classList.add('fam');
      updateHud();
    }
  }
}

const isOnRiver = () => floodState.waterLevel < 0.9 || isWaterAt(player.x, player.y);

/** где игрок: улица, крыша, станция, вода */
function describePlace(metroLabel) {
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

const toKmh = (speed) => Math.round(speed * 3.6) + ' км/ч';

/** скорость параплана: вверх или вниз и вперёд */
export function formatFlight({ vz, v }) {
  return (vz > 0.15 ? 'вверх ' : vz < -0.15 ? 'вниз ' : 'ровно ') + Math.abs(vz).toFixed(1).replace('.', ',') + ' м/с · ' + toKmh(v);
}

function describeRoofAddress() {
  const houseAddress = addressInFront(player.x, player.y);
  return houseAddress
    ? ['', [houseAddress[1], houseAddress[0] || streetNameAt(player.x, player.y)].filter(Boolean).join(' · ')]
    : ['', streetNameAt(player.x, player.y) || ''];
}

/** вторая строка: [адрес дома, дополнение] или скорость */
function describeDetails(metroLabel) {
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
    case 'skate':
      return ['', toKmh(vehicleModesState.skater.v)];
    case 'wing':
      return ['', formatFlight(vehicleModesState.paraglider)];
    default:
      return '';
  }
}

/** название улицы в адресе не повторяется, если оно уже стоит строкой выше */
export function formatAddress(placeName, addressParts) {
  if (!addressParts) {
    return '';
  }
  const [address, details] = addressParts;
  const isSameStreet = placeName && address.startsWith(placeName + ', ');
  return [isSameStreet ? 'дом ' + address.slice(placeName.length + 2).replace(/ ?лит\.? ?/, ' лит. ') : address, details]
    .filter(Boolean)
    .join(' · ');
}

function showPlaceCaption() {
  if (placementState.playerMode == 'sub' && hudState.wasInMetroTrain != !!metroModeState.metro.in) {
    hudState.wasInMetroTrain = !!metroModeState.metro.in;
    updateHud();
  }
  const metroLabel = placementState.playerMode == 'sub' && metroModeState.metro.label();
  const placeName = describePlace(metroLabel);
  const addressParts = describeDetails(metroLabel);
  const isOutside = () => distanceOutsideCity(player.x, player.y) > 0;
  queryElement('#street').textContent =
    (placementState.playerMode == 'fly' && player.y3 > 90) || placementState.playerMode == 'wing'
      ? Math.round(player.y3) + (isOutside() ? ' м над полями' : ' м над городом')
      : placeName || (isOutside() && !isWaterAt(player.x, player.y) ? 'За городом' : '');
  queryElement('#house').textContent = formatAddress(placeName, addressParts);
}

/** подписи и миникарта, несколько раз в секунду */
export function stepCaptions() {
  learnJoystick();
  if (isShooting()) {
    return;
  }
  if (performance.now() > hudState.placeNoteHoldUntil) {
    updatePlaceNote();
  }
  if (cityTour) {
    drawMinimap();
  } else if (placementState.hasEntered) {
    showPlaceCaption();
    drawMinimap();
  }
}
