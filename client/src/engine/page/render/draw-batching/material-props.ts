// @ts-nocheck
/** свойства материала, с которыми его можно рисовать в обход three, или null */
export function createMaterialProps(glProperties) {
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
  return getMaterialProps;
}
