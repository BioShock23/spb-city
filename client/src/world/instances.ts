import type { BufferAttribute } from 'three';
import type { renderTools } from '../engine/page/people/walkers.ts';
import type { EngineGeometry, EngineMesh } from '../engine/page/render/draw-batching.ts';

/** чем мы добавляем в город свои сетки */
export type DrawKit = typeof renderTools;

/** iA и iB одного экземпляра */
export type Instance = number[][];

/** Заводит на сетке две четвёрки чисел на экземпляр, iA и iB: через них шейдеры движка получают место и вид. */
export const prepareInstances = (geometry: EngineGeometry, limit: number, { InstancedAttribute }: Pick<DrawKit, 'InstancedAttribute'>) => {
  for (const name of ['iA', 'iB']) geometry.setAttribute(name, new InstancedAttribute(new Float32Array(limit * 4), 4));
  geometry.instanceCount = 0;
};

export const showInstances = (mesh: EngineMesh, instances: Instance[]) => {
  const { iA, iB } = mesh.geometry.attributes as Record<string, BufferAttribute>;
  instances.forEach(([first, second], i: number) => {
    iA.array.set(first, i * 4);
    iB.array.set(second, i * 4);
  });
  iA.needsUpdate = iB.needsUpdate = true;
  mesh.geometry.instanceCount = instances.length;
  mesh.userData.on = instances.length > 0;
};
