import { vectorLength } from '../../../shared/math/vector-length.ts';
import { lerp } from '../../../shared/math/scalar.ts';
import { peterPaulSpire } from './lightning.ts';
import type { PrecipitationMesh } from './precipitation-meshes.ts';
import type { Uniform } from '../../render/shared-uniforms.ts';
import type { Vector3 } from 'three';
import type { WeatherParts, WeatherStep } from '../system.ts';

const windDrift = [0, 0];

/** осадки кадра: сила дождя и снега, ветер, вспышки, капли на стекле и показ мешей */
export function createPrecipitation({
  uniforms,
  qualityLevel,
  waterLevel,
  player,
  weather,
  meshes,
  precipitationNearUniform,
  updateLensDrops,
  updateAerialClouds,
}: WeatherParts & {
  precipitationNearUniform: Uniform<number>;
  updateLensDrops: (eye: Vector3, ease: number) => void;
  updateAerialClouds: WeatherStep;
}) {
  const wind = [2.2, -1];
  const stepWind = (kind: string, dt: number, ease: number) => {
    const now = performance.now() / 1000;
    const gust = 1 + 0.35 * Math.sin(now * 0.31) + 0.25 * Math.sin(now * 0.83 + 2);
    const windSpeed = kind == 'storm' ? 4.4 : kind == 'snow' ? 2.6 : kind == 'rain' ? 2 : 0.7;
    wind[0] = lerp(wind[0], windSpeed * 0.9 * gust, ease);
    wind[1] = lerp(wind[1], -windSpeed * 0.42 * gust, ease);
    windDrift[0] += wind[0] * dt;
    windDrift[1] += wind[1] * dt;
    uniforms.uWind.value.set(wind[0], wind[1], 1);
    uniforms.uWsh.value.set(windDrift[0], windDrift[1]);
  };
  const stepStorm = (kind: string, dt: number) => {
    if (kind == 'storm' && !weather.isFrozen && (weather.nextBoltDelay! -= dt) < 0) {
      weather.nextBoltDelay = 2.5 + Math.random() * 7;
      if (Math.random() < 0.14 && vectorLength(player.x - peterPaulSpire[0], player.y + peterPaulSpire[1]) > 250) {
        weather.bolt(0, 0, peterPaulSpire[0], peterPaulSpire[1]);
      } else {
        weather.bolt(undefined, 900 + Math.random() ** 2 * 5200);
      }
    }
    let flash = 0;
    if (weather.isFlashing) {
      const flashAge = (weather.flashAge! += dt);
      flash =
        Math.exp(-flashAge * 13) +
        (flashAge > 0.11 ? 0.75 * Math.exp(-(flashAge - 0.11) * 16) : 0) +
        (flashAge > 0.27 ? 0.9 * Math.exp(-(flashAge - 0.27) * 7) : 0);
      if (flashAge > 1.6) {
        weather.isFlashing = 0;
        flash = 0;
      }
    }
    weather.flash = weather.hold ?? flash;
  };
  const showMeshes = (eye: Vector3) => {
    const height = eye.y;
    const isCompiled = (mesh: PrecipitationMesh) => mesh.material.userData.ok.isReady;
    meshes.rain!.on = weather.pour > 0.02 && height < 700 && isCompiled(meshes.rain!);
    meshes.rain!.geometry.setDrawRange(0, 6 * Math.round(5200 * (qualityLevel() ? 1 : 0.55) * weather.pour));
    meshes.splash!.on = weather.pour > 0.1 && height - player.g < 14 && isCompiled(meshes.splash!);
    uniforms.uGy.value = Math.max(player.g || 0, waterLevel());
    meshes.splash!.geometry.setDrawRange(0, 6 * (qualityLevel() ? 700 : 320));
    meshes.snow!.on = uniforms.uWinter.value > 0.4 && height < 700 && isCompiled(meshes.snow!);
    meshes.snow!.geometry.setDrawRange(
      0,
      Math.round((qualityLevel() ? 1 : 0.6) * lerp(5600, qualityLevel() > 1 ? 30000 : 22000, weather.snow)),
    );
    meshes.lightning!.on = weather.flash > 0.004 && isCompiled(meshes.lightning!);
  };
  return (dt: number, eye: Vector3) => {
    const kind = weather.now;
    const ease = 1 - Math.exp(-dt * (weather.fast ? 60 : 1.1));
    const rainGoal = kind == 'storm' ? 1 : kind == 'rain' ? 0.8 : 0;
    weather.pour = lerp(weather.pour, rainGoal, ease);
    if (weather.pour < 0.02 && !rainGoal) {
      weather.pour = 0;
    }
    weather.snow = lerp(weather.snow, kind == 'snow' ? 1 : 0, ease);
    stepWind(kind, dt, ease);
    if (weather.dry > 0 && (weather.dry -= dt) <= 0 && weather.redo) {
      weather.redo();
    }
    weather.bow = lerp(weather.bow, weather.bowT! > 0 && weather.bowT! < 66 ? 1 : 0, 1 - Math.exp(-dt * 0.7));
    if (weather.bowT! > 0) {
      weather.bowT! -= dt;
    }
    stepStorm(kind, dt);
    uniforms.uBolt.value.w = weather.flash;
    uniforms.uPour.value = weather.pour;
    uniforms.uSnow.value = weather.snow;
    uniforms.uWx.value.set(
      weather.pour * 0.8,
      weather.flash * (uniforms.uNight.value > 0.3 ? 1 : 0.8),
      weather.bow * (1 - Math.min(1, uniforms.uNight.value * 2.5 + uniforms.uWinter.value * 2)),
      weather.aurora,
    );
    if (!meshes.rain) {
      return;
    }
    precipitationNearUniform.value = weather.car ? 1.1 : 0;
    updateLensDrops(eye, ease);
    updateAerialClouds(dt, eye);
    showMeshes(eye);
  };
}
