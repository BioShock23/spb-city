import { placementState, player } from '../../player/placement.js';
import { LITE_DEFINE, WET_GROUND_DEFINE, swapShaderDefines } from '../../render/materials.js';
import { requestShader, shaderQueueState } from '../../render/shader-queue.js';
import { isMobile, mustCompileInSequence } from '../../render/webgl-renderer.js';
import { genericFragment, genericVertex } from '../../shaders/main.js';
import { wallFragment, wallVertex } from '../../shaders/wall.js';
import { isWallShaderFull, tileAssemblyState, upgradeWalls, wallDefines, wallDefinesForQuality } from '../../tiles/tile-assembly.js';
import { cityTour } from '../../tour/city-tour.js';
import { carFragment, carVertex } from '../../traffic/car-rendering.js';
import { joystick } from '../../ui/controls.js';
import { coverBriefly, isVeilUp } from '../enter-city.js';
import { qualityLevel } from '../quality-level.js';

/** переход на полный шейдер стен ждёт остановки игрока, но не дольше трёх попыток */
function upgradeWallsWhenStill(requestedDefines, attempt = 0, previousYaw = player.yaw) {
  if (requestedDefines != wallDefinesForQuality() || (isWallShaderFull && wallDefines == requestedDefines)) {
    return;
  }
  const isMoving = joystick.t || Object.values(placementState.pressedKeys).some(Boolean) || Math.abs(previousYaw - player.yaw) > 0.003;
  if (isMoving && attempt < 3) {
    setTimeout(() => upgradeWallsWhenStill(requestedDefines, attempt + 1, player.yaw), 300);
    return;
  }
  if (!isMoving && !isVeilUp && !placementState.pendingJump && !cityTour) {
    coverBriefly();
  }
  upgradeWalls();
}

function requestWallUpgrade() {
  const wallDefines = wallDefinesForQuality();
  const ticket = requestShader(wallVertex, wallFragment, wallDefines);
  ticket.h = 1.5;
  if (ticket.r) {
    upgradeWallsWhenStill(wallDefines);
  } else {
    ticket.f = () => upgradeWallsWhenStill(wallDefines);
  }
}

/** разрешает переход от лёгких шейдеров стен, земли и машин к полным */
export function allowWallUpgrades() {
  tileAssemblyState.onWallUpgradeDrawn = requestWallUpgrade;
  tileAssemblyState.pendingWallUpgrade = () => {
    tileAssemblyState.pendingWallUpgrade = null;
    swapShaderDefines(genericVertex, genericFragment, WET_GROUND_DEFINE, '#define WETR\n', 0.9);
    swapShaderDefines(carVertex, carFragment, LITE_DEFINE, '', 0.8);
    tileAssemblyState.onWallUpgradeDrawn();
  };
  shaderQueueState.isBootCompile = false;
  if (qualityLevel || (!mustCompileInSequence && !isMobile)) {
    tileAssemblyState.pendingWallUpgrade();
  }
}
