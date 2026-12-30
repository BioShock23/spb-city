import { vectorLength } from '../../shared/math/vector-length.ts';
import { projectLonLat } from '../../shared/city/grid.ts';
import { queryElement } from '../boot/page-context.ts';
import { placementState } from '../player/placement.ts';
import { bellTowers, drumColumns, isaacCenter } from '../player/roof-mode.ts';
import { camera } from '../render/render-frame.ts';
import { isMapOpen } from './city-map.ts';
import { Vector3 } from 'three';
import { clamp, lerp } from '../../shared/math/scalar.ts';

export const landmarkLabelsState = {
  areLabelsOn: false,
};

/** подпись памятника на экране */
export interface LandmarkLabel {
  title: string;
  x: number;
  y: number;
  /** радиус самого памятника */
  r: number;
  topHeight: number;
  worldX?: number;
  worldZ?: number;
  element?: HTMLElement;
  on?: number;
  /** половина ширины подписи */
  w?: number;
  smoothRow?: number;
  distanceText?: string;
}

export let landmarkLabels: LandmarkLabel[];

export const locateLabels = () => {
  [landmarkLabels[0].x, landmarkLabels[0].y] = projectLonLat(30.1781, 59.98703);
  [landmarkLabels[16].x, landmarkLabels[16].y] = projectLonLat(30.30223, 59.93641);
  return landmarkLabels;
};

export function createLabelElements() {
  for (const label of landmarkLabels) {
    label.worldX ??= label.x;
    label.worldZ ??= -label.y;
    const tagElement = (label.element = document.createElement('div'));
    tagElement.className = 'tag';
    tagElement.innerHTML = '<b></b><i></i>';
    tagElement.firstChild!.textContent = label.title;
    queryElement('#tags').append(tagElement);
  }
}

let projectedPoint: Vector3;

export function startLandmarkLabels() {
  landmarkLabels = ([
    ['Лахта Центр', 0, 0, 60],
    ['Петропавловский собор', 37, 1241, 60],
    ['Адмиралтейство', -399, -176, 30],
    ['Спас на Крови', 728, 112, 45],
    ['Смольный собор', 4438, 1098, 60],
    ['Казанский собор', 489, -538, 40],
    ['Александровская колонна', 0, 0, 9],
    ['Троицкий собор', -555, -2516, 50],
    ['Никольский собор', -875, -1843, 45],
    ['Телебашня', 287, 4177, 50],
    ['Кунсткамера', -644, 291, 40],
    ['Михайловский замок', 1167, 133, 60],
    ['«Газпром Арена»', -5312, 3781, 200],
    ['Соборная мечеть', 455, 1792, 45],
    ['Биржа', -624, 494, 50],
    ['Зимний дворец', 20, 125, 20, 26],
    ['Медный всадник', 0, 0, 9],
    ['Памятник Николаю I', -410, -774, 9],
    ['Башня Думы', 769, -484, 15, 46],
    ['Владимирский собор', 1823, -1151, 30],
    ['Преображенский собор', 2046, 443, 40],
    ['Витебский вокзал', 716, -2113, 60],
    ['Академия художеств', -1415, -190, 50],
    ['Мариинский театр', -1081, -1487, 60],
    ['Исаакиевский собор', isaacCenter[0], isaacCenter[1], 30],
  ] as [title: string, x: number, y: number, radius: number, topHeight?: number][]).map((labelRow) => ({
    title: labelRow[0],
    x: labelRow[1],
    y: labelRow[2],
    r: labelRow[3],
    topHeight: labelRow[4] || 0,
  }));
  projectedPoint = new Vector3();
}

let areLabelsShown = false;

/** расставляет подписи по экрану без наложений */
export function updateLandmarkLabels() {
  const shouldShow =
    landmarkLabelsState.areLabelsOn &&
    (placementState.playerMode == 'top' || placementState.playerMode == 'fly' || placementState.playerMode == 'roof') &&
    !isMapOpen &&
    placementState.isHudVisible;
  if (shouldShow != areLabelsShown) {
    areLabelsShown = shouldShow;
    queryElement('#tags').classList.toggle('on', shouldShow);
  }
  if (!shouldShow) {
    return;
  }
  const cameraX = camera.position.x;
  const cameraZ = camera.position.z;
  const isOnColonnade = placementState.playerMode == 'top';
  const visibleLabels: [label: LandmarkLabel, screenX: number, screenY: number, distance: number][] = [];
  const viewWidth = innerWidth;
  const viewHeight = innerHeight;
  const menuBottom = queryElement('#me').getBoundingClientRect().bottom;
  for (const label of landmarkLabels) {
    projectedPoint.set(label.worldX!, label.topHeight + 2, label.worldZ!).project(camera);
    const dx = label.worldX! - cameraX;
    const dz = label.worldZ! - cameraZ;
    const distance = vectorLength(dx, dz);
    let isVisible =
      projectedPoint.z < 1 &&
      projectedPoint.x > -0.94 &&
      projectedPoint.x < 0.94 &&
      projectedPoint.y > -0.7 &&
      projectedPoint.y < 0.8 &&
      distance > 60 &&
      distance < 16000 &&
      !(isOnColonnade && distance < 150);
    if (isVisible && isOnColonnade) {
      const directionX = dx / distance;
      const directionZ = dz / distance;
      const isBlockedBy = (x: number, y: number, radius: number) => {
        const dx = x - cameraX;
        const dz = -y - cameraZ;
        return dx * directionX + dz * directionZ > 0 && Math.abs(dx * directionZ - dz * directionX) < radius;
      };
      if (isBlockedBy(isaacCenter[0], isaacCenter[1], 13.5)) {
        isVisible = false;
      } else {
        for (const column of drumColumns) {
          if (isBlockedBy(column[0], column[1], 0.85)) {
            isVisible = false;
            break;
          }
        }
        if (isVisible && label.title != 'Лахта Центр' && bellTowers.some((bellTower: number[]) => isBlockedBy(bellTower[0], bellTower[1], 4.9))) {
          isVisible = false;
        }
      }
    }
    if (!isVisible) {
      if (label.on) {
        label.on = 0;
        label.element!.classList.remove('on');
      }
      continue;
    }
    const screenY = ((1 - projectedPoint.y) * viewHeight) / 2;
    if (screenY < menuBottom + 30) {
      if (label.on) {
        label.on = 0;
        label.element!.classList.remove('on');
      }
      continue;
    }
    visibleLabels.push([label, ((projectedPoint.x + 1) * viewWidth) / 2, screenY, distance]);
  }
  const placedLabels: number[][] = [];
  visibleLabels.sort((labelA, labelB) => labelA[3] - labelB[3]);
  for (const [label, screenX, screenY, distance] of visibleLabels) {
    const halfWidth = label.w || (label.w = (label.element!.firstChild as HTMLElement).offsetWidth / 2 + 5);
    let row = 0;
    for (
      ;
      row < 7 &&
      screenY - 24 - (row + 1) * 32 > menuBottom + 14 &&
      placedLabels.some(
        (placed) => Math.abs(placed[0] - screenX) < placed[1] + halfWidth && Math.abs(placed[2] - (screenY - 24 - row * 32)) < 31,
      );
    ) {
      row++;
    }
    if (
      placedLabels.some(
        (placed) => Math.abs(placed[0] - screenX) < placed[1] + halfWidth && Math.abs(placed[2] - (screenY - 24 - row * 32)) < 31,
      )
    ) {
      if (label.on) {
        label.on = 0;
        label.element!.classList.remove('on');
      }
      continue;
    }
    placedLabels.push([screenX, halfWidth, screenY - 24 - row * 32]);
    label.smoothRow = label.smoothRow === undefined || !label.on ? row : lerp(label.smoothRow, row, 0.18);
    if (!label.on) {
      label.on = 1;
      label.element!.classList.add('on');
    }
    label.element!.style.transform = 'translate(' + screenX.toFixed(1) + 'px,' + screenY.toFixed(1) + 'px)';
    (label.element!.firstChild as HTMLElement).style.marginLeft = (clamp(screenX, halfWidth + 6, viewWidth - halfWidth - 6) - screenX).toFixed(1) + 'px';
    (label.element!.firstChild as HTMLElement).style.bottom = (12 + label.smoothRow * 32).toFixed(1) + 'px';
    (label.element!.lastChild as HTMLElement).style.height = (12 + label.smoothRow * 32).toFixed(1) + 'px';
    const distanceText = distance < 950 ? Math.round(distance / 50) * 50 + ' м' : (distance / 1000).toFixed(1).replace('.', ',') + ' км';
    if (label.distanceText != distanceText) {
      label.distanceText = distanceText;
      label.element!.dataset.d = distanceText;
      label.element!.firstChild!.textContent = label.title + ', ' + distanceText;
      label.w = 0;
    }
  }
}
