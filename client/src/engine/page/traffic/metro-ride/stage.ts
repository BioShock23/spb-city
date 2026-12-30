import { threeClasses } from '../metro-station.ts';
import type { Mesh, Scene, Texture, Vector3 } from 'three';
import type { Uniform } from '../../render/shared-uniforms.ts';
import type { MetroContext } from '../metro-ride.ts';
import type { StationPerson } from '../metro-station/station-mesh-builder.ts';

/** юниформы одной сетки: место, раскрытие дверей и сторона пути */
export interface PlacementUniforms {
  [name: string]: Uniform<unknown>;
  uO: Uniform<Vector3>;
  uDoor: Uniform<number>;
  uFl: Uniform<number>;
}

/** сетка станции, поезда или убранства */
export interface MetroMesh extends Mesh {
  un: PlacementUniforms;
  ppl?: StationPerson[];
}

export type MetroStage = ReturnType<typeof createMetroStage>;

/** сцена метро, две камеры и общие юниформы: их читают и меняют все части метро */
export const createMetroStage = ({ makeUniform, sharedUniforms }: Pick<MetroContext, 'makeUniform' | 'sharedUniforms'>) => {
  const camera = new threeClasses.PerspectiveCamera(70, 1, 0.07, 520);
  const mirrorCamera = camera.clone();
  const vectorUniform = () => makeUniform(new threeClasses.Vector3());
  return {
    scene: undefined! as Scene,
    camera,
    mirrorCamera,
    /** место меша, раскрытие дверей и сторона пути */
    placementUniforms: (trackSide: number): PlacementUniforms => ({
      uO: vectorUniform(),
      uDoor: makeUniform(0),
      uFl: makeUniform(trackSide),
    }),
    trainMeshes: undefined! as MetroMesh[],
    trainPeople: undefined! as StationPerson[],
    stationMeshes: {} as Record<string, MetroMesh>,
    uniforms: {
      uVP: makeUniform(new threeClasses.Matrix4()),
      uCam: vectorUniform(),
      uCa: vectorUniform(),
      uCb: vectorUniform(),
      uRf: makeUniform<Texture | null>(null),
      uSg: makeUniform<Texture | null>(null),
      uEx: makeUniform<Texture | null>(null),
      uLn: makeUniform<Texture | null>(null),
      uRes: makeUniform(new threeClasses.Vector2()),
      uPd: makeUniform(new threeClasses.Vector2()),
      uSh: makeUniform(0),
      uGls: makeUniform(0),
      uOne: makeUniform(0),
      uPt: makeUniform(new threeClasses.Vector4()),
      uFc: vectorUniform(),
      uAc: vectorUniform(),
      uVa: vectorUniform(),
      uWf: vectorUniform(),
      uRb: vectorUniform(),
      uEn: makeUniform<Texture | null>(null),
      uMd: makeUniform<Texture | null>(null),
      uPn: makeUniform<Texture | null>(null),
      uOut: makeUniform(0),
      uSun: sharedUniforms.uSun,
      uSunC: sharedUniforms.uSunC,
      uAmbT: sharedUniforms.uAmbT,
      uAmbB: sharedUniforms.uAmbB,
      uZen: sharedUniforms.uZen,
      uHor: sharedUniforms.uHor,
      uNight: sharedUniforms.uNight,
      uWinter: sharedUniforms.uWinter,
      uI: makeUniform(0),
      uRon: makeUniform(0),
      uClip: makeUniform(0),
      uIn: makeUniform(0),
      uGl: makeUniform(5),
      uEsc: makeUniform(0),
      uEt: makeUniform(0),
    },
  };
};
