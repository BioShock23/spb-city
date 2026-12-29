const BLACK = [0.016, 0.016, 0.019, 0.1];
const STEEL = [0.05, 0.05, 0.055, 0.3];
const SAND = [0.32, 0.22, 0.1, 0.1];
const WOOD = [0.16, 0.06, 0.02, 0.1];
const HIDDEN = { s: 0 };

/** Ствол смотрит вдоль z, рукоять в начале координат. */
const GUNS = {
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
};

export const barrelOf = (weapon) => GUNS[weapon]?.barrel ?? 0;

/** По одному стволу каждого вида на фигуру: виден тот, что в руке. */
export const createGuns = (scene) => {
  const bones = Object.entries(GUNS).map(([name, { draw }]) => {
    const bone = scene.bone(HIDDEN);
    scene.mesh({ bone }, draw);
    return { name, bone };
  });
  return (weapon, place) => {
    for (const { name, bone } of bones) bone.set(name === weapon ? place : HIDDEN);
  };
};
