// @ts-nocheck
/** рисует все группы одного меша из уже подключённого набора буферов */
export function createRangeDrawer(gl, renderStats) {
  const TRIANGLES = gl.TRIANGLES;
  return (mesh, geometry, vertexArray) => {
    const drawRange = geometry.drawRange;
    const start = drawRange.start;
    const end = Math.min(start + drawRange.count, vertexArray.x ? vertexArray.x.count : geometry.attributes.position.count);
    const instances = geometry.isInstancedBufferGeometry ? Math.min(geometry.instanceCount, geometry._maxInstanceCount ?? 1 / 0) : 0;
    const groups = Array.isArray(mesh.material) ? geometry.groups : null;
    for (let groupIndex = 0, groupCount = groups ? groups.length : 1; groupIndex < groupCount; groupIndex++) {
      let from = start;
      let to = end;
      if (groups) {
        from = Math.max(from, groups[groupIndex].start);
        to = Math.min(to, groups[groupIndex].start + groups[groupIndex].count);
      }
      if (!(to <= from)) {
        renderStats.calls++;
        renderStats.triangles += ((to - from) / 3) * (instances || 1);
        if (vertexArray.x) {
          if (instances) {
            gl.drawElementsInstanced(TRIANGLES, to - from, vertexArray.indexType, from * vertexArray.b, instances);
          } else {
            gl.drawElements(TRIANGLES, to - from, vertexArray.indexType, from * vertexArray.b);
          }
        } else if (instances) {
          gl.drawArraysInstanced(TRIANGLES, from, to - from, instances);
        } else {
          gl.drawArrays(TRIANGLES, from, to - from);
        }
      }
    }
  };
}
