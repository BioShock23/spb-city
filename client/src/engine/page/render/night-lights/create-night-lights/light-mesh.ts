import { CustomBlending, OneFactor } from 'three';
import type { BufferAttribute, Object3D } from 'three';
import type { Scene } from 'three';
import type { Uniform } from '../../shared-uniforms.ts';

export const uniformOf = <Value>(initial: Value): Uniform<Value> => ({
  value: initial,
});

/** свет складывается с картинкой, а не закрывает её */
export const additiveBlend = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneFactor,
};

/** после отправки видеокарте массив больше не нужен */
export const freeAfterUpload = <Attribute extends BufferAttribute>(attribute: Attribute) => {
  attribute.onUpload(function (this: BufferAttribute) {
    this.array = new (this.array.constructor as Float32ArrayConstructor)(0);
  });
  return attribute;
};

/** добавляет огни в сцену; список копит всё, что видно только ночью */
export const createLightMeshAdder =
  (scene: Scene, lightMeshes: Object3D[]) =>
  <LightMesh extends Object3D>(mesh: LightMesh, renderOrder = 3) => {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = renderOrder;
    mesh.visible = false;
    scene.add(mesh);
    lightMeshes.push(mesh);
    return mesh;
  };
