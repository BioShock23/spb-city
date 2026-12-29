// @ts-nocheck
import { Matrix4 } from 'three';
import { DEG_TO_RAD } from '../../../shared/people/pose.ts';
import { POSE_BONE_COUNT } from '../../people/arm-reach.ts';
import { PosedPerson, handGripPoints } from '../../people/figure.ts';
import { toLinearRgb } from '../../people/pose.ts';
import { createBubblePlacement } from './bubble-placement.ts';
import { appendGeometry, appendPanelSide, appendPerson, composeTransform } from './mesh-buffers.ts';

const holdBone = (hold: string) => (hold == 'L' ? 13 : hold == 'R' ? 14 : hold == 'head' ? 2 : hold == 'hip' ? 0 : 1);

const holdPoint = (hold: string) =>
  hold == 'L'
    ? handGripPoints.L
    : hold == 'R'
      ? handGripPoints.R
      : hold == 'head'
        ? [0, 1.7, 0]
        : hold == 'hip'
          ? [0, 1, 0]
          : [0, 1.3, -0.13];

/** площадка сценки: через неё сценка ставит людей, предметы, таблички и облачка */
export function createStage({
  def,
  baseZ,
  cosYaw,
  sinYaw,
  buffers,
  atlas,
  buildSteps,
  protos,
  prepareProto,
  player,
  groundAt,
  getFov,
  sfx,
  getSeason,
  getWeather,
}) {
  const bones = [new Matrix4()];
  const solids = [];
  const stage = {
    description: def,
    elapsed: -1,
    mats: bones,
    dirty: true,
    people: [],
    signs: [],
    bubbles: [],
    placeBubble: null,
    at(worldX: number, worldY: number) {
      const dx = worldX - def.x;
      const dz = -(worldY - def.y);
      return [dx * cosYaw - dz * sinYaw, dx * sinYaw + dz * cosYaw];
    },
    world(x: number, z: number) {
      return [def.x + x * cosYaw + z * sinYaw, def.y - (-x * sinYaw + z * cosYaw)];
    },
    ground(x: number, z: number, level) {
      const worldPoint = stage.world(x, z);
      return (groundAt(worldPoint[0], worldPoint[1], (level ?? 0) + baseZ) ?? baseZ) - baseZ;
    },
    color: toLinearRgb,
    bone(spec = {}) {
      const boneIndex = bones.length;
      const matrix = composeTransform(spec);
      bones.push(matrix);
      return {
        boneIndex,
        set(pose) {
          bones[boneIndex] = pose.isMatrix4 ? pose : composeTransform(pose, matrix);
          stage.dirty = true;
          return this;
        },
      };
    },
    mesh(spec, proto) {
      let boneIndex = spec.bone ? spec.bone.boneIndex : 0;
      let matrix = composeTransform(spec);
      if (spec.man) {
        const hold = spec.hold || 'R';
        boneIndex = spec.man.firstBone + holdBone(hold);
        matrix = new Matrix4().makeTranslation(...holdPoint(hold)).multiply(matrix);
      }
      const tintColor = spec.tint && toLinearRgb(spec.tint);
      buildSteps.push(() =>
        appendGeometry(
          buffers,
          typeof proto == 'function' ? prepareProto(proto) : proto,
          spec.skin || (() => [boneIndex, boneIndex, 0]),
          matrix,
          tintColor,
          spec.air ? buffers.airIndices : buffers.indices,
        ),
      );
      return stage;
    },
    put(protoName: number, spec) {
      return stage.mesh(spec, Array.isArray(protos[protoName]) ? protos[protoName][spec.variant || 0] : protos[protoName]);
    },
    man(spec = {}) {
      const firstBone = bones.length;
      for (let i = 0; i < POSE_BONE_COUNT; i++) {
        bones.push(new Matrix4());
      }
      const feetY = spec.y ?? (spec.pose && spec.pose.free ? 0 : stage.ground(spec.x || 0, spec.z || 0, spec.level));
      const person = new PosedPerson(
        {
          set: (boneSlot: number, matrix: Matrix4) => {
            bones[firstBone + boneSlot] = matrix;
            stage.dirty = true;
          },
        },
        {
          ...spec,
          y: feetY,
        },
      );
      person.firstBone = firstBone;
      {
        const bodySpec = {
          ...spec,
        };
        buildSteps.push(() => appendPerson(buffers, bodySpec, firstBone));
      }
      stage.people.push(person);
      if (spec.solid !== false) {
        stage.solid(() => [person.x, person.z, 0.32]);
      }
      return person;
    },
    paintTexture: atlas.paintTexture,
    panel(spec, width: number, height, uvRect) {
      const matrix = composeTransform(spec);
      const boneIndex = spec.bone ? spec.bone.boneIndex : 0;
      const glow = spec.glow || 0;
      if (uvRect && glow < 1.5 && width > 0.55) {
        stage.signs.push({
          matrix,
          b: spec.bone,
          w: width,
          height,
          facingFactor: Math.max(0.25, Math.abs(Math.cos((spec.a || 0) * DEG_TO_RAD))),
        });
      }
      const rgb = spec.color ? toLinearRgb(spec.color) : [1, 1, 1];
      const board = { matrix, boneIndex, width, height, uvRect, rgb, glow };
      appendPanelSide(buffers, 1, board);
      if (spec.two) {
        appendPanelSide(buffers, -1, board);
      }
      return stage;
    },
    solid(xOrGetter, z?, radius?) {
      solids.push(typeof xOrGetter == 'function' ? xOrGetter : () => [xOrGetter, z, radius]);
      return stage;
    },
    solids,
    sfx,
    time: getSeason,
    getWeather,
    player,
  };
  stage.placeBubble = createBubblePlacement({ stage, baseZ, player, getFov });
  return stage;
}
