// @ts-nocheck
class Attribute {
  constructor(array, itemSize) {
    Object.assign(this, { array, itemSize });
  }
}

class InstancedAttribute extends Attribute {}

class Geometry {
  attributes = {};
  setAttribute(name: number, attribute) {
    this.attributes[name] = attribute;
  }
  setIndex(index) {
    this.index = index;
  }
}

/** Поддельный набор движка для отрисовки: add запоминает добавленные в сцену сетки. */
export const createKit = () => {
  const meshes = [];
  const add = (geometry, vertex, fragment, uniforms, defines, options) => {
    const mesh = { geometry, vertex, fragment, uniforms, defines, options, userData: {} };
    meshes.push(mesh);
    return mesh;
  };
  return { meshes, add, Geometry, Attribute, InstancedAttribute };
};

/** Экземпляры сетки: первая и вторая четвёрки чисел каждого экземпляра. */
export const instancesOf = ({ geometry }) => {
  const { iA, iB } = geometry.attributes;
  const four = ({ array }, i: number) => Array.from(array.subarray(i * 4, i * 4 + 4));
  return Array.from({ length: geometry.instanceCount }, (_, i) => [four(iA, i), four(iB, i)]);
};
