import type { buildPropGeometry } from '../../props/prop-geometries.ts';
import type { addDynamicInstances } from '../../boot/startup/instanced-meshes.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { waveHeight } from '../waves.ts';
import type { BufferAttribute } from 'three';
import type { Player } from '../../player/placement.ts';

const darkWood = [0.3, 0.2, 0.11, 0];
const lightWood = [0.46, 0.34, 0.2, 0];
const darkMetal = [0.1, 0.11, 0.12, 0];
const benchGreen = [0.16, 0.26, 0.2, 0];
const caseRed = [0.42, 0.08, 0.06, 0];

/** ящик, бочка, поддон, скамейка и чемодан */
type PrepareProto = typeof buildPropGeometry;

interface DebrisPiece {
  kind: number;
  a: number;
  w: number;
  x: number;
  y: number;
  /** 1: плавает */
  ok?: number;
  hasSpawned?: number;
  velocityX?: number;
  velocityY?: number;
}

interface DebrisParts {
  prepareProto: PrepareProto;
  addInstanced: typeof addDynamicInstances;
  player: Player;
  isFloatable: (x: number, y: number) => boolean;
}

const buildDebrisProtos = (prepareProto: PrepareProto) => [
  prepareProto((builder) => {
    builder.box(0, -0.35, 0, 0.9, 0.7, 0.9, lightWood);
    for (const side of [-0.38, 0.38]) {
      builder.box(side, -0.37, 0, 0.1, 0.74, 0.96, darkWood);
      builder.box(0, -0.37, side, 0.96, 0.74, 0.1, darkWood);
    }
    builder.box(0, 0.36, 0, 0.96, 0.05, 0.96, darkWood);
  }),
  prepareProto((builder) => {
    builder.cylinder(
      0,
      -0.35,
      0,
      [
        [0.24, 0],
        [0.31, 0.3],
        [0.31, 0.55],
        [0.24, 0.85],
        [0.01, 0.86],
      ],
      darkWood,
      10,
    );
    for (const hoop of [0.05, 0.3, 0.55]) {
      builder.cylinder(
        0,
        hoop - 0.3,
        0,
        [
          [0.315, 0],
          [0.315, 0.07],
        ],
        darkMetal,
        10,
      );
    }
  }),
  prepareProto((builder) => {
    for (let i = 0; i < 4; i++) {
      builder.box((i - 1.5) * 0.24, -0.02, (i % 2) * 0.2, 0.2, 0.06, 2.6, lightWood);
    }
    for (const z of [-0.9, 0.9]) {
      builder.box(0, 0.04, z, 1, 0.06, 0.14, darkWood);
    }
  }),
  prepareProto((builder) => {
    builder.box(0, 0.05, 0, 1.7, 0.07, 0.42, benchGreen);
    builder.box(0, 0.38, -0.22, 1.7, 0.36, 0.06, benchGreen);
    for (const side of [-0.7, 0.7]) {
      builder.box(side, -0.3, 0, 0.07, 0.36, 0.4, darkMetal);
      builder.box(side, 0.1, -0.22, 0.07, 0.6, 0.07, darkMetal);
    }
  }),
  prepareProto((builder) => {
    builder.box(0, -0.2, 0, 0.75, 0.5, 0.5, caseRed);
    builder.box(0, 0.3, 0, 0.3, 0.05, 0.06, darkMetal);
    builder.box(-0.2, -0.21, 0, 0.07, 0.52, 0.52, darkWood);
    builder.box(0.2, -0.21, 0, 0.07, 0.52, 0.52, darkWood);
  }),
];

/** мусор, который несёт по улицам в наводнение */
export function createDebris({ prepareProto, addInstanced, player, isFloatable }: DebrisParts) {
  const debrisMeshes = buildDebrisProtos(prepareProto).map((build) => addInstanced(build, 10, ''));
  const debris: DebrisPiece[] = [];
  const rand = Math.random;
  const respawnDebris = (piece: DebrisPiece) => {
    for (let i = 0; i < 5; i++) {
      const angle = player.yaw + (rand() - 0.5) * (piece.hasSpawned ? 5 : 2.2);
      const distance = 8 + rand() * (piece.hasSpawned ? 95 : 60);
      piece.x = player.x + Math.sin(angle) * distance;
      piece.y = player.y + Math.cos(angle) * distance;
      if (isFloatable(piece.x, piece.y)) {
        piece.ok = 1;
        piece.hasSpawned = 1;
        piece.velocityX = 1 + rand() * 0.5;
        piece.velocityY = 0.2;
        return;
      }
    }
    piece.ok = 0;
  };
  const steer = (piece: DebrisPiece) => {
    const distance = vectorLength(piece.x - player.x, piece.y - player.y);
    if (!piece.ok || distance > 120) {
      respawnDebris(piece);
    } else if (isFloatable(piece.x + piece.velocityX! * 1.6, piece.y + piece.velocityY! * 1.6)) {
      piece.velocityX! += (1.35 - piece.velocityX!) * 0.3;
      piece.velocityY! += (0.25 - piece.velocityY!) * 0.3;
    } else {
      const sideways = isFloatable(piece.x, piece.y + 2) ? 1 : isFloatable(piece.x, piece.y - 2) ? -1 : 0;
      if (!sideways && !isFloatable(piece.x, piece.y)) {
        piece.ok = 0;
      }
      piece.velocityX = sideways ? 0.15 : -0.4;
      piece.velocityY = sideways * 1.1;
      piece.w = (rand() - 0.5) * 1.6;
    }
  };
  const move = (dt: number, frame: number) => {
    for (let i = 0; i < debris.length; i++) {
      const piece = debris[i];
      if ((frame + i) % 14 == 0) {
        steer(piece);
      }
      piece.x += piece.velocityX! * dt;
      piece.y += piece.velocityY! * dt;
      piece.a += piece.w * dt;
    }
  };
  const draw = (waterLevel: number) => {
    for (let kind = 0; kind < 5; kind++) {
      const mesh = debrisMeshes[kind];
      const attributes = mesh.geometry.attributes as Record<string, BufferAttribute>;
      let count = 0;
      for (const piece of debris) {
        if (piece.kind == kind && piece.ok) {
          const wave = waveHeight(piece.x, piece.y);
          attributes.iA.setXYZW(count, piece.x - player.x, waterLevel + wave - 0.04, -(piece.y - player.y), piece.a + wave * 0.6);
          attributes.iB.setXYZW(count, 1, 1, 1, 0.3);
          count++;
        }
      }
      attributes.iA.needsUpdate = attributes.iB.needsUpdate = true;
      mesh.geometry.instanceCount = count;
      mesh.userData.originUniform!.value.set(player.x, 0, -player.y);
      mesh.userData.on = count > 0;
    }
  };
  const step = (dt: number, waterLevel: number, frame: number) => {
    if (!debris.length) {
      for (let i = 0; i < 42; i++) {
        debris.push({
          kind: i % 5,
          a: rand() * 6.3,
          w: (rand() - 0.5) * 0.5,
          x: 1000000000,
          y: 0,
        });
      }
    }
    move(dt, frame);
    draw(waterLevel);
  };
  const hide = () => {
    if (debrisMeshes[0].userData.on) {
      for (const mesh of debrisMeshes) {
        mesh.userData.on = false;
      }
    }
  };
  return { step, hide };
}
