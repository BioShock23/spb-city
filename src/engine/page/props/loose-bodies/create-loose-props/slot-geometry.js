/** копит вершины общей сетки: каждый предмет, пятно и птица занимают в ней свой слот со своей матрицей */
export function createSlotGeometry() {
  const merged = {
    pos: [],
    nor: [],
    clr: [],
    bon: [],
    ix: [],
  };
  const indexStart = [0];
  const indexEnd = [0];
  const slotGeometry = {
    merged,
    indexStart,
    indexEnd,
    slotCount: 1,
    appendSlot(geometry) {
      const slot = slotGeometry.slotCount++;
      const positions = geometry.attributes.position.array;
      const normals = geometry.attributes.normal.array;
      const colors = geometry.attributes.color.array;
      const baseVertex = merged.pos.length / 3;
      for (const component of positions) {
        merged.pos.push(component);
      }
      for (const component of normals) {
        merged.nor.push(component);
      }
      for (const component of colors) {
        merged.clr.push(component);
      }
      for (let i = 0; i < positions.length / 3; i++) {
        merged.bon.push(slot, slot, 0);
      }
      indexStart[slot] = merged.ix.length;
      for (const index of geometry.index.array) {
        merged.ix.push(index + baseVertex);
      }
      indexEnd[slot] = merged.ix.length;
      return slot;
    },
  };
  return slotGeometry;
}
