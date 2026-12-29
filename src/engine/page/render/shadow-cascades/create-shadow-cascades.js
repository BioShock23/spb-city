import { Matrix4, OrthographicCamera, Vector3 } from 'three';
import { quality } from '../../boot/quality.js';

/** обновление трёх каскадов теней порциями по кадрам */
export function createShadowCascades({
  SM: cascades,
  mkSM: createShadowTarget,
  G: sharedUniforms,
  R: renderer,
  draw: drawScene,
  lm: getLodLayers,
  lmSet: setLodLevel,
  bias: biasMatrix,
}) {
  let triangleBudget = 90000;
  let isFlying = false;
  let nearStatic = null;
  let spareTarget = null;
  let job = null;
  let jobCounter = 0;
  let lastFrame = 1000000000;
  let lastApplyFrame = -99;
  const matrix = new Matrix4();
  const snapped = new Vector3();
  const countTriangles = (mesh) => {
    const geometry = mesh.geometry;
    const vertexCount = geometry.index ? geometry.index.count : geometry.attributes.position.count;
    return (
      (Math.min(vertexCount, geometry.drawRange.count) / 3) *
      (geometry.isInstancedBufferGeometry ? Math.min(geometry.instanceCount, geometry._maxInstanceCount || 1000000000) : 1)
    );
  };
  const placeCamera = (camera, cascade, center, halfSize, sunDirection) => {
    const texelSize = (2 * halfSize) / cascades[cascade].n;
    camera.left = camera.bottom = -halfSize;
    camera.right = camera.top = halfSize;
    camera.near = halfSize < 40 ? 600 : 1;
    camera.far = halfSize < 40 ? 1900 : 3200;
    camera.up.set(0, 1, 0);
    camera.position.copy(sunDirection).multiplyScalar(1500);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    snapped.copy(center).applyMatrix4(camera.matrixWorldInverse.copy(camera.matrixWorld).invert());
    snapped.x = Math.round(snapped.x / texelSize) * texelSize;
    snapped.y = Math.round(snapped.y / texelSize) * texelSize;
    snapped.z = 0;
    snapped.applyMatrix4(camera.matrixWorld);
    camera.position.copy(snapped);
    camera.position
      .addScaledVector(sunDirection, -sunDirection.dot(camera.position))
      .addScaledVector(sunDirection, sunDirection.dot(center) + 1500);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    return camera;
  };
  const startJob = (cascade, center, halfSize, sceneVersion, sunDirection, frame) => {
    const state = cascades[cascade];
    spareTarget ||= createShadowTarget(state.n);
    job = {
      i: cascade,
      q: halfSize,
      n: sceneVersion,
      ce: center,
      f: frame,
      s: sunDirection.clone(),
      c: placeCamera((state.c2 ||= new OrthographicCamera()), cascade, center, halfSize, sunDirection),
      k: 0,
      K: 1,
      id: ++jobCounter,
    };
  };
  const applyJob = () => {
    const { i: cascade, c: camera } = job;
    const state = cascades[cascade];
    const renderedTarget = spareTarget.r;
    if (cascade) {
      spareTarget.r = state.r;
      state.r = renderedTarget;
      sharedUniforms['uS' + cascade].value = renderedTarget.depthTexture;
      Object.assign(state, {
        ce: job.ce,
        f: job.f,
        n_: job.n,
        s: job.s,
      });
    } else {
      spareTarget = nearStatic
        ? {
            r: nearStatic.r,
          }
        : null;
      nearStatic = {
        r: renderedTarget,
        ce: job.ce,
        f: job.f,
        n: job.n,
        s: job.s,
      };
    }
    state.ok = state.r;
    state.q = job.q;
    state.c2 = state.c;
    state.c = camera;
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    sharedUniforms['uM' + cascade].value.multiplyMatrices(biasMatrix, matrix);
    job = null;
    lastApplyFrame = lastFrame;
    return cascade == 0;
  };
  const runJob = (finishAll) => {
    const { i: cascade, c: camera } = job;
    if (cascade) {
      for (const layer of getLodLayers()) {
        layer.me.userData.hid = !setLodLevel(layer, Math.max(layer.l, cascade + 1));
      }
    }
    shadows.p = cascade ? 0 : 1;
    do {
      sharedUniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      renderer.setRenderTarget(spareTarget.r);
      if (!job.k) {
        renderer.clear();
      }
      shadows.on = true;
      drawScene('d', camera, cascade);
      shadows.on = false;
      job.k++;
    } while (finishAll && job.k < job.K);
    shadows.p = 0;
    if (cascade) {
      for (const layer of getLodLayers()) {
        layer.me.userData.hid = false;
        setLodLevel(layer, layer.l);
      }
    }
    return job.k >= job.K && applyJob();
  };
  const composeNear = () => {
    const near = cascades[0];
    const camera = near.c;
    near.sk = 0;
    sharedUniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    renderer.initRenderTarget(near.r);
    renderer.state.setScissorTest(false);
    renderer.copyTextureToTexture(nearStatic.r.depthTexture, near.r.depthTexture);
    if (!isFlying) {
      shadows.p = 2;
      renderer.setRenderTarget(near.r);
      drawScene('d', camera, 0);
      shadows.p = 0;
    }
  };
  const shadows = {
    p: 0,
    on: false,
    get job() {
      return job;
    },
    cut(objects) {
      if (!job.k) {
        let total = 0;
        for (const object of objects) {
          const info = object.userData;
          info.sj = job.id;
          info.ss = (total / triangleBudget) | 0;
          total += countTriangles(object);
        }
        job.K = Math.max(1, Math.ceil(total / triangleBudget));
      }
      let kept = 0;
      for (const object of objects) {
        const info = object.userData;
        if ((info.sj == job.id ? Math.min(info.ss, job.K - 1) : job.K - 1) == job.k) {
          objects[kept++] = object;
        }
      }
      objects.length = kept;
    },
    frame({ S: sunDirection, q: halfSizes, ce: getCenter, n: sceneVersion, fr: frame, rest: restFrames, fly: isFlying2 }) {
      triangleBudget = isFlying2 ? 45000 : 90000;
      isFlying = isFlying2;
      const isStale = frame < lastFrame || !nearStatic || cascades.some((cascade, i) => cascade.ok !== cascade.r || (i && !cascade.ce));
      lastFrame = frame;
      if (isStale) {
        job = null;
        for (const index of [1, 2, 0]) {
          startJob(index, getCenter(index, halfSizes[index]), halfSizes[index], sceneVersion, sunDirection, frame);
          runJob(true);
        }
        return composeNear();
      }
      if (!job && !(isFlying2 && cascades[0].q == halfSizes[0] && frame - lastApplyFrame < 8)) {
        const center = getCenter(0, halfSizes[0]);
        if (
          cascades[0].q != halfSizes[0] ||
          nearStatic.ce.distanceTo(center) > (isFlying2 ? halfSizes[0] * 0.2 : 5) ||
          frame - nearStatic.f > 150 ||
          (nearStatic.n != sceneVersion && frame - nearStatic.f > (quality.mid && quality.go ? 90 : 40)) ||
          nearStatic.s.dot(sunDirection) < 0.99999
        ) {
          startJob(0, center, halfSizes[0], sceneVersion, sunDirection, frame);
        } else {
          for (const index of [1, 2]) {
            const state = cascades[index];
            const center = getCenter(index, halfSizes[index]);
            const age = frame - state.f;
            if (
              state.q != halfSizes[index] ||
              age > (index > 1 ? 400 : 90) ||
              state.ce.distanceTo(center) / halfSizes[index] > (isFlying2 ? 0.16 : 0.09) ||
              (state.n_ != sceneVersion && age > (quality.mid && quality.go ? 45 : 12)) ||
              (state.s.dot(sunDirection) < 0.99999 && age > 3)
            ) {
              startJob(index, center, halfSizes[index], sceneVersion, sunDirection, frame);
              break;
            }
          }
        }
      }
      const shouldRun = !!job && !(quality.mid && quality.go && frame & 1);
      const isFinished = shouldRun && runJob(false);
      const near = cascades[0];
      if (isFinished || (!isFlying2 && near.sk >= Math.max(restFrames, shouldRun ? 2 : 0))) {
        composeNear();
      } else {
        near.sk++;
      }
    },
    reset() {
      lastFrame = 1000000000;
    },
    free() {
      if (!(!nearStatic && !spareTarget)) {
        for (const target of [nearStatic, spareTarget]) {
          if (target) {
            target.r.depthTexture.dispose();
            target.r.dispose();
          }
        }
        nearStatic = spareTarget = job = null;
      }
    },
  };
  return shadows;
}
