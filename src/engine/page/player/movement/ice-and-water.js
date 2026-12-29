import { showToast } from '../../ui/hud.js';
import { floodState } from '../../water/flood.js';
import { currentSky, dayStateState } from '../../weather/day-state.js';
import { player, setPlayerMode } from '../placement.js';
import { vehicleModesState } from '../vehicle-modes.js';

/** меняет сап на коньки, а их на катер, когда вода замёрзла, растаяла или поднялась */
export function changeSkaterForWeather() {
  if (vehicleModesState.skater.kind) {
    if (dayStateState.targetSky.win > 0.5) {
      showToast('Вода встала. Сап меняем на коньки');
      vehicleModesState.skater.start(player.x, player.y);
    } else if (floodState.waterLevel > -1) {
      showToast('На такой волне лучше катер');
      setPlayerMode('boat');
    }
  } else if ((dayStateState.targetSky.win < 0.5 && currentSky.win < 0.35) || floodState.waterLevel > -1) {
    showToast('Лёд растаял');
    setPlayerMode('boat');
  }
}
