import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  CustomBlending,
  DataTexture,
  DepthTexture,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  OneFactor,
  RGBFormat,
  RGFormat,
  RawShaderMaterial,
  Scene,
  UnsignedInt101111Type,
  UnsignedIntType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import { ambientOcclusionFragment, occlusionBlurFragment, screenVertex } from '../shaders/postprocess.js';
import { deviceModeFlags, gs } from '../ui/graphics-settings.js';
import { photoLook } from '../camera/film-look.js';
import {
  average16Fragment,
  bloomDownsampleFragment,
  bloomUpsampleFragment,
  compositeFragment,
  compositeVertex,
  downsampleColorDepthFragment,
  halfResOcclusionFragment,
  indirectBlurFragment,
  indirectLightFragment,
  lightShaftsFragment,
  makeAtmosphereCompositeFragment,
  makeLensBlurFragment,
  postPrecisionPrefix,
  screenReflectionFragment,
  shaftsBlurFragment,
  starburstFragment,
  temporalAntialiasFragment,
  wideBloomFragment,
} from '../shaders/post-effects.js';
import { makeUniform } from './shared-uniforms.js';

const halton = (index, base) => {
  let fraction = 1;
  let result = 0;
  for (; index > 0;) {
    fraction /= base;
    result += fraction * (index % base);
    index = (index / base) | 0;
  }
  return result;
};

const JITTER_OFFSETS = [...Array(32)].map((_hole, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);

/** цепочка постобработки: AO, лучи, отражения, TAA, свечение, сборка */
export function createPostPipeline({ renderer, G: sharedUniforms, MSA: maxSamples, HF: hdrType, NP: compileSynchronously }) {
  const Vector22 = Vector2;
  const Vector32 = Vector3;
  const Vector42 = Vector4;
  const Matrix42 = Matrix4;
  const isHalfFloat = hdrType == HalfFloatType;
  const createTarget = (width, height, options = {}) =>
    new WebGLRenderTarget(Math.max(2, width | 0), Math.max(2, height | 0), {
      type: hdrType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthBuffer: false,
      ...options,
    });
  const quadScene = new Scene();
  const quadMesh = new Mesh(
    new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
  );
  const quadCamera = new Camera();
  quadMesh.frustumCulled = false;
  quadScene.add(quadMesh);
  const createMoverSlots = () =>
    Array.from(
      {
        length: 10,
      },
      () => new Vector42(),
    );
  const movers = [];
  let moverCount = 0;
  let walkerCount = 0;
  const giParams = [1.5, 3.2, 0.12];
  const uniforms = {
    tD: makeUniform(null),
    uNF: makeUniform(new Vector22()),
    uPr: makeUniform(new Vector22()),
    uPM: makeUniform(new Matrix42()),
    uPB: makeUniform(new Matrix42()),
    uIV: makeUniform(new Matrix42()),
    uBx: makeUniform(new Vector42()),
    uPV: makeUniform(new Matrix42()),
    uMn: makeUniform(0),
    uMa: makeUniform(createMoverSlots()),
    uMb: makeUniform(createMoverSlots()),
    uMc: makeUniform(createMoverSlots()),
    uWk: makeUniform(
      Array.from(
        {
          length: 64,
        },
        () => new Vector42(),
      ),
    ),
    uVM: makeUniform(new Matrix42()),
    uIM: makeUniform(new Matrix42()),
    uRs: makeUniform(new Vector42()),
    uOs: makeUniform(new Vector42()),
    uJ: makeUniform(new Vector22()),
    uFr: sharedUniforms.uFr,
    uNight: sharedUniforms.uNight,
    uFd: makeUniform(new Vector32()),
    uSu: sharedUniforms.uSun,
    uClA: sharedUniforms.uClA,
    uClB: sharedUniforms.uClB,
    uCa: sharedUniforms.uCa,
    uCb: sharedUniforms.uCb,
    uCx: sharedUniforms.uCx,
    uSuC: sharedUniforms.uSunC,
    uHr2: sharedUniforms.uHr2,
    uHor: sharedUniforms.uHor,
    uGlow: sharedUniforms.uGlow,
    uHz: sharedUniforms.uHz,
    uSp: makeUniform(new Vector32()),
    uFd3: makeUniform(new Vector32()),
    uFdx: makeUniform(new Vector32()),
    uFdy: makeUniform(new Vector32()),
    uSz: makeUniform(new Vector42()),
    uSS: makeUniform(new Vector32()),
    uSN: makeUniform(new Vector32()),
    uLm: makeUniform(
      Array.from(
        {
          length: 32,
        },
        () => new Vector42(),
      ),
    ),
    uLn_: makeUniform(0),
    tAO: makeUniform(null),
    uAoP: makeUniform(new Vector22()),
    tSH: makeUniform(null),
    tRF: makeUniform(null),
    tGI: makeUniform(null),
    uGz: makeUniform(new Vector42()),
  };
  const materialCache = new Map();
  const getMaterial = (key, fragmentSource, makeUniforms, config = {}) => {
    let material = materialCache.get(key);
    if (!material) {
      material = new RawShaderMaterial({
        glslVersion: GLSL3,
        vertexShader: postPrecisionPrefix + (config.vs || screenVertex),
        fragmentShader: typeof fragmentSource == 'function' ? fragmentSource() : fragmentSource,
        uniforms: {
          ...uniforms,
          ...makeUniforms(),
        },
        depthTest: false,
        depthWrite: false,
        ...config.m,
      });
      material.userData.k = key;
      materialCache.set(key, material);
    }
    return material;
  };
  const isCompiled = (material) => {
    const info = material.userData;
    if (info.r === undefined) {
      info.r = 0;
      if (compileSynchronously) {
        info.r = 1;
      } else {
        const compileScene = new Scene();
        compileScene.add(new Mesh(quadMesh.geometry, material));
        renderer.compileAsync(compileScene, quadCamera).then(
          () => {
            info.r = 1;
          },
          () => {},
        );
      }
    }
    return info.r;
  };
  const stickyMaterials = {};
  const whiteTexture = new DataTexture(new Uint8Array(4).fill(255), 1, 1);
  const keepCompiled = (slot, material) =>
    isCompiled(material) || !stickyMaterials[slot] ? (stickyMaterials[slot] = material) : stickyMaterials[slot];
  whiteTexture.needsUpdate = true;
  const drawPass = (material, target) => {
    quadMesh.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCamera);
  };
  const gl = renderer.getContext();
  const invalidAttachments = [gl.COLOR_ATTACHMENT0];
  const drawFresh = (material, target) => {
    quadMesh.material = material;
    renderer.setRenderTarget(target);
    if (target) {
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, invalidAttachments);
    }
    renderer.render(quadScene, quadCamera);
  };
  const hdrFormat = isHalfFloat
    ? {
        format: RGBFormat,
        type: UnsignedInt101111Type,
      }
    : {};
  const aoFormat = isHalfFloat
    ? {
        format: RGFormat,
      }
    : {};
  const sharedOnly = () => ({
    ...sharedUniforms,
  });
  const blurUniforms = () => ({
    tA: makeUniform(null),
    uD: makeUniform(new Vector22()),
    uT: makeUniform(1),
  });
  const programs = {
    wd: () => getMaterial('wd', average16Fragment, blurUniforms),
    wb: () => getMaterial('wb', wideBloomFragment, blurUniforms),
    ao4: () =>
      deviceModeFlags.mid()
        ? getMaterial(
            'ao5',
            `#define G4
` + halfResOcclusionFragment,
            () => ({
              uPx: makeUniform(new Vector22()),
            }),
          )
        : getMaterial(
            'ao4',
            `#define G4
` + ambientOcclusionFragment,
            () => ({
              uPx: makeUniform(new Vector22()),
            }),
          ),
    ao: () =>
      gs.ao > 1
        ? getMaterial('gtao', halfResOcclusionFragment, () => ({
            uPx: makeUniform(new Vector22()),
          }))
        : getMaterial('ao', ambientOcclusionFragment, () => ({
            uPx: makeUniform(new Vector22()),
          })),
    bl: () => getMaterial('bl', occlusionBlurFragment, blurUniforms),
    sh: () => {
      const highShafts = gs.shafts > 1 ? 1 : 0;
      return getMaterial(
        'sh' + highShafts,
        () =>
          postPrecisionPrefix +
          `#define NLM 32
#define STN ${highShafts ? 36 : 20}
#define STL ${highShafts ? '700.' : '420.'}
` +
          lightShaftsFragment,
        sharedOnly,
      );
    },
    shb: () => getMaterial('shb', shaftsBlurFragment, blurUniforms),
    g0: () =>
      getMaterial(
        'gi0',
        () =>
          `#define GMX 6.
` + downsampleColorDepthFragment,
        () => ({
          tC: makeUniform(null),
          uPx: makeUniform(new Vector22()),
        }),
      ),
    g1: () =>
      getMaterial('gi1', indirectLightFragment, () => ({
        tA: makeUniform(null),
        uPx: makeUniform(new Vector22()),
      })),
    gb: () => getMaterial('gib', indirectBlurFragment, blurUniforms),
    rf: () => {
      const highReflections = gs.refl > 2 ? 1 : 0;
      return getMaterial(
        'rf' + highReflections,
        () =>
          postPrecisionPrefix +
          `#define SSN ${highReflections ? 26 : 18}
` +
          screenReflectionFragment,
        () => ({
          ...sharedUniforms,
          tC: makeUniform(null),
          uPx: makeUniform(new Vector22()),
        }),
      );
    },
    taa: () =>
      getMaterial('taa', temporalAntialiasFragment, () => ({
        tC: makeUniform(null),
        tH: makeUniform(null),
        uRe: makeUniform(0),
      })),
    dn: (isFirst, isCheap) =>
      getMaterial(
        'dn' + isFirst + isCheap,
        () =>
          (isFirst
            ? `#define FIRST
`
            : '') +
          (isCheap
            ? `#define CHEAP
`
            : '') +
          bloomDownsampleFragment,
        blurUniforms,
      ),
    up: () =>
      getMaterial('up', bloomUpsampleFragment, blurUniforms, {
        m: {
          blending: CustomBlending,
          blendSrc: OneFactor,
          blendDst: OneFactor,
          transparent: true,
        },
      }),
    st: () => getMaterial('st', starburstFragment, blurUniforms),
  };
  let reflectionProj8 = 0;
  let reflectionProj9 = 0;
  let sceneTarget = null;
  let reflectionTarget = null;
  let aoTarget;
  let aoBlurTarget;
  let shaftTarget;
  let shaftBlurTarget;
  let screenReflectionTarget;
  let giTraceTarget;
  let giTarget;
  let giBlurTarget;
  let mixTarget;
  let taaHistoryTarget;
  let taaOutputTarget;
  let effectsTarget;
  let starTarget;
  let bloomTargets = [];
  let useSimpleBloom = false;
  let outputWidth = 2;
  let outputHeight = 2;
  let renderWidth = 2;
  let renderHeight = 2;
  let useTaa = false;
  let historyResetFrames = 1;
  let frameIndex = 0;
  let qualityTier = 0;
  let lowMode = 0;
  const lampPositions = new Float32Array(9000);
  let lampCount = 0;
  const lampCandidates = [];
  const selectNearLamps = (camera) => {
    const elements = camera.matrixWorld.elements;
    const camX = elements[12];
    const camY = elements[13];
    const camZ = elements[14];
    let candidateCount = 0;
    for (let i = 0; i < lampCount; i++) {
      const dx = lampPositions[i * 3] - camX;
      const dy = lampPositions[i * 3 + 1] - camY;
      const dz = lampPositions[i * 3 + 2] - camZ;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq > 22500 || -(dx * elements[8] + dy * elements[9] + dz * elements[10]) < -8) {
        continue;
      }
      const candidate = lampCandidates[candidateCount] || (lampCandidates[candidateCount] = {});
      candidateCount++;
      candidate.i = i;
      candidate.r = distSq;
    }
    for (let j = candidateCount; j < lampCandidates.length; j++) {
      lampCandidates[j].r = 1000000000;
    }
    lampCandidates.sort((a, b) => a.r - b.r);
    const visibleCount = Math.min(candidateCount, 32);
    const cutoffDistance = candidateCount > 32 ? Math.sqrt(lampCandidates[31].r) : 150;
    uniforms.uLn_.value = visibleCount;
    for (let k = 0; k < visibleCount; k++) {
      const lamp = lampCandidates[k];
      const distance = Math.sqrt(lamp.r);
      uniforms.uLm.value[k].set(
        lampPositions[lamp.i * 3],
        lampPositions[lamp.i * 3 + 1],
        lampPositions[lamp.i * 3 + 2],
        Math.min(1, (cutoffDistance - distance) / (cutoffDistance * 0.3)) * Math.min(1, distance / 14),
      );
    }
  };
  const allTargets = () => [
    sceneTarget,
    reflectionTarget,
    aoTarget,
    aoBlurTarget,
    shaftTarget,
    shaftBlurTarget,
    screenReflectionTarget,
    giTraceTarget,
    giTarget,
    giBlurTarget,
    mixTarget,
    taaHistoryTarget,
    taaOutputTarget,
    effectsTarget,
    starTarget,
    ...bloomTargets,
  ];
  const viewProj = new Matrix42();
  const prevViewProj = new Matrix42();
  const invViewProj = new Matrix42();
  const reprojectFrom = new Matrix42();
  const _unusedVector = new Vector32();
  const ownBox = new Vector42();
  const prevOwnMatrix = new Matrix42();
  const inverseOwnMatrix = new Matrix42();
  let savedProj8 = 0;
  let savedProj9 = 0;
  let hasOwnPrevious = false;
  let ownExtraMatrix = null;
  const sampleCount = () =>
    lowMode || (gs.aa != 1 && (useTaa || !gs.aa)) ? 0 : Math.min(maxSamples, [2, deviceModeFlags.mid() ? 4 : 2, 4][qualityTier]);
  const createSceneTarget = (width, height, samples) => {
    const target = createTarget(width, height, {
      depthBuffer: true,
      samples,
      ...(!useTaa && (samples || gs.refl < 2) ? hdrFormat : {}),
    });
    target.depthTexture = new DepthTexture(width, height, UnsignedIntType);
    return target;
  };
  const pipeline = {
    probe: () => createSceneTarget(4, 4, sampleCount()),
    acc: 0,
    sc: quadScene,
    me: quadMesh,
    fc: quadCamera,
    pass: drawPass,
    get RT() {
      return sceneTarget;
    },
    get RR() {
      return reflectionTarget;
    },
    get w() {
      return renderWidth;
    },
    get h() {
      return renderHeight;
    },
    get taa() {
      return useTaa;
    },
    CX: photoLook,
    cut() {
      historyResetFrames = 1;
    },
    size(width, height, tier, low, upscale, isMinimal) {
      for (const target of allTargets()) {
        if (target) {
          target.dispose();
        }
      }
      sceneTarget =
        aoTarget =
        aoBlurTarget =
        shaftTarget =
        shaftBlurTarget =
        screenReflectionTarget =
        giTraceTarget =
        giTarget =
        giBlurTarget =
        mixTarget =
        taaHistoryTarget =
        taaOutputTarget =
        effectsTarget =
        starTarget =
          null;
      outputWidth = width;
      outputHeight = height;
      qualityTier = tier;
      lowMode = low;
      useTaa = gs.aa > 1 && isHalfFloat;
      const renderScale = useTaa ? Math.max(0.5, gs.ups * upscale) : 1;
      renderWidth = Math.max(2, Math.round(outputWidth * renderScale));
      renderHeight = Math.max(2, Math.round(outputHeight * renderScale));
      sharedUniforms.uRes.value.set(renderWidth, renderHeight);
      if (isMinimal) {
        useTaa = false;
        bloomTargets = [];
        reflectionTarget = createTarget(2, 2, {
          depthBuffer: true,
        });
        return;
      }
      const samples = sampleCount();
      sceneTarget = createSceneTarget(renderWidth, renderHeight, samples);
      useSimpleBloom = tier < 2 && !gs.flare;
      reflectionTarget =
        tier || gs.refl
          ? createTarget(renderWidth >> 1, renderHeight >> 1, {
              depthBuffer: true,
            })
          : createTarget(2, 2, {
              depthBuffer: true,
            });
      if (gs.ao && !lowMode) {
        aoTarget = createTarget(renderWidth >> 1, renderHeight >> 1, aoFormat);
        if (tier > 1 || gs.ao > 1 || useTaa) {
          aoBlurTarget = createTarget(renderWidth >> 1, renderHeight >> 1, aoFormat);
        }
      }
      if (gs.bloom) {
        bloomTargets = (useSimpleBloom ? [4, 16, 16] : [2, 4, 8, 16, 32]).map((divisor) =>
          createTarget(outputWidth / divisor, outputHeight / divisor, hdrFormat),
        );
      } else {
        bloomTargets = [];
      }
      if (useTaa) {
        taaHistoryTarget = createTarget(outputWidth, outputHeight);
        taaOutputTarget = createTarget(outputWidth, outputHeight);
      }
      historyResetFrames = 1;
      uniforms.uRs.value.set(renderWidth, renderHeight, 1 / renderWidth, 1 / renderHeight);
      uniforms.uOs.value.set(outputWidth, outputHeight, 1 / outputWidth, 1 / outputHeight);
      sharedUniforms.uRes.value.set(renderWidth, renderHeight);
    },
    mv(vehicle, posX, posY, posZ, heading, halfWidth, halfLength, boxHeight, distance) {
      if (!useTaa) {
        return;
      }
      const track = vehicle.mq_ || (vehicle.mq_ = [0, 0, 0, 0, -9, 0, 0, 0, 0]);
      if (track[4] != frameIndex) {
        track[5] = track[0];
        track[6] = track[1];
        track[7] = track[2];
        track[8] = track[3];
        track[9] = track[4] == frameIndex - 1;
        track[0] = posX;
        track[1] = posY;
        track[2] = posZ;
        track[3] = heading;
        track[4] = frameIndex;
      }
      if (
        !track[9] ||
        Math.abs(posX - track[5]) + Math.abs(posY - track[6]) > 6 ||
        Math.abs(posX - track[5]) + Math.abs(posY - track[6]) < 0.0005
      ) {
        return;
      }
      const mover = movers[moverCount] || (movers[moverCount] = {});
      moverCount++;
      mover.q = track;
      mover.w = halfWidth;
      mover.l = halfLength;
      mover.h = boxHeight;
      mover.d = distance;
    },
    go(walker, posX, posY, posZ) {
      if (!useTaa) {
        return 0;
      }
      const track = walker.go_ || (walker.go_ = [0, 0, 0, -9]);
      const dx = posX - track[0];
      const dy = posY - track[1];
      const dz = posZ - track[2];
      const wasSeenLastFrame = track[3] == frameIndex - 1;
      track[0] = posX;
      track[1] = posY;
      track[2] = posZ;
      track[3] = frameIndex;
      const movedSq = dx * dx + dy * dy + dz * dz;
      if (!wasSeenLastFrame || movedSq < 1e-8 || movedSq > 4 || walkerCount > 62) {
        return 0;
      }
      uniforms.uWk.value[++walkerCount].set(dx, dz, -dy, 0);
      return walkerCount;
    },
    own(boxX, boxY, boxZ, boxRadius, matrix, extraMatrix) {
      ownExtraMatrix = extraMatrix || null;
      if (hasOwnPrevious) {
        uniforms.uPB.value.copy(prevOwnMatrix).multiply(inverseOwnMatrix.copy(matrix).invert());
      } else {
        uniforms.uPB.value.identity();
      }
      prevOwnMatrix.copy(matrix);
      hasOwnPrevious = true;
      ownBox.set(boxX, boxY, boxZ, boxRadius);
    },
    jit(camera) {
      viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const projection = camera.projectionMatrix.elements;
      savedProj8 = projection[8];
      savedProj9 = projection[9];
      frameIndex++;
      const cycle = renderWidth < outputWidth * 0.8 ? 16 : 8;
      const jitter = JITTER_OFFSETS[frameIndex % cycle];
      if (useTaa) {
        uniforms.uJ.value.set(jitter[0], jitter[1]);
        projection[8] -= (2 * jitter[0]) / renderWidth;
        projection[9] -= (2 * jitter[1]) / renderHeight;
      } else {
        uniforms.uJ.value.set(0, 0);
      }
      sharedUniforms.uFr.value = useTaa ? frameIndex % 64 : 0;
    },
    unjit(camera) {
      const projection = camera.projectionMatrix.elements;
      invViewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
      projection[8] = savedProj8;
      projection[9] = savedProj9;
    },
    jitR(camera) {
      const projection = camera.projectionMatrix.elements;
      reflectionProj8 = projection[8];
      reflectionProj9 = projection[9];
      if (useTaa) {
        const jitter = JITTER_OFFSETS[(frameIndex * 5 + 3) % 16];
        projection[8] -= (2 * jitter[0]) / reflectionTarget.width;
        projection[9] -= (2 * jitter[1]) / reflectionTarget.height;
      }
    },
    unjR(camera) {
      const projection = camera.projectionMatrix.elements;
      projection[8] = reflectionProj8;
      projection[9] = reflectionProj9;
    },
    lamps(lampData, count) {
      let offset = 0;
      for (let i = 0; i < count; i++) {
        lampPositions[offset++] = lampData[i * 5];
        lampPositions[offset++] = lampData[i * 5 + 2];
        lampPositions[offset++] = -lampData[i * 5 + 1];
      }
      lampCount = count;
    },
    run(camera, frameParams) {
      const tanHalfFov = Math.tan((camera.fov * Math.PI) / 360);
      const isUnderground = frameParams.sub;
      if (photoLook.cut) {
        historyResetFrames = 1;
        photoLook.cut = 0;
      }
      uniforms.tD.value = sceneTarget.depthTexture;
      uniforms.uNF.value.set(camera.near, camera.far);
      uniforms.uPr.value.set(tanHalfFov * camera.aspect, tanHalfFov);
      uniforms.uIV.value.copy(invViewProj);
      uniforms.uIM.value.copy(camera.matrixWorld);
      uniforms.uVM.value.copy(camera.matrixWorldInverse);
      reprojectFrom.copy(prevViewProj);
      if (historyResetFrames) {
        reprojectFrom.copy(viewProj);
      }
      walkerCount = 0;
      if (hasOwnPrevious && !historyResetFrames) {
        uniforms.uPB.value.premultiply(reprojectFrom).multiply(invViewProj);
        if (ownExtraMatrix) {
          uniforms.uPB.value.multiply(ownExtraMatrix);
        }
      }
      uniforms.uPM.value.multiplyMatrices(reprojectFrom, invViewProj);
      uniforms.uPV.value.copy(reprojectFrom);
      {
        for (let i = moverCount; i < movers.length; i++) {
          movers[i].d = 1000000000;
        }
        if (moverCount > 1) {
          movers.sort((a, b) => a.d - b.d);
        }
        const moving = (uniforms.uMn.value = historyResetFrames || isUnderground ? 0 : Math.min(moverCount, 10));
        moverCount = 0;
        for (let j = 0; j < moving; j++) {
          const mover = movers[j];
          const track = mover.q;
          uniforms.uMa.value[j].set(track[0], -track[1], track[2], mover.h);
          uniforms.uMb.value[j].set(Math.sin(track[3]), Math.cos(track[3]), mover.w, mover.l);
          uniforms.uMc.value[j].set(track[5], -track[6], track[7] - track[2], track[8]);
        }
      }
      uniforms.uBx.value.copy(ownBox);
      if (!hasOwnPrevious || historyResetFrames) {
        uniforms.uBx.value.w = 0;
      }
      const world = camera.matrixWorld.elements;
      uniforms.uFd3.value.set(-world[8], -world[9], -world[10]);
      uniforms.uFd.value.copy(uniforms.uFd3.value);
      uniforms.uFdx.value.set(world[0], world[1], world[2]).multiplyScalar(tanHalfFov * camera.aspect);
      uniforms.uFdy.value.set(world[4], world[5], world[6]).multiplyScalar(tanHalfFov);
      const aoBlur = aoBlurTarget && programs.bl();
      const useCheapAo = !!aoTarget && !aoBlurTarget;
      const useAo =
        !!aoTarget &&
        !!(useCheapAo
          ? isCompiled(programs.ao4())
          : isCompiled(aoBlur) &
            isCompiled(
              getMaterial('ao', ambientOcclusionFragment, () => ({
                uPx: makeUniform(new Vector22()),
              })),
            ));
      let useShafts = isHalfFloat && !isUnderground && gs.shafts > 0 && !!frameParams.shOn && gs.haze > 0;
      let useScreenReflections = !isUnderground && gs.refl > 1 && !lowMode && !sceneTarget.samples;
      if (useAo && useCheapAo) {
        const ao4 = programs.ao4();
        ao4.uniforms.uPx.value.set(2 / renderWidth, 2 / renderHeight);
        drawFresh(ao4, aoTarget);
        uniforms.tAO.value = aoTarget.texture;
        uniforms.uAoP.value.set(1 / aoTarget.width, 1 / aoTarget.height);
      } else if (useAo) {
        let aoPass = programs.ao();
        if (aoPass.userData.k == 'gtao' && !isCompiled(aoPass)) {
          aoPass = getMaterial('ao', ambientOcclusionFragment, () => ({
            uPx: makeUniform(new Vector22()),
          }));
        }
        aoPass.uniforms.uPx.value.set(2 / renderWidth, 2 / renderHeight);
        drawFresh(aoPass, aoTarget);
        aoPass = aoBlur;
        aoPass.uniforms.tA.value = aoTarget.texture;
        aoPass.uniforms.uD.value.set(2 / renderWidth, 0);
        drawFresh(aoPass, aoBlurTarget);
        aoPass.uniforms.tA.value = aoBlurTarget.texture;
        aoPass.uniforms.uD.value.set(0, 2 / renderHeight);
        drawFresh(aoPass, aoTarget);
        uniforms.tAO.value = aoTarget.texture;
      }
      if (useShafts) {
        const shaftMaterial = programs.sh();
        const shaftBlur = programs.shb();
        useShafts = isCompiled(shaftMaterial) & isCompiled(shaftBlur);
        if (useShafts) {
          if (!shaftTarget) {
            shaftTarget = createTarget(renderWidth / 4, renderHeight / 4, {
              minFilter: NearestFilter,
              magFilter: NearestFilter,
            });
            shaftBlurTarget = createTarget(renderWidth / 4, renderHeight / 4, {
              minFilter: NearestFilter,
              magFilter: NearestFilter,
            });
          }
          const shaftBoost = gs.shafts > 1 ? 1.45 : 1;
          if (frameParams.night > 0.05) {
            selectNearLamps(camera);
          } else {
            uniforms.uLn_.value = 0;
          }
          drawFresh(shaftMaterial, shaftTarget);
          shaftBlur.uniforms.tA.value = shaftTarget.texture;
          shaftBlur.uniforms.uD.value.set(1 / shaftTarget.width, 0);
          drawFresh(shaftBlur, shaftBlurTarget);
          shaftBlur.uniforms.tA.value = shaftBlurTarget.texture;
          shaftBlur.uniforms.uD.value.set(0, 1 / shaftTarget.height);
          drawFresh(shaftBlur, shaftTarget);
          uniforms.tSH.value = shaftTarget.texture;
          uniforms.uSz.value.set(
            shaftTarget.width,
            shaftTarget.height,
            frameParams.shK * 0.6 * shaftBoost * gs.haze * (1 - frameParams.night),
            0,
          );
          uniforms.uSS.value
            .copy(sharedUniforms.uSunC.value)
            .multiplyScalar(frameParams.shK * shaftBoost * gs.haze * Math.min(1, (3 / sharedUniforms.uSunC.value.x) ** 1.6));
          uniforms.uSN.value.set(1, 0.62, 0.32).multiplyScalar(0.04 * frameParams.night * shaftBoost * gs.haze * frameParams.lampK);
        }
      }
      if (useScreenReflections) {
        const reflectionMaterial = programs.rf();
        useScreenReflections = isCompiled(reflectionMaterial);
        if (useScreenReflections) {
          screenReflectionTarget ||= createTarget(renderWidth >> 1, renderHeight >> 1);
          reflectionMaterial.uniforms.tC.value = sceneTarget.texture;
          reflectionMaterial.uniforms.uPx.value.set(1 / renderWidth, 1 / renderHeight);
          drawFresh(reflectionMaterial, screenReflectionTarget);
          uniforms.tRF.value = screenReflectionTarget.texture;
        }
      }
      let useGi = useTaa && !isUnderground && !lowMode && gs.gi > 1;
      if (useGi) {
        const giTrace = programs.g0();
        const giTemporal = programs.g1();
        const giBlur = programs.gb();
        useGi = !!(isCompiled(giTrace) & isCompiled(giTemporal) & isCompiled(giBlur));
        if (useGi) {
          const nearest = {
            minFilter: NearestFilter,
            magFilter: NearestFilter,
          };
          if (!giTraceTarget) {
            giTraceTarget = createTarget(renderWidth >> 2, renderHeight >> 2, nearest);
            giTarget = createTarget(renderWidth >> 1, renderHeight >> 1, nearest);
            giBlurTarget = createTarget(renderWidth >> 1, renderHeight >> 1, nearest);
          }
          giTrace.uniforms.tC.value = sceneTarget.texture;
          giTrace.uniforms.uPx.value.set(1 / renderWidth, 1 / renderHeight);
          drawFresh(giTrace, giTraceTarget);
          giTemporal.uniforms.tA.value = giTraceTarget.texture;
          giTemporal.uniforms.uPx.value.set(1 / renderWidth, 1 / renderHeight);
          drawFresh(giTemporal, giTarget);
          const texelX = 1 / giTarget.width;
          const texelY = 1 / giTarget.height;
          const blurParams = giBlur.uniforms;
          for (const [source, destination, stepX, stepY] of [
            [giTarget, giBlurTarget, texelX, 0],
            [giBlurTarget, giTarget, 0, texelY],
            [giTarget, giBlurTarget, texelX * 3, 0],
            [giBlurTarget, giTarget, 0, texelY * 3],
          ]) {
            blurParams.tA.value = source.texture;
            blurParams.uD.value.set(stepX, stepY);
            drawFresh(giBlur, destination);
          }
          uniforms.tGI.value = giTarget.texture;
          const ambientTop = sharedUniforms.uAmbT.value;
          const night = frameParams.night;
          uniforms.uGz.value.set(
            giTarget.width,
            giTarget.height,
            giParams[0] * (1 - night) + giParams[1] * night,
            0.45 / (Math.max(ambientTop.x, ambientTop.y, ambientTop.z) * (1 - night) + giParams[2] * night + 0.02),
          );
        }
      }
      if (!useGi) {
        uniforms.tGI.value = null;
      }
      if (!useAo) {
        uniforms.tAO.value = whiteTexture;
      }
      if (!useShafts) {
        uniforms.tSH.value = null;
        uniforms.uSz.value.set(1, 1, 0, 0);
      }
      if (!useScreenReflections) {
        uniforms.tRF.value = null;
      }
      const compositeDefines =
        (useAo
          ? `#define AO
` +
            (useCheapAo
              ? `#define AO4
uniform vec2 uAoP;
`
              : '')
          : '') +
        (useShafts
          ? `#define SHF
`
          : '') +
        (useGi
          ? `#define GIC
`
          : '') +
        (useScreenReflections
          ? `#define RF
`
          : '');
      const compositeKey =
        (useAo ? (useCheapAo ? '4' : 'a') : '') + (useShafts ? 's' : '') + (useGi ? 'g' : '') + (useScreenReflections ? 'r' : '');
      let colorTexture = sceneTarget.texture;
      const useDof = photoLook.ap > 0.01;
      const motionBlur = (gs.mblur * 0.5 + photoLook.mb) * (historyResetFrames ? 0 : 1);
      const useEffects = useDof || motionBlur > 0.01;
      const composeInFinal = !useTaa && !useEffects;
      if (!composeInFinal) {
        mixTarget ||= createTarget(renderWidth, renderHeight);
        const mixMaterial = keepCompiled(
          'mix',
          getMaterial(
            'mix' + compositeKey,
            () => makeAtmosphereCompositeFragment(compositeDefines),
            () => ({
              tC: makeUniform(null),
            }),
          ),
        );
        mixMaterial.uniforms.tC.value = sceneTarget.texture;
        drawFresh(mixMaterial, mixTarget);
        colorTexture = mixTarget.texture;
      }
      if (useTaa && !isCompiled(programs.taa())) {
        historyResetFrames = 2;
      } else if (useTaa) {
        const taa = programs.taa();
        taa.uniforms.tC.value = mixTarget.texture;
        taa.uniforms.tH.value = taaHistoryTarget.texture;
        taa.uniforms.uRe.value = pipeline.acc > 1 ? 1 - pipeline.acc : pipeline.acc || historyResetFrames ? 1 : 0;
        drawFresh(taa, taaOutputTarget);
        [taaHistoryTarget, taaOutputTarget] = [taaOutputTarget, taaHistoryTarget];
        colorTexture = taaHistoryTarget.texture;
      }
      if (useEffects) {
        const effectKey = (useDof ? 'd' : '') + (motionBlur > 0.01 ? 'm' : '');
        const dofSamples = qualityTier ? 60 : 32;
        const effectMaterial = getMaterial(
          'fx' + effectKey + dofSamples,
          () =>
            makeLensBlurFragment(
              (useDof
                ? `#define DOF ${dofSamples}
`
                : '') +
                (motionBlur > 0.01
                  ? `#define MB
`
                  : ''),
            ),
          () => ({
            tC: makeUniform(null),
            uFo: makeUniform(new Vector42()),
            uMb: makeUniform(0),
          }),
        );
        if (isCompiled(effectMaterial)) {
          effectsTarget ||= createTarget(outputWidth, outputHeight);
          const blurSize = photoLook.ap * outputHeight * 0.028;
          effectMaterial.uniforms.tC.value = colorTexture;
          effectMaterial.uniforms.uFo.value.set(photoLook.focus, blurSize, blurSize, 0);
          effectMaterial.uniforms.uMb.value = motionBlur;
          drawFresh(effectMaterial, effectsTarget);
          colorTexture = effectsTarget.texture;
        }
      }
      const cheapBloom = qualityTier ? 0 : 1;
      const useBloom =
        gs.bloom > 0 &&
        bloomTargets.length &&
        (useSimpleBloom
          ? isCompiled(programs.dn(1, cheapBloom)) & isCompiled(programs.wd()) & isCompiled(programs.wb())
          : isCompiled(programs.dn(1, cheapBloom)) & isCompiled(programs.dn(0, cheapBloom)) & isCompiled(programs.up()));
      let useStars = false;
      if (useBloom && useSimpleBloom) {
        let bloomMaterial = programs.dn(1, cheapBloom);
        let bloomParams = bloomMaterial.uniforms;
        bloomParams.tA.value = colorTexture;
        bloomParams.uD.value.set(1 / outputWidth, 1 / outputHeight);
        bloomParams.uT.value = frameParams.thr;
        drawFresh(bloomMaterial, bloomTargets[0]);
        bloomMaterial = programs.wd();
        bloomParams = bloomMaterial.uniforms;
        bloomParams.tA.value = bloomTargets[0].texture;
        bloomParams.uD.value.set(1 / bloomTargets[0].width, 1 / bloomTargets[0].height);
        drawFresh(bloomMaterial, bloomTargets[1]);
        bloomMaterial = programs.wb();
        bloomParams = bloomMaterial.uniforms;
        bloomParams.tA.value = bloomTargets[1].texture;
        bloomParams.uD.value.set(1 / bloomTargets[1].width, 1 / bloomTargets[1].height);
        drawFresh(bloomMaterial, bloomTargets[2]);
      } else if (useBloom) {
        const firstLevel = qualityTier ? 0 : 1;
        let source = colorTexture;
        let sourceWidth = outputWidth;
        let sourceHeight = outputHeight;
        for (let level = firstLevel; level < 5; level++) {
          const downsample = programs.dn(level > firstLevel ? 0 : 1, firstLevel);
          const downParams = downsample.uniforms;
          downParams.tA.value = source;
          downParams.uD.value.set(1 / sourceWidth, 1 / sourceHeight);
          downParams.uT.value = frameParams.thr;
          drawFresh(downsample, bloomTargets[level]);
          source = bloomTargets[level].texture;
          sourceWidth = bloomTargets[level].width;
          sourceHeight = bloomTargets[level].height;
        }
        if (gs.flare && !frameParams.nostar) {
          const starMaterial = programs.st();
          useStars = isCompiled(starMaterial);
          if (useStars) {
            starTarget ||= createTarget(outputWidth / 4, outputHeight / 4, hdrFormat);
            starMaterial.uniforms.tA.value = bloomTargets[1].texture;
            starMaterial.uniforms.uD.value.set(1 / bloomTargets[1].width, 1 / bloomTargets[1].height);
            drawFresh(starMaterial, starTarget);
          }
        }
        const upsample = programs.up();
        const upParams = upsample.uniforms;
        for (let upLevel = 4; upLevel > (qualityTier ? 0 : 1); upLevel--) {
          upParams.tA.value = bloomTargets[upLevel].texture;
          upParams.uD.value.set(1 / bloomTargets[upLevel].width, 1 / bloomTargets[upLevel].height);
          upParams.uT.value = [0, 0.9, 0.95, 1, 1.1][upLevel];
          drawPass(upsample, bloomTargets[upLevel - 1]);
        }
      }
      let useSunFlare = false;
      if (gs.flare && !isUnderground && frameParams.sunOn) {
        const viewProjElements = viewProj.elements;
        const sun = sharedUniforms.uSun.value;
        const clipX = viewProjElements[0] * sun.x + viewProjElements[4] * sun.y + viewProjElements[8] * sun.z;
        const clipY = viewProjElements[1] * sun.x + viewProjElements[5] * sun.y + viewProjElements[9] * sun.z;
        const clipW = viewProjElements[3] * sun.x + viewProjElements[7] * sun.y + viewProjElements[11] * sun.z;
        if (clipW > 0) {
          uniforms.uSp.value.set((clipX / clipW) * 0.5 + 0.5, (clipY / clipW) * 0.5 + 0.5, 1);
          useSunFlare =
            uniforms.uSp.value.x > -0.05 && uniforms.uSp.value.x < 1.05 && uniforms.uSp.value.y > -0.05 && uniforms.uSp.value.y < 1.05;
        }
      }
      const saturation = photoLook.k[0] * (gs.sat ?? 1);
      const contrast = photoLook.k[1] * (gs.con ?? 1);
      const warmth = gs.warm ?? 0;
      const useDrops = !!(sharedUniforms.uDrop && sharedUniforms.uDrop.value > 0.004 && sharedUniforms.tDrop && sharedUniforms.tDrop.value);
      const useFilm =
        saturation != 1 ||
        contrast != 1 ||
        photoLook.k[2] ||
        photoLook.k[3] ||
        photoLook.g[0] != 1 ||
        photoLook.g[1] != 1 ||
        photoLook.g[2] != 1 ||
        photoLook.l[0] ||
        photoLook.l[1] ||
        photoLook.l[2];
      const useChroma = qualityTier && gs.lens > 0.05;
      const useSharpen = gs.sharp > 0;
      const compositeMaterial = keepCompiled(
        'out',
        getMaterial(
          'out' +
            (composeInFinal ? compositeKey : '-') +
            (useStars ? '*' : '') +
            (useSunFlare ? 'o' : '') +
            (useFilm ? 'f' : '') +
            (useDrops ? 'd' : '') +
            (useChroma ? 'c' : '') +
            (useSharpen ? 'h' : '') +
            (useSimpleBloom && useBloom ? 'b' : ''),
          () =>
            compositeFragment(
              (useSimpleBloom && useBloom
                ? `#define BL2
`
                : '') +
                (composeInFinal && compositeDefines
                  ? compositeDefines +
                    `#define COMPO
`
                  : '') +
                (useStars
                  ? `#define STARS
`
                  : '') +
                (useSunFlare
                  ? `#define SUNF
`
                  : '') +
                (useFilm
                  ? `#define FILM
`
                  : '') +
                (useDrops
                  ? `#define DROP
`
                  : '') +
                (useChroma
                  ? `#define CHR
`
                  : '') +
                (useSharpen
                  ? `#define SHP
`
                  : ''),
            ),
          () => ({
            ...(sharedUniforms.uDrop
              ? {
                  uDrop: sharedUniforms.uDrop,
                  tDrop: sharedUniforms.tDrop,
                }
              : {}),
            tC: makeUniform(null),
            tB: makeUniform(null),
            tB2: makeUniform(null),
            uB2: makeUniform(new Vector42()),
            tST: makeUniform(null),
            tEv: makeUniform(null),
            uGhi: makeUniform(new Vector32()),
            uGsh: makeUniform(new Vector32()),
            uSat: makeUniform(1),
            uExp: makeUniform(1),
            uBl: makeUniform(0),
            uT2: makeUniform(0),
            uSh: makeUniform(0),
            uTint: makeUniform(new Vector32(1, 1, 1)),
            uLn: makeUniform(new Vector32()),
            uFg: makeUniform(new Vector32(1, 1, 1)),
            uFl: makeUniform(new Vector32()),
            uFk: makeUniform(new Vector42()),
            uPx: makeUniform(new Vector22()),
          }),
          {
            vs:
              (useSunFlare
                ? `#define SUNF
`
                : '') + compositeVertex,
          },
        ),
      );
      const finalUniforms = compositeMaterial.uniforms;
      finalUniforms.tC.value = colorTexture;
      finalUniforms.tB.value = useBloom ? bloomTargets[useSimpleBloom || qualityTier ? 0 : 1].texture : null;
      if (useBloom && useSimpleBloom) {
        finalUniforms.tB2.value = bloomTargets[2].texture;
        finalUniforms.uB2.value.set(bloomTargets[2].width, bloomTargets[2].height, 1 / bloomTargets[2].width, 1 / bloomTargets[2].height);
      }
      finalUniforms.uBl.value = useBloom ? frameParams.bl * gs.bloom : 0;
      finalUniforms.tST.value = starTarget && starTarget.texture;
      finalUniforms.uExp.value = frameParams.exp * 2 ** gs.ev;
      finalUniforms.uTint.value.set(1 + 0.12 * warmth, 1, 1 - 0.14 * warmth);
      finalUniforms.tEv.value = frameParams.ev;
      finalUniforms.uGhi.value.fromArray(frameParams.ghi);
      finalUniforms.uGsh.value.fromArray(frameParams.gsh);
      finalUniforms.uSat.value = frameParams.sat;
      finalUniforms.uT2.value = frameIndex % 64;
      finalUniforms.uSh.value = gs.sharp * (useTaa ? 0.42 : 0.2);
      finalUniforms.uLn.value.set(gs.lens, 1, gs.lens * 0.035 * (qualityTier ? 1 : 0.5));
      finalUniforms.uPx.value.set(1 / outputWidth, 1 / outputHeight);
      finalUniforms.uFg.value.fromArray(photoLook.g);
      finalUniforms.uFl.value.fromArray(photoLook.l);
      finalUniforms.uFk.value.set(saturation, contrast, photoLook.k[2], photoLook.k[3]);
      drawFresh(compositeMaterial, null);
      prevViewProj.copy(viewProj);
      if (historyResetFrames) {
        historyResetFrames--;
      }
      endFrame();
    },
  };
  const endFrame = () => {
    if (ownBox.w <= 0) {
      hasOwnPrevious = false;
    }
    ownBox.w = 0;
  };
  return pipeline;
}
