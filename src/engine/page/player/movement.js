import { hooks } from '../../../game.js';
import { vectorLength } from '../../shared/math/vector-length.js';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } from '../../shared/city/grid.js';
import { TRAM_DOOR_Z } from '../people/tram-passengers.js';
import { currentSky, dayStateState } from '../weather/day-state.js';
import { streetTrafficState } from '../traffic/street-traffic.js';
import { flyVelocity, placementState, player, setPlayerMode } from './placement.js';
import { isInsideBuilding, pushOutOfWalls } from './collision.js';
import { groundHeightAt, isWaterAt } from '../city/ground-height.js';
import { canBoatBeAt, floodState } from '../water/flood.js';
import { boatModeState, freeWaterAhead, pushBoatOffShips } from './boat-mode.js';
import { moveOnColonnade, roofWalker } from './roof-mode.js';
import { playerCar, vehicleModesState } from './vehicle-modes.js';
import { showToast, updateHud } from '../ui/hud.js';
import { cityEdge, citySound } from './surroundings.js';
import { leaveTram, riddenTram, salonPosition } from './tram-mode.js';
import { metroModeState } from './metro-mode.js';
import { joystick } from '../ui/controls.js';
import { clamp, lerp } from '../../shared/math/scalar.js';
import { Vector3 } from 'three';

export const movementState = {
  throwing: null,
  effects: null,
  locomotion: null,
};

/** двигает игрока по клавишам в текущем режиме */
export function movePlayer(dt) {
  const forward =
    (placementState.pressedKeys.KeyW || placementState.pressedKeys.ArrowUp ? 1 : 0) -
    (placementState.pressedKeys.KeyS || placementState.pressedKeys.ArrowDown ? 1 : 0) +
    (joystick.y || 0);
  const sideways =
    (placementState.pressedKeys.KeyD || placementState.pressedKeys.ArrowRight ? 1 : 0) -
    (placementState.pressedKeys.KeyA || placementState.pressedKeys.ArrowLeft ? 1 : 0) +
    (joystick.x || 0);
  const isFast = placementState.pressedKeys.ShiftLeft || placementState.pressedKeys.ShiftRight || joystick.run;
  const yawCos = Math.cos(player.yaw);
  const yawSin = Math.sin(player.yaw);
  if (cityEdge && placementState.playerMode != 'sub') {
    dt *=
      placementState.playerMode == 'walk' || placementState.playerMode == 'fly'
        ? cityEdge.slow(yawSin * forward + yawCos * sideways, yawCos * forward - yawSin * sideways)
        : cityEdge.slow(yawSin * (forward || 1), yawCos * (forward || 1));
  }
  if (placementState.playerMode == 'walk') {
    movementState.locomotion.walk(
      dt,
      forward * hooks.player.walkSpeed(),
      sideways * hooks.player.walkSpeed(),
      hooks.player.running(isFast, forward),
      placementState.pressedKeys,
    );
  } else if (placementState.playerMode == 'boat') {
    boatModeState.boatSpeed += (forward * (isFast ? 17 : 9) - boatModeState.boatSpeed) * Math.min(1, dt * 0.7);
    const previousSpeed = boatModeState.boatSpeed;
    player.boatYaw = player.boatYaw ?? player.yaw;
    let turn =
      dt *
      (player.tr = lerp(player.tr || 0, sideways * 0.85 * clamp(Math.abs(boatModeState.boatSpeed) / 4, 0.6, 1), 1 - Math.exp(-dt * 8)));
    if (!forward || vectorLength(player.x - (player.sx ?? 1000000000), player.y - player.sy) > 2.5) {
      player.sx = player.x;
      player.sy = player.y;
      player.st = 0;
    } else if ((player.st = (player.st || 0) + dt) > 1.2) {
      let bestRun = 0;
      let bestHeading = player.boatYaw;
      for (let i = 0; i < 24; i++) {
        const heading = i * 0.2618;
        const run = freeWaterAhead(player.x, player.y, heading, 90) + 4 * Math.cos(heading - player.boatYaw);
        if (run > bestRun) {
          bestRun = run;
          bestHeading = heading;
        }
      }
      player.esc = [bestHeading, 3.5];
      player.st = 0;
    }
    if (player.esc) {
      const turnLeft = Math.atan2(Math.sin(player.esc[0] - player.boatYaw), Math.cos(player.esc[0] - player.boatYaw));
      turn = clamp(turnLeft, -dt * 1.7, dt * 1.7);
      player.esc[1] -= dt;
      if (player.esc[1] < 0 || !forward) {
        player.esc = null;
      } else if (Math.abs(turnLeft) < 0.5) {
        const aheadX = player.x + Math.sin(player.boatYaw) * dt * 4;
        const aheadY = player.y + Math.cos(player.boatYaw) * dt * 4;
        if (canBoatBeAt(aheadX, aheadY) && !isInsideBuilding(aheadX, aheadY)) {
          player.x = aheadX;
          player.y = aheadY;
        }
        boatModeState.boatSpeed = Math.max(boatModeState.boatSpeed, 2);
      } else {
        boatModeState.boatSpeed *= Math.exp(-dt * 4);
      }
    }
    player.boatYaw += turn;
    player.yaw += turn;
    const boatSin = Math.sin(player.boatYaw);
    const boatCos = Math.cos(player.boatYaw);
    const hullPoints = [
      [0, 0],
      [3.6, 0],
      [-3, 1.2],
      [-3, -1.2],
      [1, 1.3],
      [1, -1.3],
    ];
    const hullPointAt = (x, y, [along, across]) => [x + boatSin * along + boatCos * across, y + boatCos * along - boatSin * across];
    const countBlockedPoints = (x, y) =>
      hullPoints.reduce((blockedCount, hullPoint) => blockedCount + !canBoatBeAt(...hullPointAt(x, y, hullPoint)), 0);
    let nextX = player.x + boatSin * boatModeState.boatSpeed * dt;
    let nextY = player.y + boatCos * boatModeState.boatSpeed * dt;
    let blockedPoints = countBlockedPoints(nextX, nextY);
    if (blockedPoints && floodState.waterLevel > 0.9) {
      let pushX = 0;
      let pushY = 0;
      for (const hullPoint of hullPoints) {
        const worldPoint = hullPointAt(nextX, nextY, hullPoint);
        const pushedPoint = pushOutOfWalls(worldPoint[0], worldPoint[1], 0.56);
        pushX += pushedPoint[0] - worldPoint[0];
        pushY += pushedPoint[1] - worldPoint[1];
      }
      const pushLength = vectorLength(pushX, pushY);
      const pushScale = pushLength > 0.25 ? 0.25 / pushLength : 1;
      if (pushLength > 0.0001 && !isInsideBuilding(nextX + pushX * pushScale, nextY + pushY * pushScale)) {
        const blockedAfterPush = countBlockedPoints(nextX + pushX * pushScale, nextY + pushY * pushScale);
        if (blockedAfterPush <= blockedPoints) {
          nextX += pushX * pushScale;
          nextY += pushY * pushScale;
          blockedPoints = blockedAfterPush;
          boatModeState.boatSpeed *= 1 - Math.min(1, dt * 1.5);
        }
      }
    }
    if (blockedPoints && floodState.waterLevel < 0.9) {
      let shoreX = 0;
      let shoreY = 0;
      for (const hullPoint of hullPoints) {
        const worldPoint = hullPointAt(nextX, nextY, hullPoint);
        if (!canBoatBeAt(...worldPoint)) {
          t: for (const probeRadius of [0.5, 1, 2, 4]) {
            for (let probeIndex = 0; probeIndex < 12; probeIndex++) {
              const probeX = Math.cos(probeIndex * 0.5236) * probeRadius;
              const probeY = Math.sin(probeIndex * 0.5236) * probeRadius;
              if (canBoatBeAt(worldPoint[0] + probeX, worldPoint[1] + probeY)) {
                shoreX += probeX;
                shoreY += probeY;
                break t;
              }
            }
          }
        }
      }
      const shoreLength = vectorLength(shoreX, shoreY);
      if (shoreLength > 0.001) {
        const smoothing = player.side && player.wn ? Math.exp(-dt * 9) : 0;
        let normalX = lerp(shoreX / shoreLength, player.wn?.[0] || 0, smoothing);
        let normalY = lerp(shoreY / shoreLength, player.wn?.[1] || 0, smoothing);
        {
          const normalLength = vectorLength(normalX, normalY) || 1;
          normalX /= normalLength;
          normalY /= normalLength;
          player.wn = [normalX, normalY];
        }
        {
          const intoShore = (nextX - player.x) * normalX + (nextY - player.y) * normalY;
          if (intoShore < 0) {
            nextX -= normalX * intoShore;
            nextY -= normalY * intoShore;
          }
        }
        const headingAlongNormal = boatSin * normalX + boatCos * normalY;
        const turnSide =
          (boatSin - normalX * headingAlongNormal + normalX * 0.5) * boatCos -
          (boatCos - normalY * headingAlongNormal + normalY * 0.5) * boatSin;
        if (!player.side) {
          player.side = Math.abs(turnSide) > 0.12 ? Math.sign(turnSide) : Math.sign(sideways) || 1;
        }
        if (boatModeState.boatSpeed > 0 && headingAlongNormal < 0.1) {
          const turnStep = player.side * dt * 1.3;
          player.boatYaw += turnStep;
          player.yaw += turnStep;
        }
        const pushStep = Math.min(dt * 1.1, shoreLength);
        blockedPoints = countBlockedPoints(nextX, nextY);
        if (blockedPoints && countBlockedPoints(nextX + normalX * pushStep, nextY + normalY * pushStep) <= blockedPoints) {
          nextX += normalX * pushStep;
          nextY += normalY * pushStep;
          blockedPoints = countBlockedPoints(nextX, nextY);
        }
        if (headingAlongNormal < 0) {
          boatModeState.boatSpeed *= Math.exp(-dt * 2.2 * -headingAlongNormal);
        }
      }
    } else {
      player.side = 0;
    }
    if (!blockedPoints || (blockedPoints <= countBlockedPoints(player.x, player.y) && !isInsideBuilding(nextX, nextY))) {
      player.x = nextX;
      player.y = nextY;
    } else {
      boatModeState.boatSpeed *= floodState.waterLevel > 0.9 ? -0.35 : Math.exp(-dt * 3);
    }
    const isHit = pushBoatOffShips(dt) || blockedPoints;
    const impactSpeed = isHit && !player.hw ? Math.abs(previousSpeed) : 0;
    player.hw = isHit ? 0.4 : Math.max(0, (player.hw || 0) - dt);
    if (impactSpeed > 3) {
      boatModeState.boatSpeed = -previousSpeed * 0.22;
    }
    movementState.locomotion.boat(dt, boatModeState.boatSpeed, sideways, impactSpeed, streetTrafficState.ships);
  } else if (placementState.playerMode == 'roof') {
    const wasAirborne = roofWalker.air;
    if (roofWalker.move(dt, forward, sideways, isFast)) {
      placementState.playerMode = 'walk';
      player.g = groundHeightAt(player.x, player.y, 30) ?? 0.15;
      player.air = true;
      updateHud();
      showToast('Вниз вышло быстрее, чем по лестнице');
    } else if (wasAirborne && !roofWalker.air) {
      hooks.player.land(roofWalker.hit);
    }
    if (wasAirborne && !roofWalker.air && citySound.bump && roofWalker.hit > 5) {
      citySound.bump(0.25);
    }
  } else if (placementState.playerMode == 'sub') {
    metroModeState.metro.move(dt, clamp(forward, -1, 1), clamp(sideways, -1, 1), isFast);
  } else if (placementState.playerMode == 'top') {
    const inputLength = Math.max(1, vectorLength(forward, sideways));
    const step = ((isFast ? 5 : 2) / inputLength) * dt;
    const previousX = player.x;
    const previousY = player.y;
    moveOnColonnade((yawSin * forward + yawCos * sideways) * step, (yawCos * forward - yawSin * sideways) * step);
    const walkedDistance = vectorLength(player.x - previousX, player.y - previousY);
    player.bob += walkedDistance * 1.75;
    player.y3 = 46.72;
    player.ry = 46.72 + Math.abs(Math.sin(player.bob)) * 0.04 * Math.min(1, walkedDistance / dt / 2);
  } else if (placementState.playerMode == 'tram') {
    const lookAngle = player.yaw - (player.rx ?? player.yaw);
    const step = (isFast ? 3 : 1.5) * dt;
    salonPosition[1] = clamp(salonPosition[1] + (Math.cos(lookAngle) * forward - Math.sin(lookAngle) * sideways) * step, -5.6, 5.15);
    const isAtOpenDoor = riddenTram?.dr > 0.7 && TRAM_DOOR_Z.some((doorZ) => Math.abs(salonPosition[1] - doorZ) < 0.5);
    salonPosition[0] = clamp(
      salonPosition[0] + (Math.sin(lookAngle) * forward + Math.cos(lookAngle) * sideways) * step,
      -0.38,
      isAtOpenDoor ? 1.4 : Math.max(0.38, salonPosition[0] - dt * 2),
    );
    if (salonPosition[0] > 1.2) {
      salonPosition[0] = 0.38;
      leaveTram();
    }
  } else if (placementState.playerMode == 'car') {
    playerCar.step(
      dt,
      clamp(
        (placementState.pressedKeys.KeyW || placementState.pressedKeys.ArrowUp || placementState.pressedKeys.Gas ? 1 : 0) -
          (placementState.pressedKeys.KeyS || placementState.pressedKeys.ArrowDown || placementState.pressedKeys.Brk ? 1 : 0),
        -1,
        1,
      ),
      clamp(sideways, -1, 1),
      placementState.pressedKeys,
    );
  } else if (placementState.playerMode == 'wing') {
    vehicleModesState.paraglider.step(dt, forward, sideways);
  } else if (placementState.playerMode == 'skate') {
    vehicleModesState.skater.step(dt, forward, sideways, isFast, placementState.pressedKeys.Space);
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
  } else if (placementState.playerMode == 'fly') {
    const flySpeed = (isFast ? 4 : 1) * clamp(player.y3 * 0.55, 14, 260);
    const pitchCos = Math.cos(player.pitch);
    const climb =
      (placementState.pressedKeys.Space ? 1 : 0) -
      (placementState.pressedKeys.KeyC || placementState.pressedKeys.ControlLeft || placementState.pressedKeys.Down ? 1 : 0);
    const targetVelocity = new Vector3(
      (yawSin * forward * pitchCos + yawCos * sideways) * flySpeed,
      (Math.sin(player.pitch) * forward + climb * 0.7) * flySpeed,
      (yawCos * forward * pitchCos - yawSin * sideways) * flySpeed,
    );
    flyVelocity.lerp(targetVelocity, Math.min(1, dt * 3.5));
    player.x += flyVelocity.x * dt;
    player.y += flyVelocity.z * dt;
    player.y3 += flyVelocity.y * dt;
    const minHeight = Math.max(floodState.waterLevel + 1.2, isWaterAt(player.x, player.y) ? -1 : 1.7);
    player.y3 = clamp(player.y3, minHeight, 3500);
    player.ry = player.y3;
  }
  player.x = clamp(player.x, CITY_MIN_X - 3200, CITY_MIN_X + TILE_COLUMNS * TILE_SIZE + 3200);
  player.y = clamp(player.y, CITY_MIN_Y - 3200, CITY_MIN_Y + TILE_ROWS * TILE_SIZE + 3200);
}
