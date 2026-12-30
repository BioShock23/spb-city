import { Matrix4 } from 'three';
import { DEG_TO_RAD } from '../../../shared/people/pose.ts';
import { POSE_BONE_COUNT } from '../../people/arm-reach.ts';
import { PosedPerson, handGripPoints } from '../../people/figure.ts';
import { toLinearRgb } from '../../people/pose.ts';
import { createBubblePlacement } from './bubble-placement.ts';
import { appendGeometry, appendPanelSide, appendPerson, composeTransform } from './mesh-buffers.ts';
import type { BufferGeometry } from 'three';
import type { DrawProp } from '../../../shared/geometry/prop-shape.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { Vec2, Vec3 } from '../../../shared/math/vec3.ts';
import type { PersonLook, PersonPlace } from '../../people/figure.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { ColorLike } from '../../people/pose.ts';
import type { EngineMesh } from '../../render/draw-batching.ts';
import type { TimeOfDay } from '../../render/time-of-day.ts';
import type { Scene, SceneTools } from '../scene-engine.ts';
import type { Bubble, PlaceBubble } from './bubble-placement.ts';
import type { MeshBuffers, Placement, SkinVertex } from './mesh-buffers.ts';
import type { TextureAtlas, UvRect } from './texture-atlas.ts';
import type { Player } from '../../player/placement.ts';

/** на чём держится предмет у человека */
export type HoldPlace = 'L' | 'R' | 'head' | 'hip' | 'back';

const holdBone = (hold: HoldPlace) => (hold == 'L' ? 13 : hold == 'R' ? 14 : hold == 'head' ? 2 : hold == 'hip' ? 0 : 1);

const holdPoint = (hold: HoldPlace): Vec3 =>
  hold == 'L'
    ? handGripPoints.L
    : hold == 'R'
      ? handGripPoints.R
      : hold == 'head'
        ? [0, 1.7, 0]
        : hold == 'hip'
          ? [0, 1, 0]
          : [0, 1.3, -0.13];

/** кость, за которую двигают предмет */
export interface Bone {
  boneIndex: number;
  set(pose: Placement | Matrix4): Bone;
  /** своя матрица кости: заводят помощники, чтобы не создавать её каждый кадр */
  matrix?: Matrix4;
}

/** куда поставить предмет: на землю, на кость или человеку в руку */
export interface MeshSpec extends Placement {
  bone?: { boneIndex: number };
  man?: PosedPerson;
  /** без него предмет в правой руке */
  hold?: HoldPlace;
  /** перекрашивает белые места модели */
  tint?: ColorLike;
  skin?: SkinVertex;
  /** прозрачное, рисуется последним: дым, стекло */
  air?: Flag;
  /** номер кузова, когда моделей несколько */
  variant?: number;
}

export interface PanelSpec extends Placement {
  bone?: { boneIndex: number };
  /** 0 днём как всё, 1 светится ночью, 2 светится всегда */
  glow?: number;
  color?: ColorLike;
  /** видна с обеих сторон */
  two?: Flag;
}

/** человек сценки: внешность, место и поза */
export interface PersonSpec extends PersonLook, PersonPlace {
  x?: number;
  height?: number;
  isFemale?: Flag;
  /** false: сквозь него можно пройти */
  solid?: Flag;
  /** этаж: на какой высоте искать землю */
  level?: number;
  /** статуя: без лица и узора ткани */
  cast?: Flag;
}

/** столбик, сквозь который игрок не проходит: x, z, радиус */
export type SolidCircle = number[];

interface Sign {
  matrix: Matrix4;
  b?: { boneIndex: number };
  w: number;
  height: number;
  facingFactor: number;
}

/** что построенная сценка умеет: шаг во времени от начала показа, -1 до начала */
export interface SceneAct {
  tick?(time: number, delta: number, stage: Stage): void;
  /** возвращает к началу */
  reset?(stage: Stage): void;
  loop?: Flag;
}

/** площадка сценки: через неё сценка ставит людей, предметы, таблички и облачка; x вправо, z к зрителю */
export interface Stage {
  description: Scene;
  /** секунд от начала показа, -1 до начала */
  elapsed: number;
  mats: Matrix4[];
  dirty: boolean;
  people: PosedPerson[];
  signs: Sign[];
  bubbles: Bubble[];
  placeBubble: PlaceBubble;
  /** из координат города в координаты площадки */
  at(worldX: number, worldY: number): Vec2;
  /** из координат площадки в координаты города */
  world(x: number, z: number): Vec2;
  ground(x: number, z: number, level?: number): number;
  color: typeof toLinearRgb;
  bone(spec?: Placement): Bone;
  mesh(spec: MeshSpec, proto: DrawProp | BufferGeometry): Stage;
  /** готовая модель из общих: машина, скамейка, остановка */
  put(protoName: string, spec: MeshSpec): Stage;
  man(spec?: PersonSpec): PosedPerson;
  /** рисует на общей картинке, отдаёт место для panel */
  paintTexture: TextureAtlas['paintTexture'];
  panel(spec: PanelSpec, width: number, height: number, uvRect?: UvRect): Stage;
  solid(getter: () => SolidCircle): Stage;
  solid(x: number, z: number, radius: number): Stage;
  solids: (() => SolidCircle)[];
  sfx: unknown;
  time: () => TimeOfDay;
  getWeather: () => string;
  player: Player;
  /** пока возвращает false, сборка ждёт */
  hold?: () => unknown;
  act: SceneAct;
  sceneMesh: EngineMesh;
  airMesh: EngineMesh | null;
  tris: number;
  flush(): void;
  free(): void;
  hasMotionSlots?: Flag;
  /** сборка сорвалась, остального у площадки нет */
  hasFailed?: Flag;
  /** два поля ниже ведут сами сценки */
  truckX: number;
  cabinSolid?: SolidCircle;
  /** надпись на спинах полицейских, одна на площадку */
  policeLabel?: UvRect;
}

interface StageOptions extends SceneTools {
  def: Scene;
  baseZ: number;
  cosYaw: number;
  sinYaw: number;
  buffers: MeshBuffers;
  atlas: TextureAtlas;
  buildSteps: (() => void)[];
}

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
}: StageOptions): Stage {
  const bones = [new Matrix4()];
  const solids: (() => SolidCircle)[] = [];
  const stage = {
    description: def,
    elapsed: -1,
    mats: bones,
    dirty: true,
    people: [],
    signs: [],
    bubbles: [],
    placeBubble: null,
    at(worldX: number, worldY: number): Vec2 {
      const dx = worldX - def.x;
      const dz = -(worldY - def.y);
      return [dx * cosYaw - dz * sinYaw, dx * sinYaw + dz * cosYaw];
    },
    world(x: number, z: number): Vec2 {
      return [def.x + x * cosYaw + z * sinYaw, def.y - (-x * sinYaw + z * cosYaw)];
    },
    ground(x: number, z: number, level?: number) {
      const worldPoint = stage.world(x, z);
      return (groundAt(worldPoint[0], worldPoint[1], (level ?? 0) + baseZ) ?? baseZ) - baseZ;
    },
    color: toLinearRgb,
    bone(spec: Placement = {}): Bone {
      const boneIndex = bones.length;
      const matrix = composeTransform(spec);
      bones.push(matrix);
      return {
        boneIndex,
        set(pose) {
          bones[boneIndex] = (pose as Matrix4).isMatrix4 ? (pose as Matrix4) : composeTransform(pose as Placement, matrix);
          stage.dirty = true;
          return this;
        },
      };
    },
    mesh(spec: MeshSpec, proto: DrawProp | BufferGeometry) {
      let boneIndex = spec.bone ? spec.bone.boneIndex : 0;
      let matrix = composeTransform(spec);
      if (spec.man) {
        const hold = spec.hold || 'R';
        boneIndex = spec.man.firstBone + holdBone(hold);
        matrix = new Matrix4().makeTranslation(...holdPoint(hold)).multiply(matrix);
      }
      const tintColor = (spec.tint && toLinearRgb(spec.tint)) as number[] | undefined;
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
    put(protoName: string, spec: MeshSpec) {
      return stage.mesh(spec, Array.isArray(protos[protoName]) ? protos[protoName][spec.variant || 0] : protos[protoName]);
    },
    man(spec: PersonSpec = {}) {
      const firstBone = bones.length;
      for (let i = 0; i < POSE_BONE_COUNT; i++) {
        bones.push(new Matrix4());
      }
      const feetY = spec.y ?? (spec.pose && (spec.pose as Pose).free ? 0 : stage.ground(spec.x || 0, spec.z || 0, spec.level));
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
    panel(spec: PanelSpec, width: number, height: number, uvRect?: UvRect) {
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
    solid(xOrGetter: number | (() => SolidCircle), z?: number, radius?: number) {
      solids.push(typeof xOrGetter == 'function' ? xOrGetter : () => [xOrGetter, z!, radius!]);
      return stage;
    },
    solids,
    sfx,
    time: getSeason,
    getWeather,
    player,
  } as unknown as Stage;
  stage.placeBubble = createBubblePlacement({ stage, baseZ, player, getFov });
  return stage;
}
