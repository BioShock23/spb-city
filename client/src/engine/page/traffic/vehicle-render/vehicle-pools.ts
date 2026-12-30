import { boxScaleOf } from './box-scale.ts';
import { markUpload } from './mark-upload.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { VehicleContext, VehicleFrame } from '../vehicle-render.ts';

const NEAR_CAPACITY = 150;

const FAR_CAPACITY = 1500;

const HERO_CAPACITY = 32;

export type PushVehicle = ReturnType<typeof createVehiclePools>['pushVehicle'];

/** копии моделей по дальности: подробные, упрощённые, самые близкие (hero) и коробки вдали */
export const createVehiclePools = ({ context, frame }: { context: VehicleContext; frame: VehicleFrame }) => {
  const { propGeometries: models, player } = context;
  const kindCount = models.kinds.length;
  const heroKinds: number[] = [];
  const meshes = [
    ...models.kinds.map((geometry) => context.addInstances(geometry, NEAR_CAPACITY)),
    ...models.kindsLo.map((lowGeometry) => context.addInstances(lowGeometry, FAR_CAPACITY)),
    ...Object.keys(models.hero).map((kindKey) => {
      heroKinds.push(+kindKey);
      return context.addInstances(models.kindsLo[kindKey as unknown as number], HERO_CAPACITY);
    }),
  ];
  const heroSlotByKind = models.kinds.map((geometry, kind: number) => heroKinds.indexOf(kind));
  const heroLoaded = new Uint8Array(kindCount);
  const boxMeshIndex = context.far ? meshes.push(context.addInstances(models.carFar, FAR_CAPACITY)) - 1 : -1;
  const boxScales = models.kindsLo.map((lowModel, kind: number) => (boxMeshIndex < 0 ? null : boxScaleOf(lowModel, kind)));
  const counts = new Int32Array(meshes.length);
  const parkedCounts = new Int32Array(meshes.length);
  const uploadFrom = new Int32Array(meshes.length);
  const instanceArrays = meshes.map((mesh) => mesh.geometry.attributes.iA!.array);
  for (let lowIndex = kindCount; lowIndex < 2 * kindCount; lowIndex++) {
    meshes[lowIndex].userData.cut = (pass: string, isShadow: Flag) => !(pass == 'd' && !isShadow && frame.viewKey > 1 && player.eyeHeight < 60);
  }
  let wantedHero = -1;
  let heroCooldown = 0;

  const capacityOf = (meshIndex: number) =>
    meshIndex < kindCount ? NEAR_CAPACITY : meshIndex < 2 * kindCount || meshIndex == boxMeshIndex ? FAR_CAPACITY : HERO_CAPACITY;

  const pushVehicle = (
    kind: number,
    x: number,
    height: number,
    y: number,
    yaw: number,
    scaleX: number,
    scaleY: number,
    scaleZ: number,
    paintAndWheel: number,
    steer: number,
    pitch: number,
    lean: number,
    lights: number,
    distanceSq: number,
    detailDistanceSq: number,
  ) => {
    let meshIndex = kind;
    if (frame.isWeak && distanceSq > 10000 && !boxScales[kind]) {
      return;
    }
    if (distanceSq > frame.boxDistanceSq && boxMeshIndex >= 0 && boxScales[kind]) {
      meshIndex = boxMeshIndex;
      scaleX *= boxScales[kind]![0];
      scaleY *= boxScales[kind]![1];
      scaleZ *= boxScales[kind]![2];
    } else if (distanceSq > detailDistanceSq) {
      meshIndex = kindCount + kind;
    } else if (distanceSq < frame.heroDistanceSq && heroSlotByKind[kind] >= 0) {
      const heroMesh = 2 * kindCount + heroSlotByKind[kind];
      if (heroLoaded[kind]) {
        if (counts[heroMesh] < HERO_CAPACITY) {
          meshIndex = heroMesh;
        }
      } else {
        wantedHero = kind;
      }
    }
    if (counts[meshIndex] >= capacityOf(meshIndex)) {
      return;
    }
    const offset = counts[meshIndex]++ * 12;
    const instances = instanceArrays[meshIndex];
    instances[offset] = x - frame.originX;
    instances[offset + 1] = height;
    instances[offset + 2] = -(y - frame.originY);
    instances[offset + 3] = Math.PI - yaw;
    instances[offset + 4] = scaleX;
    instances[offset + 5] = scaleY;
    instances[offset + 6] = scaleZ;
    instances[offset + 7] = paintAndWheel;
    instances[offset + 8] = steer;
    instances[offset + 9] = pitch;
    instances[offset + 10] = lean;
    instances[offset + 11] = lights;
  };

  /** собирает не больше одной подробной модели за раз; возвращает true, если собрал */
  const loadWantedHero = () => {
    const isLoading = wantedHero >= 0 && !(heroCooldown-- > 0);
    if (isLoading) {
      const heroModel = models.hero[wantedHero]();
      const heroGeometry = meshes[2 * kindCount + heroSlotByKind[wantedHero]].geometry;
      for (const attributeName of ['position', 'normal', 'color']) {
        heroGeometry.setAttribute(attributeName, heroModel.attributes[attributeName]);
      }
      heroGeometry.setIndex(heroModel.index);
      heroLoaded[wantedHero] = 1;
      heroCooldown = 12;
    }
    wantedHero = -1;
    return isLoading;
  };

  const clear = () => counts.fill(0);

  const keepParked = () => {
    parkedCounts.set(counts);
    uploadFrom.fill(0);
  };

  const restoreParked = () => {
    counts.set(parkedCounts);
    uploadFrom.set(parkedCounts);
  };

  const upload = () => {
    meshes.forEach((mesh, meshIndex) => {
      const geometry = mesh.geometry;
      geometry.instanceCount = counts[meshIndex];
      mesh.userData.on = counts[meshIndex] > 0;
      mesh.userData.originUniform.value.set(frame.originX, 0, -frame.originY);
      if (counts[meshIndex]) {
        markUpload(geometry, uploadFrom[meshIndex], counts[meshIndex]);
      }
    });
  };

  return { meshes, pushVehicle, loadWantedHero, clear, keepParked, restoreParked, upload };
};
