import { createMaterialProps } from './draw-batching/material-props.ts';
import { createRangeDrawer } from './draw-batching/range-drawer.ts';
import { createTextureUnits } from './draw-batching/texture-units.ts';
import { createUniformTracker } from './draw-batching/uniform-tracker.ts';
import { createUniformUpload } from './draw-batching/uniform-upload.ts';
import { createVertexArrays } from './draw-batching/vertex-arrays.ts';
import type { BatchState } from './draw-batching/batch-state.ts';
import type { BufferGeometry, Camera, Material, Mesh, Scene, WebGLRenderer } from 'three';
import type { EngineMaterial } from './materials.ts';
import type { MaterialProps, ProgramUniform, ProgramUniforms, ThreeTextures, UploadUniforms } from './three-internals.ts';
import type { SharedUniforms, Uniform } from './shared-uniforms.ts';
import type { VertexArray } from './draw-batching/vertex-arrays.ts';

export { BatchState } from './draw-batching/batch-state.ts';

/** Сетка, которую рисует движок. */
export interface EngineMesh extends Mesh<EngineGeometry, EngineMaterial | EngineMaterial[]> {
  userData: BatchState;
}

/** Геометрия three; у размноженной есть ещё число экземпляров. */
export interface EngineGeometry extends BufferGeometry {
  isInstancedBufferGeometry?: boolean;
  instanceCount?: number;
  _maxInstanceCount?: number;
}

export interface BatchStats {
  /** 1: рисовать без пачек */
  off: number;
  heads: number;
  runs: number;
  unit: ReturnType<typeof createTextureUnits>;
  log?: (pass: string, cascadeIndex: number, meshes: EngineMesh[]) => void;
}

export interface BatchInProgress {
  isInBatch: number;
  textureManager: ThreeTextures | null;
  originalUpload: UploadUniforms | null;
}

const isSameMatrix = (a: number[], b: number[]) => a[12] === b[12] && a[13] === b[13] && a[14] === b[14] && a[0] === b[0] && a[5] === b[5] && a[2] === b[2];

/** рисует цепочки мешей напрямую через WebGL в обход three */
export function createDrawBatcher(renderer: WebGLRenderer, sharedUniforms: SharedUniforms) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const glProperties = renderer.properties;
  const glState = renderer.state;
  const batchStats: BatchStats = {
    off: 0,
    heads: 0,
    runs: 0,
    unit: createTextureUnits(gl),
  };
  let UniformList: ProgramUniforms['constructor'] | null = null;
  /** общее с передачей значений шейдеру: идёт ли сейчас цепочка и чем three грузит текстуры */
  const batch: BatchInProgress = { isInBatch: 0, textureManager: null, originalUpload: null };
  const tracker = createUniformTracker(glProperties, batchStats);
  const uploadUniforms = createUniformUpload({ gl, glState, sharedUniforms, batchStats, tracker, batch });
  const { readVertexArray, syncBuffers } = createVertexArrays(gl);
  const getMaterialProps = createMaterialProps(glProperties);
  const drawRanges = createRangeDrawer(gl, renderer.info.render);
  let drawList: EngineMesh[] = [];
  const drawVertexArrays: VertexArray[] = [];
  const drawMaterials: EngineMaterial[] = [];
  let currentMaterial: EngineMaterial | null = null;
  let currentProps: MaterialProps | null = null;
  let modelMatrixUniform: ProgramUniform | null = null;
  const switchMaterial = (material: EngineMaterial) => {
    if (modelMatrixUniform) {
      modelMatrixUniform.cache[0] = NaN;
    }
    currentMaterial = material;
    currentProps = material.fp_!;
    const program = currentProps.currentProgram;
    glState.useProgram(program.program);
    modelMatrixUniform = program.getUniforms().map.modelMatrix;
    uploadUniforms(gl, currentProps.uniformsList, currentProps.uniforms, batch.textureManager!);
    (glState.setMaterial as (material: Material, isFrontFlipped: boolean) => void)(material, false);
  };
  const drawBatch = function (this: EngineMesh, rendererArg: WebGLRenderer, scene: Scene, camera: Camera, geometry: EngineGeometry, material: Material) {
    const meshState = this.userData;
    const materialProps = glProperties.get(material) as MaterialProps;
    const program = materialProps.currentProgram;
    if (meshState.occlusionProbe) {
      meshState.occlusionProbe.end();
    }
    if (!UniformList) {
      UniformList = program.getUniforms().constructor;
      batch.originalUpload = UniformList.upload;
      UniformList.upload = uploadUniforms;
    }
    const vertexArray = readVertexArray(meshState, geometry, program);
    const batchEnd = meshState.batchEnd;
    if (!batchEnd) {
      return;
    }
    meshState.batchEnd = 0;
    batchStats.runs += batchEnd - meshState.batchStart;
    if (batch.textureManager) {
      tracker.refreshVersions();
      batch.isInBatch = 1;
    }
    currentMaterial = material as EngineMaterial;
    currentProps = materialProps;
    modelMatrixUniform = program.getUniforms().map.modelMatrix;
    let lastMatrix: number[] | null = null;
    let boundVertexArray = vertexArray.glHandle;
    for (let i = meshState.batchStart; i < batchEnd; i++) {
      const mesh = drawList[i];
      const geometry = mesh.geometry;
      const material = drawMaterials[i];
      const vertexArray = drawVertexArrays[i];
      if (material !== currentMaterial) {
        switchMaterial(material);
        lastMatrix = null;
      }
      if (modelMatrixUniform) {
        const matrix = mesh.matrixWorld.elements;
        if (!lastMatrix || !isSameMatrix(lastMatrix, matrix)) {
          gl.uniformMatrix4fv(modelMatrixUniform.addr, false, matrix);
        }
        lastMatrix = matrix;
      }
      const occlusionQuery = mesh.userData.occlusionProbe;
      if (occlusionQuery) {
        occlusionQuery.begin();
      }
      if (vertexArray.glHandle !== boundVertexArray) {
        gl.bindVertexArray((boundVertexArray = vertexArray.glHandle));
      }
      drawRanges(mesh, geometry, vertexArray);
      if (occlusionQuery) {
        occlusionQuery.end();
      }
    }
    if (modelMatrixUniform) {
      modelMatrixUniform.cache[0] = NaN;
    }
    if (currentMaterial !== material) {
      if (currentProps!.currentProgram === program) {
        uploadUniforms(gl, materialProps.uniformsList, materialProps.uniforms, batch.textureManager!);
      }
      currentMaterial = material as EngineMaterial;
    }
    if (boundVertexArray !== vertexArray.glHandle) {
      gl.bindVertexArray(vertexArray.glHandle);
    }
    batch.isInBatch = 0;
    glState.activeTexture(gl.TEXTURE0);
  };
  const transparentMeshes: EngineMesh[] = [];
  /** прозрачные меши рисуются после остальных, порядок внутри обеих частей прежний */
  const moveTransparentToEnd = (meshes: EngineMesh[]) => {
    let meshCount = 0;
    transparentMeshes.length = 0;
    for (let i = 0; i < meshes.length; i++) {
      const mesh = meshes[i];
      if ((Array.isArray(mesh.material) ? mesh.material[0] : mesh.material).transparent) {
        transparentMeshes.push(mesh);
      } else {
        meshes[meshCount++] = mesh;
      }
    }
    for (let i = 0; i < transparentMeshes.length; i++) {
      meshes[meshCount++] = transparentMeshes[i];
    }
    return meshCount;
  };
  return {
    batchStats,
    pack: (headList: EngineMesh[], meshes: EngineMesh[]) => {
      const meshCount = moveTransparentToEnd(meshes);
      let headState: BatchState | null = null;
      let lastMaterial: EngineMaterial | null = null;
      let lastProps: MaterialProps | null = null;
      drawList = meshes;
      for (let i = 0; i < meshCount; i++) {
        const mesh = meshes[i];
        const meshState = mesh.userData;
        const material = (drawMaterials[i] = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material);
        if (material !== lastMaterial) {
          lastMaterial = material;
          lastProps = batchStats.off ? null : getMaterialProps(material);
        }
        let vertexArray: VertexArray | null = null;
        if (headState && lastProps && mesh.isMesh && !mesh.children.length) {
          const geometry = mesh.geometry;
          vertexArray =
            geometry.isInstancedBufferGeometry && !(geometry.instanceCount! > 0)
              ? null
              : syncBuffers(mesh, geometry, lastProps.currentProgram.id);
          if (vertexArray && !vertexArray.x && !geometry.attributes.position) {
            vertexArray = null;
          }
        }
        if (vertexArray && UniformList) {
          drawVertexArrays[i] = vertexArray;
          headState!.batchEnd = i + 1;
          continue;
        }
        headList.push(mesh);
        meshState.batchEnd = 0;
        meshState.batchStart = i + 1;
        if (mesh.onAfterRender !== drawBatch) {
          mesh.onAfterRender = drawBatch;
        }
        headState = mesh.isMesh && !mesh.children.length ? meshState : null;
      }
      batchStats.heads += headList.length;
    },
  };
}
