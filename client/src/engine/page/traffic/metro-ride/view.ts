// @ts-nocheck
import { ESCALATOR_SPEED } from './movement.ts';

const smoothDoor = (openness: number) => openness * openness * (3 - 2 * openness);

/** рисует метро: поезда, отражение в полу и сам кадр */
export const createMetroView = ({ renderer, player, metro, stage, animatePeople }) => {
  const { camera, mirrorCamera, uniforms } = stage;

  const placeTrains = () => {
    stage.trainMeshes.forEach((trainMesh, meshIndex: number) => {
      const train = metro.trains[meshIndex];
      trainMesh.visible = train.phase != 'away';
      trainMesh.un.uO.value.set(-train.g * metro.trackShift, 0, train.g * train.trackOffset);
      trainMesh.un.uDoor.value = smoothDoor(train.doorOpenness);
    });
    uniforms.uPd.value.set(...metro.trains.map((train) => smoothDoor(train.doorOpenness)));
  };

  const placeCamera = (viewWidth: number, viewHeight: number) => {
    camera.aspect = mirrorCamera.aspect = viewWidth / viewHeight;
    camera.fov = viewWidth < viewHeight ? 78 : 70;
    camera.position.set(metro.x, metro.y, metro.z);
    camera.rotation.set(player.pitch, -player.yaw, metro.roll || 0, 'YXZ');
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
  };

  const placeMirrorCamera = () => {
    mirrorCamera.fov = camera.fov;
    mirrorCamera.position.set(metro.x, -metro.y, metro.z);
    mirrorCamera.rotation.set(-player.pitch, -player.yaw, -(metro.roll || 0), 'YXZ');
    mirrorCamera.updateMatrixWorld();
    mirrorCamera.updateProjectionMatrix();
  };

  const renderView = (viewCamera, viewTarget, clipLevel: number) => {
    uniforms.uVP.value.multiplyMatrices(viewCamera.projectionMatrix, viewCamera.matrixWorldInverse);
    uniforms.uCam.value.copy(viewCamera.position);
    uniforms.uClip.value = clipLevel;
    renderer.setRenderTarget(viewTarget);
    renderer.setClearColor(0, 1);
    renderer.clear();
    renderer.render(stage.scene, viewCamera);
  };

  return function render(target, mirrorTarget, viewWidth: number, viewHeight: number, reflectionQuality: number, antialias) {
    uniforms.uEsc.value = ((metro.elapsed * ESCALATOR_SPEED) / 0.4) % 1;
    uniforms.uEt.value = metro.elapsed * ESCALATOR_SPEED;
    uniforms.uIn.value = metro.in ? 1 : 0;
    placeTrains();
    animatePeople();
    placeCamera(viewWidth, viewHeight);
    uniforms.uRes.value.set(viewWidth, viewHeight);
    uniforms.uRf.value = null;
    uniforms.uRon.value = 0;
    if (reflectionQuality > 0 && metro.z < 68 && !metro.out) {
      placeMirrorCamera();
      antialias.jitR(mirrorCamera);
      renderView(mirrorCamera, mirrorTarget, 1);
      uniforms.uRf.value = mirrorTarget.texture;
      uniforms.uRon.value = 1;
    }
    antialias.jitterCamera(camera);
    renderView(camera, target, 0);
    antialias.unjit(camera);
    return camera;
  };
};
