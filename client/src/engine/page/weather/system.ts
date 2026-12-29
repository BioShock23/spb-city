// @ts-nocheck
import { cityGraphics } from '../driving/graphics.ts';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { cloudParamsByTimeOfDay } from './sky.ts';
import { createCloudState } from './system/cloud-state.ts';
import { createWeatherMaterials } from './system/weather-materials.ts';
import { createLiteClouds } from './system/lite-clouds.ts';
import { createVolumeClouds } from './system/volume-clouds.ts';
import { createCloudShadow } from './system/cloud-shadow.ts';
import { createCloudNoise } from './system/cloud-noise.ts';
import { skyUnderWeather } from './system/weather-sky.ts';
import { createPrecipitationMeshes, showPrecipitation } from './system/precipitation-meshes.ts';
import { createPrecipitation } from './system/precipitation.ts';
import { createLightning, lightByFlash } from './system/lightning.ts';
import { createLensDrops } from './system/lens-drops.ts';
import { createAerialClouds } from './system/aerial-clouds.ts';

/** погода: облака, дождь, снег, гроза, капли, обновление света */
export function createWeather({
  first: compileFirst,
  three,
  createMaterial: makeMaterial,
  sharedUniforms: uniforms,
  colorBufferType: halfFloatType,
  renderer,
  pass,
  fullscreenVertex,
  graphicsSettings: settings,
  qualityLevel,
  citySound: sounds,
  scene,
  waterLevel,
  player,
  say,
  lite: isLite = () => false,
  getBakesLeft: skyVariant = () => 0,
}) {
  const noDepth = {
    depthTest: false,
    depthWrite: false,
  };
  const state = createCloudState({ three, uniforms });
  const { cloudParams, clouds } = state;
  const weather = {
    car: false,
    now: 'clear',
    cloudHeight: 1670,
    flash: 0,
    bow: 0,
    aurora: 0,
    pour: 0,
    snow: 0,
    dry: 0,
    cloudParams,
    lite(dt: number, eye) {
      stepLiteClouds(dt, eye);
    },
    init() {
      buildMaterials();
      if (!meshes.rain) {
        buildPrecipitation();
      }
    },
    hot(frames = 2) {
      clouds.urgentFrames = Math.max(clouds.urgentFrames, frames);
    },
    goal(preset) {
      if (preset.win) {
        weather.dry = weather.bowT = 0;
      }
      if (preset.title != weather.timeOfDay) {
        weather.timeOfDay = preset.title;
        clouds.offset = cloudParamsByTimeOfDay[preset.title]?.[1] || [0, 0];
        clouds.urgentFrames = Math.max(clouds.urgentFrames, 4);
        outdateCloudShadow();
      }
      return skyUnderWeather(preset, weather.now, weather.dry > 0);
    },
    set(kind: string) {
      if (kind == weather.now) {
        return;
      }
      const previous = weather.now;
      const wasRainy = previous == 'rain' || previous == 'storm';
      weather.now = kind;
      clouds.urgentFrames = 4;
      weather.nextBoltDelay = 2.5;
      weather.dry = wasRainy && (kind == 'clear' || kind == 'cloud') ? 75 : 0;
      weather.bowT = weather.dry && kind == 'clear' ? 70 : 0;
    },
    bolt(azimuthDegrees, distance = 2600, strikeX, strikeZ: number) {
      const azimuth =
        (azimuthDegrees ?? (Math.random() < 0.7 ? player.yaw * 57.3 + (Math.random() - 0.5) * 70 : Math.random() * 360)) / 57.3;
      if (strikeX === undefined) {
        strikeX = player.x + Math.sin(azimuth) * distance;
        strikeZ = -player.y - Math.cos(azimuth) * distance;
      }
      strikeLightning(strikeX, strikeZ);
      weather.flashAge = 0;
      weather.isFlashing = 1;
      uniforms.uBolt.value.x = (strikeX - player.x) / vectorLength(strikeX - player.x, strikeZ + player.y);
      uniforms.uBolt.value.z = (strikeZ + player.y) / vectorLength(strikeX - player.x, strikeZ + player.y);
      if (sounds.thunder) {
        sounds.thunder(vectorLength(strikeX - player.x, strikeZ + player.y));
      }
    },
    step(dt: number, eye) {
      // No cloud or rain resources on a clear launch. Once weather is selected
      // let the normal system finish transitions and dry the roads.
      if (cityGraphics && !settings.clouds && weather.now === 'clear' && !materials.noise && !meshes.rain) return;
      if (isLite() && weather.now != 'aurora') {
        return weather.lite(dt, eye);
      }
      if (!materials.noise) {
        weather.init();
      }
      stepPrecipitation(dt, eye);
      if (!materials.noise.userData.ok.isReady || !materials.dome.userData.ok.isReady) {
        return;
      }
      stepVolumeClouds(dt, eye);
    },
  };
  const { materials, buildMaterials } = createWeatherMaterials({
    three,
    makeMaterial,
    compileFirst,
    uniforms,
    cloudUniforms: state.cloudUniforms,
    fullscreenVertex,
    noDepth,
  });
  const { meshes, precipitationNearUniform, buildPrecipitation } = createPrecipitationMeshes({ three, makeMaterial, scene });
  const shared = {
    ...state,
    three,
    makeMaterial,
    compileFirst,
    uniforms,
    halfFloatType,
    pass,
    fullscreenVertex,
    noDepth,
    settings,
    qualityLevel,
    skyVariant,
    scene,
    waterLevel,
    player,
    weather,
    materials,
    meshes,
  };
  const { updateCloudShadow, outdateCloudShadow } = createCloudShadow(shared);
  const strikeLightning = createLightning(shared);
  const updateLensDrops = createLensDrops(shared);
  const updateAerialClouds = createAerialClouds(shared);
  const stepPrecipitation = createPrecipitation({ ...shared, precipitationNearUniform, updateLensDrops, updateAerialClouds });
  const stepLiteClouds = createLiteClouds({ ...shared, buildPrecipitation, stepPrecipitation });
  const stepVolumeClouds = createVolumeClouds({ ...shared, isBakingNoise: createCloudNoise(shared), updateCloudShadow });
  weather.lit = () => lightByFlash(uniforms, weather.flash);
  weather.show = (isShown) => showPrecipitation(meshes, isShown);
  return weather;
}
