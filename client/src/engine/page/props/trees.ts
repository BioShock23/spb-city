import { BufferAttribute, BufferGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, Vector3 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.ts';

export const makePixelTexture = (pixels: Uint8Array<ArrayBuffer>) => {
  const side = Math.sqrt(pixels.length / 4);
  const texture = new DataTexture(pixels, side, side);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  texture.onUpdate = () => {
    texture.image.data = null as unknown as Uint8Array;
  };
  return texture;
};

/** параметры четырёх пород лиственных деревьев */
const broadleafSpecies = [
  {
    height: 9.1,
    lowestBranchHeight: 2.3,
    branchCount: 13,
    len: 3.5,
    lowestBranchElevation: 0.25,
    topBranchElevation: 1.15,
    twigCount: 5,
    leafCardSize: 1.9,
    r: 0.17,
    lengthProfile: (t: number) => Math.sin(3.14 * (t * 0.78 + 0.17)) ** 0.7,
    droop: 0.1,
    crownShape: [6.1, 3.7, 4.1],
  },
  {
    height: 8.6,
    lowestBranchHeight: 2.6,
    branchCount: 11,
    len: 4.2,
    lowestBranchElevation: 0.35,
    topBranchElevation: 1.2,
    twigCount: 6,
    leafCardSize: 2,
    r: 0.18,
    lengthProfile: (t2: number) => Math.sin(3.14 * (t2 * 0.7 + 0.22)) ** 0.6,
    droop: -0.05,
    crownShape: [6.2, 4.3, 3.9],
  },
  {
    height: 9.7,
    lowestBranchHeight: 2.2,
    branchCount: 15,
    len: 2.7,
    lowestBranchElevation: 0.6,
    topBranchElevation: 1.25,
    twigCount: 4,
    leafCardSize: 1.8,
    r: 0.12,
    lengthProfile: (t3: number) => Math.sin(3.14 * (t3 * 0.72 + 0.2)),
    droop: 0.75,
    crownShape: [6, 2.9, 4.4],
  },
  {
    height: 9.8,
    lowestBranchHeight: 1.1,
    branchCount: 19,
    len: 2.3,
    lowestBranchElevation: 1.15,
    topBranchElevation: 1.35,
    twigCount: 3,
    leafCardSize: 1.55,
    r: 0.16,
    lengthProfile: (t4: number) => Math.sin(3.14 * (t4 * 0.75 + 0.2)) ** 0.5,
    droop: -0.2,
    crownShape: [5.5, 1.9, 4.8],
  },
];

/** строит ствол, ветви и крону дерева по породе */
export function buildTreeGeometry(species: number) {
  let seed = 11 + species * 97;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const cardOffsets: number[] = [];
  const indices: number[] = [];
  const liteIndices: number[] = [];
  const addVertex = (position: Vector3, normal: Vector3, color: number[], offset: number[]) => {
    positions.push(position.x, position.y, position.z);
    normals.push(normal.x, normal.y, normal.z);
    colors.push(...color);
    cardOffsets.push(...offset);
    return positions.length / 3 - 1;
  };
  const randomVector = () => new Vector3(random() - 0.5, random() - 0.5, random() - 0.5);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const addTube = (points: Vector3[], radii: number[], sides: number, swayAmount: number, isInLite: number) => {
    let previousRing: number[] | undefined;
    let runLength = 0;
    points.forEach((point, pointIndex) => {
      const tangent = (points[pointIndex + 1] || point)
        .clone()
        .sub(points[pointIndex - 1] || point)
        .normalize();
      const side = new Vector3(tangent.y, -tangent.x, 0.3).normalize();
      const binormal = tangent.clone().cross(side).normalize();
      side.crossVectors(binormal, tangent);
      if (pointIndex) {
        runLength += point.distanceTo(points[pointIndex - 1]);
      }
      const ring: number[] = [];
      for (let corner = 0; corner <= sides; corner++) {
        const angle = (corner / sides) * 6.2832;
        const outward = side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(binormal, Math.sin(angle));
        ring.push(
          addVertex(
            point
              .clone()
              .addScaledVector(
                outward,
                radii[pointIndex] * (sides == 11 && pointIndex < 2 ? 1 + (pointIndex ? 0.1 : 0.3) * Math.cos(angle * 4 + species) : 1),
              ),
            outward,
            [(corner / sides) * Math.max(1, Math.round(radii[pointIndex] * 12)), runLength, isInLite == 1 && swayAmount < 0.3 ? 1 : 0.5, 0],
            [0, 0, 0, swayAmount * (pointIndex / (points.length - 1))],
          ),
        );
      }
      if (previousRing) {
        for (let segment = 0; segment < sides; segment++) {
          const face = [
            previousRing[segment],
            previousRing[segment + 1],
            ring[segment + 1],
            previousRing[segment],
            ring[segment + 1],
            ring[segment],
          ];
          indices.push(...face);
          if (isInLite) {
            liteIndices.push(...face);
          }
        }
      }
      previousRing = ring;
    });
  };
  const branches: { points: Vector3[]; r: number }[] = [];
  const spec = broadleafSpecies[species];
  const [crownY, crownRadius, crownHalfHeight] = spec ? spec.crownShape : species == 4 ? [4, 2.6, 6] : [4.5, 5, 5.5];
  let cardCounter = 0;
  const addLeafCard = (base: Vector3, direction: Vector3, width: number, cardLength: number, facing: Vector3, fixedSeed?: number) => {
    direction = direction.clone().normalize();
    const sideAxis = direction.clone().cross(facing.clone().normalize().addScaledVector(randomVector(), 2.6)).normalize();
    const center = base.clone().addScaledVector(direction, cardLength * 0.45);
    const inCrown = new Vector3(center.x / crownRadius, (center.y - crownY) / crownHalfHeight, center.z / crownRadius);
    const crownDepth = inCrown.length();
    const leafNormal = inCrown.clone().normalize().addScaledVector(randomVector(), 0.35);
    if (species == 4) {
      leafNormal.set(center.x, 1.4, center.z).normalize();
    }
    leafNormal.normalize();
    const exposure = Math.min(1, Math.max(0.12, (crownDepth - 0.25) * 1.15 + inCrown.y * 0.18));
    const leafSeed = fixedSeed ?? 0.06 + 0.94 * ((cardCounter++ * 0.618) % 1);
    const corners: number[] = [];
    for (const [sideU, sideV] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      corners.push(
        addVertex(
          center,
          leafNormal,
          [sideU * 0.5 + 0.5, sideV * 0.5 + 0.5, exposure, leafSeed],
          [
            (sideAxis.x * sideU * width) / 2 + (direction.x * sideV * cardLength) / 2,
            (sideAxis.y * sideU * width) / 2 + (direction.y * sideV * cardLength) / 2,
            (sideAxis.z * sideU * width) / 2 + (direction.z * sideV * cardLength) / 2,
            1,
          ],
        ),
      );
    }
    const faces = [corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]];
    indices.push(...faces);
    if (leafSeed <= 0.38) {
      liteIndices.push(...faces);
    }
  };
  if (spec) {
    const trunk: Vector3[] = [];
    for (let level = 0; level <= 7; level++) {
      const share = level / 7;
      trunk.push(new Vector3((random() - 0.5) * 0.35 * share, spec.height * share, (random() - 0.5) * 0.35 * share));
    }
    const trunkPointAt = (atHeight: number) => {
      const trunkStep = Math.min(6.999, (atHeight / spec.height) * 7);
      const trunkIndex = trunkStep | 0;
      return trunk[trunkIndex].clone().lerp(trunk[trunkIndex + 1], trunkStep - trunkIndex);
    };
    branches.push({
      points: trunk,
      r: spec.r,
    });
    {
      const trunkPoints = [trunk[0], trunkPointAt(0.3), trunkPointAt(0.8), ...trunk.slice(1)];
      addTube(
        trunkPoints,
        trunkPoints.map((trunkPoint, trunkPointIndex) =>
          trunkPointIndex
            ? spec.r * (1.06 - (trunkPoint.y / spec.height) ** 1.2 * 0.94) + (trunkPointIndex == 1 ? spec.r * 0.16 : 0)
            : spec.r * 1.55,
        ),
        11,
        0.25,
        1,
      );
    }
    for (let branch = 0; branch < spec.branchCount; branch++) {
      const branchShare = (branch + 0.4) / spec.branchCount;
      const azimuth = branch * 2.4 + random() * 0.7;
      const branchLength = spec.len * spec.lengthProfile(branchShare) * (0.8 + random() * 0.4);
      const elevation = mix(spec.lowestBranchElevation, spec.topBranchElevation, branchShare) + (random() - 0.5) * 0.25;
      const branchBase = trunkPointAt(mix(spec.lowestBranchHeight, spec.height * 0.97, branchShare ** 0.92));
      const branchDirection = new Vector3(
        Math.cos(azimuth) * Math.cos(elevation),
        Math.sin(elevation),
        Math.sin(azimuth) * Math.cos(elevation),
      );
      const branchPoints: Vector3[] = [];
      for (let branchStep = 0; branchStep <= 3; branchStep++) {
        const stepShare = branchStep / 3;
        branchPoints.push(
          branchBase
            .clone()
            .addScaledVector(branchDirection, branchLength * stepShare)
            .add(
              new Vector3(
                (random() - 0.5) * 0.25 * stepShare,
                (species < 2 ? 0.16 : 0.05) * branchLength * stepShare * stepShare -
                  spec.droop * 0.35 * stepShare * stepShare * stepShare * branchLength,
                (random() - 0.5) * 0.25 * stepShare,
              ),
            ),
        );
      }
      const branchRadius = spec.r * (0.44 - 0.24 * branchShare);
      addTube(branchPoints, [branchRadius, branchRadius * 0.7, branchRadius * 0.45, branchRadius * 0.18], 5, 0.5, 1);
      branches.push({
        points: branchPoints,
        r: branchRadius,
      });
      const branchPointAt = (along: number) => {
        const branchStepAt = Math.min(2.999, along * 3);
        const branchIndex = branchStepAt | 0;
        return branchPoints[branchIndex].clone().lerp(branchPoints[branchIndex + 1], branchStepAt - branchIndex);
      };
      const crownFacing = (at: Vector3) => new Vector3(at.x, (at.y - crownY) * 0.7, at.z);
      const addLeafCluster = (clusterPosition: Vector3, clusterDirection: Vector3, clusterScale: number) => {
        const hanging = clusterDirection.clone().addScaledVector(randomVector(), 0.9);
        hanging.y += species == 2 ? -spec.droop * (0.7 + random()) : 0.15;
        addLeafCard(
          clusterPosition,
          hanging,
          spec.leafCardSize * clusterScale * (species == 3 ? 0.8 : 1),
          spec.leafCardSize * clusterScale,
          crownFacing(clusterPosition),
        );
      };
      for (let twig = 0; twig < spec.twigCount; twig++) {
        const twigShare = 0.28 + (0.68 * (twig + random() * 0.6)) / spec.twigCount;
        const twigBase = branchPointAt(twigShare);
        const twigSide = twig % 2 ? 1 : -1;
        const twigTurn = twigSide * (0.6 + random() * 0.5);
        const twigDirection = new Vector3(
          branchDirection.x * Math.cos(twigTurn) - branchDirection.z * Math.sin(twigTurn),
          branchDirection.y + (random() - 0.35) * 0.6,
          branchDirection.x * Math.sin(twigTurn) + branchDirection.z * Math.cos(twigTurn),
        ).normalize();
        const twigLength = branchLength * (0.3 + 0.22 * random()) * (1.15 - twigShare * 0.5) + 0.35;
        const twigMiddle = twigBase.clone().addScaledVector(twigDirection, twigLength * 0.55);
        const twigTip = twigBase.clone().addScaledVector(twigDirection, twigLength);
        twigTip.y -= spec.droop * 0.25 * twigLength;
        addTube([twigBase, twigMiddle, twigTip], [branchRadius * 0.34, branchRadius * 0.22, branchRadius * 0.1], 3, 0.8, 0);
        addLeafCluster(twigTip, twigDirection, 1);
        addLeafCluster(twigMiddle, twigDirection, 0.95);
        addLeafCluster(twigMiddle.lerp(twigBase, 0.5), twigDirection, 0.85);
      }
      addLeafCluster(branchPoints[3], branchDirection, 1.05);
      addLeafCluster(branchPointAt(0.8), branchDirection, 1);
    }
    for (let topCard = 0; topCard < 5; topCard++) {
      addLeafCard(
        trunkPointAt(spec.height * (0.86 + topCard * 0.03)),
        new Vector3((random() - 0.5) * 1.4, 1, (random() - 0.5) * 1.4),
        spec.leafCardSize,
        spec.leafCardSize,
        new Vector3(random() - 0.5, 0.5, random() - 0.5),
      );
    }
  } else if (species == 4) {
    addTube(
      [new Vector3(0, 0, 0), new Vector3(0, 3, 0), new Vector3(0.05, 7, 0), new Vector3(0, 9.9, 0)],
      [0.24, 0.17, 0.08, 0.02],
      6,
      0.2,
      1,
    );
    const whorlCount = 17;
    for (let whorl = 0; whorl < whorlCount; whorl++) {
      const whorlHeight = 1.1 + 8.6 * (whorl / whorlCount) ** 0.95;
      const boughCount = whorl < 11 ? 7 : 5;
      const boughReach = 3 * (1 - whorlHeight / 10.4) ** 0.85 + 0.25;
      for (let bough = 0; bough < boughCount; bough++) {
        const boughAzimuth = ((bough + random() * 0.6) / boughCount) * 6.283 + whorl * 1.1;
        const boughSlope = -0.42 + 0.5 * (whorl / whorlCount) + (random() - 0.5) * 0.14;
        const boughDirection = new Vector3(Math.cos(boughAzimuth), boughSlope, Math.sin(boughAzimuth));
        const boughBase = new Vector3(0, whorlHeight + (random() - 0.5) * 0.3, 0);
        const boughLength = boughReach * (0.85 + random() * 0.3);
        addLeafCard(
          boughBase,
          boughDirection,
          boughLength * 0.95,
          boughLength * 1.12,
          new Vector3(0, 1, 0).addScaledVector(randomVector(), 0.2),
          whorl < 11 && bough > 4 ? 0.5 + random() * 0.4 : 0.08 + random() * 0.28,
        );
      }
    }
    addLeafCard(new Vector3(0, 8.9, 0), new Vector3(0, 1, 0), 0.7, 1.3, new Vector3(1, 0, 0), 0.1);
    addLeafCard(new Vector3(0, 8.9, 0), new Vector3(0, 1, 0), 0.7, 1.3, new Vector3(0, 0, 1), 0.1);
  } else {
    for (let stem = 0; stem < 7; stem++) {
      const stemAzimuth = stem * 0.9 + random() * 0.4;
      const stemLean = 0.6 + random() * 0.5;
      const stemDirection = new Vector3(Math.cos(stemAzimuth) * stemLean * 0.75, 1, Math.sin(stemAzimuth) * stemLean * 0.75).normalize();
      const stemPoints = [0, 0.4, 1].map((stemShare) =>
        new Vector3(Math.cos(stemAzimuth) * 0.35, 0, Math.sin(stemAzimuth) * 0.35).addScaledVector(stemDirection, stemShare * 6.4),
      );
      addTube(stemPoints, [0.2, 0.14, 0.05], 4, 0.6, 1);
      for (let stemLeaf = 0; stemLeaf < 11; stemLeaf++) {
        const leafBase = stemPoints[0].clone().lerp(stemPoints[2], 0.18 + (0.82 * stemLeaf) / 10);
        const leafDirection = stemDirection.clone().addScaledVector(randomVector(), 2.2);
        leafDirection.y = Math.abs(leafDirection.y) * 0.7;
        addLeafCard(
          leafBase,
          leafDirection,
          4,
          4,
          new Vector3(leafBase.x + randomVector().x * 3, (leafBase.y - crownY) * 0.5, leafBase.z + randomVector().z * 3),
        );
      }
    }
  }
  if (species != 4) {
    for (let speck = 0; speck < (species == 5 ? 2 : 16); speck++) {
      const speckAngle = random() * 6.28;
      const speckRadius = Math.sqrt(random()) * crownRadius * 0.95;
      const speckPosition = new Vector3(
        Math.cos(speckAngle) * speckRadius,
        crownY + (random() - 0.5) * crownHalfHeight,
        Math.sin(speckAngle) * speckRadius,
      );
      const speckSize = 0.055 + random() * 0.03;
      const speckCode = 2 + random() * 0.3;
      const speckCorners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([speckU, speckV]) =>
        addVertex(
          speckPosition,
          new Vector3(0, 1, 0),
          [speckU * 0.5 + 0.5, speckV * 0.5 + 0.5, 1, speckCode],
          [speckU * speckSize, speckV * speckSize * 1.2, 0, 0],
        ),
      );
      const speckFaces = [speckCorners[0], speckCorners[1], speckCorners[2], speckCorners[0], speckCorners[2], speckCorners[3]];
      indices.push(...speckFaces);
    }
  }
  if (species < 4) {
    for (let litter = 0; litter < 17; litter++) {
      const litterAngle = litter * 2.4 + random();
      const litterDistance = crownRadius * (0.12 + 1.05 * Math.sqrt(litter / 17));
      const litterPosition = new Vector3(Math.cos(litterAngle) * litterDistance, 0, Math.sin(litterAngle) * litterDistance);
      const litterTurn = random() * 6.28;
      const litterSize = 0.85 + random() * 0.4;
      const litterCos = Math.cos(litterTurn) * litterSize;
      const litterSin = Math.sin(litterTurn) * litterSize;
      const litterCorners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([litterU, litterV]) =>
        addVertex(
          litterPosition,
          new Vector3(0, 1, 0),
          [litterU * 0.5 + 0.5, litterV * 0.5 + 0.5, 1, 2.6],
          [litterU * litterCos - litterV * litterSin, 0, litterU * litterSin + litterV * litterCos, 0],
        ),
      );
      const litterFaces = [litterCorners[0], litterCorners[1], litterCorners[2], litterCorners[0], litterCorners[2], litterCorners[3]];
      indices.push(...litterFaces);
      liteIndices.push(...litterFaces);
    }
  }
  let minY = 1000000000;
  let maxY = -1000000000;
  let maxRadius = 0;
  for (let i = 0; i < positions.length; i += 3) {
    if (colors[(i / 3) * 4 + 3] > 1.5) {
      continue;
    }
    const farX = positions[i] + cardOffsets[(i / 3) * 4];
    const farY = positions[i + 1] + cardOffsets[(i / 3) * 4 + 1];
    const farZ = positions[i + 2] + cardOffsets[(i / 3) * 4 + 2];
    minY = Math.min(minY, farY);
    maxY = Math.max(maxY, farY);
    maxRadius = Math.max(maxRadius, vectorLength(farX, farZ));
  }
  const makeGeometry = (indexList: number[]) => {
    const geometry = new BufferGeometry();
    for (const [attributeName, numbers, itemSize] of [
      ['position', positions, 3],
      ['normal', normals, 3],
      ['color', colors, 4],
      ['aX', cardOffsets, 4],
    ] as [string, number[], number][]) {
      geometry.setAttribute(attributeName, new BufferAttribute(new Float32Array(numbers), itemSize));
    }
    geometry.setIndex(indexList);
    return geometry;
  };
  const fullGeometry = makeGeometry(indices);
  const liteGeometry = new BufferGeometry();
  for (const attributeKey in fullGeometry.attributes) {
    liteGeometry.setAttribute(attributeKey, fullGeometry.attributes[attributeKey]);
  }
  liteGeometry.setIndex(liteIndices);
  return {
    g: [fullGeometry, liteGeometry],
    boundingSphere: [(minY + maxY) / 2, Math.max((maxY - minY) / 2, maxRadius) * 1.03],
    triangleCounts: [indices.length / 3, liteIndices.length / 3],
    branches,
  };
}

export function pickTreeSpecies(greenType: number, seed: number, x: number, y: number) {
  if (greenType < 3) {
    return 5;
  }
  if ((seed * 13.7) % 1 >= 0.8) {
    return 2;
  }
  const isCentral = x * x + y * y < 17600000;
  const roll = (seed * 91.7) % 1;
  return isCentral ? (roll < 0.62 ? 0 : roll < 0.9 ? 1 : roll < 0.96 ? 3 : 4) : roll < 0.36 ? 0 : roll < 0.6 ? 1 : roll < 0.88 ? 3 : 4;
}
