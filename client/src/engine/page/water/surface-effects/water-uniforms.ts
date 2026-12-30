import { DataTexture, Matrix4, Vector4 } from 'three';
import type { MakeUniform } from '../surface-effects.ts';
import type { SharedUniforms } from '../../render/shared-uniforms.ts';
import type { Texture } from 'three';

const makePixelTexture = (r: number, g: number, b: number, a: number) => {
  const texture = new DataTexture(new Uint8Array([r, g, b, a]), 1, 1);
  texture.needsUpdate = true;
  return texture;
};

/** данные шейдера воды; пока текстуры не готовы, рябь ровная, а остальное пустое */
export type WaterUniforms = ReturnType<typeof createWaterUniforms>;

export function createWaterUniforms(globalUniforms: SharedUniforms, makeUniform: MakeUniform) {
  const uniforms = {
    uRip: globalUniforms.uRip,
    uShr: makeUniform<Texture | null>(null),
    uWk: makeUniform<Texture | null>(null),
    uReB: makeUniform<Texture | null>(null),
    uRefl: makeUniform<Texture | null>(null),
    uShO: makeUniform(new Vector4()),
    uWkO: makeUniform(new Vector4()),
    uPn: makeUniform([0, 1, 2, 3].map(() => new Vector4())),
    uPw: makeUniform(new Vector4()),
    uMVP: makeUniform(new Matrix4()),
    uPx: globalUniforms.uPx,
  };
  const flatRippleTexture = makePixelTexture(128, 128, 128, 0);
  const emptyTexture = makePixelTexture(0, 0, 0, 0);
  uniforms.uRip.value = flatRippleTexture;
  uniforms.uShr.value = uniforms.uWk.value = emptyTexture;
  uniforms.uReB.value = uniforms.uRefl.value = emptyTexture;
  return uniforms;
}
