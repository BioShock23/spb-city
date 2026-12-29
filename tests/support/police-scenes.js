class Figure {
  constructor(look) {
    this.look = look;
    [this.x, this.z, this.turn, this.height, this.posed] = [look.x, 0, 0, look.y, null];
  }

  at(x, z, turn, height) {
    Object.assign(this, { x, z, turn, height });
    return this;
  }

  pose(pose) {
    this.posed = pose;
    return this;
  }

  hand() {
    return { x: this.x + 0.3, y: this.height + 1.4, z: this.z };
  }
}

const build = (place) => {
  const scene = {
    men: [],
    guns: [],
    bones: [],
    man(look) {
      scene.men.push(new Figure(look));
      return Object.assign(scene.men.at(-1), { k0: scene.men.length * 10 });
    },
    tex: (width, height, draw) => draw({ fillText() {} }, width, height),
    panel() {},
    bone(place) {
      const bone = { place, set: (next) => (bone.place = next) };
      scene.bones.push(bone);
      return bone;
    },
    mesh({ man, hold }, draw) {
      const boxes = [];
      draw({ box: (...sizes) => boxes.push(sizes) });
      scene.guns.push({ man, hold, boxes });
    },
    at: (x, y) => [x - place.x, place.y - y],
    world: (x, z) => [place.x + x, place.y - z],
  };
  place.build(scene);
  return scene;
};

/** Как движок держит сцены: строит вблизи игрока, выбрасывает дальше 1.4 видимости. */
export const stepScenes = ({ SCN, pl }) => {
  for (const entry of SCN.L) {
    const { d: place, S: scene } = entry;
    const distance = Math.hypot(place.x - pl.x, place.y - pl.y);
    if (!scene && distance < place.see) entry.S = build(place);
    else if (scene && !scene.bad && distance > place.see * 1.4) entry.S = null;
  }
};
