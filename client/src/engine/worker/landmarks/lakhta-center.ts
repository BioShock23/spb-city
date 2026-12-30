import { triangulate } from '../geometry/triangulation.ts';
import { clamp01 } from '../../shared/math/scalar.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';

const { hypot: lakhtaHypot, abs: lakhtaAbs, max: lakhtaMax, min: lakhtaMin, ceil: lakhtaCeil } = Math;

const eastPodiumOutline = [
  -7899.4, 5297.8, -7788.4, 5313, -7780.8, 5315.2, -7771, 5319.2, -7764, 5323.6, -7757.2, 5328.8, -7681.2, 5446, -7707.2, 5452.4, -7751,
  5455.6, -7792.8, 5377.8, -7795.8, 5374.6, -7801.2, 5371.8, -7808.4, 5371.4, -7890.6, 5386.8,
];

const westPodiumOutline = [
  -8216.6, 5269.6, -8091.4, 5276.8, -8097.2, 5320.8, -8096.2, 5326.6, -8092.8, 5331.2, -8085.8, 5334.8, -7971.4, 5330.6, -7954.4, 5391.2,
  -8151, 5420.4, -8172.2, 5422.4, -8189.4, 5418.8, -8201.6, 5412.2, -8211.2, 5400.8, -8217.2, 5382.4,
];

const farPodiumOutline = [
  -7579.6, 5265.8, -7605.2, 5340.6, -7607.6, 5349.8, -7609.4, 5360.2, -7609.6, 5366.2, -7608.8, 5376.4, -7606.4, 5384, -7586.4, 5435.6,
  -7568.2, 5477.2, -7625.2, 5456.8, -7629.8, 5435.6, -7640.6, 5378.8, -7642, 5365.2, -7641.6, 5351.8, -7640.4, 5339.4, -7630.2, 5285.2,
];

const lakhtaPodiums = [
  {
    outline: eastPodiumOutline,
    center: [-7775, 5345],
    flare: 9,
    heightAt: (x: number, y: number, distance: number) => 24 + 20 * (distance / 115) ** 1.35,
  },
  {
    outline: westPodiumOutline,
    center: [-8180, 5385],
    flare: 7,
    heightAt: (x: number, y: number, distance: number) => 21 + 25 * clamp01((5395 - y) / 125) ** 1.2 + 13 * clamp01((x + 8170) / 215),
  },
  {
    outline: farPodiumOutline,
    center: [-7612, 5368],
    flare: 0,
    heightAt: (x: number, y: number) => 17 - 11 * clamp01(lakhtaAbs(y - 5368) / 108) ** 1.3,
  },
];

export const lakhtaSiteAreas = [
  {
    outline: [-7935, 5231, -7476, 5233, -7492, 5400, -7566, 5482, -7715, 5482, -7935, 5466],
    layer: 0,
    isHole: 0,
  },
];

/** изогнутые стеклянные корпуса с волнистой кровлей и консолями */
export function addLakhtaPodiums(mesh: MeshBuilder) {
  mesh.at(0, 0, 0);
  const glassColor = [84, 100, 110];
  const whiteColor = [214, 218, 220];
  const roofColor = [168, 174, 178];
  for (const { outline, center, flare, heightAt } of lakhtaPodiums) {
    const points = [];
    let signedArea = 0;
    for (let i = 0; i < outline.length; i += 2) {
      const next = (i + 2) % outline.length;
      signedArea += outline[i] * outline[next + 1] - outline[next] * outline[i + 1];
    }
    for (let i = 0; i < outline.length; i += 2) {
      const next = (i + 2) % outline.length;
      const edgeLength = lakhtaHypot(outline[next] - outline[i], outline[next + 1] - outline[i + 1]);
      const steps = lakhtaCeil(edgeLength / 16);
      for (let k = 0; k < steps; k++) {
        points.push([
          outline[i] + ((outline[next] - outline[i]) * k) / steps,
          outline[i + 1] + ((outline[next + 1] - outline[i + 1]) * k) / steps,
        ]);
      }
    }
    if (signedArea < 0) {
      points.reverse();
    }
    const count = points.length;
    const roofRim = points.map(([px, py]) => {
      const dx = px - center[0];
      const dy = py - center[1];
      const distance = lakhtaHypot(dx, dy) || 1;
      const push = flare * (lakhtaMin(distance, 130) / 115) ** 2.4;
      return [px + (dx / distance) * push, py + (dy / distance) * push, heightAt(px, py, distance)];
    });
    let wallRun = 0;
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count;
      const foot = points[i];
      const nextFoot = points[next];
      const topFoot = roofRim[i];
      const nextTopFoot = roofRim[next];
      const segmentLength = lakhtaHypot(nextFoot[0] - foot[0], nextFoot[1] - foot[1]);
      const normalX = (nextFoot[1] - foot[1]) / segmentLength;
      const normalY = -(nextFoot[0] - foot[0]) / segmentLength;
      const wallVertex = (x: number, y: number, h: number, along: number) => mesh.addVertex(x, h, -y, normalX, 0.04, -normalY, 18, glassColor, along, h, 191);
      mesh.addQuad(
        wallVertex(foot[0], foot[1], 0, wallRun),
        wallVertex(nextFoot[0], nextFoot[1], 0, wallRun + segmentLength),
        wallVertex(nextTopFoot[0], nextTopFoot[1], nextTopFoot[2], wallRun + segmentLength),
        wallVertex(topFoot[0], topFoot[1], topFoot[2], wallRun),
      );
      wallRun += segmentLength;
      mesh.bar(topFoot[0], topFoot[2], -topFoot[1], nextTopFoot[0], nextTopFoot[2], -nextTopFoot[1], 0.55, 15, whiteColor);
      mesh.solids.push([foot[0], foot[1], nextFoot[0], nextFoot[1]]);
    }
    const roofVertices = roofRim.map(([px, py, h]) => mesh.addVertex(px, h, -py, 0, 1, 0, 17, roofColor, px, py));
    const triangles = triangulate(roofRim.flatMap((point) => [point[0], point[1]]));
    for (let i = 0; i < triangles.length; i += 3) {
      mesh.indices.push(roofVertices[triangles[i]], roofVertices[triangles[i + 1]], roofVertices[triangles[i + 2]]);
    }
    if (flare) {
      const canopy = roofRim.map((point, i) => {
        const before = roofRim[(i + count - 1) % count];
        const after = roofRim[(i + 1) % count];
        const span = lakhtaHypot(after[0] - before[0], after[1] - before[1]) || 1;
        return [point[0] - ((after[1] - before[1]) / span) * 8, point[1] + ((after[0] - before[0]) / span) * 8, point[2] + 1.6];
      });
      for (let i = 0; i < count; i++) {
        const next = (i + 1) % count;
        const topPoint = roofRim[i];
        const nextTopPoint = roofRim[next];
        const edge = canopy[i];
        const nextEdge = canopy[next];
        mesh
          .bar(edge[0], edge[2], -edge[1], nextEdge[0], nextEdge[2], -nextEdge[1], 0.4, 15, whiteColor)
          .bar(topPoint[0], topPoint[2] + 1, -topPoint[1], nextEdge[0], nextEdge[2], -nextEdge[1], 0.28, 15, whiteColor)
          .bar(nextTopPoint[0], nextTopPoint[2] + 1, -nextTopPoint[1], edge[0], edge[2], -edge[1], 0.28, 15, whiteColor);
      }
    }
  }
  return mesh;
}
