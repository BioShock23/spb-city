// @ts-nocheck
import { BufferAttribute, BufferGeometry, Points, Vector3 } from 'three';
import { additiveBlend } from './light-mesh.ts';
import { lightDotFragment, towerLightVertex } from './shaders.ts';

const createLightList = () => {
  const positions = [];
  const attributes = [];
  return {
    positions,
    attributes,
    b: (x, y: number, height, kind, phase = 0.5, size = 0.4) => {
      positions.push(x, height, -y);
      attributes.push(kind, phase * 255, (size * 255) / 2, 0);
    },
  };
};

/** огни Лахта-центра: светящиеся рёбра и красные заградительные */
const addLakhtaLights = (addLight, [towerX, towerY, towerAngle]) => {
  const cos = Math.cos((towerAngle * Math.PI) / 180);
  const sin = Math.sin((towerAngle * Math.PI) / 180);
  const towerRadius = (height: number) => {
    const t = height / 462;
    return Math.max(0.25, 31 * (1 - Math.pow(t, 1.75)) * (1 + 0.1 * Math.sin(Math.min(1, t * 2) * Math.PI))) * 1.03 + 0.5;
  };
  for (let rib = 0; rib < 5; rib++) {
    for (let height = 4; height < 452; height += 5) {
      const angle = (rib / 5) * Math.PI * 2 + (height * Math.PI) / 2 / 462;
      const dx = towerRadius(height) * Math.cos(angle);
      const dy = towerRadius(height) * Math.sin(angle);
      addLight(towerX + dx * cos + dy * sin, towerY + dx * sin - dy * cos, height, 5, rib / 5, 0.7);
    }
  }
  for (const height of [120, 240, 350]) {
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + (height * Math.PI) / 2 / 462;
      const dx = (towerRadius(height) + 0.6) * Math.cos(angle);
      const dy = (towerRadius(height) + 0.6) * Math.sin(angle);
      addLight(towerX + dx * cos + dy * sin, towerY + dx * sin - dy * cos, height, 3, 0.2, 0.9);
    }
  }
  addLight(towerX, towerY, 463.5, 3, 0.2, 1.2);
};

/** огни телебашни */
const addTvTowerLights = (addLight) => {
  for (const height of [62, 121, 180, 238, 275, 310]) {
    for (let i = 0; i < 6; i++) {
      const radius = height < 180 ? 30 * Math.pow(1 - height / 205, 1.25) + 2.8 : height < 240 ? 3.6 : 0.7;
      addLight(286.8 + Math.cos((i * Math.PI) / 3) * radius, 4177.3 + Math.sin((i * Math.PI) / 3) * radius, height, 3, 0.6, 0.9);
      if (height > 270) {
        break;
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    for (let height = 6; height < 196; height += 7) {
      const radius = (height < 180 ? 30 * Math.pow(1 - height / 205, 1.25) + 2.4 : 3.4) + 0.45;
      addLight(
        286.8 + Math.cos((i * Math.PI) / 3) * radius,
        4177.3 + Math.sin((i * Math.PI) / 3) * radius,
        height,
        height < 120 ? 0 : 1,
        0.4,
        0.5,
      );
    }
  }
};

/** огни по краям разводных крыльев мостов: вместе с матрицей крыла, чтобы двигаться за ним */
const addBridgeLeafLights = (addLight, leaves) => {
  const leafLights = [];
  leaves.forEach(([leafMatrix, base, alongAxis, acrossAxis, unused]) => {
    for (let t = 0; t <= 1; t += 1 / 16) {
      for (const side of [1, -1]) {
        leafLights.push([
          leafMatrix,
          base[0] + alongAxis[0] * t + acrossAxis[0] * side,
          base[1] + 0.35,
          base[2] + alongAxis[2] * t + acrossAxis[2] * side,
        ]);
        addLight(0, 0, 0, 4, 0.5, 0.5);
      }
    }
    for (let side = -1; side <= 1.01; side += 0.25) {
      leafLights.push([
        leafMatrix,
        base[0] + alongAxis[0] + acrossAxis[0] * side,
        base[1] + 0.35,
        base[2] + alongAxis[2] + acrossAxis[2] * side,
      ]);
      addLight(0, 0, 0, 3, 0.1, 0.5);
    }
  });
  return leafLights;
};

/** огни башен, шпилей и мостов; возвращает функцию, которая двигает огни за крыльями */
export function createTowerLights(landmarks, { createShader, addLightMesh }) {
  const { positions, attributes, b: addLight } = createLightList();
  addLakhtaLights(addLight, landmarks.tower);
  addTvTowerLights(addLight);
  landmarks.tips.forEach(([x, y, height], i: number) => addLight(x, y, height, 3, (i * 0.37) % 1, 0.8));
  const firstLeafLight = positions.length / 3;
  const leafLights = addBridgeLeafLights(addLight, landmarks.leaf);
  const towerGeometry = new BufferGeometry()
    .setAttribute('aP', new BufferAttribute(new Float32Array(positions), 3))
    .setAttribute('aL', new BufferAttribute(new Uint8Array(attributes), 4, true));
  towerGeometry.setDrawRange(0, positions.length / 3);
  addLightMesh(new Points(towerGeometry, createShader(towerLightVertex, lightDotFragment, {}, additiveBlend)));
  const point = new Vector3();
  const towerPositions = towerGeometry.attributes.aP;
  return () => {
    leafLights.forEach(([matrix, x, y, z], i) => {
      point.set(x, y, z).applyMatrix4(matrix);
      towerPositions.setXYZ(firstLeafLight + i, point.x, point.y, point.z);
    });
    towerPositions.needsUpdate = true;
  };
}
