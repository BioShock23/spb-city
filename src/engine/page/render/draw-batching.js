export class BatchState {
  constructor(fields) {
    this.on = true;
    this.up =
      this.m =
      this.d =
      this.s =
      this.uO =
      this.rk =
      this.refl =
      this.near =
      this.z =
      this.sh =
      this.sky =
      this.hid =
      this.cut =
      this.rl =
      this.bx =
      this.nl =
      this.mg =
      this.m2 =
      this.bl =
      this.c =
      this.av =
      this.gp =
      this.top =
      this.ia =
      this.ig =
      this.dead =
      this.lod =
      this.lim =
      this.snow =
      this.O =
      this.live =
      this.pre =
      this.oq =
      this.nw =
      this.cp =
      this.mr =
      this.fr =
      this.gr =
      this.wk =
      this.rr =
      this.lr =
        undefined;
    this.r0 = this.r1 = null;
    this.p0 = this.p1 = -1;
    this.i0 = this.i1 = 0;
    Object.assign(this, fields);
  }
}

/** рисует цепочки мешей напрямую через WebGL в обход three */
export function createDrawBatcher(renderer, sharedUniforms) {
  const gl = renderer.getContext();
  const glProperties = renderer.properties;
  const glState = renderer.state;
  const renderStats = renderer.info.render;
  const TRIANGLES = gl.TRIANGLES;
  const ARRAY_BUFFER = gl.ARRAY_BUFFER;
  const batchStats = {
    off: 0,
    heads: 0,
    runs: 0,
  };
  const textureUnits = new Map();
  let UniformList = null;
  let textureManager = null;
  let fixedTextureManager = null;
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
  const samplerTypes = new Set([
    gl.SAMPLER_2D,
    gl.SAMPLER_3D,
    gl.SAMPLER_CUBE,
    gl.SAMPLER_2D_SHADOW,
    gl.SAMPLER_2D_ARRAY,
    gl.SAMPLER_2D_ARRAY_SHADOW,
    gl.SAMPLER_CUBE_SHADOW,
    gl.INT_SAMPLER_2D,
    gl.UNSIGNED_INT_SAMPLER_2D,
    gl.INT_SAMPLER_3D,
    gl.UNSIGNED_INT_SAMPLER_3D,
    gl.INT_SAMPLER_2D_ARRAY,
    gl.UNSIGNED_INT_SAMPLER_2D_ARRAY,
  ]);
  const floatSizes = {
    [gl.FLOAT]: 1,
    [gl.FLOAT_VEC2]: 2,
    [gl.FLOAT_VEC3]: 3,
    [gl.FLOAT_VEC4]: 4,
    [gl.FLOAT_MAT4]: 16,
  };
  const sharedSet = new Set(Object.values(sharedUniforms));
  let originalUpload = null;
  const trackedByUniform = new Map();
  const trackedList = [];
  let frameVersion = 1;
  const trackUniform = (uniform) => {
    let tracked = trackedByUniform.get(uniform);
    if (!tracked) {
      const initial = uniform.value;
      trackedByUniform.set(
        uniform,
        (tracked = {
          h: uniform,
          t: frameVersion,
          v: undefined,
          w: undefined,
          k: typeof initial == 'number' ? 0 : initial && initial.elements ? 2 : (initial && initial.isTexture) || initial === null ? 3 : 1,
          c: new Float64Array(16).fill(NaN),
        }),
      );
      trackedList.push(tracked);
    }
    return tracked;
  };
  const refreshVersions = () => {
    const nextVersion = frameVersion + 1;
    let hasChanged = 0;
    if (batchStats.off) {
      frameVersion = nextVersion;
      for (const tracked of trackedList) {
        tracked.t = nextVersion;
      }
      return;
    }
    for (let i = 0; i < trackedList.length; i++) {
      const tracked = trackedList[i];
      const current = tracked.h.value;
      const cache = tracked.c;
      if (tracked.k == 3) {
        if (current == null) {
          if (current !== tracked.v) {
            tracked.v = current;
            tracked.t = nextVersion;
            hasChanged = 1;
          }
        } else {
          const textureProps = glProperties.get(current);
          const glTexture = textureProps.__webglTexture;
          if (
            current !== tracked.v ||
            !glTexture ||
            glTexture !== tracked.w ||
            (current.version > 0 && textureProps.__version !== current.version)
          ) {
            tracked.v = current;
            tracked.w = glTexture;
            tracked.t = nextVersion;
            hasChanged = 1;
          }
        }
      } else if (tracked.k == 0) {
        if (cache[0] !== current) {
          cache[0] = current;
          tracked.t = nextVersion;
          hasChanged = 1;
        }
      } else if (tracked.k == 2) {
        const elements = current.elements;
        for (let i = 0; i < 16; i++) {
          if (cache[i] !== elements[i]) {
            for (let j = 0; j < 16; j++) {
              cache[j] = elements[j];
            }
            tracked.t = nextVersion;
            hasChanged = 1;
            break;
          }
        }
      } else {
        const x = current.x === undefined ? current.r : current.x;
        const y = current.x === undefined ? current.g : current.y;
        const z = current.x === undefined ? current.b : current.z;
        const w = current.w;
        if (cache[0] !== x || cache[1] !== y || (z !== undefined && cache[2] !== z) || (w !== undefined && cache[3] !== w)) {
          cache[0] = x;
          cache[1] = y;
          cache[2] = z;
          cache[3] = w;
          tracked.t = nextVersion;
          hasChanged = 1;
        }
      }
    }
    if (hasChanged) {
      frameVersion = nextVersion;
    }
  };
  const splitUniformList = (uniformList, values) => {
    const split = {
      val: values,
      u: [],
      h: [],
      s: [],
      gu: [],
      ge: [],
      gs: [],
      bad: 0,
    };
    let localUnit = 0;
    for (const uniformSetter of uniformList) {
      const uniform = values[uniformSetter.id];
      let unit = -1;
      let isShared = 0;
      if (samplerTypes.has(uniformSetter.type)) {
        if (uniformSetter.size > 1 || uniformSetter.seq) {
          split.bad = 1;
        } else {
          unit = sharedSet.has(uniform) ? batchStats.unit(uniform) : -1;
          if (unit < 0) {
            unit = localUnit++;
          } else {
            isShared = 1;
          }
        }
      } else if (!uniformSetter.seq && !(uniformSetter.size > 1) && floatSizes[uniformSetter.type]) {
        if (Array.isArray(uniformSetter.cache)) {
          uniformSetter.cache = new Float64Array(floatSizes[uniformSetter.type]).fill(NaN);
        }
        isShared = sharedSet.has(uniform) && uniform.value != null && !Array.isArray(uniform.value) && !ArrayBuffer.isView(uniform.value);
      }
      if (isShared) {
        split.gu.push(uniformSetter);
        split.ge.push(trackUniform(uniform));
        split.gs.push(unit);
      } else {
        split.u.push(uniformSetter);
        split.h.push(uniform);
        split.s.push(unit);
      }
    }
    if (localUnit > 15) {
      split.bad = 1;
    }
    if (split.bad) {
      split.n = 1;
    }
    return (uniformList.fl = split);
  };
  let isInBatch = 0;
  const uploadUniforms = (context, uniformList, values, textures) => {
    if (textures !== textureManager) {
      textureManager = textures;
      fixedTextureManager = {
        ...textures,
        allocateTextureUnit: () => fixedTextureManager.n,
        n: 0,
      };
    }
    let split = uniformList.fl;
    if (!split || split.val !== values) {
      split = splitUniformList(uniformList, values);
      if (isInBatch) {
        refreshVersions();
      }
    }
    if (split.bad) {
      textures.resetTextureUnits();
      originalUpload(context, uniformList, values, textures);
      for (const tracked of trackedList) {
        if (tracked.k == 3) {
          tracked.v = undefined;
        }
      }
      return;
    }
    const sharedSetters = split.gu;
    if (sharedSetters.length) {
      if (!isInBatch) {
        refreshVersions();
      }
      const sharedTracked = split.ge;
      const sharedUnits = split.gs;
      for (let i = 0; i < sharedSetters.length; i++) {
        const setter = sharedSetters[i];
        const tracked = sharedTracked[i];
        if (setter.gt >= tracked.t) {
          continue;
        }
        setter.gt = frameVersion;
        const unit = sharedUnits[i];
        if (unit >= 0) {
          fixedTextureManager.n = unit;
          setter.setValue(gl, tracked.h.value, fixedTextureManager);
        } else {
          setter.setValue(gl, tracked.h.value, textures);
        }
      }
    }
    const ownSetters = split.u;
    const ownUniforms = split.h;
    const ownUnits = split.s;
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
        fixedTextureManager.n = unit;
        ownSetters[i].setValue(gl, uniform.value, fixedTextureManager);
      } else {
        ownSetters[i].setValue(gl, uniform.value, textures);
      }
    }
    if (!isInBatch) {
      glState.activeTexture(gl.TEXTURE0);
    }
  };
  const noop = () => {};
  const hasUploadCallback = (attribute) => Object.hasOwn(attribute, 'onUploadCallback');
  const captureVertexArray = (meshState, geometry, program) => {
    const index = geometry.index;
    const buffers = [];
    const programAttributes = program.getAttributes();
    for (const attributeName in programAttributes) {
      const attribute = geometry.attributes[attributeName];
      const attribLocation = programAttributes[attributeName].location;
      if (!attribute || attribLocation < 0) {
        continue;
      }
      const source = attribute.isInterleavedBufferAttribute ? attribute.data : attribute;
      let entry = buffers.find((entry) => entry.o === source);
      if (!entry) {
        buffers.push(
          (entry = {
            o: source,
            b: gl.getVertexAttrib(attribLocation, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),
            st: attribute.isInterleavedBufferAttribute ? source.stride : attribute.itemSize,
            i: source.isInstancedBufferAttribute || source.isInstancedInterleavedBuffer ? 1 : 0,
            q: attribute,
            k: attributeName,
          }),
        );
      }
      source.upV = source.tv = source.version;
      source.upN = source.array.length;
    }
    meshState.va ??= {};
    meshState.forgetVertexArrays ??= () => {
      meshState.va = {};
      meshState.p0 = meshState.p1 = -1;
      meshState.r0 = meshState.r1 = null;
    };
    geometry.addEventListener('dispose', meshState.forgetVertexArrays);
    const indexBytes = index ? index.array.BYTES_PER_ELEMENT : 0;
    const vertexArray = (meshState.va[program.id] = {
      v: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
      x: index,
      xv: index ? index.version : 0,
      a: buffers,
      t: indexBytes > 2 ? gl.UNSIGNED_INT : indexBytes > 1 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_BYTE,
      b: indexBytes,
      w: buffers.filter((entry) => !entry.o.own),
    });
    meshState.p0 = meshState.p1 = -1;
    return vertexArray;
  };
  const findVertexArray = (meshState, programId) => {
    if (meshState.p0 === programId) {
      return meshState.r0;
    }
    if (meshState.p1 === programId) {
      return meshState.r1;
    }
    const vertexArray = (meshState.va && meshState.va[programId]) || null;
    if (vertexArray) {
      meshState.p1 = meshState.p0;
      meshState.r1 = meshState.r0;
      meshState.p0 = programId;
      meshState.r0 = vertexArray;
    }
    return vertexArray;
  };
  const syncBuffers = (mesh, geometry, programId) => {
    const vertexArray = findVertexArray(mesh.userData, programId);
    if (!vertexArray || vertexArray.x !== geometry.index || (vertexArray.x && vertexArray.xv !== vertexArray.x.version)) {
      return null;
    }
    const ownedBuffers = vertexArray.w;
    for (let i = 0; i < ownedBuffers.length; i++) {
      const entry = ownedBuffers[i];
      const source = entry.o;
      const version = source.version;
      if (source.upV === version) {
        if (!entry.i || source.upN === source.array.length || geometry.instanceCount * entry.st <= source.upN) {
          continue;
        }
      } else if (hasUploadCallback(source) || !entry.b) {
        return null;
      }
      const array = source.array;
      const arrayLength = array.length;
      const updateRanges = source.updateRanges;
      let uploadLength = arrayLength;
      if (entry.i && geometry.instanceCount * entry.st < arrayLength) {
        uploadLength = geometry.instanceCount * entry.st;
      }
      gl.bindBuffer(ARRAY_BUFFER, entry.b);
      if (updateRanges.length) {
        for (let i = 0; i < updateRanges.length; i++) {
          const range = updateRanges[i];
          gl.bufferSubData(ARRAY_BUFFER, range.start * array.BYTES_PER_ELEMENT, array, range.start, range.count);
        }
        source.clearUpdateRanges();
        source.upN = arrayLength;
        if (version === source.tv + 1) {
          source.version = source.upV = source.tv;
          continue;
        }
      } else if (uploadLength) {
        gl.bufferSubData(ARRAY_BUFFER, 0, array, 0, uploadLength);
        source.upN = uploadLength;
      }
      source.upV = version;
    }
    return vertexArray;
  };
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
  const unusedNull = null;
  const drawBatch = function (rendererArg, scene, camera, geometry, material) {
    const meshState = this.userData;
    const materialProps = glProperties.get(material);
    const program = materialProps.currentProgram;
    if (meshState.oq) {
      meshState.oq.end();
    }
    if (!UniformList) {
      UniformList = program.getUniforms().constructor;
      originalUpload = UniformList.upload;
      UniformList.upload = uploadUniforms;
    }
    let vertexArray = meshState.va && meshState.va[program.id];
    if (
      !vertexArray ||
      vertexArray.x !== geometry.index ||
      (vertexArray.x && vertexArray.xv !== vertexArray.x.version) ||
      vertexArray.a.some((entry) => geometry.attributes[entry.k] !== entry.q)
    ) {
      vertexArray = captureVertexArray(meshState, geometry, program);
    } else {
      for (const entry of vertexArray.a) {
        entry.o.upV = entry.o.tv = entry.o.version;
        entry.o.upN = entry.o.array.length;
      }
    }
    const batchEnd = meshState.i1;
    if (!batchEnd) {
      return;
    }
    meshState.i1 = 0;
    batchStats.runs += batchEnd - meshState.i0;
    if (textureManager) {
      refreshVersions();
      isInBatch = 1;
    }
    currentMaterial = material;
    currentProps = materialProps;
    modelMatrixUniform = program.getUniforms().map.modelMatrix;
    let lastMatrix = null;
    let boundVertexArray = vertexArray.v;
    for (let i = meshState.i0; i < batchEnd; i++) {
      const mesh = drawList[i];
      const geometry = mesh.geometry;
      const material = drawMaterials[i];
      const vertexArray = drawVertexArrays[i];
      if (material !== currentMaterial) {
        if (modelMatrixUniform) {
          modelMatrixUniform.cache[0] = NaN;
        }
        currentMaterial = material;
        currentProps = material.fp_;
        const program = currentProps.currentProgram;
        glState.useProgram(program.program);
        modelMatrixUniform = program.getUniforms().map.modelMatrix;
        uploadUniforms(gl, currentProps.uniformsList, currentProps.uniforms, textureManager);
        glState.setMaterial(material, false);
        lastMatrix = null;
      }
      if (modelMatrixUniform) {
        const matrix = mesh.matrixWorld.elements;
        if (
          !lastMatrix ||
          lastMatrix[12] !== matrix[12] ||
          lastMatrix[13] !== matrix[13] ||
          lastMatrix[14] !== matrix[14] ||
          lastMatrix[0] !== matrix[0] ||
          lastMatrix[5] !== matrix[5] ||
          lastMatrix[2] !== matrix[2]
        ) {
          gl.uniformMatrix4fv(modelMatrixUniform.addr, false, matrix);
        }
        lastMatrix = matrix;
      }
      const occlusionQuery = mesh.userData.oq;
      if (occlusionQuery) {
        occlusionQuery.begin();
      }
      if (vertexArray.v !== boundVertexArray) {
        gl.bindVertexArray((boundVertexArray = vertexArray.v));
      }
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
              gl.drawElementsInstanced(TRIANGLES, to - from, vertexArray.t, from * vertexArray.b, instances);
            } else {
              gl.drawElements(TRIANGLES, to - from, vertexArray.t, from * vertexArray.b);
            }
          } else if (instances) {
            gl.drawArraysInstanced(TRIANGLES, from, to - from, instances);
          } else {
            gl.drawArrays(TRIANGLES, from, to - from);
          }
        }
      }
      if (occlusionQuery) {
        occlusionQuery.end();
      }
    }
    if (modelMatrixUniform) {
      modelMatrixUniform.cache[0] = NaN;
    }
    if (currentMaterial !== material) {
      if (currentProps.currentProgram === program) {
        uploadUniforms(gl, materialProps.uniformsList, materialProps.uniforms, textureManager);
      }
      currentMaterial = material;
    }
    if (boundVertexArray !== vertexArray.v) {
      gl.bindVertexArray(vertexArray.v);
    }
    isInBatch = 0;
    glState.activeTexture(gl.TEXTURE0);
  };
  const transparentMeshes = [];
  return {
    PK: batchStats,
    pack: (headList, meshes) => {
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
      let headState2 = null;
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
        if (headState2 && lastProps && mesh.isMesh && !mesh.children.length) {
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
          headState2.i1 = i + 1;
          continue;
        }
        headList.push(mesh);
        meshState.i1 = 0;
        meshState.i0 = i + 1;
        if (mesh.onAfterRender !== drawBatch) {
          mesh.onAfterRender = drawBatch;
        }
        headState2 = mesh.isMesh && !mesh.children.length ? meshState : null;
      }
      batchStats.heads += headList.length;
    },
  };
}
