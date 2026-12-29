import { HalfFloatType, LinearFilter, UnsignedByteType, WebGLRenderTarget, WebGLRenderer } from 'three';
import { reportStage } from '../boot/telemetry.js';
import { quality, startCrashCare } from '../boot/quality.js';
import { gs, renderPixelRatio } from '../ui/graphics-settings.js';
import { enableD3dIntegerAttributes } from './d3d-attributes.js';
import { createGlContext } from '../boot/gl-context.js';
import { createInlineGrade } from './inline-grade.js';
import { queryElement, urlParams } from '../boot/page-context.js';
import { sharedUniforms } from './shared-uniforms.js';
import { shaderWarmup } from './shader-queue.js';
import { frameStats, qualityLevel, qualityLevelState, requestedQuality } from '../boot/quality-level.js';
import { placementState } from '../player/placement.js';
import { camera, reflectionCamera } from './render-frame.js';
import { postPipeline, postProcessingState, runScreenPass } from './post-processing.js';
import { trailerSessionState } from '../cinema/trailer-session.js';
import { photoSessionState } from '../photo/photo-session.js';

export const webglRendererState = {
  frameSizeOverride: null,
  photoSize: null,
};

export const showNoGpuMessage = () => {
  document.body.classList.add('nogl');
  queryElement('#st').textContent =
    'Браузер рисует без видеокарты, и город не запустится. Открой настройки браузера, раздел «Система», включи графическое (аппаратное) ускорение и перезапусти браузер.';
};

export let isMobile;

export let crashCareLevel;

export let renderer;

export let inlineGrade = null;

export let isSoftwareRendering;

export let isAppleDesktop;

export let msaaSamples;

export let colorBufferType;

export const createColorTarget = (width, height, options) => createRenderTarget(width, height, options);

const createRenderTarget = (width, height, options = {}) =>
  new WebGLRenderTarget(width, height, {
    type: colorBufferType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
    ...options,
  });

export let gl;

export let mustCompileInSequence;

export function startRenderer() {
  isMobile = matchMedia('(pointer:coarse)').matches;
  crashCareLevel = startCrashCare(isMobile, urlParams.get('care'), urlParams.get('weak'), urlParams.get('mid'));
  try {
    const context = isMobile && createGlContext(queryElement('#c'), urlParams.get('weak') == '1');
    renderer = new WebGLRenderer({
      canvas: queryElement('#c'),
      antialias: false,
      powerPreference: 'high-performance',
      ...(context
        ? {
            context,
          }
        : {}),
    });
  } catch (error) {
    showNoGpuMessage();
    throw error;
  }
  renderer.getContext().getExtension('WEBGL_provoking_vertex')?.provokingVertexWEBGL(36429);
  renderer.debug.onShaderError = (gl, program, vertexShader, fragmentShader) => {
    const log = (gl.getShaderInfoLog(fragmentShader) || gl.getShaderInfoLog(vertexShader) || gl.getProgramInfoLog(program) || '').trim();
    console.error('THREE.WebGLProgram: Shader Error ' + log.slice(0, 600));
    reportStage('err-gl-' + log.slice(0, 70));
  };
  isSoftwareRendering = (() => {
    const gl = renderer.getContext();
    const rendererInfo = gl.getExtension('WEBGL_debug_renderer_info');
    return (
      !!rendererInfo &&
      /SwiftShader|Basic Render|llvmpipe|softpipe/i.test(gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL)) &&
      !new URLSearchParams(location.search).get('soft')
    );
  })();
  renderer.autoClear = false;
  renderer.setOpaqueSort(
    (a, b) => a.renderOrder - b.renderOrder || (a.object.userData.z || 0) - (b.object.userData.z || 0) || a.material.id - b.material.id,
  );
  renderer.info.autoReset = false;
  isAppleDesktop =
    !isMobile &&
    (/[?&]apple=1/.test(location.search) ||
      ((gl) => {
        const rendererInfo = gl.getExtension('WEBGL_debug_renderer_info');
        return /Apple/.test(gl.getParameter(rendererInfo ? rendererInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      })(renderer.getContext()));
  [msaaSamples, colorBufferType] = (() => {
    const gl = renderer.getContext();
    const framebuffer = gl.createFramebuffer();
    const renderbuffer = gl.createRenderbuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.bindRenderbuffer(gl.RENDERBUFFER, renderbuffer);
    const isRenderable = (samples, format) => {
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, 8, 8);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, renderbuffer);
      return !gl.getError() && gl.checkFramebufferStatus(gl.FRAMEBUFFER) == gl.FRAMEBUFFER_COMPLETE;
    };
    for (; gl.getError();) {}
    const canUseHalfFloat = isRenderable(0, gl.RGBA16F);
    const supportedSamples = [4, 2].find((samples) => isRenderable(samples, canUseHalfFloat ? gl.RGBA16F : gl.RGBA8)) || 0;
    gl.deleteFramebuffer(framebuffer);
    gl.deleteRenderbuffer(renderbuffer);
    renderer.resetState();
    return [supportedSamples, canUseHalfFloat ? HalfFloatType : UnsignedByteType];
  })();
  enableD3dIntegerAttributes(renderer);
  renderer.getContext().pho &&
    (inlineGrade = createInlineGrade({
      renderer,
      G: sharedUniforms,
      pass: (material, target) => runScreenPass(material, target),
    }));
  gl = renderer.getContext();
  mustCompileInSequence = !gl.getExtension('KHR_parallel_shader_compile');
  renderer.capabilities.getMaxAnisotropy();
  isMobile && (renderer.debug.checkShaderErrors = false);
}

export let renderWidth = 1;

export let renderHeight = 1;

export let windowWidth = 0;

export let windowHeight = 0;

/** подгоняет размер кадра под окно, качество и снимок */
export function resizeRender() {
  if (frameStats) {
    frameStats.note('res');
  }
  windowWidth = innerWidth;
  windowHeight = innerHeight;
  let pixelRatio = renderPixelRatio();
  if (isMobile) {
    pixelRatio = Math.min(pixelRatio, devicePixelRatio, 2);
  }
  pixelRatio *=
    Math.min(
      1,
      Math.sqrt(
        (isMobile ? (postProcessingState.usesInlineGrade ? 1400000 : 2600000) * quality.px : 13000000) /
          (innerWidth * innerHeight * pixelRatio * pixelRatio),
      ),
    ) * (gs.aa > 1 && colorBufferType == HalfFloatType ? 1 : qualityLevelState.resolutionScale);
  renderWidth = webglRendererState.photoSize
    ? webglRendererState.photoSize[0]
    : Math.max(2, ((webglRendererState.frameSizeOverride ? webglRendererState.frameSizeOverride[0] : innerWidth) * pixelRatio) | 0);
  renderHeight = webglRendererState.photoSize
    ? webglRendererState.photoSize[1]
    : Math.max(2, ((webglRendererState.frameSizeOverride ? webglRendererState.frameSizeOverride[1] : innerHeight) * pixelRatio) | 0);
  renderer.setPixelRatio(1);
  renderer.setSize(renderWidth, renderHeight, false);
  postPipeline.size(
    renderWidth,
    renderHeight,
    qualityLevel,
    qualityLevelState.economyLevel,
    webglRendererState.photoSize ? 1 : qualityLevelState.resolutionScale,
    postProcessingState.usesInlineGrade,
  );
  camera.aspect = reflectionCamera.aspect = renderWidth / renderHeight;
  sharedUniforms.uRefl.value = postPipeline.RR.texture;
}

export const canUseInlineGrade = () =>
  (shaderWarmup &&
    shaderWarmup.on &&
    postProcessingState.usesInlineGrade &&
    !requestedQuality &&
    !webglRendererState.photoSize &&
    placementState.playerMode != 'sub') ||
  (!!inlineGrade &&
    !requestedQuality &&
    !webglRendererState.photoSize &&
    !webglRendererState.frameSizeOverride &&
    placementState.playerMode != 'sub' &&
    !(trailerSessionState.trailer && trailerSessionState.trailer.on) &&
    !(photoSessionState.photoMode && photoSessionState.photoMode.on) &&
    gs.aa == 1 &&
    gs.ao < 2 &&
    !gs.shafts &&
    !gs.refl &&
    !gs.flare &&
    !gs.mblur &&
    !gs.film &&
    gs.sat == 1 &&
    gs.con == 1);
