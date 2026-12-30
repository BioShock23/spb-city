import { TAU } from './garland-builder.ts';
import type { Vector3 } from 'three';

const FIR_SPECIES = 4;

const fraction = (value: number) => value - Math.floor(value);

/** лампочки по спирали вокруг кроны ели */
type AddTreeBulb = (x: number, y: number, z: number, phase: number) => void;

/** Дерево с ветками: по ним развешивают лампочки. У ели веток нет. */
export interface BranchedTree {
  branches: { points: Vector3[]; r: number }[];
}

const addFirSpiral = (addTreeBulb: AddTreeBulb) => {
  for (let i = 0; i < 210; i++) {
    const t = i / 210;
    const y = 1 + 8.4 * t;
    const angle = t * TAU * 8.5;
    const radius = (3 * (1 - y / 10.4) ** 0.85 + 0.25) * 0.93;
    addTreeBulb(Math.cos(angle) * radius, y - radius * 0.34, Math.sin(angle) * radius, t * 5);
  }
};

/** лампочки вдоль ствола и веток лиственного дерева */
const addBranchBulbs = (addTreeBulb: AddTreeBulb, branches: BranchedTree['branches']) => {
  branches.forEach(({ points: branchPoints, r: branchRadius }, branchIndex: number) => {
    let bulbIndex = 0;
    let branchLength = 0;
    for (let i = 1; i < branchPoints.length; i++) {
      branchLength += branchPoints[i].distanceTo(branchPoints[i - 1]);
    }
    const spacing = branchIndex ? 0.27 : 0.13;
    const end = branchIndex ? branchLength * 0.97 : Math.min(branchLength * 0.42, 3.6);
    for (let distance = branchIndex ? 0.25 : 0.45; distance < end; distance += spacing) {
      let rest = distance;
      let segment = 1;
      for (; segment < branchPoints.length - 1 && rest > branchPoints[segment].distanceTo(branchPoints[segment - 1]);) {
        rest -= branchPoints[segment].distanceTo(branchPoints[segment - 1]);
        segment++;
      }
      const point = branchPoints[segment - 1]
        .clone()
        .lerp(branchPoints[segment], Math.min(1, rest / branchPoints[segment].distanceTo(branchPoints[segment - 1])));
      const angle = branchIndex ? bulbIndex * 2.4 : bulbIndex * 0.62;
      const radius = branchIndex ? branchRadius * (1 - (0.8 * distance) / branchLength) + 0.025 : branchRadius * 1.12 + 0.03;
      addTreeBulb(
        point.x + Math.cos(angle) * radius,
        point.y + (branchIndex ? Math.sin(angle) * radius : 0),
        point.z + Math.sin(angle) * radius * (branchIndex ? 0.5 : 1),
        branchIndex * 0.37 + distance * 0.12,
      );
      bulbIndex++;
    }
  });
};

/** места лампочек на модели дерева одного вида */
export function placeTreeBulbs(species: number, treeModel: BranchedTree) {
  const positions: number[] = [];
  const attributes: number[] = [];
  const addTreeBulb = (x: number, y: number, z: number, phase: number) => {
    positions.push(x, y, z);
    attributes.push(0, fraction(phase) * 255, (attributes.length / 4) % 6 == 5 ? 2 : 0, 60);
  };
  if (species == FIR_SPECIES) {
    addFirSpiral(addTreeBulb);
  } else {
    addBranchBulbs(addTreeBulb, treeModel.branches);
  }
  return { positions, attributes };
}
