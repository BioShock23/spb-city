import type { Material, WebGLProperties } from 'three';
import type { EngineMaterial } from '../materials.ts';
import type { MaterialProps } from '../three-internals.ts';

/** свойства материала, с которыми его можно рисовать в обход three, или null */
export function createMaterialProps(glProperties: WebGLProperties) {
  const onMaterialDispose = function (disposeEvent: { target: Material }) {
    disposeEvent.target.removeEventListener('dispose', onMaterialDispose);
    (disposeEvent.target as EngineMaterial).fp_ = null;
  };
  const getMaterialProps = (material: EngineMaterial) => {
    let materialProps = material.fp_;
    if (!materialProps) {
      if (!glProperties.has(material)) {
        return null;
      }
      materialProps = material.fp_ = glProperties.get(material) as MaterialProps;
      material.addEventListener('dispose', onMaterialDispose);
    }
    return materialProps.currentProgram &&
      materialProps.uniformsList &&
      materialProps.__version === material.version &&
      !materialProps.needsLights
      ? materialProps
      : null;
  };
  return getMaterialProps;
}
