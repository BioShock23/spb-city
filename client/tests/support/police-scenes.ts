// @ts-nocheck
import type { GameDouble } from './game.ts';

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
    people: [],
    guns: [],
    bones: [],
    man(look) {
      scene.people.push(new Figure(look));
      return Object.assign(scene.people.at(-1), { firstBone: scene.people.length * 10 });
    },
    paintTexture: (width, height, draw) => draw({ fillText() {} }, width, height),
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
    at: (x: number, y: number) => [x - place.x, place.y - y],
    world: (x, z: number) => [place.x + x, place.y - z],
  };
  place.build(scene);
  return scene;
};

/** Как движок держит сцены: строит вблизи игрока, выбрасывает дальше 1.4 видимости. */
export const stepScenes = ({ sceneManager: SCN, player: pl }: GameDouble) => {
  for (const entry of SCN.entries) {
    const { description: place, stage: scene } = entry;
    const distance = Math.hypot(place.x - pl.x, place.y - pl.y);
    if (!scene && distance < place.see) entry.stage = build(place);
    else if (scene && !scene.hasFailed && distance > place.see * 1.4) entry.stage = null;
  }
};
