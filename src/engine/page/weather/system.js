import { vectorLength } from '../../shared/math/vector-length.js';
import { liteCloudDomeFragment } from '../shaders/lite.js';
import {
  aerialCloudFragment,
  aerialCloudVertex,
  cloudDomeFragment,
  cloudNoiseFragment,
  cloudShadowMapFragment,
} from '../shaders/clouds.js';
import {
  lensDropsFragment,
  lightningFragment,
  lightningVertex,
  rainFragment,
  rainSplashFragment,
  rainSplashVertex,
  rainVertex,
  snowFragment,
  snowVertex,
} from '../shaders/precipitation.js';
import { cloudParamsByTimeOfDay, cloudParamsByWeather, weatherSkyModifiers } from './sky.js';
import { clamp, lerp } from '../../shared/math/scalar.js';

/** погода: облака, дождь, снег, гроза, капли, обновление света */
export function createWeather({
  first: compileFirst,
  T: three,
  sh: makeMaterial,
  G: uniforms,
  HF: halfFloatType,
  renderer,
  pass,
  FS_V: fullscreenVertex,
  gs: settings,
  lq: qualityLevel,
  SN: sounds,
  scene,
  wl: waterLevel,
  pl: player,
  say,
  lite: isLite = () => false,
  mt: skyVariant = () => 0,
}) {
  const uniform = (value) => ({
    value,
  });
  const Vector3 = three.Vector3;
  const Vector4 = three.Vector4;
  const cloudUniforms = {
    uN3: uniform(null),
    uK0: uniform(new Vector4()),
    uK1: uniform(new Vector4()),
    uK2: uniform(new Vector4()),
    uO: uniform(new Vector3()),
    uJ: uniform(0),
    uNs: uniform(40),
    uAc: uniform(new Vector4()),
    uPv: uniform(null),
  };
  const lightUniformNames = ['uSun', 'uSunC', 'uAmbT', 'uAmbB', 'uZen', 'uHor', 'uHr2', 'uGlow', 'uNight', 'uFog', 'uWinter'];
  for (const key of lightUniformNames) {
    if (uniforms[key]) {
      cloudUniforms[key] = uniform(uniforms[key].value.clone ? uniforms[key].value.clone() : uniforms[key].value);
    }
  }
  const noDepth = {
    depthTest: false,
    depthWrite: false,
  };
  let noiseMaterial;
  let domeMaterial;
  let shadowMaterial;
  let dropsMaterial;
  let dropsTarget = null;
  const aspectUniform = uniform(1.8);
  const dropsAmountUniform = uniform(0);
  const noiseSliceUniform = uniform(0);
  const shadowAreaUniform = uniform(new Vector4());
  let noiseVolume = null;
  let bakedSlices = 0;
  let volumeSize = 0;
  let olderDome = null;
  let newerDome = null;
  let workingDome = null;
  let domeSize = 0;
  let domeRow = 0;
  let domeFrames = 0;
  let urgentFrames = 2;
  let jitterFrame = 0;
  let shadowTarget = null;
  const unusedZero = 0;
  const unusedText = '';
  const cloudParams = cloudParamsByWeather.clear.slice();
  const unusedHeight = 1700;
  const domeCaptures = {
    A: {
      p: new Vector3(),
      t: 0,
    },
    B: {
      p: new Vector3(),
      t: 0,
    },
    C: {
      p: new Vector3(),
      t: 0,
    },
  };
  let cloudOffset = [0, 0];
  const aerialUniforms = {
    uN3: uniform(null),
    uK0: uniform(new Vector4()),
    uK1: uniform(new Vector4()),
    uO: uniform(new Vector3()),
    uNs: uniform(14),
    uUn: uniform(0),
    uJt: uniform(0),
  };
  const CLOUD_WIND = [7.5, -3.2];
  const weather = {
    car: false,
    now: 'clear',
    H: 1670,
    flash: 0,
    bow: 0,
    au: 0,
    pour: 0,
    snow: 0,
    dry: 0,
    cur: cloudParams,
    lite(dt, eye) {
      const now = performance.now() / 1000;
      if (!liteDomeMaterial) {
        liteDomeMaterial = makeMaterial(fullscreenVertex, liteCloudDomeFragment, cloudUniforms, noDepth);
        if (compileFirst && !noiseMaterial) {
          compileFirst([]);
        }
        const blankTexture = new three.DataTexture(new Uint8Array(4), 1, 1);
        blankTexture.needsUpdate = true;
        if (!uniforms.uClA.value) {
          uniforms.uClA.value = uniforms.uClB.value = uniforms.uClS.value = blankTexture;
        }
      }
      if (!rainMesh) {
        buildPrecipitation();
      }
      updatePrecipitation(dt, eye);
      if (!liteDomeMaterial.userData.ok.v) {
        return;
      }
      const goalParams = (weather.now == 'clear' && cloudParamsByTimeOfDay[weather.tod]?.[0]) || cloudParamsByWeather[weather.now];
      const ease = 1 - Math.exp(-dt * (weather.fast ? 60 : 1.6));
      for (let i = 0; i < 8; i++) {
        cloudParams[i] = lerp(cloudParams[i], goalParams[i], ease);
      }
      domeBlend = Math.min(1, domeBlend + dt / (weather.fast || weather.fix ? 0.1 : 1.2));
      const lightChange =
        cloudUniforms.uSunC.value.distanceTo(uniforms.uSunC.value) + cloudUniforms.uHor.value.distanceTo(uniforms.uHor.value) * 2;
      const capturedEye = domeCaptures.B.p;
      const isStale =
        !hasLiteDome ||
        vectorLength(uniforms.uCb.value.x, uniforms.uCb.value.z) > 0.35 ||
        (skyVariant() != lastSkyVariant && !skyVariant());
      if (
        liteSlice < 0 &&
        domeBlend >= 1 &&
        (isStale ||
          lightChange > 0.01 + 0.03 * cloudUniforms.uSunC.value.length() ||
          Math.abs(cloudParams[2] - lastCoverage) > 0.015 ||
          weather.now != lastKind ||
          cloudUniforms.uSun.value.distanceToSquared(uniforms.uSun.value) > 0.0001)
      ) {
        liteTargets ||= [0, 1].map(
          () =>
            new three.WebGLRenderTarget(LITE_DOME_SIZE, LITE_DOME_SIZE, {
              minFilter: three.LinearFilter,
              magFilter: three.LinearFilter,
              depthBuffer: false,
            }),
        );
        liteSlice = 0;
        for (const key of lightUniformNames) {
          if (cloudUniforms[key]) {
            if (cloudUniforms[key].value.copy) {
              cloudUniforms[key].value.copy(uniforms[key].value);
            } else {
              cloudUniforms[key].value = uniforms[key].value;
            }
          }
        }
        const lift = Math.max(0, eye.y + 550 - cloudParams[0]);
        cloudUniforms.uK0.value.set(cloudParams[0] + lift, cloudParams[1] + lift, cloudParams[2], cloudParams[3]);
        cloudUniforms.uK1.value.set(cloudParams[4], cloudParams[5], cloudParams[6], cloudParams[7]);
        cloudUniforms.uO.value.set(eye.x - CLOUD_WIND[0] * now + cloudOffset[0], eye.y, eye.z - CLOUD_WIND[1] * now + cloudOffset[1]);
        lastSkyVariant = skyVariant();
        lastCoverage = cloudParams[2];
        lastKind = weather.now;
        liteEye.copy(eye);
        liteTime = now;
        liteCloudTop = cloudParams[0] + lift + 420;
      }
      if (liteSlice >= 0) {
        const target = liteTargets[0];
        const sliceHeight = LITE_DOME_SIZE / 16;
        do {
          target.scissorTest = true;
          target.scissor.set(0, liteSlice * sliceHeight, LITE_DOME_SIZE, sliceHeight);
          pass(liteDomeMaterial, target);
        } while (++liteSlice < 16 && (weather.fast || weather.fix));
        if (liteSlice > 15) {
          const isFirst = !hasLiteDome;
          liteSlice = -1;
          hasLiteDome = 1;
          liteTargets.reverse();
          weather.H = liteCloudTop;
          const previous = domeCaptures.A;
          domeCaptures.A = domeCaptures.B;
          domeCaptures.B = previous;
          previous.p.copy(liteEye);
          previous.t = liteTime;
          if (isFirst) {
            domeCaptures.A.p.copy(liteEye);
            domeCaptures.A.t = liteTime;
          }
          uniforms.uClB.value = liteTargets[1].texture;
          uniforms.uClA.value = liteTargets[isFirst ? 1 : 0].texture;
          domeBlend = isFirst ? 1 : 0;
          domeFrames = 0;
        }
      }
      uniforms.uClP.value.w = 0;
      uniforms.uCx.value.set(
        domeBlend,
        lerp(uniforms.uCx.value.y, hasLiteDome, weather.fast || weather.fix ? 0.3 : 1 - Math.exp(-dt * 2.5)),
      );
      for (const [capture, shift] of [
        [domeCaptures.A, uniforms.uCa.value],
        [domeCaptures.B, uniforms.uCb.value],
      ]) {
        const inverseHeight = 1 / Math.max(300, (weather.H || 1600) - eye.y);
        const age = now - capture.t;
        shift.set(
          (eye.x - capture.p.x - CLOUD_WIND[0] * age) * inverseHeight,
          0,
          (eye.z - capture.p.z - CLOUD_WIND[1] * age) * inverseHeight,
        );
      }
    },
    init() {
      noiseMaterial = makeMaterial(
        fullscreenVertex,
        cloudNoiseFragment,
        {
          uZ: noiseSliceUniform,
        },
        noDepth,
      );
      domeMaterial = makeMaterial(fullscreenVertex, cloudDomeFragment, cloudUniforms, noDepth);
      shadowMaterial = makeMaterial(
        fullscreenVertex,
        cloudShadowMapFragment,
        {
          ...cloudUniforms,
          uSp: shadowAreaUniform,
        },
        noDepth,
      );
      dropsMaterial = makeMaterial(
        fullscreenVertex,
        lensDropsFragment,
        {
          uAs: aspectUniform,
          uDk: dropsAmountUniform,
        },
        noDepth,
      );
      if (compileFirst) {
        compileFirst([noiseMaterial, domeMaterial, shadowMaterial]);
      }
      const pixel = new Uint8Array([0, 0, 0, 0]);
      const blankTexture = new three.DataTexture(pixel, 1, 1);
      blankTexture.needsUpdate = true;
      uniforms.uClA.value = uniforms.uClB.value = uniforms.uClS.value = blankTexture;
      if (!rainMesh) {
        buildPrecipitation();
      }
    },
    hot(frames = 2) {
      urgentFrames = Math.max(urgentFrames, frames);
    },
    goal(preset) {
      if (preset.win) {
        weather.dry = weather.bowT = 0;
      }
      if (preset.n != weather.tod) {
        weather.tod = preset.n;
        cloudOffset = cloudParamsByTimeOfDay[preset.n]?.[1] || [0, 0];
        urgentFrames = Math.max(urgentFrames, 4);
        shadowState.x = 1000000000;
      }
      const sky = {
        ...weatherSkyModifiers[weather.now](preset),
        hr2: weatherSkyModifiers[weather.now]({
          ...preset,
          hor: preset.hr2,
        }).hor,
      };
      return weather.dry > 0
        ? {
            ...sky,
            wet: Math.max(sky.wet, 0.75),
            el: Math.min(sky.el, preset.el > 30 ? 31 : 99),
          }
        : sky;
    },
    set(kind) {
      if (kind == weather.now) {
        return;
      }
      const previous = weather.now;
      const wasRainy = previous == 'rain' || previous == 'storm';
      weather.now = kind;
      urgentFrames = 4;
      weather.nb = 2.5;
      weather.dry = wasRainy && (kind == 'clear' || kind == 'cloud') ? 75 : 0;
      weather.bowT = weather.dry && kind == 'clear' ? 70 : 0;
    },
    bolt(azimuthDegrees, distance = 2600, strikeX, strikeZ) {
      const azimuth =
        (azimuthDegrees ?? (Math.random() < 0.7 ? player.yaw * 57.3 + (Math.random() - 0.5) * 70 : Math.random() * 360)) / 57.3;
      if (strikeX === undefined) {
        strikeX = player.x + Math.sin(azimuth) * distance;
        strikeZ = -player.y - Math.cos(azimuth) * distance;
      }
      strikeLightning(strikeX, strikeZ);
      weather.ft = 0;
      weather.fl = 1;
      uniforms.uBolt.value.x = (strikeX - player.x) / vectorLength(strikeX - player.x, strikeZ + player.y);
      uniforms.uBolt.value.z = (strikeZ + player.y) / vectorLength(strikeX - player.x, strikeZ + player.y);
      if (sounds.thunder) {
        sounds.thunder(vectorLength(strikeX - player.x, strikeZ + player.y));
      }
    },
    step(dt, eye) {
      if (isLite() && weather.now != 'aurora') {
        return weather.lite(dt, eye);
      }
      if (!noiseMaterial) {
        weather.init();
      }
      updatePrecipitation(dt, eye);
      if (!noiseMaterial.userData.ok.v || !domeMaterial.userData.ok.v) {
        return;
      }
      const now = performance.now() / 1000;
      const goalParams = (weather.now == 'clear' && cloudParamsByTimeOfDay[weather.tod]?.[0]) || cloudParamsByWeather[weather.now];
      const ease = 1 - Math.exp(-dt * (weather.fast ? 60 : 0.9));
      for (let i = 0; i < 8; i++) {
        cloudParams[i] = lerp(cloudParams[i], goalParams[i], ease);
      }
      weather.au = lerp(weather.au, weather.now == 'aurora' ? 1 : 0, ease);
      const hasFineClouds = settings.clouds;
      const noiseSize = hasFineClouds ? 128 : 64;
      if (volumeSize != noiseSize && (!noiseVolume || bakedSlices >= volumeSize)) {
        if (noiseVolume) {
          noiseVolume.dispose();
        }
        volumeSize = noiseSize;
        bakedSlices = 0;
        noiseVolume = new three.WebGL3DRenderTarget(noiseSize, noiseSize, noiseSize, {
          depthBuffer: false,
          type: three.UnsignedByteType,
          format: three.RGBAFormat,
        });
        const noiseTexture = noiseVolume.texture;
        noiseTexture.wrapS = noiseTexture.wrapT = noiseTexture.wrapR = three.RepeatWrapping;
        noiseTexture.minFilter = noiseTexture.magFilter = three.LinearFilter;
        cloudUniforms.uN3.value = noiseTexture;
      }
      if (bakedSlices < volumeSize) {
        for (let baked = 0; baked < (domeFrames ? (volumeSize > 64 ? 6 : 4) : 32) && bakedSlices < volumeSize; baked++, bakedSlices++) {
          noiseSliceUniform.value = (bakedSlices + 0.5) / volumeSize;
          pass(noiseMaterial, noiseVolume, bakedSlices);
        }
        urgentFrames = 3;
        return;
      }
      const wantedDomeSize = hasFineClouds ? (qualityLevel() > 2 ? 1536 : 1024) : 512;
      if (wantedDomeSize != domeSize) {
        const makeDomeTarget = () =>
          new three.WebGLRenderTarget(wantedDomeSize, wantedDomeSize, {
            type: halfFloatType,
            minFilter: three.LinearFilter,
            magFilter: three.LinearFilter,
            depthBuffer: false,
          });
        const oldTargets = [olderDome, newerDome, workingDome];
        olderDome = makeDomeTarget();
        newerDome = makeDomeTarget();
        workingDome = makeDomeTarget();
        for (const target of [olderDome, newerDome, workingDome]) {
          pass(null, target);
        }
        oldTargets.forEach((oldTarget) => oldTarget && oldTarget.dispose());
        domeSize = wantedDomeSize;
        domeRow = 0;
        domeFrames = 0;
        urgentFrames = 3;
      }
      updateCloudShadow(now, eye, wantedDomeSize);
      if (
        cloudUniforms.uSunC.value.distanceTo(uniforms.uSunC.value) > 0.04 + 0.05 * cloudUniforms.uSunC.value.length() ||
        cloudUniforms.uHor.value.distanceTo(uniforms.uHor.value) > 0.01 + 0.05 * cloudUniforms.uHor.value.length() ||
        Math.abs(cloudParams[2] - goalParams[2]) > 0.02 ||
        Math.abs(weather.au - (weather.now == 'aurora' ? 1 : 0)) > 0.05
      ) {
        urgentFrames = Math.max(urgentFrames, 2);
      }
      const sliceCount = domeFrames
        ? urgentFrames > 0
          ? hasFineClouds
            ? 6
            : 8
          : Math.max(8, Math.min(hasFineClouds ? 48 : 72, (player.y3 > 60 || weather.now == 'storm' ? 0.9 : 1.6) / Math.max(dt, 0.004))) | 0
        : 2;
      if (!domeRow) {
        for (const key of lightUniformNames) {
          if (cloudUniforms[key]) {
            if (cloudUniforms[key].value.copy) {
              cloudUniforms[key].value.copy(uniforms[key].value);
            } else {
              cloudUniforms[key].value = uniforms[key].value;
            }
          }
        }
        if (weather.day) {
          weather.day(cloudUniforms);
        }
        const lift = Math.max(0, eye.y + 550 - cloudParams[0]);
        cloudUniforms.uK0.value.set(cloudParams[0] + lift, cloudParams[1] + lift, cloudParams[2] - 0.3 * (weather.un || 0), cloudParams[3]);
        cloudUniforms.uK1.value.set(cloudParams[4], cloudParams[5], cloudParams[6], cloudParams[7]);
        domeCaptures.C.p.copy(eye);
        domeCaptures.C.t = now;
        cloudUniforms.uO.value.set(eye.x - CLOUD_WIND[0] * now + cloudOffset[0], eye.y, eye.z - CLOUD_WIND[1] * now + cloudOffset[1]);
        cloudUniforms.uK2.value.set(weather.au, now, -CLOUD_WIND[0] * now + cloudOffset[0], -CLOUD_WIND[1] * now + cloudOffset[1]);
        cloudUniforms.uJ.value = ++jitterFrame % 16;
        const inverseHeight = 1 / Math.max(300, weather.H - eye.y);
        const age = now - domeCaptures.B.t;
        cloudUniforms.uPv.value = newerDome.texture;
        cloudUniforms.uAc.value.set(
          (eye.x - domeCaptures.B.p.x - CLOUD_WIND[0] * age) * inverseHeight,
          0,
          (eye.z - domeCaptures.B.p.z - CLOUD_WIND[1] * age) * inverseHeight,
          urgentFrames > 0 || domeFrames < 2 ? 0 : 0.72,
        );
        cloudUniforms.uNs.value = hasFineClouds ? (qualityLevel() > 2 ? 84 : 60) : 34;
        weather.H = cloudParams[0] + lift + 420;
      }
      const rowsPerStep = Math.ceil(domeSize / sliceCount);
      workingDome.scissorTest = true;
      workingDome.scissor.set(0, domeRow, domeSize, Math.min(rowsPerStep, domeSize - domeRow));
      pass(domeMaterial, workingDome);
      domeRow += rowsPerStep;
      if (domeRow >= domeSize) {
        domeRow = 0;
        const recycled = olderDome;
        olderDome = newerDome;
        newerDome = workingDome;
        workingDome = recycled;
        const previous = domeCaptures.A;
        domeCaptures.A = domeCaptures.B;
        domeCaptures.B = domeCaptures.C;
        domeCaptures.C = previous;
        domeFrames++;
        if (urgentFrames > 0) {
          urgentFrames--;
        }
        uniforms.uClA.value = olderDome.texture;
        uniforms.uClB.value = newerDome.texture;
      }
      uniforms.uCx.value.set(
        domeFrames > 1 ? Math.min(1, (domeRow || 0) / domeSize) : 1,
        lerp(
          uniforms.uCx.value.y,
          domeFrames ? 1 : 0,
          weather.fast || weather.fix ? 0.12 : 1 - Math.exp(-Math.min(1, now - (weather.ct || now)) * 2.5),
        ),
      );
      weather.ct = now;
      const setCaptureShift = (capture, shift) => {
        const inverseHeight = 1 / Math.max(300, (weather.H || 1600) - eye.y);
        const age = now - capture.t;
        shift.set(
          (eye.x - capture.p.x - CLOUD_WIND[0] * age) * inverseHeight,
          0,
          (eye.z - capture.p.z - CLOUD_WIND[1] * age) * inverseHeight,
        );
      };
      setCaptureShift(domeCaptures.A, uniforms.uCa.value);
      setCaptureShift(domeCaptures.B, uniforms.uCb.value);
    },
  };
  const LITE_DOME_SIZE = 1024;
  const liteEye = new Vector3();
  let liteSlice = -1;
  let hasLiteDome = 0;
  let liteTime = 0;
  let liteCloudTop = 0;
  let liteDomeMaterial;
  let liteTargets;
  let domeBlend = 1;
  let lastCoverage = 0;
  let lastSkyVariant = -1;
  let lastKind = '';
  const shadowState = {
    x: 1000000000,
    z: 0,
    ox: 0,
    oz: 0,
    t: 0,
    k: 0,
    sun: new Vector3(),
    c: 0,
    n: 0,
  };
  function updateCloudShadow(now, eye, domeSize) {
    if (!shadowMaterial.userData.ok.v) {
      return;
    }
    const sunDirection = uniforms.uSun.value;
    const mapSize = domeSize > 600 ? 512 : 256;
    const signature = (weather.now == 'clear') + cloudParams[2] * 9 + cloudParams[3] * 99 + cloudParams[0] * 0.003 + cloudParams[1] * 0.003;
    if (shadowState.n != mapSize) {
      if (shadowTarget) {
        shadowTarget.dispose();
      }
      shadowTarget = new three.WebGLRenderTarget(mapSize, mapSize, {
        type: three.UnsignedByteType,
        minFilter: three.LinearFilter,
        magFilter: three.LinearFilter,
        depthBuffer: false,
      });
      shadowState.n = mapSize;
      shadowState.x = 1000000000;
    }
    if (
      vectorLength(eye.x - shadowState.x, eye.z - shadowState.z) > 1500 ||
      shadowState.sun.distanceToSquared(sunDirection) > 0.00001 ||
      Math.abs(signature - shadowState.c) > 0.02 ||
      now - shadowState.t > 900
    ) {
      shadowState.x = eye.x;
      shadowState.z = eye.z;
      shadowState.sun.copy(sunDirection);
      shadowState.c = signature;
      shadowState.t = now;
      const shadowHeight = cloudParams[0] + (cloudParams[1] - cloudParams[0]) * 0.3;
      const sunReach = shadowHeight / Math.max(sunDirection.y, 0.04);
      const savedShape = cloudUniforms.uK0.value.clone();
      shadowAreaUniform.value.set(
        eye.x + sunDirection.x * sunReach - CLOUD_WIND[0] * now + cloudOffset[0],
        eye.z + sunDirection.z * sunReach - CLOUD_WIND[1] * now + cloudOffset[1],
        13000,
        0,
      );
      cloudUniforms.uK0.value.set(cloudParams[0], cloudParams[1], cloudParams[2] - (weather.now == 'clear' ? 0.045 : 0), cloudParams[3]);
      pass(shadowMaterial, shadowTarget);
      cloudUniforms.uK0.value.copy(savedShape);
      uniforms.uClS.value = shadowTarget.texture;
    }
    const coverage = Math.min(1, Math.max(0, (0.72 - cloudParams[2]) / 0.1));
    uniforms.uClP.value.set(
      shadowState.x + CLOUD_WIND[0] * (now - shadowState.t),
      shadowState.z + CLOUD_WIND[1] * (now - shadowState.t),
      1 / 13000,
      lerp(0.4, 0.74, Math.min(1, Math.max(0, (eye.y - 8) / 110))) * coverage * (1 - Math.min(1, weather.flash * 3)),
    );
  }
  const precipitationNearUniform = {
    value: 0,
  };
  let rainMesh;
  let splashMesh;
  let snowPoints;
  let aerialMesh;
  let lightningMesh;
  let boltPositions;
  let boltEnds;
  const makeQuadGeometry = (vertexCount, fill) => {
    const vertices = new Float32Array(vertexCount * 4);
    fill(vertices);
    return new three.BufferGeometry().setAttribute('position', new three.BufferAttribute(vertices, 4));
  };
  function buildPrecipitation() {
    const blending = {
      transparent: true,
      depthWrite: false,
      blending: three.CustomBlending,
      blendSrc: three.SrcAlphaFactor,
      blendDst: three.OneMinusSrcAlphaFactor,
      blendSrcAlpha: three.OneFactor,
      blendDstAlpha: three.OneFactor,
    };
    const addHidden = (mesh, order) => {
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      mesh.visible = false;
      scene.add(mesh);
      return mesh;
    };
    const random = Math.random;
    {
      const geometry = makeQuadGeometry(20800, (vertices) => {
        for (let i = 0; i < 5200; i++) {
          const x = random();
          const y = random();
          const z = random();
          for (let corner = 0; corner < 4; corner++) {
            vertices.set([x, y, z, corner], (i * 4 + corner) * 4);
          }
        }
      });
      const indices = new Uint16Array(5200 * 6);
      for (let i = 0; i < 5200; i++) {
        indices.set(
          [0, 1, 2, 2, 1, 3].map((index) => index + i * 4),
          i * 6,
        );
      }
      geometry.setIndex(new three.BufferAttribute(indices, 1));
      rainMesh = addHidden(
        new three.Mesh(
          geometry,
          makeMaterial(
            rainVertex,
            rainFragment,
            {
              uNr: precipitationNearUniform,
            },
            blending,
          ),
        ),
        6,
      );
    }
    {
      const geometry = makeQuadGeometry(2800, (vertices) => {
        for (let i = 0; i < 700; i++) {
          for (let corner = 0; corner < 4; corner++) {
            vertices.set([(corner % 2) * 2 - 1, (corner >> 1) * 2 - 1, 0, i + 0.5], (i * 4 + corner) * 4);
          }
        }
      });
      const indices = new Uint16Array(700 * 6);
      for (let i = 0; i < 700; i++) {
        indices.set(
          [0, 1, 2, 2, 1, 3].map((index) => index + i * 4),
          i * 6,
        );
      }
      geometry.setIndex(new three.BufferAttribute(indices, 1));
      splashMesh = addHidden(new three.Mesh(geometry, makeMaterial(rainSplashVertex, rainSplashFragment, {}, blending)), 6);
    }
    {
      const positions = new Float32Array(90000).map(random);
      snowPoints = addHidden(
        new three.Points(
          new three.BufferGeometry().setAttribute('position', new three.BufferAttribute(positions, 3)),
          makeMaterial(
            snowVertex,
            snowFragment,
            {
              uNr: precipitationNearUniform,
            },
            blending,
          ),
        ),
        5,
      );
    }
    {
      const geometry = new three.BufferGeometry();
      boltPositions = new three.BufferAttribute(new Float32Array(420 * 16), 4);
      boltEnds = new three.BufferAttribute(new Float32Array(420 * 16), 4);
      for (const attribute of [boltPositions, boltEnds]) {
        attribute.setUsage(three.DynamicDrawUsage);
      }
      const indices = new Uint16Array(420 * 6);
      for (let i = 0; i < 420; i++) {
        indices.set(
          [0, 1, 2, 2, 1, 3].map((index) => index + i * 4),
          i * 6,
        );
      }
      geometry.setAttribute('position', boltPositions);
      geometry.setAttribute('aB', boltEnds);
      geometry.setIndex(new three.BufferAttribute(indices, 1));
      lightningMesh = addHidden(
        new three.Mesh(
          geometry,
          makeMaterial(
            lightningVertex,
            lightningFragment,
            {},
            {
              ...blending,
              blending: three.AdditiveBlending,
            },
          ),
        ),
        4,
      );
    }
  }
  let segmentCount = 0;
  const addBoltSegment = (from, to, width) => {
    if (segmentCount >= 420) {
      return;
    }
    const positions = boltPositions.array;
    const ends = boltEnds.array;
    const base = segmentCount++ * 16;
    for (let corner = 0; corner < 4; corner++) {
      const point = corner > 1 ? to : from;
      const side = (corner % 2) * 2 - 1;
      positions[base + corner * 4] = point[0];
      positions[base + corner * 4 + 1] = point[1];
      positions[base + corner * 4 + 2] = point[2];
      positions[base + corner * 4 + 3] = side;
      ends[base + corner * 4] = to[0] + (corner > 1 ? to[0] - from[0] : 0);
      ends[base + corner * 4 + 1] = to[1] + (corner > 1 ? to[1] - from[1] : 0);
      ends[base + corner * 4 + 2] = to[2] + (corner > 1 ? to[2] - from[2] : 0);
      ends[base + corner * 4 + 3] = width;
    }
  };
  function jaggedPath(from, to, depth, spread) {
    let path = [from, to];
    for (let level = 0; level < depth; level++) {
      const refined = [path[0]];
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        const jitter = vectorLength(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * spread;
        refined.push(
          [
            (a[0] + b[0]) / 2 + (Math.random() - 0.5) * jitter,
            (a[1] + b[1]) / 2 + (Math.random() - 0.5) * jitter * 0.4,
            (a[2] + b[2]) / 2 + (Math.random() - 0.5) * jitter,
          ],
          b,
        );
      }
      path = refined;
    }
    return path;
  }
  function strikeLightning(x, z) {
    segmentCount = 0;
    const spread = () => Math.random() - 0.5;
    const groundY = x == peterPaulSpire[0] ? peterPaulSpire[2] : 0;
    const boltStart = [x + spread() * 700, cloudParams[0] + 120, z + spread() * 700];
    const trunk = jaggedPath(boltStart, [x, groundY, z], 6, 0.34);
    for (let i = 1; i < trunk.length; i++) {
      addBoltSegment(trunk[i - 1], trunk[i], 1);
    }
    for (let branchIndex = 0; branchIndex < 9; branchIndex++) {
      const forkIndex = (4 + Math.random() * (trunk.length * 0.75)) | 0;
      const fork = trunk[forkIndex];
      const drop = (fork[1] - groundY) * (0.25 + 0.45 * Math.random());
      const branch = jaggedPath(fork, [fork[0] + spread() * drop * 2.2, fork[1] - drop, fork[2] + spread() * drop * 2.2], 4, 0.42);
      for (let i = 1; i < branch.length; i++) {
        addBoltSegment(branch[i - 1], branch[i], 0.42 * (1 - i / branch.length) + 0.06);
      }
    }
    lightningMesh.geometry.setDrawRange(0, segmentCount * 6);
    boltPositions.needsUpdate = boltEnds.needsUpdate = true;
  }
  const wind = [2.2, -1];
  const unusedIndex = 0;
  function updatePrecipitation(dt, eye) {
    const kind = weather.now;
    const ease = 1 - Math.exp(-dt * (weather.fast ? 60 : 1.1));
    const rainGoal = kind == 'storm' ? 1 : kind == 'rain' ? 0.8 : 0;
    weather.pour = lerp(weather.pour, rainGoal, ease);
    if (weather.pour < 0.02 && !rainGoal) {
      weather.pour = 0;
    }
    weather.snow = lerp(weather.snow, kind == 'snow' ? 1 : 0, ease);
    const now = performance.now() / 1000;
    const gust = 1 + 0.35 * Math.sin(now * 0.31) + 0.25 * Math.sin(now * 0.83 + 2);
    const windSpeed = kind == 'storm' ? 4.4 : kind == 'snow' ? 2.6 : kind == 'rain' ? 2 : 0.7;
    wind[0] = lerp(wind[0], windSpeed * 0.9 * gust, ease);
    wind[1] = lerp(wind[1], -windSpeed * 0.42 * gust, ease);
    windDrift[0] += wind[0] * dt;
    windDrift[1] += wind[1] * dt;
    uniforms.uWind.value.set(wind[0], wind[1], 1);
    uniforms.uWsh.value.set(windDrift[0], windDrift[1]);
    if (weather.dry > 0 && (weather.dry -= dt) <= 0 && weather.redo) {
      weather.redo();
    }
    weather.bow = lerp(weather.bow, weather.bowT > 0 && weather.bowT < 66 ? 1 : 0, 1 - Math.exp(-dt * 0.7));
    if (weather.bowT > 0) {
      weather.bowT -= dt;
    }
    if (kind == 'storm' && !weather.fix && (weather.nb -= dt) < 0) {
      weather.nb = 2.5 + Math.random() * 7;
      if (Math.random() < 0.14 && vectorLength(player.x - peterPaulSpire[0], player.y + peterPaulSpire[1]) > 250) {
        weather.bolt(0, 0, peterPaulSpire[0], peterPaulSpire[1]);
      } else {
        weather.bolt(undefined, 900 + Math.random() ** 2 * 5200);
      }
    }
    let flash = 0;
    if (weather.fl) {
      const flashAge = (weather.ft += dt);
      flash =
        Math.exp(-flashAge * 13) +
        (flashAge > 0.11 ? 0.75 * Math.exp(-(flashAge - 0.11) * 16) : 0) +
        (flashAge > 0.27 ? 0.9 * Math.exp(-(flashAge - 0.27) * 7) : 0);
      if (flashAge > 1.6) {
        weather.fl = 0;
        flash = 0;
      }
    }
    weather.flash = weather.hold ?? flash;
    uniforms.uBolt.value.w = weather.flash;
    uniforms.uPour.value = weather.pour;
    uniforms.uSnow.value = weather.snow;
    uniforms.uWx.value.set(
      weather.pour * 0.8,
      weather.flash * (uniforms.uNight.value > 0.3 ? 1 : 0.8),
      weather.bow * (1 - Math.min(1, uniforms.uNight.value * 2.5 + uniforms.uWinter.value * 2)),
      weather.au,
    );
    if (!rainMesh) {
      return;
    }
    precipitationNearUniform.value = weather.car ? 1.1 : 0;
    const lensDrops =
      qualityLevel() && settings.lens > 0 && !weather.car
        ? weather.pour * clamp((1150 - eye.y) / 300, 0, 1) * (0.45 + 0.55 * clamp((player.pitch || 0) * 3 + 0.6, 0, 1))
        : 0;
    dropsAmountUniform.value = lensDrops;
    uniforms.uDrop.value = lerp(uniforms.uDrop.value, lensDrops > 0.02 ? 1 : 0, ease);
    if (uniforms.uDrop.value > 0.004 && dropsMaterial.userData.ok.v) {
      if (!dropsTarget) {
        dropsTarget = new three.WebGLRenderTarget(640, 360, {
          type: three.UnsignedByteType,
          minFilter: three.LinearFilter,
          magFilter: three.LinearFilter,
          depthBuffer: false,
        });
      }
      aspectUniform.value = innerWidth / innerHeight;
      pass(dropsMaterial, dropsTarget);
      uniforms.tDrop.value = dropsTarget.texture;
    } else if (dropsTarget && lensDrops < 0.02 && uniforms.uDrop.value < 0.003) {
      dropsTarget.dispose();
      dropsTarget = null;
      uniforms.uDrop.value = 0;
      uniforms.tDrop.value = null;
    }
    const height = eye.y;
    const isCompiled = (mesh) => mesh.material.userData.ok.v;
    {
      const cloudProximity = clamp((eye.y - 1430) / 350, 0, 1);
      weather.un = cloudProximity;
      if (eye.y > 1150 && !aerialMesh) {
        const geometry = new three.BufferGeometry().setAttribute(
          'position',
          new three.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0, 1]), 3),
        );
        geometry.setIndex([0, 1, 2, 2, 1, 3]);
        aerialMesh = new three.Mesh(
          geometry,
          makeMaterial(aerialCloudVertex, aerialCloudFragment, aerialUniforms, {
            transparent: true,
            depthWrite: false,
            blending: three.CustomBlending,
            blendSrc: three.SrcAlphaFactor,
            blendDst: three.OneMinusSrcAlphaFactor,
            blendSrcAlpha: three.ConstantAlphaFactor,
            blendAlpha: 0.03,
            blendDstAlpha: three.OneFactor,
          }),
        );
        aerialMesh.frustumCulled = false;
        aerialMesh.renderOrder = 7;
        aerialMesh.visible = false;
        scene.add(aerialMesh);
      }
      if (
        aerialMesh &&
        ((aerialMesh.on = cloudProximity > 0.004 && aerialMesh.material.userData.ok.v && !!cloudUniforms.uN3.value), aerialMesh.on)
      ) {
        const now = performance.now() / 1000;
        aerialUniforms.uN3.value = cloudUniforms.uN3.value;
        aerialUniforms.uK0.value.set(560, 1420, Math.min(cloudParams[2], 0.6) - (qualityLevel() ? 0 : 0.03), cloudParams[3] * 2.4);
        aerialUniforms.uK1.value.set(cloudParams[4] * 0.3, cloudParams[5] * (qualityLevel() ? 1 : 0.6), 0, 0);
        aerialUniforms.uO.value.set(cloudOffset[0] - CLOUD_WIND[0] * now, 0, cloudOffset[1] - CLOUD_WIND[1] * now);
        aerialUniforms.uNs.value = [18, 16, 20, 30][qualityLevel()] || 14;
        aerialMesh.a = Math.min(1, (aerialMesh.a || 0) + dt * 0.7);
        aerialUniforms.uUn.value = cloudProximity * cloudProximity * (3 - 2 * cloudProximity) * aerialMesh.a;
        aerialUniforms.uJt.value = qualityLevel() ? (Math.max(aerialUniforms.uJt.value, 0) + 1) % 16 : -1;
      }
    }
    rainMesh.on = weather.pour > 0.02 && height < 700 && isCompiled(rainMesh);
    rainMesh.geometry.setDrawRange(0, 6 * Math.round(5200 * (qualityLevel() ? 1 : 0.55) * weather.pour));
    splashMesh.on = weather.pour > 0.1 && height - player.g < 14 && isCompiled(splashMesh);
    uniforms.uGy.value = Math.max(player.g || 0, waterLevel());
    splashMesh.geometry.setDrawRange(0, 6 * (qualityLevel() ? 700 : 320));
    snowPoints.on = uniforms.uWinter.value > 0.4 && height < 700 && isCompiled(snowPoints);
    snowPoints.geometry.setDrawRange(
      0,
      Math.round((qualityLevel() ? 1 : 0.6) * lerp(5600, qualityLevel() > 1 ? 30000 : 22000, weather.snow)),
    );
    lightningMesh.on = weather.flash > 0.004 && isCompiled(lightningMesh);
  }
  weather.lit = () => {
    const flash = weather.flash;
    if (flash < 0.004) {
      return;
    }
    const boost = uniforms.uNight.value > 0.9 ? 1 : 1.7;
    const addLight = (uniform, r, g, b) => {
      uniform.value.x += r * flash * boost;
      uniform.value.y += g * flash * boost;
      uniform.value.z += b * flash * boost;
    };
    addLight(uniforms.uSunC, 2.6, 3.1, 4.2);
    addLight(uniforms.uAmbT, 0.22, 0.27, 0.38);
    addLight(uniforms.uHor, 0.1, 0.13, 0.19);
  };
  weather.show = (isShown) => {
    if (rainMesh) {
      rainMesh.visible = isShown && !!rainMesh.on;
      splashMesh.visible = isShown && !!splashMesh.on;
      snowPoints.visible = isShown && !!snowPoints.on;
      lightningMesh.visible = !!lightningMesh.on;
    }
    if (aerialMesh) {
      aerialMesh.visible = isShown && !!aerialMesh.on;
    }
  };
  return weather;
}

const peterPaulSpire = [37, -1241, 121];

const windDrift = [0, 0];
