import * as THREE from 'three';
import { skyPresetColorKeys, skyUniformNames, timeOfDayPresets } from '../render/time-of-day.js';
import { weatherSkyModifiers } from './sky.js';
import { createWeather } from './system.js';
import { screenVertex } from '../shaders/postprocess.js';
import { gs } from '../ui/graphics-settings.js';
import { queryElement, resumeState, urlParams } from '../boot/page-context.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { colorBufferType, renderer } from '../render/webgl-renderer.js';
import { createMaterial, materialBaker } from '../render/materials.js';
import { pendingTickets, sequentialTickets } from '../render/shader-queue.js';
import { requestedQuality } from '../boot/quality-level.js';
import { shadowMapsState, upgradeSimpleShadows, useSimpleShadows } from '../render/shadow-maps.js';
import { scene } from '../render/mesh-registry.js';
import { isWeakAndLow } from '../tiles/tile-streaming.js';
import { player } from '../player/placement.js';
import { floodState } from '../water/flood.js';
import { updateHud } from '../ui/hud.js';
import { citySound } from '../player/surroundings.js';
import { screenCamera, screenMesh, screenScene } from '../render/post-processing.js';
import { photoSessionState } from '../photo/photo-session.js';
import { fireworkFlash } from '../places/river-festival.js';
import { clamp, lerp } from '../../shared/math/scalar.js';

export const dayStateState = {
  timeOfDayKey: undefined,
  targetSky: undefined,
  isRaining: false,
  clockTime: 0,
};

export let currentSky;

export function startDayState() {
  dayStateState.timeOfDayKey = Object.hasOwn(timeOfDayPresets, urlParams.get('t'))
    ? urlParams.get('t')
    : resumeState && Object.hasOwn(timeOfDayPresets, resumeState.t)
      ? resumeState.t
      : 'dusk';
  currentSky = structuredClone(timeOfDayPresets[dayStateState.timeOfDayKey]);
  dayStateState.targetSky = timeOfDayPresets[dayStateState.timeOfDayKey];
  for (const presetKey in timeOfDayPresets) {
    timeOfDayPresets[presetKey].aut ??= 0;
  }
  currentSky.aut ??= 0;
}

/** отдаёт текущее небо и туман шейдерам */
const applySky = () => {
  const sky = currentSky;
  const azimuth = (sky.az * Math.PI) / 180;
  const elevation = (sky.el * Math.PI) / 180;
  sharedUniforms.uSun.value.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), -Math.cos(azimuth) * Math.cos(elevation));
  skyUniformNames.forEach((uniformName, colorIndex) => sharedUniforms[uniformName].value.fromArray(sky[skyPresetColorKeys[colorIndex]]));
  sharedUniforms.uHz.value.set(sky.mist * gs.haze, 1 / sky.mh, sky.scat * gs.haze, gs.gi);
  sharedUniforms.uShm.value = gs.shadow;
  if (shadowMapsState.hasSimpleShadowMaterials && !useSimpleShadows()) {
    upgradeSimpleShadows();
  }
  sharedUniforms.uNight.value = sky.night;
  sharedUniforms.uLit.value = sky.lit;
  sharedUniforms.uFog.value = sky.fog * gs.haze;
  sharedUniforms.uCloud.value = sky.cloud;
  sharedUniforms.uWinter.value = sky.win;
  sharedUniforms.uAut.value = sky.aut || 0;
  sharedUniforms.uWet.value = sky.wet;
  if (fireworkFlash > 0) {
    sharedUniforms.uAmbT.value.addScalar(fireworkFlash * 0.5);
    sharedUniforms.uAmbT.value.x += fireworkFlash * 0.25;
  }
};

/** плавно ведёт небо к целевому */
export function stepSky(dt) {
  const goal = dayStateState.targetSky;
  const mixPart = 1 - Math.exp(-dt * 2.2);
  for (const field in currentSky) {
    if (field == 'n') {
      continue;
    }
    const currentValue = currentSky[field];
    if (typeof currentValue == 'object') {
      const goalValue = goal[field];
      for (let i = 0; i < currentValue.length; i++) {
        currentValue[i] += (goalValue[i] - currentValue[i]) * mixPart;
      }
    } else if (field == 'az') {
      currentSky.az = lerp(currentSky.az, goal.az, mixPart);
    } else {
      currentSky[field] = lerp(currentSky[field], goal[field], mixPart);
    }
  }
  if (Math.abs(currentSky.win - goal.win) < 0.01) {
    currentSky.win = goal.win;
  }
  applySky();
}

export let weather;

export function setTimeOfDay(timeKey) {
  dayStateState.timeOfDayKey = timeKey;
  const currentWeather = weather.now;
  if (
    timeOfDayPresets[timeKey].win
      ? currentWeather == 'rain' || currentWeather == 'storm'
      : currentWeather == 'snow' || currentWeather == 'aurora'
  ) {
    weather.set('clear');
  }
  if (currentWeather == 'aurora' && timeOfDayPresets[timeKey].night < 0.9) {
    weather.set('clear');
  }
  dayStateState.isRaining = weather.now == 'rain' || weather.now == 'storm';
  queryElement('#brain').classList.toggle('on', dayStateState.isRaining);
  dayStateState.targetSky = weather.goal(timeOfDayPresets[timeKey]);
  updateHud();
}

export function startWeather() {
  weather = createWeather({
    first: (weatherMeshes) => {
      const queuedTickets = weatherMeshes
        .map((mesh) => mesh.userData.ok)
        .filter((ticket) => pendingTickets.includes(ticket) || sequentialTickets.includes(ticket));
      for (const ticket of queuedTickets) {
        ticket.want(4);
      }
    },
    T: THREE,
    sh: createMaterial,
    G: sharedUniforms,
    HF: colorBufferType,
    renderer,
    FS_V: screenVertex,
    gs,
    lq: () => requestedQuality,
    SN: citySound,
    scene,
    wl: () => floodState.waterLevel,
    pl: player,
    lite: () => isWeakAndLow(),
    mt: () => materialBaker.left,
    pass: (material, target, layer = 0) => {
      renderer.setRenderTarget(target, layer);
      if (material) {
        screenMesh.material = material;
        renderer.render(screenScene, screenCamera);
      } else {
        renderer.setClearColor(0, 0);
        renderer.clear();
      }
    },
  });
  weather.redo = () => {
    dayStateState.targetSky = weather.goal(
      photoSessionState.photoMode && photoSessionState.photoMode.on && photoSessionState.photoMode.S.sun >= 0
        ? skyAtHour(photoSessionState.photoMode.S.sun)
        : timeOfDayPresets[dayStateState.timeOfDayKey],
    );
  };
}

/** меняет погоду и при нужде сезон */
export function setWeather(weatherKind, isInstant) {
  if (weatherSkyModifiers[weatherKind]) {
    if ((weatherKind == 'rain' || weatherKind == 'storm') && timeOfDayPresets[dayStateState.timeOfDayKey].win) {
      dayStateState.timeOfDayKey = timeOfDayPresets[dayStateState.timeOfDayKey].night > 0.9 ? 'night' : 'dusk';
    }
    if (weatherKind == 'snow' && !timeOfDayPresets[dayStateState.timeOfDayKey].win) {
      dayStateState.timeOfDayKey = timeOfDayPresets[dayStateState.timeOfDayKey].night > 0.9 ? 'winter' : 'frost';
    }
    if (weatherKind == 'aurora') {
      dayStateState.timeOfDayKey = 'winter';
    }
    weather.set(weatherKind);
    setTimeOfDay(dayStateState.timeOfDayKey);
    if (isInstant) {
      weather.fast = 1;
      stepSky(9);
      weather.hot(9);
      setTimeout(() => (weather.fast = 0), 400);
    }
  }
}

export function setRain(shouldRain) {
  shouldRain = shouldRain ?? !dayStateState.isRaining;
  if (shouldRain != dayStateState.isRaining) {
    setWeather(shouldRain ? 'rain' : 'clear');
  }
}

const dayTimeline = [
  [0, 'night'],
  [3.4, 'night'],
  [4.6, 'white', 62, -1],
  [5.6, 'dusk', 78, 5],
  [8, 'day', 106, 22],
  [13, 'day', 165, 46],
  [17, 'day', 232, 33],
  [20.4, 'dusk', 287, 11],
  [21.8, 'white', 312, 1.2],
  [23.2, 'night'],
  [24, 'night'],
];

/** цвета неба для любого часа между соседними пресетами */
export function skyAtHour(hour) {
  const isWinter = timeOfDayPresets[dayStateState.timeOfDayKey].win;
  let index = 0;
  for (; index < dayTimeline.length - 2 && dayTimeline[index + 1][0] <= hour;) {
    index++;
  }
  const before = dayTimeline[index];
  const after = dayTimeline[index + 1];
  const t = clamp((hour - before[0]) / (after[0] - before[0]), 0, 1);
  const presetFor = (presetName) =>
    isWinter
      ? presetName == 'night'
        ? timeOfDayPresets.winter
        : presetName == 'day'
          ? timeOfDayPresets.frost
          : timeOfDayPresets[presetName]
      : timeOfDayPresets[presetName];
  const beforePreset = presetFor(before[1]);
  const afterPreset = presetFor(after[1]);
  const sky = {};
  for (const field in beforePreset) {
    if (field == 'n') {
      sky.n = beforePreset.n;
      continue;
    }
    sky[field] = Array.isArray(beforePreset[field])
      ? beforePreset[field].map((component, componentIndex) => lerp(component, afterPreset[field][componentIndex], t))
      : lerp(beforePreset[field], afterPreset[field], t);
  }
  const hasSunBefore = before[2] !== undefined;
  const hasSunAfter = after[2] !== undefined;
  if (hasSunBefore && hasSunAfter) {
    sky.az = lerp(before[2], after[2], t);
    sky.el = lerp(before[3], after[3], t);
  } else if (hasSunBefore != hasSunAfter) {
    const sunDistance = hasSunBefore ? t : 1 - t;
    const sunMoment = hasSunBefore ? before : after;
    const moonPreset = hasSunBefore ? afterPreset : beforePreset;
    if (sunDistance < 0.5) {
      sky.az = sunMoment[2];
      sky.el = lerp(sunMoment[3], -1.5, sunDistance * 2);
      sky.sun = (hasSunBefore ? beforePreset : afterPreset).sun.map((component) => component * (1 - sunDistance * 2) ** 2);
    } else {
      sky.az = moonPreset.az;
      sky.el = moonPreset.el;
      sky.sun = moonPreset.sun.map((component) => component * (sunDistance * 2 - 1));
    }
  }
  if (isWinter) {
    sky.win = 1;
  }
  sky.night = clamp(sky.night, 0, 1);
  return sky;
}

export const currentHour = () =>
  ({
    day: 13,
    dusk: 20.4,
    white: 21.8,
    night: 0,
    winter: 0,
    frost: 12,
    dawn: 5.6,
  })[dayStateState.timeOfDayKey] ?? 13;

export const snapSky = () => {
  for (const field in dayStateState.targetSky) {
    currentSky[field] = Array.isArray(dayStateState.targetSky[field])
      ? dayStateState.targetSky[field].slice()
      : dayStateState.targetSky[field];
  }
};
