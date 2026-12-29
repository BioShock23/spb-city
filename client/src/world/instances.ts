// @ts-nocheck
/** Заводит на сетке две четвёрки чисел на экземпляр, iA и iB: через них шейдеры движка получают место и вид. */
export const prepareInstances = (geometry, limit: number, { InstancedAttribute }) => {
  for (const name of ['iA', 'iB']) geometry.setAttribute(name, new InstancedAttribute(new Float32Array(limit * 4), 4));
  geometry.instanceCount = 0;
};

export const showInstances = (mesh, instances) => {
  const { iA, iB } = mesh.geometry.attributes;
  instances.forEach(([first, second], i: number) => {
    iA.array.set(first, i * 4);
    iB.array.set(second, i * 4);
  });
  iA.needsUpdate = iB.needsUpdate = true;
  mesh.geometry.instanceCount = instances.length;
  mesh.userData.on = instances.length > 0;
};
