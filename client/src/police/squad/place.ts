import { NEVER, UNDERGROUND } from '../../shared/stage.ts';
import type { PersonSpec, Stage } from '../../engine/page/places/scene-engine/stage.ts';
import type { PropShape } from '../../engine/shared/geometry/prop-shape.ts';
import type { StagePlace } from '../../shared/stage.ts';

export const SLOTS = 8;

const NAVY: PersonSpec = { top: '#1b2743', pants: '#141a2b', belt: '#0b0c0f', hat: 'police', hatc: '#1a2440', shoes: '#0c0d10', shoe: 'boot', vest: '#b6cc00', stripe: '#e4e8ec', rightHandPose: 1, solid: false };
const LOOKS: PersonSpec[] = [{ height: 1.82, fat: 0.35 }, { height: 1.72, skin: '#e0b592' }, { height: 1.77, hair: '#6a4a2a' }, { height: 1.69, isFemale: 1, hair: '#7a5530' }, { height: 1.88 }];
const BLACK = [0.016, 0.016, 0.019, 0.1];

const drawLabel = (canvas: OffscreenCanvasRenderingContext2D, width: number) => {
  Object.assign(canvas, { fillStyle: '#10182e', font: '800 46px Arial', textAlign: 'center' });
  canvas.fillText('ПОЛИЦИЯ', width / 2, 48, width - 8);
};

const drawGun = (part: PropShape) => {
  part.box(0, -0.115, 0.045, 0.03, 0.2, 0.034, BLACK);
  part.box(0, -0.012, 0.0, 0.028, 0.045, 0.11, BLACK);
};

const buildSquad = (slots: number) => (scene: Stage) => {
  const label = scene.paintTexture(256, 64, drawLabel);
  for (let i = 0; i < slots; i++) {
    const look = LOOKS[i % LOOKS.length];
    const man = scene.man({ ...NAVY, ...look, y: UNDERGROUND, x: i });
    scene.panel({ y: 1.27, z: -0.16 - (look.fat ? 0.03 : 0), a: 180, bone: { boneIndex: man.firstBone + 1 } }, 0.26, 0.065, label);
    scene.mesh({ man, hold: 'R' }, drawGun);
  }
  return {};
};

/** Сцена движка с фигурами полицейских: ждут под землёй. */
export const createSquadPlace = (id = 'police-squad', slots = SLOTS): StagePlace => ({ id, title: '', x: 0, y: 0, yaw: 0, see: NEVER, hidden: 1, size: 300, build: buildSquad(slots) });
