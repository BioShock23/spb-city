import { BufferAttribute, BufferGeometry } from 'three';
import { vectorLength } from '../../shared/math/vector-length.ts';
import type { DrawProp, PropShape } from '../../shared/geometry/prop-shape.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

/** собирает сетку предмета из брусков, тел вращения и оболочек */
export function buildPropGeometry(describeShape: DrawProp) {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const shape = {
    addVertex(position: number[], normal: number[], color: number[]) {
      positions.push(...position);
      normals.push(...normal);
      colors.push(...color);
      return positions.length / 3 - 1;
    },
    indices,
    box(centerX: number, baseY: number, centerZ: number, width: number, height: number, depth: number, color: number[], topDepthScale = 1, topWidthScale = 1) {
      const halfWidth = width / 2;
      const halfDepth = depth / 2;
      const cornerAt = (cornerX: number, cornerY: number, cornerZ: number) => [
        centerX + cornerX * halfWidth * (cornerY ? topWidthScale : 1),
        baseY + cornerY * height,
        centerZ + cornerZ * halfDepth * (cornerY ? topDepthScale : 1),
      ];
      const faces = [
        [
          [-1, 0, 1],
          [1, 0, 1],
          [1, 1, 1],
          [-1, 1, 1],
          [0, 0, 1],
        ],
        [
          [1, 0, -1],
          [-1, 0, -1],
          [-1, 1, -1],
          [1, 1, -1],
          [0, 0, -1],
        ],
        [
          [1, 0, 1],
          [1, 0, -1],
          [1, 1, -1],
          [1, 1, 1],
          [1, 0, 0],
        ],
        [
          [-1, 0, -1],
          [-1, 0, 1],
          [-1, 1, 1],
          [-1, 1, -1],
          [-1, 0, 0],
        ],
        [
          [-1, 1, 1],
          [1, 1, 1],
          [1, 1, -1],
          [-1, 1, -1],
          [0, 1, 0],
        ],
      ];
      for (const face of faces) {
        const vertices = face.slice(0, 4).map((corner) => shape.addVertex(cornerAt(...(corner as Vec3)), face[4], color));
        indices.push(vertices[0], vertices[1], vertices[2], vertices[0], vertices[2], vertices[3]);
      }
    },
    cylinder(centerX: number, baseY: number, centerZ: number, profile: number[][], color: number[], segmentCount = 8, scaleX = 1, scaleZ = 1) {
      let previousRing: number[] | undefined;
      profile.forEach(([radius, height], profileIndex) => {
        const before = profile[Math.max(0, profileIndex - 1)];
        const after = profile[Math.min(profile.length - 1, profileIndex + 1)];
        const rise = after[1] - before[1];
        const radiusDrop = before[0] - after[0];
        const slopeLength = vectorLength(rise, radiusDrop) || 1;
        const ring = [];
        for (let segment = 0; segment <= segmentCount; segment++) {
          const angle = (segment / segmentCount) * 6.2832;
          const cosAngle = Math.cos(angle);
          const sinAngle = Math.sin(angle);
          ring.push(
            shape.addVertex(
              [centerX + cosAngle * radius * scaleX, baseY + height, centerZ + sinAngle * radius * scaleZ],
              [(cosAngle * rise) / slopeLength, radiusDrop / slopeLength, (sinAngle * rise) / slopeLength],
              color,
            ),
          );
        }
        if (previousRing) {
          for (let segment = 0; segment < segmentCount; segment++) {
            indices.push(
              previousRing[segment],
              previousRing[segment + 1],
              ring[segment + 1],
              previousRing[segment],
              ring[segment + 1],
              ring[segment],
            );
          }
        }
        previousRing = ring;
      });
    },
  } as PropShape;
  shape.loft = (rings, color, withCaps) => {
    const firstVertex = positions.length / 3;
    const ringSize = rings[0].length;
    let orientation = 0;
    for (const ring of rings) {
      for (let pointIndex = 0; pointIndex < ringSize; pointIndex++) {
        shape.addVertex(ring[pointIndex], [0, 0, 0], color);
      }
    }
    const triangles: number[] = [];
    const addTriangle = (cornerA: number, cornerB: number, cornerC: number) => triangles.push(firstVertex + cornerA, firstVertex + cornerB, firstVertex + cornerC);
    for (let ringIndex = 0; ringIndex < rings.length - 1; ringIndex++) {
      for (let pointIndex = 0; pointIndex < ringSize; pointIndex++) {
        const nextPoint = (pointIndex + 1) % ringSize;
        addTriangle(ringIndex * ringSize + pointIndex, ringIndex * ringSize + nextPoint, (ringIndex + 1) * ringSize + nextPoint);
        addTriangle(ringIndex * ringSize + pointIndex, (ringIndex + 1) * ringSize + nextPoint, (ringIndex + 1) * ringSize + pointIndex);
      }
    }
    let centerX = 0;
    let centerY = 0;
    let centerZ = 0;
    for (const ring of rings) {
      for (const point of ring) {
        centerX += point[0];
        centerY += point[1];
        centerZ += point[2];
      }
    }
    const vertexCount = rings.length * ringSize;
    centerX /= vertexCount;
    centerY /= vertexCount;
    centerZ /= vertexCount;
    const normalSums = new Float64Array(vertexCount * 3);
    for (let i = 0; i < triangles.length; i += 3) {
      const [offsetA, offsetB, offsetC] = [triangles[i] * 3, triangles[i + 1] * 3, triangles[i + 2] * 3];
      const edge1X = positions[offsetB] - positions[offsetA];
      const edge1Y = positions[offsetB + 1] - positions[offsetA + 1];
      const edge1Z = positions[offsetB + 2] - positions[offsetA + 2];
      const edge2X = positions[offsetC] - positions[offsetA];
      const edge2Y = positions[offsetC + 1] - positions[offsetA + 1];
      const edge2Z = positions[offsetC + 2] - positions[offsetA + 2];
      const normalX = edge1Y * edge2Z - edge1Z * edge2Y;
      const normalY = edge1Z * edge2X - edge1X * edge2Z;
      const normalZ = edge1X * edge2Y - edge1Y * edge2X;
      orientation +=
        normalX * (positions[offsetA] - centerX) +
        normalY * (positions[offsetA + 1] - centerY) +
        normalZ * (positions[offsetA + 2] - centerZ);
      for (const offset of [offsetA, offsetB, offsetC]) {
        normalSums[offset - firstVertex * 3] += normalX;
        normalSums[offset + 1 - firstVertex * 3] += normalY;
        normalSums[offset + 2 - firstVertex * 3] += normalZ;
      }
    }
    orientation = Math.sign(orientation) || 1;
    for (let vertexIndex = 0; vertexIndex < vertexCount; vertexIndex++) {
      const normalLength = vectorLength(normalSums[vertexIndex * 3], normalSums[vertexIndex * 3 + 1], normalSums[vertexIndex * 3 + 2]) || 1;
      for (let axis = 0; axis < 3; axis++) {
        normals[(firstVertex + vertexIndex) * 3 + axis] = (normalSums[vertexIndex * 3 + axis] / normalLength) * orientation;
      }
    }
    indices.push(...triangles);
    if (withCaps) {
      for (const [ringIndex, capNormalZ] of [
        [0, -1],
        [rings.length - 1, 1],
      ]) {
        const capVertices = rings[ringIndex].map((point) => shape.addVertex(point, [0, 0, capNormalZ], color));
        for (let i = 1; i < ringSize - 1; i++) {
          indices.push(capVertices[0], capVertices[i], capVertices[i + 1]);
        }
      }
    }
  };
  describeShape(shape);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 4));
  geometry.setIndex(indices);
  return geometry;
}
