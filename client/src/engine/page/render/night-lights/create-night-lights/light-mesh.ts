// @ts-nocheck
import { CustomBlending, OneFactor } from 'three';

export const uniformOf = (initial) => ({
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
export const freeAfterUpload = (attribute) => {
  attribute.onUpload(function () {
    this.array = new this.array.constructor(0);
  });
  return attribute;
};

/** добавляет огни в сцену; список копит всё, что видно только ночью */
export const createLightMeshAdder =
  (scene, lightMeshes) =>
  (mesh, renderOrder = 3) => {
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = renderOrder;
    mesh.visible = false;
    scene.add(mesh);
    lightMeshes.push(mesh);
    return mesh;
  };
