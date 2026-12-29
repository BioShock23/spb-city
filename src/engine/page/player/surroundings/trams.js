import { trafficLightState } from '../../traffic/signals.js';
import { streetTrafficState } from '../../traffic/street-traffic.js';
import { groundHeightAt, streetNameAt } from '../../city/ground-height.js';
import { sharedUniforms } from '../../render/shared-uniforms.js';
import { showToast } from '../../ui/hud.js';
import { floodState } from '../../water/flood.js';
import { placementState, player } from '../placement.js';
import { stepTramRide, tramModeState } from '../tram-mode.js';
import { soundPan } from './sound-pan.js';

/** трамваи на улицах: светофоры, звонок, остановки, пассажиры, поездка игрока */
export function stepTrams(dt, citySound) {
  streetTrafficState.trams.signals ??= streetTrafficState.trafficSignals.list;
  streetTrafficState.trams.lightStateOf ??= (signal) => trafficLightState(sharedUniforms.uTime.value, signal);
  streetTrafficState.trams.step(
    floodState.waterLevel > 0 ? 0 : dt,
    player,
    placementState.playerMode == 'walk',
    groundHeightAt,
    (tram, isAtStop) => {
      citySound.tramBell(
        tram.in
          ? {
              distance: 9,
              x: player.x,
              y: player.y,
            }
          : tram,
        soundPan,
      );
      if (isAtStop) {
        const streetName = streetNameAt(tram.x, tram.y, 60);
        showToast('Остановка' + (streetName ? ': ' + streetName : ''));
      }
    },
  );
  tramModeState.tramPassengers.step(dt, floodState.waterLevel > -0.2);
  stepTramRide();
}
