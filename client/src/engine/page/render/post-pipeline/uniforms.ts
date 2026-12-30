import { Matrix4, Vector2, Vector3, Vector4 } from 'three';
import { makeUniform } from '../shared-uniforms.ts';
import type { SharedUniforms } from '../shared-uniforms.ts';
import type { Texture } from 'three';

/** общие для всех проходов постобработки параметры шейдеров */
export type PostUniforms = ReturnType<typeof createPostUniforms>;

export const createPostUniforms = (sharedUniforms: SharedUniforms) => {
  const createMoverSlots = () =>
    Array.from(
      {
        length: 10,
      },
      () => new Vector4(),
    );
  return {
    tD: makeUniform<Texture | null>(null),
    uNF: makeUniform(new Vector2()),
    uPr: makeUniform(new Vector2()),
    uPM: makeUniform(new Matrix4()),
    uPB: makeUniform(new Matrix4()),
    uIV: makeUniform(new Matrix4()),
    uBx: makeUniform(new Vector4()),
    uPV: makeUniform(new Matrix4()),
    uMn: makeUniform(0),
    uMa: makeUniform(createMoverSlots()),
    uMb: makeUniform(createMoverSlots()),
    uMc: makeUniform(createMoverSlots()),
    uWk: makeUniform(
      Array.from(
        {
          length: 64,
        },
        () => new Vector4(),
      ),
    ),
    uVM: makeUniform(new Matrix4()),
    uIM: makeUniform(new Matrix4()),
    uRs: makeUniform(new Vector4()),
    uOs: makeUniform(new Vector4()),
    uJ: makeUniform(new Vector2()),
    uFr: sharedUniforms.uFr,
    uNight: sharedUniforms.uNight,
    uFd: makeUniform(new Vector3()),
    uSu: sharedUniforms.uSun,
    uClA: sharedUniforms.uClA,
    uClB: sharedUniforms.uClB,
    uCa: sharedUniforms.uCa,
    uCb: sharedUniforms.uCb,
    uCx: sharedUniforms.uCx,
    uSuC: sharedUniforms.uSunC,
    uHr2: sharedUniforms.uHr2,
    uHor: sharedUniforms.uHor,
    uGlow: sharedUniforms.uGlow,
    uHz: sharedUniforms.uHz,
    uSp: makeUniform(new Vector3()),
    uFd3: makeUniform(new Vector3()),
    uFdx: makeUniform(new Vector3()),
    uFdy: makeUniform(new Vector3()),
    uSz: makeUniform(new Vector4()),
    uSS: makeUniform(new Vector3()),
    uSN: makeUniform(new Vector3()),
    uLm: makeUniform(
      Array.from(
        {
          length: 32,
        },
        () => new Vector4(),
      ),
    ),
    uLn_: makeUniform(0),
    tAO: makeUniform<Texture | null>(null),
    uAoP: makeUniform(new Vector2()),
    tSH: makeUniform<Texture | null>(null),
    tRF: makeUniform<Texture | null>(null),
    tGI: makeUniform<Texture | null>(null),
    uGz: makeUniform(new Vector4()),
  };
};
