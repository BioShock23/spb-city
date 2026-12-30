import type { BufferGeometry } from 'three';

/** Вершины всех слотов подряд; после сборки сетки списки отдают память. */
export interface MergedVertices {
  pos: number[];
  normals: number[];
  colors: number[];
  boneIndices: number[];
  indices: number[];
}

/** копит вершины общей сетки: каждый предмет и птица занимают в ней свой слот со своей матрицей */
export function createSlotGeometry() {
  const merged: MergedVertices = {
    pos: [],
    normals: [],
    colors: [],
    boneIndices: [],
    indices: [],
  };
  const indexStart = [0];
  const indexEnd = [0];
  const slotGeometry = {
    merged,
    indexStart,
    indexEnd,
    slotCount: 1,
    appendSlot(geometry: BufferGeometry): number {
      const slot = slotGeometry.slotCount++;
      const positions = geometry.attributes.position.array;
      const normals = geometry.attributes.normal.array;
      const colors = geometry.attributes.color.array;
      const baseVertex = merged.pos.length / 3;
      for (const component of positions) {
        merged.pos.push(component);
      }
      for (const component of normals) {
        merged.normals.push(component);
      }
      for (const component of colors) {
        merged.colors.push(component);
      }
      for (let i = 0; i < positions.length / 3; i++) {
        merged.boneIndices.push(slot, slot, 0);
      }
      indexStart[slot] = merged.indices.length;
      for (const index of geometry.index!.array) {
        merged.indices.push(index + baseVertex);
      }
      indexEnd[slot] = merged.indices.length;
      return slot;
    },
  };
  return slotGeometry;
}
