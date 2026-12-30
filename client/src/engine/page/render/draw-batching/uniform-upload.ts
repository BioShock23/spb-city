import { floatSizesOf, samplerTypesOf } from './uniform-kinds.ts';
import { TEXTURE } from './uniform-tracker.ts';
import type { WebGLState } from 'three';
import type { BatchInProgress, BatchStats } from '../draw-batching.ts';
import type { ProgramUniform, ThreeTextures, UniformMap, UploadUniforms } from '../three-internals.ts';
import type { SharedUniforms, Uniform } from '../shared-uniforms.ts';
import type { TrackedUniform, UniformTracker } from './uniform-tracker.ts';

/** передаёт шейдеру значения; общие для всех шейдеров только тогда, когда они изменились */
/** Менеджер текстур three, которому мы сами назначаем номер блока. */
interface FixedTextures extends ThreeTextures {
  nextUnit: number;
}

interface UniformSplit {
  uniformValues: UniformMap;
  ownSetters: ProgramUniform[];
  ownUniforms: Uniform<unknown>[];
  ownUnits: number[];
  sharedSetters: ProgramUniform[];
  sharedTracked: TrackedUniform[];
  sharedUnits: number[];
  needsFallback: number;
  fallbackMark?: number;
}

/** Список uniforms программы; разбиение на общие и свои мы храним прямо на нём. */
type SplitUniformList = ProgramUniform[] & { uniformSplit?: UniformSplit };

interface UploadParts {
  gl: WebGL2RenderingContext;
  glState: WebGLState;
  sharedUniforms: SharedUniforms;
  batchStats: BatchStats;
  tracker: UniformTracker;
  batch: BatchInProgress;
}

export function createUniformUpload({ gl, glState, sharedUniforms, batchStats, tracker, batch }: UploadParts): UploadUniforms {
  let fixedTextureManager: FixedTextures = null!;
  const samplerTypes = samplerTypesOf(gl);
  const floatSizes = floatSizesOf(gl);
  const sharedSet = new Set<unknown>(Object.values(sharedUniforms));
  const splitUniformList = (uniformList: SplitUniformList, values: UniformMap) => {
    const split: UniformSplit = {
      uniformValues: values,
      ownSetters: [],
      ownUniforms: [],
      ownUnits: [],
      sharedSetters: [],
      sharedTracked: [],
      sharedUnits: [],
      needsFallback: 0,
    };
    let localUnit = 0;
    for (const uniformSetter of uniformList) {
      const uniform = values[uniformSetter.id];
      let unit = -1;
      let isShared: number | boolean = 0;
      if (samplerTypes.has(uniformSetter.type)) {
        if (uniformSetter.size! > 1 || uniformSetter.seq) {
          split.needsFallback = 1;
        } else {
          unit = sharedSet.has(uniform) ? batchStats.unit(uniform) : -1;
          if (unit < 0) {
            unit = localUnit++;
          } else {
            isShared = 1;
          }
        }
      } else if (!uniformSetter.seq && !(uniformSetter.size! > 1) && floatSizes[uniformSetter.type]) {
        if (Array.isArray(uniformSetter.cache)) {
          uniformSetter.cache = new Float64Array(floatSizes[uniformSetter.type]).fill(NaN);
        }
        isShared = sharedSet.has(uniform) && uniform.value != null && !Array.isArray(uniform.value) && !ArrayBuffer.isView(uniform.value);
      }
      if (isShared) {
        split.sharedSetters.push(uniformSetter);
        split.sharedTracked.push(tracker.trackUniform(uniform));
        split.sharedUnits.push(unit);
      } else {
        split.ownSetters.push(uniformSetter);
        split.ownUniforms.push(uniform);
        split.ownUnits.push(unit);
      }
    }
    if (localUnit > 15) {
      split.needsFallback = 1;
    }
    if (split.needsFallback) {
      split.fallbackMark = 1;
    }
    return (uniformList.uniformSplit = split);
  };
  /** рисует цепочку так, как three; после неё текстуры могли смениться */
  const uploadWithThree = (context: WebGL2RenderingContext, uniformList: ProgramUniform[], values: UniformMap, textures: ThreeTextures) => {
    textures.resetTextureUnits();
    batch.originalUpload!(context, uniformList, values, textures);
    for (const tracked of tracker.trackedList) {
      if (tracked.kind == TEXTURE) {
        tracked.lastValue = undefined;
      }
    }
  };
  const uploadShared = (split: UniformSplit, textures: ThreeTextures) => {
    const sharedSetters = split.sharedSetters;
    if (sharedSetters.length) {
      if (!batch.isInBatch) {
        tracker.refreshVersions();
      }
      const sharedTracked = split.sharedTracked;
      const sharedUnits = split.sharedUnits;
      for (let i = 0; i < sharedSetters.length; i++) {
        const setter = sharedSetters[i];
        const tracked = sharedTracked[i];
        if (setter.gt! >= tracked.changedVersion) {
          continue;
        }
        setter.gt = tracker.version;
        const unit = sharedUnits[i];
        if (unit >= 0) {
          fixedTextureManager.nextUnit = unit;
          setter.setValue(gl, tracked.uniform.value, fixedTextureManager);
        } else {
          setter.setValue(gl, tracked.uniform.value, textures);
        }
      }
    }
  };
  const uploadOwn = (split: UniformSplit, textures: ThreeTextures) => {
    const ownSetters = split.ownSetters;
    const ownUniforms = split.ownUniforms;
    const ownUnits = split.ownUnits;
    for (let i = 0; i < ownSetters.length; i++) {
      const uniform = ownUniforms[i];
      if (uniform.needsUpdate === false) {
        continue;
      }
      const unit = ownUnits[i];
      if (ownSetters[i].gt) {
        ownSetters[i].gt = 0;
      }
      if (unit >= 0) {
        fixedTextureManager.nextUnit = unit;
        ownSetters[i].setValue(gl, uniform.value, fixedTextureManager);
      } else {
        ownSetters[i].setValue(gl, uniform.value, textures);
      }
    }
  };
  return function uploadUniforms(context, uniformList: SplitUniformList, values, textures) {
    if (textures !== batch.textureManager) {
      batch.textureManager = textures;
      fixedTextureManager = {
        ...textures,
        allocateTextureUnit: () => fixedTextureManager.nextUnit,
        nextUnit: 0,
      };
    }
    let split = uniformList.uniformSplit;
    if (!split || split.uniformValues !== values) {
      split = splitUniformList(uniformList, values);
      if (batch.isInBatch) {
        tracker.refreshVersions();
      }
    }
    if (split.needsFallback) {
      uploadWithThree(context, uniformList, values, textures);
      return;
    }
    uploadShared(split, textures);
    uploadOwn(split, textures);
    if (!batch.isInBatch) {
      glState.activeTexture(gl.TEXTURE0);
    }
  };
}
