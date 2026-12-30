import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { vectorLength } from '../../shared/math/vector-length.ts';
import { toLinearRgb } from '../people/pose.ts';
import { makeWalkPose, namedPoses, walkCycleLength } from '../people/pose-library.ts';
import { handPoses } from './scene-kit/hand-poses.ts';
import { mirrorHandPose, poseWithHands } from './scene-kit.ts';
import { lerp } from '../../shared/math/scalar.ts';
import type { CitySound } from '../audio/city-sound.ts';
import type { DrawProp, PropShape } from '../../shared/geometry/prop-shape.ts';
import type { PaintContext, UvRect } from './scene-engine/texture-atlas.ts';
import type { Placement } from './scene-engine/mesh-buffers.ts';
import type { PosedPerson } from '../people/figure.ts';
import type { Bone, Stage } from './scene-engine/stage.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { Pose, PoseName } from '../people/pose-library.ts';
import type { PanelSpec } from './scene-engine/stage.ts';
import type { PaintTexture } from './scene-engine/texture-atlas.ts';

export const DEG_TO_RAD = Math.PI / 180;

export const glossColor = (hexColor: string, gloss = 0) => [...toLinearRgb(hexColor), gloss];

export const HIDDEN_PLACEMENT = {
  scale: 0.0001,
  y: -60,
};

export const PAPER_WHITE = '#e9e7e0';

export const INK_BLACK = '#17181b';

export const placementMatrix = (placement: Placement = {}) =>
  new Matrix4().compose(
    new Vector3(placement.x || 0, placement.y || 0, placement.z || 0),
    new Quaternion().setFromEuler(
      new Euler((placement.pitch || 0) * DEG_TO_RAD, -(placement.a || 0) * DEG_TO_RAD, (placement.roll || 0) * DEG_TO_RAD, 'YXZ'),
    ),
    new Vector3(...(Array.isArray(placement.scale) ? placement.scale : [placement.scale || 1, placement.scale || 1, placement.scale || 1])),
  );

export const addBoneMesh = (stage: Stage, build: DrawProp, placement = {}) => {
  const bone = stage.bone(placement);
  stage.mesh(
    {
      bone,
    },
    build,
  );
  return bone;
};

export const headingDegrees = (dx: number, dz: number) => Math.atan2(-dx, dz) / DEG_TO_RAD;

export const localSpot = (originX: number, originZ: number, originYaw: number, localX: number, localZ: number, lookX = 0, lookZ = 0, extraValue = 0) => {
  const cosYaw = Math.cos(Math.PI - originYaw * DEG_TO_RAD);
  const sinYaw = Math.sin(Math.PI - originYaw * DEG_TO_RAD);
  const toWorld = (lx: number, lz: number) => [originX + lx * cosYaw + lz * sinYaw, originZ + lx * sinYaw - lz * cosYaw];
  const spot = toWorld(localX, localZ);
  const lookPoint = toWorld(lookX, lookZ);
  return [spot[0], spot[1], Math.atan2(lookPoint[0] - spot[0], lookPoint[1] - spot[1]) / DEG_TO_RAD, extraValue];
};

export interface Gait {
  /** идёт спиной вперёд */
  back?: Flag;
  stepLength?: number;
  strideAmount?: number;
  /** поза рук и корпуса на ходу */
  carry?: PoseName | Pose | 0;
  adjustPose?: (pose: Pose) => Pose;
}

/** ведёт человечка по маршруту с расписанием, иначе стоит */
export const walkRoute = (actor: PosedPerson, time: number, route: number[][], restPose: PoseName | Pose = 'relax', gait: Gait = {}) => {
  let walkedDistance = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const [fromTime, fromX, fromZ] = route[i];
    const [toTime, toX, toZ] = route[i + 1];
    const legLength = vectorLength(toX - fromX, toZ - fromZ);
    if (time < toTime && time > fromTime && legLength > 0.01) {
      const t = (time - fromTime) / (toTime - fromTime);
      actor.at(lerp(fromX, toX, t), lerp(fromZ, toZ, t), headingDegrees(toX - fromX, toZ - fromZ) + (gait.back ? 180 : 0));
      {
        const walkPose = makeWalkPose(
          (walkedDistance + legLength * t) / walkCycleLength / (gait.stepLength || 1),
          gait.strideAmount || 1,
          gait.carry && (typeof gait.carry == 'string' ? namedPoses[gait.carry] : gait.carry),
        );
        actor.pose(gait.adjustPose ? gait.adjustPose(walkPose) : walkPose);
      }
      return true;
    }
    if (time <= fromTime) {
      break;
    }
    walkedDistance += legLength;
  }
  let stopPoint = route[0];
  for (const waypoint of route) {
    if (time >= waypoint[0]) {
      stopPoint = waypoint;
    }
  }
  actor.at(stopPoint[1], stopPoint[2], stopPoint[3] ?? actor.a);
  actor.pose(typeof restPose == 'string' ? namedPoses[restPose] : restPose);
  return false;
};

/** строка таблички: текст, размер букв, цвет */
export type SignLine = [text: string, size: number, color?: string];

interface SignStyle {
  borderColor?: string;
  borderWidth?: number;
  /** рисует под текстом */
  prepare?: PaintTexture;
  /** толщина букв */
  w?: number;
  font?: string;
}

/** текстура таблички с центрированными строками текста */
export const signTexture = (stage: Stage, texWidth: number, texHeight: number, background: string | 0 | null, lines: SignLine[], style: SignStyle = {}) =>
  stage.paintTexture(texWidth, texHeight, (ctx: PaintContext, canvasWidth: number, canvasHeight: number) => {
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }
    if (style.borderColor) {
      ctx.strokeStyle = style.borderColor;
      ctx.lineWidth = style.borderWidth || 10;
      ctx.strokeRect(5, 5, canvasWidth - 10, canvasHeight - 10);
    }
    style.prepare?.(ctx, canvasWidth, canvasHeight);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textHeight = lines.reduce((sum, line) => sum + line[1] * 1.12, 0);
    let lineTop = (canvasHeight - textHeight) / 2;
    for (const [text, fontSize, textColor] of lines) {
      ctx.fillStyle = textColor || '#fff';
      ctx.font = `${style.w || 800} ${fontSize}px ${style.font || 'Arial,sans-serif'}`;
      const textWidth = ctx.measureText(text).width;
      const squeeze = Math.min(1, (canvasWidth - 26) / textWidth);
      ctx.save();
      ctx.translate(canvasWidth / 2, lineTop + fontSize * 0.6);
      ctx.scale(squeeze, 1);
      ctx.fillText(text, 0, 0);
      ctx.restore();
      lineTop += fontSize * 1.12;
    }
  });

export const addPolygon = (painter: PropShape, corners: number[][], color: number[]) => {
  const edgeA = [0, 1, 2].map((axis) => corners[1][axis] - corners[0][axis]);
  const edgeB = [0, 1, 2].map((axis) => corners[2][axis] - corners[0][axis]);
  const normal = [
    edgeA[1] * edgeB[2] - edgeA[2] * edgeB[1],
    edgeA[2] * edgeB[0] - edgeA[0] * edgeB[2],
    edgeA[0] * edgeB[1] - edgeA[1] * edgeB[0],
  ];
  const normalLength = vectorLength(...(normal as Vec3));
  const indices = corners.map((corner: number[]) =>
    painter.addVertex(
      corner,
      normal.map((component) => component / normalLength),
      color,
    ),
  );
  for (let i = 2; i < corners.length; i++) {
    painter.indices.push(indices[0], indices[i - 1], indices[i]);
  }
};

const isPlayerNear = (scene: Stage, radius = 70) =>
  vectorLength(scene.player.x - scene.description.x, scene.player.y - scene.description.y) < radius;

export const playSceneSound = (scene: Stage, play: (sound: CitySound) => void, radius?: number) => {
  try {
    const sound = globalThis.__spb?.citySound;
    if (sound?.on && isPlayerNear(scene, radius)) {
      play(sound);
    }
  } catch {}
};

export const addGradientPolygon = (painter: PropShape, corners: number[][], cornerColors: number[][]) => {
  const indices = corners.map((corner: number[], i: number) => painter.addVertex(corner, [0, 0, 1], cornerColors[i]));
  for (let i = 2; i < corners.length; i++) {
    painter.indices.push(indices[0], indices[i - 1], indices[i]);
  }
};

export const addTwoSidedPanel = (stage: Stage, placement: PanelSpec & { gap?: number }, panelWidth: number, panelHeight: number, frontTexture: UvRect, backTexture?: UvRect) => {
  stage.panel(placement, panelWidth, panelHeight, frontTexture);
  const yawRad = (placement.a || 0) * DEG_TO_RAD;
  stage.panel(
    {
      ...placement,
      a: (placement.a || 0) + 180,
      x: (placement.x || 0) + Math.sin(yawRad) * (placement.gap || 0.035),
      z: (placement.z || 0) - Math.cos(yawRad) * (placement.gap || 0.035),
    },
    panelWidth,
    panelHeight,
    backTexture || frontTexture,
  );
};

/** прорубь: тёмная вода, ледяной бортик и обломки */
export const addIceHole = (stage: Stage, x: number, z: number, radius: number) =>
  stage.mesh(
    {
      x,
      z,
    },
    (painter: PropShape) => {
      const rimPoint = (step: number, ringRadius: number, y: number) => {
        const angle = (step / 16) * 6.2832;
        return [Math.cos(angle) * ringRadius, y, Math.sin(angle) * ringRadius];
      };
      const outerRadius = (step: number) => radius * (1.22 + 0.16 * Math.sin((step % 16) * 2.3));
      const iceWhite = glossColor('#dcebf5', 0.1);
      const iceBlue = glossColor('#8fc4de', 0.1);
      painter.cylinder(
        0,
        0.05,
        0,
        [
          [radius * 1.05, 0],
          [0, 0.001],
        ],
        glossColor('#0c3a4d', 0.12),
        20,
      );
      for (let i = 0; i < 16; i++) {
        addPolygon(
          painter,
          [
            rimPoint(i, radius, 0.17),
            rimPoint(i + 1, radius, 0.17),
            rimPoint(i + 1, outerRadius(i + 1), 0.06),
            rimPoint(i, outerRadius(i), 0.06),
          ],
          iceWhite,
        );
        addPolygon(
          painter,
          [rimPoint(i + 1, radius, 0.17), rimPoint(i, radius, 0.17), rimPoint(i, radius, 0.03), rimPoint(i + 1, radius, 0.03)],
          iceBlue,
        );
      }
      for (let i = 0; i < 4; i++) {
        const angle = 1 + i * 1.7;
        painter.box(Math.cos(angle) * radius * 1.45, 0.05, Math.sin(angle) * radius * 1.45, 0.5, 0.13, 0.34, i % 2 ? iceWhite : iceBlue);
      }
    },
  );

export const isWinterTime = (stage: Stage) => {
  const timeMode = stage.time();
  return timeMode == 'frost' || timeMode == 'winter';
};

export const makeCueTrigger = () => {
  let fired: Record<string, number> = {};
  return (sceneTime: number, cueKey: number | string, cueAt: number, fire: () => void) => {
    if (sceneTime < 0) {
      fired = {};
    } else if (sceneTime >= cueAt && !fired[cueKey]) {
      fired[cueKey] = 1;
      if (sceneTime < cueAt + 1) {
        fire();
      }
    }
  };
};

export const horizontalRing = (y: number, centerX: number, centerZ: number, radiusX: number, radiusZ: number, segments = 12) => {
  const ring = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * 6.2832;
    ring.push([centerX + Math.cos(angle) * radiusX, y, centerZ + Math.sin(angle) * radiusZ]);
  }
  return ring;
};

export const verticalRing = (z: number, centerY: number, radiusX: number, radiusY: number, segments = 12, bottomSquash = 1) => {
  const ring = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * 6.2832;
    ring.push([Math.cos(angle) * radiusX, centerY + Math.sin(angle) * radiusY * (Math.sin(angle) < 0 ? bottomSquash : 1), z]);
  }
  return ring;
};

export const handsToHeadPose = poseWithHands(
  {
    head: [-10, 0, 0],
    torso: [-6, 0, 0],
  },
  handPoses.handOnHead,
  mirrorHandPose(handPoses.handOnHead),
);

export const shrugPose = poseWithHands(
  {
    head: [0, 0, 10],
  },
  handPoses.shrugHand,
  mirrorHandPose(handPoses.shrugHand),
);

/** птица: цвета и сложение */
interface BirdLook {
  body?: string;
  wing?: string;
  head?: string;
  beak?: string;
  leg?: string;
  eye?: string;
  /** пятно на горле */
  patch?: string;
  /** длина шеи */
  neck?: number;
  slim?: number;
  /** наклон тела в градусах */
  up?: number;
  tail?: Flag;
  beakLength?: number;
}

export type Bird = ReturnType<typeof buildBird>;

/** птица из лофтов с костями тела, головы и крыльев */
export function buildBird(stage: Stage, look: BirdLook = {}) {
  const bodyColor = glossColor(look.body || '#111316', 0.06);
  const wingColor = glossColor(look.wing || '#0d0e11', 0.06);
  const headColor = glossColor(look.head || '#0d0e11', 0.06);
  const beakColor = glossColor(look.beak || '#2a2a2c', 0.1);
  const legColor = glossColor(look.leg || '#1a1a1a');
  const neckLength = look.neck || 0.12;
  const slimness = look.slim || 1;
  const bodyBone = stage.bone();
  const headBone = stage.bone() as Bone & { poseMatrix: Matrix4 };
  const wingBones = [stage.bone(), stage.bone()];
  const uprightDegrees = look.up || 35;
  const uprightCos = Math.cos(uprightDegrees * DEG_TO_RAD);
  const uprightSin = Math.sin(uprightDegrees * DEG_TO_RAD);
  stage.mesh(
    {
      bone: bodyBone,
    },
    (painter: PropShape) => {
      for (const side of [-1, 1]) {
        painter.cylinder(
          side * 0.07,
          0,
          0.02,
          [
            [0.016, 0],
            [0.014, 0.24],
          ],
          legColor,
          6,
        );
        painter.box(side * 0.07, 0, 0.06, 0.09, 0.014, 0.14, legColor);
      }
      const bodyRings = [
        [-0.42, look.tail ? 0.05 : 0.012, 0.05],
        [-0.3, 0.05, 0.03],
        [-0.2, 0.1, 0.08],
        [-0.05, 0.15, 0.14],
        [0.1, 0.15, 0.15],
        [0.2, 0.1, 0.11],
        [0.27, 0.05, 0.06],
      ].map(([along, radiusX, radiusY]) => {
        const centerY = 0.38 + along * uprightSin;
        const centerZ = along * uprightCos;
        const ring = [];
        for (let i = 0; i < 12; i++) {
          const angle = (i / 12) * 6.2832;
          const across = Math.sin(angle) * radiusY;
          ring.push([Math.cos(angle) * radiusX, centerY + across * uprightCos, centerZ - across * uprightSin]);
        }
        return ring;
      });
      painter.loft(bodyRings, bodyColor, 1);
      if (look.tail) {
        addPolygon(
          painter,
          [
            [-0.05, 0.27, -0.36],
            [0.05, 0.27, -0.36],
            [0.08, 0.2, -0.62],
            [-0.08, 0.2, -0.62],
          ],
          wingColor,
        );
      }
    },
  );
  const neckBase = [0, 0.38 + 0.2 * uprightSin, 0.2 * uprightCos];
  stage.mesh(
    {
      bone: headBone,
    },
    (painter: PropShape) => {
      painter.loft(
        [
          horizontalRing(-0.03, 0, -0.02, 0.08, 0.085),
          horizontalRing(neckLength * 0.5, 0, 0, 0.055, 0.06),
          horizontalRing(neckLength, 0, 0.02, 0.055, 0.065),
          horizontalRing(neckLength + 0.06, 0, 0.035, 0.062, 0.085),
          horizontalRing(neckLength + 0.12, 0, 0.03, 0.045, 0.06),
          horizontalRing(neckLength + 0.14, 0, 0.025, 0.012, 0.015),
        ],
        headColor,
        1,
      );
      const beakLength = look.beakLength || 0.13;
      painter.loft(
        [
          [
            [-0.024, neckLength + 0.03, 0.1],
            [0.024, neckLength + 0.03, 0.1],
            [0.02, neckLength + 0.075, 0.1],
            [-0.02, neckLength + 0.075, 0.1],
          ],
          [
            [-0.014, neckLength + 0.035, 0.1 + beakLength * 0.8],
            [0.014, neckLength + 0.035, 0.1 + beakLength * 0.8],
            [0.01, neckLength + 0.062, 0.1 + beakLength * 0.8],
            [-0.01, neckLength + 0.062, 0.1 + beakLength * 0.8],
          ],
          [
            [-0.006, neckLength + 0.005, 0.1 + beakLength],
            [0.006, neckLength + 0.005, 0.1 + beakLength],
            [0.006, neckLength + 0.04, 0.1 + beakLength],
            [-0.006, neckLength + 0.04, 0.1 + beakLength],
          ],
        ],
        beakColor,
        1,
      );
      if (look.patch) {
        painter.box(0, neckLength + 0.012, 0.095, 0.09, 0.05, 0.05, glossColor(look.patch));
      }
      for (const side of [-1, 1]) {
        painter.box(side * 0.055, neckLength + 0.07, 0.07, 0.02, 0.022, 0.022, glossColor(look.eye || '#f4f4f4', 0.95));
      }
    },
  );
  for (const wingIndex of [0, 1]) {
    const side = wingIndex ? -1 : 1;
    stage.mesh(
      {
        bone: wingBones[wingIndex],
      },
      (painter: PropShape) =>
        painter.loft(
          [
            [
              [0, 0.02, 0.14 * slimness],
              [side * 0.02, 0.02, 0.14 * slimness],
              [side * 0.02, 0.02, -0.12 * slimness],
              [0, 0.02, -0.12 * slimness],
            ],
            [
              [0, -0.3, 0.12 * slimness],
              [side * 0.03, -0.3, 0.12 * slimness],
              [side * 0.03, -0.3, -0.18 * slimness],
              [0, -0.3, -0.18 * slimness],
            ],
            [
              [0, -0.55, 0.02],
              [side * 0.02, -0.55, 0.02],
              [side * 0.02, -0.55, -0.16 * slimness],
              [0, -0.55, -0.16 * slimness],
            ],
          ],
          wingColor,
          1,
        ),
    );
  }
  return {
    b: bodyBone,
    headBone,
    neckLength,
    set(placement: Placement, { bow = 0, nod = 0, flap = 0, turn: headTurn = 0, fold: foldDegrees = uprightDegrees + 38 } = {}) {
      const bodyMatrix = placementMatrix({
        ...placement,
      })
        .multiply(
          placementMatrix({
            y: 0.24,
            pitch: bow,
          }),
        )
        .multiply(
          placementMatrix({
            y: -0.24,
          }),
        );
      bodyBone.set(bodyMatrix);
      headBone.set(
        (headBone.poseMatrix = bodyMatrix.clone().multiply(
          placementMatrix({
            x: neckBase[0],
            y: neckBase[1],
            z: neckBase[2],
            pitch: nod,
            a: headTurn,
          }),
        )),
      );
      for (const wingIndex of [0, 1]) {
        const side = wingIndex ? -1 : 1;
        wingBones[wingIndex].set(
          bodyMatrix
            .clone()
            .multiply(
              placementMatrix({
                x: side * 0.14,
                y: 0.38 + 0.12 * uprightSin,
                z: 0.1 * uprightCos,
              }),
            )
            .multiply(
              placementMatrix({
                roll: side * flap * 92,
                pitch: lerp(foldDegrees, 8, flap),
              }),
            ),
        );
      }
    },
  };
}
