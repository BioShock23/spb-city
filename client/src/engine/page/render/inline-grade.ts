import fullscreenVertex from './shaders/fullscreen.vert.glsl';
import exposureMeterFragment from './shaders/exposure-meter.frag.glsl';
import {
  AdditiveBlending,
  CustomBlending,
  FramebufferTexture,
  GLSL3,
  LinearFilter,
  OneFactor,
  OneMinusSrcColorFactor,
  RGBFormat,
  RawShaderMaterial,
  UnsignedByteType,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three';
import type { Material, Texture, WebGLRenderer } from 'three';
import type { ScreenPass } from './exposure.ts';
import type { SharedUniforms, Uniform } from './shared-uniforms.ts';
import type { UniformMap } from './three-internals.ts';
import type { PatchedContext } from '../boot/gl-context.ts';
import type { GradeSettings } from './render-frame/main-pass.ts';

export const renameMainChunk = `#define main main_c
`;

const gradeInverseTable = new Float32Array(256);

{
  const tonemap = (linear: number) => {
    const root = Math.sqrt(linear);
    return (root * (0.31349 + 0.95842 * root)) / (0.47983 + root * (0.04808 + root));
  };
  let level = 0;
  for (let i = 0; i < 256; i++) {
    for (; tonemap(level) < i / 255 && level < 3.7;) {
      level += 0.0004;
    }
    const compressed = level > 0.9 ? 0.9 + (level - 0.9) / Math.max(0.05, 1 - 0.35 * (level - 0.9)) : level;
    gradeInverseTable[i] = Math.min(compressed, 8);
  }
}

/** цветокоррекция без постобработки с автоэкспозицией по замерам */
interface InlineGradeParts {
  renderer: WebGLRenderer;
  sharedUniforms: SharedUniforms;
  pass: ScreenPass;
}

/** Цвет кадра прямо в шейдерах материалов, без отдельного прохода. */
export type InlineGrade = ReturnType<typeof createInlineGrade>;

export function createInlineGrade({ renderer, sharedUniforms, pass: drawPass }: InlineGradeParts) {
  const gl = renderer.getContext() as PatchedContext;
  const uniform = <Value>(initialValue: Value): Uniform<Value> => ({
    value: initialValue,
  });
  const isEnabled = !!gl.pho;
  const additiveMaterials = new Set<Material>();
  Object.assign(sharedUniforms, {
    uPhX: uniform(new Vector4(1, 1, 1, 0)),
    uPhV: uniform(new Vector4(0, 0, 0.465, 1)),
    uGhi: uniform(new Vector3(1, 1, 1)),
    uGsh: uniform(new Vector3(1, 1, 1)),
  });
  let targetKey = 1;
  let exposureAtRead = 1;
  let adaptedEv = 1;
  let targetEv = 1;
  let framesToMeter = 0;
  let movingFrames = 0;
  let frameCopy: FramebufferTexture | null = null;
  let meterTarget: WebGLRenderTarget | null = null;
  let readBuffer: WebGLBuffer | null = null;
  let fence: WebGLSync | null = null;
  let shouldSnap = 1;
  let isActive = false;
  const pixels = new Uint8Array(144);
  const appliedGain = [1, 1, 1];
  const downsampleMaterial = new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: fullscreenVertex,
    fragmentShader:
      exposureMeterFragment,
    uniforms: {
      tC: uniform<Texture | null>(null),
    },
    depthTest: false,
    depthWrite: false,
  });
  const setScreenBlending = (useScreen: boolean) => {
    for (const material of additiveMaterials) {
      const originalBlend = material.userData.originalBlend;
      if (useScreen) {
        material.blending = CustomBlending;
        material.blendSrc = OneFactor;
        material.blendDst = OneMinusSrcColorFactor;
      } else {
        Object.assign(material, originalBlend);
      }
    }
  };
  return {
    on: isEnabled,
    registerMaterial(material: Material, uniforms: UniformMap) {
      let blendKind = 0;
      if (material.transparent) {
        blendKind =
          material.blending == AdditiveBlending || (material.blending == CustomBlending && material.blendDst == OneFactor)
            ? 3
            : material.blending == CustomBlending && material.blendSrc == OneFactor
              ? 2
              : 1;
      }
      uniforms.uPhB = uniform(blendKind);
      if (blendKind == 3) {
        material.userData.originalBlend = {
          blending: material.blending,
          blendSrc: material.blendSrc,
          blendDst: material.blendDst,
        };
        additiveMaterials.add(material);
        material.addEventListener('dispose', () => additiveMaterials.delete(material));
        if (isActive) {
          setScreenBlending(true);
        }
      }
    },
    poll() {
      if (fence && gl.getSyncParameter(fence, gl.SYNC_STATUS) == gl.SIGNALED) {
        gl.deleteSync(fence);
        fence = null;
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, readBuffer);
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, pixels);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        let logSum = 0;
        let weightSum = 0;
        let greenSum = 0;
        for (let i = 0; i < 36; i++) {
          const u = ((i % 6) + 0.5) / 6;
          const v = (((i / 6) | 0) + 0.5) / 6;
          const vignette = 1 - ((u - 0.5) ** 2 + (v - 0.5) ** 2) * 0.465;
          const weight = (v > 0.72 ? 0.45 : 1) * (1 - 0.4 * Math.abs(u * 2 - 1));
          const offset = i * 4;
          greenSum += pixels[offset + 1];
          logSum +=
            Math.log2(
              (((gradeInverseTable[pixels[offset]] / meteredGain[0]) * 0.25 +
                (gradeInverseTable[pixels[offset + 1]] / meteredGain[1]) * 0.6 +
                (gradeInverseTable[pixels[offset + 2]] / meteredGain[2]) * 0.15) /
                vignette) *
                exposureAtRead +
                0.004,
            ) * weight;
          weightSum += weight;
        }
        if (greenSum > 0) {
          targetEv = Math.min(2.3, Math.max(0.62, (targetKey / 2 ** (logSum / weightSum)) ** 0.45));
          if (shouldSnap) {
            adaptedEv = targetEv;
            shouldSnap = 0;
          }
        }
      }
    },
    get adaptedExposure() {
      return adaptedEv;
    },
    begin(grade: GradeSettings, width: number, height: number, timeOfView?: number) {
      if (!isActive) {
        isActive = true;
        setScreenBlending(true);
      }
      const gain = grade.exp * 2 ** grade.exposureStops * adaptedEv;
      appliedGain[0] = gain * (1 + 0.12 * grade.warm);
      appliedGain[1] = gain;
      appliedGain[2] = gain * (1 - 0.14 * grade.warm);
      sharedUniforms.uPhX.value.set(appliedGain[0], appliedGain[1], appliedGain[2], 1);
      sharedUniforms.uPhV.value.set(1 / width, 1 / height, 0.3 + 0.55 * grade.lens, grade.sat);
      sharedUniforms.uGhi.value.fromArray(grade.highlightTint);
      sharedUniforms.uGsh.value.fromArray(grade.shadowTint);
    },
    end(grade: GradeSettings, width: number, height: number, key: number, delta: number, isMoving: boolean | number) {
      sharedUniforms.uPhX.value.w = 0;
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH, gl.STENCIL]);
      targetKey = key;
      exposureAtRead = grade.exp;
      if (isMoving && movingFrames < 9) {
        framesToMeter = Math.min(framesToMeter, 3);
      }
      if (isMoving) {
        movingFrames++;
      } else {
        movingFrames = 0;
      }
      adaptedEv += (targetEv - adaptedEv) * (1 - Math.exp(-delta * 1.6));
      if (--framesToMeter < 0 && !fence) {
        framesToMeter = isMoving ? 3 : 20;
        shouldSnap = isMoving ? 1 : 0;
        if (!frameCopy || frameCopy.image.width != width || frameCopy.image.height != height) {
          frameCopy?.dispose();
          frameCopy = new FramebufferTexture(width, height);
          frameCopy.format = RGBFormat;
          frameCopy.internalFormat = 'RGB8';
          frameCopy.minFilter = frameCopy.magFilter = LinearFilter;
        }
        meterTarget ||= new WebGLRenderTarget(6, 6, {
          type: UnsignedByteType,
          depthBuffer: false,
        });
        meteredGain[0] = appliedGain[0];
        meteredGain[1] = appliedGain[1];
        meteredGain[2] = appliedGain[2];
        renderer.copyFramebufferToTexture(frameCopy);
        downsampleMaterial.uniforms.tC.value = frameCopy;
        drawPass(downsampleMaterial, meterTarget);
        if (!readBuffer) {
          readBuffer = gl.createBuffer();
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER, readBuffer);
          gl.bufferData(gl.PIXEL_PACK_BUFFER, 144, gl.STREAM_READ);
        }
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, readBuffer);
        gl.bufferData(gl.PIXEL_PACK_BUFFER, 144, gl.STREAM_READ);
        gl.readPixels(0, 0, 6, 6, gl.RGBA, gl.UNSIGNED_BYTE, 0);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        renderer.setRenderTarget(null);
      }
    },
    off() {
      if (isActive) {
        isActive = false;
        setScreenBlending(false);
        frameCopy?.dispose();
        frameCopy = null;
        framesToMeter = 0;
      }
    },
  };
}

const meteredGain = [1, 1, 1];
