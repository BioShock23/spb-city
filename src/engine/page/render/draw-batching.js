import { createUniformTracker } from './draw-batching/uniform-tracker.js';
import { createUniformUpload } from './draw-batching/uniform-upload.js';
import { createVertexArrays } from './draw-batching/vertex-arrays.js';

export { BatchState } from './draw-batching/batch-state.js';

const isSameMatrix = (a, b) => a[12] === b[12] && a[13] === b[13] && a[14] === b[14] && a[0] === b[0] && a[5] === b[5] && a[2] === b[2];

/** рисует цепочки мешей напрямую через WebGL в обход three */
export function createDrawBatcher(renderer, sharedUniforms) {
  const gl = renderer.getContext();
  const glProperties = renderer.properties;
  const glState = renderer.state;
  const renderStats = renderer.info.render;
  const TRIANGLES = gl.TRIANGLES;
  const batchStats = {
    off: 0,
    heads: 0,
    runs: 0,
  };
  const textureUnits = new Map();
  let UniformList = null;
  {
    let nextUnit = 16;
    const maxUnits = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
    batchStats.unit = (uniform) => {
      let unit = textureUnits.get(uniform);
      if (unit === undefined) {
        textureUnits.set(uniform, (unit = nextUnit < maxUnits ? nextUnit++ : -1));
      }
      return unit;
    };
  }
  /** общее с передачей значений шейдеру: идёт ли сейчас цепочка и чем three грузит текстуры */
  const batch = { isInBatch: 0, textureManager: null, originalUpload: null };
  const tracker = createUniformTracker(glProperties, batchStats);
  const uploadUniforms = createUniformUpload({ gl, glState, sharedUniforms, batchStats, tracker, batch });
  const { readVertexArray, syncBuffers } = createVertexArrays(gl);
  const onMaterialDispose = function (disposeEvent) {
    disposeEvent.target.removeEventListener('dispose', onMaterialDispose);
    disposeEvent.target.fp_ = null;
  };
  const getMaterialProps = (material) => {
    let materialProps = material.fp_;
    if (!materialProps) {
      if (!glProperties.has(material)) {
        return null;
      }
      materialProps = material.fp_ = glProperties.get(material);
      material.addEventListener('dispose', onMaterialDispose);
    }
    return materialProps.currentProgram &&
      materialProps.uniformsList &&
      materialProps.__version === material.version &&
      !materialProps.needsLights
      ? materialProps
      : null;
  };
  let drawList = [];
  const drawVertexArrays = [];
  const drawMaterials = [];
  let currentMaterial = null;
  let currentProps = null;
  let modelMatrixUniform = null;
  const drawRanges = (mesh, geometry, vertexArray) => {
    const drawRange = geometry.drawRange;
    const start = drawRange.start;
    const end = Math.min(start + drawRange.count, vertexArray.x ? vertexArray.x.count : geometry.attributes.position.count);
    const instances = geometry.isInstancedBufferGeometry ? Math.min(geometry.instanceCount, geometry._maxInstanceCount ?? 1 / 0) : 0;
    const groups = Array.isArray(mesh.material) ? geometry.groups : null;
    for (let groupIndex = 0, groupCount = groups ? groups.length : 1; groupIndex < groupCount; groupIndex++) {
      let from = start;
      let to = end;
      if (groups) {
        from = Math.max(from, groups[groupIndex].start);
        to = Math.min(to, groups[groupIndex].start + groups[groupIndex].count);
      }
      if (!(to <= from)) {
        renderStats.calls++;
        renderStats.triangles += ((to - from) / 3) * (instances || 1);
        if (vertexArray.x) {
          if (instances) {
            gl.drawElementsInstanced(TRIANGLES, to - from, vertexArray.indexType, from * vertexArray.b, instances);
          } else {
            gl.drawElements(TRIANGLES, to - from, vertexArray.indexType, from * vertexArray.b);
          }
        } else if (instances) {
          gl.drawArraysInstanced(TRIANGLES, from, to - from, instances);
        } else {
          gl.drawArrays(TRIANGLES, from, to - from);
        }
      }
    }
  };
  const switchMaterial = (material) => {
    if (modelMatrixUniform) {
      modelMatrixUniform.cache[0] = NaN;
    }
    currentMaterial = material;
    currentProps = material.fp_;
    const program = currentProps.currentProgram;
    glState.useProgram(program.program);
    modelMatrixUniform = program.getUniforms().map.modelMatrix;
    uploadUniforms(gl, currentProps.uniformsList, currentProps.uniforms, batch.textureManager);
    glState.setMaterial(material, false);
  };
  const drawBatch = function (rendererArg, scene, camera, geometry, material) {
    const meshState = this.userData;
    const materialProps = glProperties.get(material);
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
    currentMaterial = material;
    currentProps = materialProps;
    modelMatrixUniform = program.getUniforms().map.modelMatrix;
    let lastMatrix = null;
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
      if (currentProps.currentProgram === program) {
        uploadUniforms(gl, materialProps.uniformsList, materialProps.uniforms, batch.textureManager);
      }
      currentMaterial = material;
    }
    if (boundVertexArray !== vertexArray.glHandle) {
      gl.bindVertexArray(vertexArray.glHandle);
    }
    batch.isInBatch = 0;
    glState.activeTexture(gl.TEXTURE0);
  };
  const transparentMeshes = [];
  /** прозрачные меши рисуются после остальных, порядок внутри обеих частей прежний */
  const moveTransparentToEnd = (meshes) => {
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
    pack: (headList, meshes) => {
      const meshCount = moveTransparentToEnd(meshes);
      let headState = null;
      let lastMaterial = null;
      let lastProps = null;
      drawList = meshes;
      for (let i = 0; i < meshCount; i++) {
        const mesh = meshes[i];
        const meshState = mesh.userData;
        const material = (drawMaterials[i] = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material);
        if (material !== lastMaterial) {
          lastMaterial = material;
          lastProps = batchStats.off ? null : getMaterialProps(material);
        }
        let vertexArray = null;
        if (headState && lastProps && mesh.isMesh && !mesh.children.length) {
          const geometry = mesh.geometry;
          vertexArray =
            geometry.isInstancedBufferGeometry && !(geometry.instanceCount > 0)
              ? null
              : syncBuffers(mesh, geometry, lastProps.currentProgram.id);
          if (vertexArray && !vertexArray.x && !geometry.attributes.position) {
            vertexArray = null;
          }
        }
        if (vertexArray && UniformList) {
          drawVertexArrays[i] = vertexArray;
          headState.batchEnd = i + 1;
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
