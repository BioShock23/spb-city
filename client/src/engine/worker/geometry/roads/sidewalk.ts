// @ts-nocheck
/** тротуар с торцами и бордюром */
export function addSidewalk({ segment, deck, start, end, i, nodeCount, side, mesh }) {
  const { halfWidth, outerHalf, sideColor } = deck;
  const { segmentStart, segmentEnd, dirX, dirY, vertexAt, addStrip } = segment;
  for (const [node, facing] of [
    [start, -1],
    [end, 1],
  ]) {
    if (
      facing < 0
        ? node.distanceAlong > segmentStart.distanceAlong + 0.05 || i == 0
        : node.distanceAlong < segmentEnd.distanceAlong - 0.05 || i == nodeCount - 2
    ) {
      const endNormal = [dirX * facing, 0, -dirY * facing];
      const cap = [
        [halfWidth, -0.2],
        [outerHalf, -0.2],
        [outerHalf, 0.2],
        [halfWidth, 0.2],
      ].map(([offset, dy]) => vertexAt(node, offset * side, node.z + dy, 2, endNormal, sideColor, offset, dy));
      mesh.quad(...cap);
      mesh.quad(cap[1], cap[0], cap[3], cap[2]);
    }
  }
  if (side > 0) {
    addStrip(start, end, halfWidth, outerHalf, 0.2, 2, [150, 146, 140]);
  } else {
    addStrip(start, end, -outerHalf, -halfWidth, 0.2, 2, [150, 146, 140]);
  }
  const curbNormal = [-start.normalX * side, 0, start.normalY * side];
  const curb = [
    vertexAt(start, halfWidth * side, start.z + 0.05, 2, curbNormal, sideColor, start.distanceAlong, 0),
    vertexAt(end, halfWidth * side, end.z + 0.05, 2, curbNormal, sideColor, end.distanceAlong, 0),
    vertexAt(end, halfWidth * side, end.z + 0.2, 2, curbNormal, sideColor, end.distanceAlong, 0.15),
    vertexAt(start, halfWidth * side, start.z + 0.2, 2, curbNormal, sideColor, start.distanceAlong, 0.15),
  ];
  if (side > 0) {
    mesh.quad(...curb);
  } else {
    mesh.quad(curb[1], curb[0], curb[3], curb[2]);
  }
}
