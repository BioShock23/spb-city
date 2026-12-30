import { trafficLightState } from '../../traffic/signals.ts';
import { streetTrafficState } from '../../traffic/street-traffic.ts';
import { groundHeightAt, streetNameAt } from '../../city/ground-height.ts';
import { sharedUniforms } from '../../render/shared-uniforms.ts';
import { showToast } from '../../ui/hud.ts';
import { floodState } from '../../water/flood.ts';
import { placementState, player } from '../placement.ts';
import { stepTramRide, tramModeState } from '../tram-mode.ts';
import { soundPan } from './sound-pan.ts';
import type { CitySound } from '../../audio/city-sound.ts';

/** трамваи на улицах: светофоры, звонок, остановки, пассажиры, поездка игрока */
export function stepTrams(dt: number, citySound: CitySound) {
  streetTrafficState.trams.signals ??= streetTrafficState.trafficSignals.list;
  streetTrafficState.trams.lightStateOf ??= (signal: number) => trafficLightState(sharedUniforms.uTime.value, signal);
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
