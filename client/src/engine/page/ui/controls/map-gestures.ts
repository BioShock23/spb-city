import { hooks } from '../../../../game.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { CITY_MIN_X, CITY_MIN_Y, TILE_ROWS, TILE_SIZE } from '../../../shared/city/grid.ts';
import { queryElement } from '../../boot/page-context.ts';
import { enterCity } from '../../boot/enter-city.ts';
import { goToPlace, jumpWhenReady, placePlayer, placementState, player } from '../../player/placement.ts';
import { updateHud } from '../hud.ts';
import { cityMapState, drawCityMap, mapPins, mapPixelsPerMeter, toggleCityMap } from '../city-map.ts';
import { clamp } from '../../../shared/math/scalar.ts';

/** карта города: перетаскивание, щипок, колёсико, переход по нажатию */
export function setupMapGestures() {
  const mapCanvas = queryElement('#mapc');
  /** где палец сейчас, как далеко ушёл и откуда начал */
  let mapDrag: [x: number, y: number, moved: number, startX: number, startY: number] | null = null;
  const mapPointers = new Map<number, number[]>();
  const measurePinch = () => {
    const [firstPointer, secondPointer] = [...mapPointers.values()];
    return [
      vectorLength(firstPointer[0] - secondPointer[0], firstPointer[1] - secondPointer[1]),
      (firstPointer[0] + secondPointer[0]) / 2,
      (firstPointer[1] + secondPointer[1]) / 2,
    ];
  };
  const zoomMapAt = (screenX: number, screenY: number, zoomFactor: number) => {
    const pixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
    const mapX = (screenX - innerWidth / 2) / pixelScale + cityMapState.mapCenterX;
    const mapY = (screenY - innerHeight / 2) / pixelScale + cityMapState.mapCenterY;
    cityMapState.mapZoom = clamp(cityMapState.mapZoom * zoomFactor, 0.32, 14);
    const newPixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
    cityMapState.mapCenterX = mapX - (screenX - innerWidth / 2) / newPixelScale;
    cityMapState.mapCenterY = mapY - (screenY - innerHeight / 2) / newPixelScale;
    drawCityMap();
  };
  let lastPinch: number[];
  mapCanvas.onpointercancel = (pointerEvent) => {
    mapPointers.delete(pointerEvent.pointerId);
    mapDrag = null;
  };
  mapCanvas.onpointerdown = (pointerEvent) => {
    mapPointers.set(pointerEvent.pointerId, [pointerEvent.clientX, pointerEvent.clientY]);
    mapDrag = [pointerEvent.clientX, pointerEvent.clientY, mapPointers.size > 1 ? 99 : 0, pointerEvent.clientX, pointerEvent.clientY];
    if (mapPointers.size == 2) {
      lastPinch = measurePinch();
    }
    mapCanvas.setPointerCapture(pointerEvent.pointerId);
  };
  mapCanvas.onpointermove = (pointerEvent) => {
    if (mapPointers.has(pointerEvent.pointerId)) {
      mapPointers.set(pointerEvent.pointerId, [pointerEvent.clientX, pointerEvent.clientY]);
    }
    if (mapPointers.size == 2) {
      const pinch = measurePinch();
      zoomMapAt(pinch[1], pinch[2], pinch[0] / (lastPinch[0] || 1));
      const pixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
      cityMapState.mapCenterX -= (pinch[1] - lastPinch[1]) / pixelScale;
      cityMapState.mapCenterY -= (pinch[2] - lastPinch[2]) / pixelScale;
      lastPinch = pinch;
      mapDrag = null;
      return;
    }
    if (!mapDrag) {
      return;
    }
    const pixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
    const dx = pointerEvent.clientX - mapDrag[0];
    const dy = pointerEvent.clientY - mapDrag[1];
    mapDrag[2] = Math.max(
      mapDrag[2],
      vectorLength(pointerEvent.clientX - mapDrag[3], pointerEvent.clientY - mapDrag[4]) * (pointerEvent.pointerType == 'mouse' ? 1 : 0.5),
    );
    cityMapState.mapCenterX -= dx / pixelScale;
    cityMapState.mapCenterY -= dy / pixelScale;
    mapDrag[0] = pointerEvent.clientX;
    mapDrag[1] = pointerEvent.clientY;
    drawCityMap();
  };
  mapCanvas.onpointerup = (pointerEvent) => {
    mapPointers.delete(pointerEvent.pointerId);
    if (mapDrag && mapDrag[2] < 6 && hooks.allows('jump')) {
      const pixelRatio = devicePixelRatio;
      const pressedPin = mapPins.find(
        (pin) => vectorLength(pin.screenX / pixelRatio - pointerEvent.clientX, pin.screenY / pixelRatio - pointerEvent.clientY) < 15,
      );
      if (pressedPin && ((pressedPin.places.length > 1 && cityMapState.mapZoom < 13.9) || pressedPin.places.length == 1)) {
        mapDrag = null;
        return pressedPin.places.length > 1 ? zoomMapAt(pointerEvent.clientX, pointerEvent.clientY, 3) : goToPlace(pressedPin.places[0]);
      }
      const pixelScale = (cityMapState.mapZoom * innerWidth) / 1400;
      const mapX = (pointerEvent.clientX - innerWidth / 2) / pixelScale + cityMapState.mapCenterX;
      const mapY = (pointerEvent.clientY - innerHeight / 2) / pixelScale + cityMapState.mapCenterY;
      const wasFlying = placementState.playerMode == 'fly';
      const targetX = mapX / mapPixelsPerMeter + CITY_MIN_X;
      const targetY = CITY_MIN_Y + TILE_ROWS * TILE_SIZE - mapY / mapPixelsPerMeter;
      toggleCityMap(false);
      enterCity();
      jumpWhenReady(targetX, targetY, () => {
        if (!wasFlying) {
          placementState.playerMode = 'walk';
        }
        placePlayer(targetX, targetY, (player.yaw * 180) / Math.PI);
        updateHud();
      });
    }
    mapDrag = null;
  };
  mapCanvas.onwheel = (wheelEvent) => {
    wheelEvent.preventDefault();
    zoomMapAt(wheelEvent.clientX, wheelEvent.clientY, Math.exp(-wheelEvent.deltaY * 0.0015));
  };
}
