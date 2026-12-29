// @ts-nocheck
import { BufferAttribute, BufferGeometry, DoubleSide } from 'three';
import { fallingLeafFragment, fallingLeafVertex } from '../trees.ts';

/** листопад вокруг игрока */
export const createFallingLeaves = ({ addToScene, setBoundingSphere, makeInstanced }) => {
  const leafSeeds = new Float32Array(440);
  let randomState = 77;
  for (let leafIndex = 0; leafIndex < 440; leafIndex++) {
    leafSeeds[leafIndex] = (randomState = (randomState * 16807) % 2147483647) / 2147483647;
  }
  const leafGeometry = new BufferGeometry();
  leafGeometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3));
  leafGeometry.setIndex([0, 2, 1, 0, 3, 2]);
  const leafMesh = addToScene(
    setBoundingSphere(makeInstanced(leafGeometry, leafSeeds, new Float32Array(440), 110), 0, 0, 0, 1000000),
    fallingLeafVertex,
    fallingLeafFragment,
    {},
    '',
    {
      side: DoubleSide,
      noShadow: true,
      refl: false,
    },
  );
  leafMesh.userData.on = false;
  return leafMesh;
};
