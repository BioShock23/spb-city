import { Matrix4 } from 'three';
import type { GameDouble } from './game.ts';
import type { Scene } from '../../src/engine/page/places/scene-engine.ts';
import type { Pose } from '../../src/engine/page/people/pose-library.ts';

/** сцена, которую ставит полиция */
type Place = Pick<Scene, 'x' | 'y' | 'see'> & { build: (stage: object) => unknown };

interface BoneDouble {
  place: unknown;
  set: (next: unknown) => unknown;
}

interface GunDouble {
  man: FigureDouble;
  hold: string;
  boxes: unknown[][];
}

export interface SceneDouble {
  people: FigureDouble[];
  guns: GunDouble[];
  bones: BoneDouble[];
  hasFailed?: boolean;
}

export type FigureDouble = Figure;

class Figure {
  declare look: { x: number; y: number };
  declare x: number;
  declare z: number;
  declare turn: number;
  declare height: number;
  /** поза, в которую поставили последней */
  declare posed: Pose | null;
  declare firstBone: number;

  constructor(look: Figure['look']) {
    this.look = look;
    [this.x, this.z, this.turn, this.height, this.posed] = [look.x, 0, 0, look.y, null];
  }

  at(x: number, z: number, turn: number, height: number) {
    Object.assign(this, { x, z, turn, height });
    return this;
  }

  pose(pose: Pose) {
    this.posed = pose;
    return this;
  }

  /** Все кости там же, где ступни. */
  get boneMatrices() {
    return Array.from({ length: 15 }, () => new Matrix4().makeTranslation(this.x, this.height, this.z));
  }

  hand() {
    return { x: this.x + 0.3, y: this.height + 1.4, z: this.z };
  }
}

const build = (place: Place) => {
  const scene = {
    people: [] as Figure[],
    guns: [] as GunDouble[],
    bones: [] as BoneDouble[],
    man(look: Figure['look']) {
      scene.people.push(new Figure(look));
      return Object.assign(scene.people.at(-1)!, { firstBone: scene.people.length * 10 });
    },
    paintTexture: (width: number, height: number, draw: (canvas: object, width: number, height: number) => unknown) => draw({ fillText() {} }, width, height),
    panel() {},
    bone(place: unknown) {
      const bone: BoneDouble = { place, set: (next: unknown) => (bone.place = next) };
      scene.bones.push(bone);
      return bone;
    },
    mesh({ man, hold }: Omit<GunDouble, 'boxes'>, draw: (proto: object) => void) {
      const boxes: unknown[][] = [];
      draw({ box: (...sizes: unknown[]) => boxes.push(sizes) });
      scene.guns.push({ man, hold, boxes });
    },
    at: (x: number, y: number) => [x - place.x, place.y - y],
    world: (x: number, z: number) => [place.x + x, place.y - z],
  };
  place.build(scene);
  return scene;
};

/** Как движок держит сцены: строит вблизи игрока, выбрасывает дальше 1.4 видимости. */
export const stepScenes = ({ sceneManager: SCN, player: pl }: GameDouble) => {
  for (const entry of SCN.entries) {
    const { description: place, stage: scene } = entry as unknown as { description: Required<Place>; stage: SceneDouble | null };
    const distance = Math.hypot(place.x - pl.x, place.y - pl.y);
    if (!scene && distance < place.see) entry.stage = build(place) as unknown as typeof entry.stage;
    else if (scene && !scene.hasFailed && distance > place.see * 1.4) entry.stage = null;
  }
};
