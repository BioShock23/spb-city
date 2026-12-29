import { hooks } from '../../../game.js';
import { HalfFloatType, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { tileIndexAt } from '../../shared/city/grid.js';
import { reportStage } from '../boot/telemetry.js';
import { quality } from '../boot/quality.js';
import { sea } from '../water/waves.js';
import { TopDownAmbientMap } from './ambient-map.js';
import { gs } from '../ui/graphics-settings.js';
import { photoLook } from '../camera/film-look.js';
import { createGpuProfiler } from '../boot/gpu-profile.js';
import { applyObliqueClipPlane, clipState } from './reflection.js';
import { createOcclusionProbe } from './occlusion-queries.js';
import { shipSpecs } from '../traffic/ships.js';
import { currentSky, dayStateState, stepSky, weather } from '../weather/day-state.js';
import { sharedUniforms } from './shared-uniforms.js';
import {
  canUseInlineGrade,
  colorBufferType,
  gl,
  inlineGrade,
  isAppleDesktop,
  isMobile,
  mustCompileInSequence,
  renderHeight,
  renderWidth,
  renderer,
  resizeRender,
  webglRendererState,
} from './webgl-renderer.js';
import { calmFrames, gpuFences, sequentialJob, shaderWarmup, urgentShadersLeft } from './shader-queue.js';
import { enterCityState, isVeilUp } from '../boot/enter-city.js';
import { frameStats, isLightDesktop, qualityLevel, qualityLevelState, requestedQuality } from '../boot/quality-level.js';
import { drawShadows } from './shadow-maps.js';
import { scheduleUploads } from './mesh-registry.js';
import { detailTiles, loadedDistance, tileStreamingState, tiles } from '../tiles/tile-streaming.js';
import { leanMode, setLeanMode, updateVisibility, visibilityStateVisibility } from '../tiles/visibility.js';
import { movingCars, streetTrafficState } from '../traffic/street-traffic.js';
import { placementState, player } from '../player/placement.js';
import { floodState } from '../water/flood.js';
import { boatModeState } from '../player/boat-mode.js';
import { carState, playerCar, vehicleModesState } from '../player/vehicle-modes.js';
import { movementState } from '../player/movement.js';
import { hudState } from '../ui/hud.js';
import { renderMetro } from '../player/metro-mode.js';
import { redrawLampMap, streetLightsState, updateNearestLamps } from './street-lights.js';
import { exposureAdapter, neutralExposure, postPipeline, postProcessingState, runScreenPass } from './post-processing.js';
import { drawMobilePanorama, drawPanorama, drawPass, farShaderDistances } from './draw-pass.js';
import { trailerSessionState, videoRecorder } from '../cinema/trailer-session.js';
import { frozenShotTime, photoSessionState } from '../photo/photo-session.js';
import { cityTour } from '../tour/city-tour.js';
import { landmarkEntries, setLandmarkLevel } from '../landmarks/landmark-lod.js';
import { riverFestivalState } from '../places/river-festival.js';
import { clamp, lerp } from '../../shared/math/scalar.js';

export const renderFrameState = {
  waterEffects: undefined,
  waterSpray: undefined,
  waterMesh: undefined,
  skyMesh: undefined,
  framesSinceReset: 0,
  shouldSnapFov: 1,
};

export const camera = new PerspectiveCamera(68, 1, 0.2, 30000);

export let reflectionCamera;

export let waterProbe;

let ambientMap;

export let gpuProfiler;

export function startRenderFrame() {
  reflectionCamera = camera.clone();
  camera.rotation.order = reflectionCamera.rotation.order = 'YXZ';
  waterProbe = createOcclusionProbe(gl, gpuFences, () => !!sequentialJob || !!calmFrames);
  ambientMap = new TopDownAmbientMap(renderer, sharedUniforms, runScreenPass, drawPass, isMobile);
  gpuProfiler =
    !isMobile || inlineGrade
      ? createGpuProfiler({
          R: renderer,
          desk: !isMobile,
          lv: () => requestedQuality,
          send: (report) =>
            reportStage(
              'gpu',
              report +
                (leanMode.on ? '-k' + (gl.slowG ? 2 : 1) : '') +
                (isMobile ? (mustCompileInSequence ? '-n' : '-p') + Math.min(9999, innerWidth) + 'x' + innerHeight : ''),
            ),
          parts: () => ({
            sky: renderFrameState.skyMesh,
            water: renderFrameState.waterMesh,
          }),
        })
      : null;
}

let currentFov = 54;

let fovMode = '';

/** угол обзора для режима и скорости */
export const targetFov = () => {
  if (photoLook.fov) {
    renderFrameState.shouldSnapFov = 1;
    return photoLook.fov;
  }
  const modeFov =
    cityTour || placementState.playerMode == 'intro'
      ? 46
      : placementState.playerMode == 'boat'
        ? 58
        : placementState.playerMode == 'car'
          ? 58 + Math.min(14, Math.abs(carState.v) * 0.36)
          : placementState.playerMode == 'wing'
            ? 60 + (vehicleModesState.paraglider.v - 12) * 0.7
            : placementState.playerMode == 'skate'
              ? 56 + Math.min(10, vehicleModesState.skater.v * 0.8)
              : placementState.playerMode == 'fly'
                ? 52
                : placementState.playerMode == 'roof' || placementState.playerMode == 'top'
                  ? 56
                  : 55;
  return (
    (renderWidth < renderHeight ? Math.min(74, modeFov * 1.32) : modeFov) * (cityTour || placementState.playerMode == 'intro' ? 1 : gs.fov)
  );
};

/** рисует кадр: камера, видимость, тени, отражение, сцена, обработка */
export function renderFrame(dt) {
  stepSky(dt);
  {
    const canInline = canUseInlineGrade();
    if (canInline != postProcessingState.usesInlineGrade) {
      postProcessingState.usesInlineGrade = canInline;
      if (!canInline) {
        inlineGrade.off();
      }
      resizeRender();
    }
    if (canInline && (!(enterCityState.secondsAfterVeil > 0) || (enterCityState.secondsAfterVeil -= dt) <= 0 || !urgentShadersLeft())) {
      inlineGrade.poll();
    }
    if (leanMode.on ? qualityLevel : !qualityLevel && quality.weak) {
      setLeanMode(!leanMode.on);
    }
    farShaderDistances.g =
      farShaderDistances.v > 100000000
        ? 1000000000
        : currentSky.wet < 0.01 && !(currentSky.aut > 0.01 && farShaderDistances.v > 0)
          ? -1
          : farShaderDistances.v < 0
            ? 60
            : 1000000000;
  }
  if (gpuProfiler && (postProcessingState.usesInlineGrade || !isMobile)) {
    gpuProfiler.step(
      enterCityState.isWorldReady && placementState.playerMode != 'intro' && !isVeilUp && !placementState.pendingJump && !cityTour,
      player.y3,
      postProcessingState.usesInlineGrade ? renderWidth : postPipeline.w,
      postProcessingState.usesInlineGrade ? renderHeight : postPipeline.h,
      postProcessingState.usesInlineGrade ? 4 : postPipeline.RT.samples,
    );
  }
  if (placementState.playerMode == 'sub') {
    return renderMetro();
  }
  if (gpuProfiler && gpuProfiler.k == 'x') {
    gpuProfiler.a('x');
  }
  renderFrameState.framesSinceReset++;
  waterProbe.step();
  sea.t = sharedUniforms.uTime.value =
    photoSessionState.photoMode && photoSessionState.photoMode.ice
      ? photoSessionState.photoMode.t0
      : (frozenShotTime ??
        (videoRecorder && videoRecorder.on && videoRecorder.fix
          ? videoRecorder.clock()
          : (dayStateState.clockTime = (performance.now() / 1000) % 3600)));
  sea.fl = clamp((floodState.waterLevel + 1.5) / 2.5, 0, 1);
  sea.st = lerp(lerp(1, 0.05, currentSky.win), 1.3, currentSky.wet) * (1 + sea.fl * 2.2);
  sharedUniforms.uSt.value.set(sea.st, sea.fl, gs.water, 0);
  const cameraHeight = player.ry;
  camera.near = reflectionCamera.near = clamp((cameraHeight - 6) * 0.04, 0.12, 8);
  camera.far = reflectionCamera.far = cameraHeight > 60 ? 42000 : 14000;
  {
    const goalFov = targetFov();
    if (
      renderFrameState.shouldSnapFov ||
      (placementState.playerMode != fovMode && (cityTour || placementState.playerMode == 'intro' || fovMode == 'intro'))
    ) {
      currentFov = goalFov;
    } else {
      currentFov += (goalFov - currentFov) * (1 - Math.exp(-dt * 5));
    }
    renderFrameState.shouldSnapFov = 0;
    fovMode = placementState.playerMode;
    camera.fov = currentFov;
  }
  const cameraPosition = new Vector3(player.x, cameraHeight, -player.y);
  let cameraYaw = -player.yaw;
  let cameraPitch = player.pitch;
  let cameraRoll = 0;
  if ((placementState.playerMode == 'walk' || placementState.playerMode == 'boat') && !cityTour && !placementState.pendingJump) {
    cameraRoll = player.roll || 0;
    cameraPitch += player.dpt || 0;
    if (player.shake > 0.004) {
      player.shake *= Math.exp(-dt * 6);
      cameraPitch += Math.sin(renderFrameState.framesSinceReset * 2.1) * player.shake * 0.05;
      cameraRoll += Math.sin(renderFrameState.framesSinceReset * 1.7) * player.shake * 0.06;
    }
  }
  if (placementState.playerMode == 'boat') {
    const boatYaw = player.boatYaw ?? player.yaw;
    cameraPosition.x -= Math.sin(boatYaw) * 1.9;
    cameraPosition.z += Math.cos(boatYaw) * 1.9;
  }
  if (placementState.playerMode == 'car') {
    const carTilt = playerCar.cam(cameraPosition);
    cameraPitch += carTilt[0];
    cameraRoll += carTilt[1];
    camera.near = reflectionCamera.near = 0.12;
  }
  {
    const headlightStrength = placementState.playerMode == 'car' ? currentSky.night : 0;
    sharedUniforms.uCar.value.set(
      carState.x + Math.sin(carState.a) * 2.2,
      -carState.y - Math.cos(carState.a) * 2.2,
      Math.sin(carState.a) * headlightStrength,
      -Math.cos(carState.a) * headlightStrength,
    );
  }
  if (vehicleModesState.paraglider && vehicleModesState.paraglider.on) {
    if (placementState.playerMode == 'wing') {
      vehicleModesState.paraglider.at(player.x, player.y, player.y3);
      vehicleModesState.paraglider.cam(cameraPosition, dt);
      camera.near = reflectionCamera.near = Math.min(camera.near, 2.5);
      vehicleModesState.paraglider.draw(true);
    } else if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      vehicleModesState.paraglider.draw(true);
    } else {
      vehicleModesState.paraglider.stop();
    }
  }
  if (vehicleModesState.skater && trailerSessionState.trailer && trailerSessionState.trailer.on) {
    vehicleModesState.skater.tick(dt);
  }
  if (vehicleModesState.skater && vehicleModesState.skater.on) {
    if (placementState.playerMode == 'skate') {
      vehicleModesState.skater.cam(cameraPosition, dt);
      camera.near = reflectionCamera.near = Math.min(camera.near, 0.4);
      vehicleModesState.skater.draw(true);
    } else if (photoSessionState.photoMode && photoSessionState.photoMode.on) {
      vehicleModesState.skater.draw(true);
    } else {
      vehicleModesState.skater.stop();
    }
  }
  [cameraPitch, cameraYaw, cameraRoll] = hooks.player.view(cameraPitch, cameraYaw, cameraRoll, camera);
  camera.position.copy(cameraPosition);
  camera.rotation.set(cameraPitch, cameraYaw, (photoLook.roll || 0) + cameraRoll);
  hooks.player.camera(camera);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  if (placementState.playerMode == 'car') {
    playerCar.draw(dt, camera);
  }
  {
    const visibilityStart = performance.now();
    updateVisibility();
    tileStreamingState.treeField.update(
      isLightDesktop() ? 0 : gs.trees,
      visibilityStateVisibility.sceneVersion,
      placementState.playerMode != 'sub' && placementState.playerMode != 'intro' && player.y3 < 12,
    );
    if (frameStats) {
      frameStats.m('p', performance.now() - visibilityStart);
    }
  }
  redrawLampMap();
  updateNearestLamps();
  streetLightsState.nightLights.step(player.x, player.y, player.y3, currentSky.night);
  streetLightsState.newYearLights.step(
    player.x,
    player.y,
    player.y3,
    currentSky.win,
    currentSky.night,
    tiles,
    visibilityStateVisibility.sceneVersion,
  );
  hudState.localDetailsHud.step(qualityLevel, placementState.playerMode != 'intro' && placementState.playerMode != 'sub');
  if (streetLightsState.newYearLights.N && streetLightsState.newYearLights.N.lit !== streetLightsState.newYearLampPoints) {
    streetLightsState.newYearLampPoints = streetLightsState.newYearLights.N.lit;
    streetLightsState.isLampMapDirty = true;
  }
  if (renderFrameState.framesSinceReset % 20 == 1) {
    sharedUniforms.uHole.value.x = loadedDistance();
  }
  if (boatModeState.boatMesh) {
    boatModeState.boatMesh.userData.on = placementState.playerMode == 'boat' && !(movementState.throwing && movementState.throwing.seen());
    boatModeState.boatMesh.geometry.attributes.iA.setXYZW(
      0,
      0,
      floodState.waterLevel + 0.05 + Math.sin(performance.now() / 900) * 0.05,
      0,
      Math.PI - (player.boatYaw ?? 0),
    );
    boatModeState.boatMesh.geometry.attributes.iA.needsUpdate = true;
    boatModeState.boatMesh.userData.O.value.set(player.x, 0, -player.y);
  }
  scheduleUploads();
  if (placementState.playerMode == 'boat') {
    renderFrameState.waterEffects.ship(player, player.x, player.y, player.boatYaw ?? 0, 1.25, 7, boatModeState.boatSpeed);
  } else if (placementState.playerMode == 'skate' && vehicleModesState.skater.kind) {
    renderFrameState.waterEffects.ship(
      vehicleModesState.skater,
      player.x,
      player.y,
      vehicleModesState.skater.h,
      0.26,
      3,
      vehicleModesState.skater.v * 0.75,
    );
  }
  for (const ship of streetTrafficState.ships || []) {
    const shipKind = shipSpecs[ship.k];
    renderFrameState.waterEffects.ship(ship, ship.x, ship.y, ship.h, ship.k == 2 ? 1.6 : shipKind.w, shipKind.L, ship.v);
  }
  if (riverFestivalState.shipState && riverFestivalState.shipState.h !== undefined) {
    renderFrameState.waterEffects.ship(
      riverFestivalState.shipState,
      riverFestivalState.shipState.x,
      riverFestivalState.shipState.y,
      riverFestivalState.shipState.h,
      4,
      34,
      5,
    );
  }
  renderFrameState.waterSpray.step(
    dt,
    floodState.waterLevel,
    placementState.playerMode,
    movementState.locomotion ? boatModeState.boatSpeed * Math.max(0.2, 1 - movementState.locomotion.B.air * 4) : boatModeState.boatSpeed,
  );
  if (gpuProfiler) {
    gpuProfiler.a('f');
  }
  renderFrameState.waterEffects.frame(
    renderFrameState.waterMesh,
    gs.water,
    enterCityState.isWorldReady,
    camera.fov,
    renderHeight,
    isLightDesktop(),
  );
  if (gpuProfiler) {
    gpuProfiler.z('f');
  }
  weather.car = placementState.playerMode == 'car';
  weather.step(dt, cameraPosition);
  weather.lit();
  sharedUniforms.uFast.value = qualityLevel ? 0 : 1;
  sharedUniforms.uCam.value.copy(cameraPosition);
  sharedUniforms.uClip.value = 0;
  renderer.setClearColor(16777215, 1);
  if (gpuProfiler) {
    gpuProfiler.a('t');
  }
  drawShadows();
  if (gpuProfiler) {
    gpuProfiler.z('t');
  }
  ambientMap.step(renderFrameState.framesSinceReset, player.x, player.y, tiles.size * 1000 + detailTiles.size);
  let isWaterNear = false;
  for (let rowOffset = -1; rowOffset < 2 && !isWaterNear; rowOffset++) {
    for (let columnOffset = -1; columnOffset < 2; columnOffset++) {
      if (tileStreamingState.city.W.has(tileIndexAt(player.x + columnOffset * 400, player.y + rowOffset * 400))) {
        isWaterNear = true;
        break;
      }
    }
  }
  const isPuddleReflection =
    currentSky.wet > 0.05 && placementState.playerMode != 'boat' && cameraHeight < 40 && player.g < 3 && floodState.waterLevel < 0;
  const isReflectionOn =
    qualityLevel > 0 &&
    gs.refl > 0 &&
    (isWaterNear || cameraHeight > 25 || isPuddleReflection || floodState.waterLevel > -0.5) &&
    cameraHeight < 900;
  const isReflectionVisible = isReflectionOn && (isPuddleReflection || waterProbe.vis);
  const mirrorHeight = isPuddleReflection ? 0.12 : floodState.waterLevel;
  sharedUniforms.uRon.value = isReflectionOn ? 1 : 0;
  const shouldDrawReflection =
    isReflectionVisible &&
    ((waterProbe.lag = isLightDesktop() ? 3 : 1),
    waterProbe.need(
      cameraPosition,
      cameraYaw,
      cameraPitch,
      camera.fov,
      isPuddleReflection ||
        renderFrameState.framesSinceReset < 40 ||
        webglRendererState.photoSize ||
        webglRendererState.frameSizeOverride ||
        floodState.waterLevel > -0.2 ||
        (videoRecorder && videoRecorder.on),
    ));
  waterProbe.drew = shouldDrawReflection;
  if (shouldDrawReflection) {
    reflectionCamera.fov = isPuddleReflection ? camera.fov : camera.fov * 1.055;
    reflectionCamera.position.set(cameraPosition.x, 2 * mirrorHeight - cameraPosition.y, cameraPosition.z);
    reflectionCamera.rotation.set(-cameraPitch, cameraYaw, -(photoLook.roll || 0) - cameraRoll);
    reflectionCamera.updateMatrixWorld();
    reflectionCamera.updateProjectionMatrix();
    postPipeline.jitR(reflectionCamera);
    sharedUniforms.uVP.value.multiplyMatrices(reflectionCamera.projectionMatrix, reflectionCamera.matrixWorldInverse);
    sharedUniforms.uIVP.value.copy(sharedUniforms.uVP.value).invert();
    sharedUniforms.uCam.value.copy(reflectionCamera.position);
    sharedUniforms.uClip.value = 9 + mirrorHeight + (isPuddleReflection ? 0.1 : 0.15);
    if (inlineGrade || isAppleDesktop) {
      applyObliqueClipPlane(sharedUniforms.uVP.value, reflectionCamera, mirrorHeight + (isPuddleReflection ? 0.1 : 0.15));
    }
    weather.show(false);
    const nearLandmarks = landmarkEntries.filter((landmark) => landmark.me.userData.on && !landmark.l && landmark.g[1]);
    for (const landmark of nearLandmarks) {
      setLandmarkLevel(landmark, 1);
    }
    if (gpuProfiler) {
      gpuProfiler.a('r');
    }
    renderer.setRenderTarget(postPipeline.RR);
    renderer.clear();
    drawPass('r', reflectionCamera);
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    for (const landmark of nearLandmarks) {
      setLandmarkLevel(landmark, 0);
    }
    postPipeline.unjR(reflectionCamera);
    if (gpuProfiler) {
      gpuProfiler.z('r');
    }
    sharedUniforms.uClip.value = 0;
    clipState.on = 0;
    sharedUniforms.uCam.value.copy(cameraPosition);
  }
  if (isReflectionOn && !isPuddleReflection) {
    sharedUniforms.uSt.value.w = 1;
    if (shouldDrawReflection) {
      if (renderFrameState.waterEffects.rdy) {
        renderFrameState.waterEffects.mirror(postPipeline.RR, postPipeline.w, postPipeline.h);
      }
      renderFrameState.waterEffects.U.uMVP.value.multiplyMatrices(reflectionCamera.projectionMatrix, reflectionCamera.matrixWorldInverse);
    } else if (!isReflectionVisible && !waterProbe.old(cameraPosition)) {
      renderFrameState.waterEffects.U.uMVP.value.set(0, 9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1);
    }
  } else if (renderFrameState.waterEffects.rdy) {
    if (gpuProfiler) {
      gpuProfiler.a('o');
    }
    renderFrameState.waterEffects.pano(
      cameraPosition,
      floodState.waterLevel,
      !qualityLevel && (isMobile || isLightDesktop()) ? (isMobile ? drawMobilePanorama : drawPanorama) : drawPass,
      renderFrameState.framesSinceReset,
      renderHeight,
      currentSky,
    );
    if (gpuProfiler) {
      gpuProfiler.z('o');
    }
  }
  postPipeline.jit(camera);
  sharedUniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  sharedUniforms.uIVP.value.copy(sharedUniforms.uVP.value).invert();
  if (placementState.playerMode == 'car') {
    playerCar.vp();
  }
  weather.show(true);
  if (renderFrameState.waterSpray) {
    renderFrameState.waterSpray.show();
  }
  {
    const grade = gradeSettings;
    grade.exp = currentSky.exp;
    grade.ghi = currentSky.ghi;
    grade.gsh = currentSky.gsh;
    grade.sat = currentSky.sat;
  }
  if (postProcessingState.usesInlineGrade) {
    const grade = gradeSettings;
    grade.evs = gs.ev;
    grade.warm = gs.warm;
    grade.lens = gs.lens;
    inlineGrade.begin(grade, renderWidth, renderHeight);
    if (gpuProfiler && gpuProfiler.k) {
      gpuProfiler.iso(() => drawPass('m', camera));
    }
    if (gpuProfiler) {
      gpuProfiler.a('m');
    }
    renderer.setRenderTarget(null);
    renderer.clear();
    drawPass('m', camera);
    postPipeline.unjit(camera);
    inlineGrade.end(grade, renderWidth, renderHeight, exposureKey(), dt || 0.016, postProcessingState.exposureSnapFrames > 0);
    if (gpuProfiler) {
      gpuProfiler.z('m');
      gpuProfiler.z('x');
    }
    postProcessingState.exposureSnapFrames =
      Math.abs(currentSky.az - dayStateState.targetSky.az) > 1 || renderFrameState.framesSinceReset < 40
        ? 1
        : postProcessingState.exposureSnapFrames - 1;
    if (shaderWarmup && shaderWarmup.on) {
      shaderWarmup.step();
    }
    return;
  }
  if (gpuProfiler && gpuProfiler.k) {
    gpuProfiler.iso(() => drawPass('m', camera));
  }
  if (gpuProfiler) {
    gpuProfiler.a('m');
  }
  renderer.setRenderTarget(postPipeline.RT);
  renderer.clear();
  drawPass('m', camera);
  postPipeline.unjit(camera);
  if (gpuProfiler) {
    gpuProfiler.z('m');
    gpuProfiler.a('p');
  }
  const grade = gradeSettings;
  postProcessingState.exposureDt += dt || 0.016;
  if (
    colorBufferType == HalfFloatType &&
    (requestedQuality || postProcessingState.exposureSnapFrames > 0 || renderFrameState.framesSinceReset % 3 == 0)
  ) {
    exposureAdapter.step(
      postPipeline.RT.texture,
      currentSky.exp,
      exposureKey(),
      postProcessingState.exposureDt,
      postProcessingState.exposureSnapFrames > 0,
    );
    postProcessingState.exposureDt = 0;
  }
  postProcessingState.exposureSnapFrames =
    Math.abs(currentSky.az - dayStateState.targetSky.az) > 1 || renderFrameState.framesSinceReset < 40
      ? 1
      : postProcessingState.exposureSnapFrames - 1;
  grade.ev = colorBufferType == HalfFloatType ? exposureAdapter.tex : neutralExposure;
  grade.night = currentSky.night;
  grade.shOn = qualityLevelState.economyLevel < 2;
  grade.sunOn = currentSky.night < 0.6 && currentSky.wet < 0.5;
  grade.shK =
    (0.0005 + Math.max(0, 1 - sharedUniforms.uSun.value.y * 2.2) * 0.0014) * (1 - currentSky.wet * 0.8) * (1 - currentSky.win * 0.45);
  grade.lampK = 1 + currentSky.wet * 0.2 + currentSky.win * 0.4;
  grade.thr = 1.7 / currentSky.exp;
  grade.bl = lerp(0.1, 0.16, currentSky.night);
  grade.sub = false;
  if (renderFrameState.framesSinceReset < 2) {
    postPipeline.cut();
  }
  if (placementState.playerMode == 'car') {
    playerCar.own();
  } else if (placementState.playerMode == 'boat') {
    const boatAxes = movementState.locomotion.RB;
    boatMatrix.set(
      boatAxes[0],
      boatAxes[1],
      boatAxes[2],
      player.x,
      boatAxes[3],
      boatAxes[4],
      boatAxes[5],
      movementState.locomotion.B.z,
      boatAxes[6],
      boatAxes[7],
      boatAxes[8],
      -player.y,
      0,
      0,
      0,
      1,
    );
    postPipeline.own(player.x, movementState.locomotion.B.z + 0.4, -player.y, 3.9, boatMatrix);
  }
  if (postPipeline.taa && cameraHeight < 40) {
    const trackMotion = (motionState, x, y, z, yaw, halfWidth, halfLength, height) => {
      const squaredDistance = (x - cameraPosition.x) ** 2 + (y + cameraPosition.z) ** 2;
      if (squaredDistance < 6400) {
        postPipeline.mv(motionState, x, y, z, yaw, halfWidth, halfLength, height, squaredDistance);
      }
    };
    for (const car of movingCars) {
      trackMotion(car, car.x, car.y, car.z || 0, car.yaw, (car.wd || 0.95) + 0.2, (car.hl || 2.25) + 0.25, car.bus ? 3.7 : 2.3);
    }
    if (streetTrafficState.trams) {
      for (const tram of streetTrafficState.trams) {
        if (tram.sec) {
          tram.sec.forEach((section, sectionIndex) =>
            trackMotion(
              (tram.mo_ || (tram.mo_ = [{}, {}, {}]))[sectionIndex],
              section[0],
              section[1],
              tram.z,
              section[2],
              1.45,
              tram.sl || 7.6,
              4,
            ),
          );
        }
      }
    }
  }
  postPipeline.run(camera, grade);
  if (gpuProfiler) {
    gpuProfiler.z('p');
    gpuProfiler.z('x');
  }
}

const exposureKey = () =>
  currentSky.key * (1 - 0.36 * currentSky.night * currentSky.night * clamp((sharedUniforms.uCam.value.y - 25) / 110, 0, 1));

export const gradeSettings = {};

const boatMatrix = new Matrix4();
