// @ts-nocheck
import { AddEquation, CustomBlending, DoubleSide, GLSL3, MaxEquation, OneFactor, RawShaderMaterial } from 'three';
import {
  rippleTextureFragment,
  shoreMapFragment,
  shoreMapVertex,
  verticalBlurFragment,
  wakeFieldFragment,
  wakeFieldVertex,
} from '../shaders.ts';

const makeMaterial = (vertexShader: string, fragmentShader: string, materialUniforms, overrides = {}) =>
  new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    uniforms: materialUniforms,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
    ...overrides,
  });
const maxBlending = {
  blending: CustomBlending,
  blendEquation: MaxEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  transparent: true,
};

/** материалы проходов: рябь, карта берегов, кильватер, размытие отражения */
export function createPassMaterials({ uniforms, globalUniforms, makeUniform, makeScreenMaterial }) {
  const rippleBakeMaterial = makeScreenMaterial(rippleTextureFragment, {});
  const shoreMaterial = makeMaterial(
    shoreMapVertex,
    shoreMapFragment,
    {
      uO: uniforms.uShO,
    },
    maxBlending,
  );
  const wakeMaterial = makeMaterial(
    wakeFieldVertex,
    wakeFieldFragment,
    {
      uO: uniforms.uWkO,
      uT: globalUniforms.uTime,
      uRip: uniforms.uRip,
    },
    {
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      transparent: true,
    },
  );
  const blurMaterial = makeScreenMaterial(verticalBlurFragment, {
    tA: makeUniform(null),
    uS: makeUniform(0.1),
  });
  return { rippleBakeMaterial, shoreMaterial, wakeMaterial, blurMaterial };
}
