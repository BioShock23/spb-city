import type { DrawProp } from '../engine/shared/geometry/prop-shape.ts';
import type { Stage } from '../engine/page/places/scene-engine/stage.ts';
import type { Placement } from '../engine/page/places/scene-engine/mesh-buffers.ts';

const BLACK = [0.016, 0.016, 0.019, 0.1];
const STEEL = [0.05, 0.05, 0.055, 0.3];
const SAND = [0.32, 0.22, 0.1, 0.1];
const WOOD = [0.16, 0.06, 0.02, 0.1];
const OLIVE = [0.07, 0.09, 0.035, 0.1];
const PLUM = [0.07, 0.022, 0.025, 0.1];
const NAVY = [0.045, 0.06, 0.085, 0.1];
const HIDDEN = { scale: 0 };

/** Ствол смотрит вдоль z, рукоять в начале координат. */
const GUNS: Record<string, { barrel: number; draw: DrawProp }> = {
  rifle: {
    barrel: 0.62,
    draw(part) {
      part.box(0, 0.03, 0.1, 0.045, 0.07, 0.34, SAND);
      part.box(0, 0.05, 0.42, 0.022, 0.022, 0.36, BLACK);
      part.box(0, 0.01, -0.2, 0.04, 0.09, 0.22, SAND);
      part.box(0, -0.13, 0.12, 0.028, 0.17, 0.06, BLACK);
      part.box(0, -0.07, -0.02, 0.03, 0.1, 0.04, BLACK);
      part.box(0, 0.1, 0.06, 0.035, 0.05, 0.08, BLACK);
    },
  },
  pistol: {
    barrel: 0.2,
    draw(part) {
      part.box(0, 0.03, 0.08, 0.03, 0.04, 0.22, BLACK);
      part.box(0, -0.07, 0, 0.028, 0.11, 0.045, BLACK);
    },
  },
  shotgun: {
    barrel: 0.74,
    draw(part) {
      part.box(0, 0.05, 0.4, 0.028, 0.028, 0.68, STEEL);
      part.box(0, 0.01, 0.34, 0.04, 0.04, 0.22, WOOD);
      part.box(0, 0.02, 0.02, 0.042, 0.07, 0.24, STEEL);
      part.box(0, -0.03, -0.2, 0.04, 0.1, 0.26, WOOD);
    },
  },
  beretta: {
    barrel: 0.23,
    draw(part) {
      part.box(0, 0.03, 0.09, 0.032, 0.042, 0.26, STEEL);
      part.box(0, -0.07, 0, 0.03, 0.12, 0.05, BLACK);
    },
  },
  mp9: {
    barrel: 0.42,
    draw(part) {
      part.box(0, 0.03, 0.09, 0.044, 0.06, 0.27, BLACK);
      part.box(0, 0.03, 0.31, 0.038, 0.038, 0.18, SAND);
      part.box(0, -0.09, 0, 0.026, 0.18, 0.045, BLACK);
      part.box(0, 0.02, -0.13, 0.014, 0.014, 0.18, STEEL);
      part.box(0, -0.03, -0.22, 0.028, 0.11, 0.03, BLACK);
    },
  },
  apc9: {
    barrel: 0.42,
    draw(part) {
      part.box(0, 0.03, 0.13, 0.042, 0.065, 0.34, NAVY);
      part.box(0, 0.04, 0.35, 0.022, 0.022, 0.12, BLACK);
      part.box(0, 0.02, -0.13, 0.02, 0.03, 0.2, BLACK);
      part.box(0, -0.02, -0.24, 0.022, 0.12, 0.03, BLACK);
      part.box(0, -0.12, 0.13, 0.024, 0.2, 0.04, BLACK);
      part.box(0, -0.06, -0.01, 0.03, 0.1, 0.04, BLACK);
      part.box(0, 0.09, 0.05, 0.03, 0.05, 0.07, BLACK);
    },
  },
  scar: {
    barrel: 0.7,
    draw(part) {
      part.box(0, 0.03, 0.17, 0.052, 0.09, 0.46, SAND);
      part.box(0, 0.03, 0.55, 0.026, 0.026, 0.3, BLACK);
      part.box(0, 0.01, -0.16, 0.042, 0.11, 0.22, BLACK);
      part.box(0, -0.1, 0.14, 0.03, 0.14, 0.08, BLACK);
      part.box(0, -0.08, -0.01, 0.032, 0.11, 0.045, BLACK);
      part.box(0, 0.11, 0.1, 0.045, 0.05, 0.12, BLACK);
    },
  },
  aa12: {
    barrel: 0.64,
    draw(part) {
      part.box(0, 0.04, 0.09, 0.056, 0.09, 0.68, OLIVE);
      part.box(0, 0.02, 0.5, 0.03, 0.03, 0.2, STEEL);
      part.box(0, -0.12, 0.16, 0.18, 0.17, 0.08, BLACK);
      part.box(0, -0.08, -0.01, 0.034, 0.12, 0.045, BLACK);
      part.box(0, 0.12, 0.12, 0.032, 0.03, 0.08, BLACK);
    },
  },
  mrad: {
    barrel: 0.82,
    draw(part) {
      part.box(0, 0.03, 0.22, 0.05, 0.07, 0.58, OLIVE);
      part.box(0, 0.03, 0.66, 0.026, 0.026, 0.32, BLACK);
      part.box(0, 0.02, -0.16, 0.03, 0.08, 0.24, BLACK);
      part.box(0, -0.06, 0.16, 0.034, 0.08, 0.1, BLACK);
      part.box(0, -0.07, -0.01, 0.03, 0.11, 0.045, BLACK);
      part.box(0, 0.11, 0.16, 0.05, 0.05, 0.36, BLACK);
    },
  },
  barrett: {
    barrel: 0.98,
    draw(part) {
      part.box(0, 0.03, 0.18, 0.056, 0.08, 0.9, SAND);
      part.box(0, 0.03, 0.78, 0.032, 0.032, 0.3, BLACK);
      part.box(0, 0.03, 0.95, 0.07, 0.05, 0.12, SAND);
      part.box(0, 0.01, -0.28, 0.05, 0.13, 0.04, BLACK);
      part.box(0, -0.1, 0.17, 0.042, 0.13, 0.14, STEEL);
      part.box(0, -0.08, -0.01, 0.032, 0.12, 0.045, BLACK);
      part.box(0, 0.12, 0.13, 0.06, 0.055, 0.28, BLACK);
    },
  },
  ak12: {
    barrel: 0.62,
    draw(part) {
      part.box(0, 0.03, 0.15, 0.046, 0.085, 0.4, BLACK);
      part.box(0, 0.02, 0.46, 0.022, 0.022, 0.24, STEEL);
      part.box(0, 0.08, 0.42, 0.014, 0.07, 0.02, BLACK);
      part.box(0, 0.01, -0.17, 0.034, 0.06, 0.22, BLACK);
      part.box(0, -0.1, 0.17, 0.028, 0.19, 0.07, PLUM);
      part.box(0, -0.07, -0.01, 0.03, 0.1, 0.045, BLACK);
    },
  },
  akm: {
    barrel: 0.7,
    draw(part) {
      part.box(0, 0.03, 0.08, 0.046, 0.085, 0.28, STEEL);
      part.box(0, 0.02, 0.32, 0.052, 0.06, 0.2, WOOD);
      part.box(0, 0.03, 0.54, 0.022, 0.022, 0.3, BLACK);
      part.box(0, 0.01, -0.17, 0.036, 0.08, 0.24, WOOD);
      part.box(0, -0.1, 0.18, 0.03, 0.19, 0.075, BLACK);
      part.box(0, -0.07, -0.01, 0.03, 0.1, 0.045, WOOD);
    },
  },
  vityaz: {
    barrel: 0.44,
    draw(part) {
      part.box(0, 0.03, 0.12, 0.042, 0.08, 0.36, BLACK);
      part.box(0, 0.03, 0.37, 0.02, 0.02, 0.14, STEEL);
      part.box(0, 0.02, -0.15, 0.02, 0.03, 0.2, STEEL);
      part.box(0, -0.02, -0.25, 0.022, 0.11, 0.03, STEEL);
      part.box(0, -0.11, 0.15, 0.024, 0.21, 0.04, BLACK);
      part.box(0, -0.07, -0.01, 0.03, 0.1, 0.04, BLACK);
    },
  },
  pp2000: {
    barrel: 0.36,
    draw(part) {
      part.box(0, 0.03, 0.08, 0.042, 0.07, 0.34, OLIVE);
      part.box(0, 0.03, 0.3, 0.02, 0.02, 0.12, BLACK);
      part.box(0, -0.1, 0, 0.026, 0.2, 0.045, BLACK);
      part.box(0, 0.03, -0.18, 0.014, 0.014, 0.2, STEEL);
      part.box(0, -0.02, -0.28, 0.014, 0.11, 0.014, STEEL);
    },
  },
  saiga: {
    barrel: 0.64,
    draw(part) {
      part.box(0, 0.04, 0.13, 0.05, 0.1, 0.44, BLACK);
      part.box(0, 0.03, 0.48, 0.03, 0.03, 0.28, STEEL);
      part.box(0, 0, -0.19, 0.038, 0.12, 0.24, BLACK);
      part.box(0, -0.11, 0.17, 0.042, 0.2, 0.08, BLACK);
      part.box(0, -0.07, -0.01, 0.03, 0.1, 0.045, WOOD);
    },
  },
  svch: {
    barrel: 0.86,
    draw(part) {
      part.box(0, 0.03, 0.2, 0.046, 0.07, 0.56, SAND);
      part.box(0, 0.03, 0.64, 0.024, 0.024, 0.36, BLACK);
      part.box(0, 0.01, -0.18, 0.034, 0.08, 0.26, BLACK);
      part.box(0, -0.07, 0.16, 0.034, 0.1, 0.09, SAND);
      part.box(0, -0.07, -0.01, 0.03, 0.11, 0.045, BLACK);
      part.box(0, 0.11, 0.12, 0.05, 0.05, 0.3, BLACK);
    },
  },
};

export const barrelOf = (weapon: string) => GUNS[weapon]?.barrel ?? 0;

/** По одному стволу каждого вида на фигуру: виден тот, что в руке. */
export const createGuns = (scene: Stage) => {
  const bones = Object.entries(GUNS).map(([name, { draw }]) => {
    const bone = scene.bone(HIDDEN);
    scene.mesh({ bone }, draw);
    return { name, bone };
  });
  return (weapon: string, place?: Placement) => {
    for (const { name, bone } of bones) bone.set(name === weapon ? place! : HIDDEN);
  };
};
