import { waterFragment, waterVertex } from '../water/shaders.ts';
import commonLibGlsl from './common/common-lib.glsl';
import commonUniformsGlsl from './common/common-uniforms.glsl';
import wallFragment from './wall.frag.glsl';
import wallVertex from './wall.vert.glsl';
import genericFragment from './surface/generic.frag.glsl';
import genericVertex from './surface/generic.vert.glsl';
import instancedFragment from './surface/instanced.frag.glsl';
import instancedSimpleFragment from './surface/instanced-simple.frag.glsl';
import instancedVertex from './surface/instanced.vert.glsl';
import skyVertex from './sky.vert.glsl';
import skyFragment from './sky.frag.glsl';
import ambientOcclusionFragment from './postprocess/ambient-occlusion.frag.glsl';
import occlusionBlurFragment from './postprocess/occlusion-blur.frag.glsl';
import screenVertex from './postprocess/screen.vert.glsl';
import farCityVertex from './far-city.vert.glsl';
import farGroundFragment from './far-ground.frag.glsl';
import fireworkFragment from './firework.frag.glsl';
import fireworkVertex from './firework.vert.glsl';

export const shaderSources = {
  ambientOcclusionFragment,
  occlusionBlurFragment,
  commonUniforms: commonUniformsGlsl,
  farGroundFragment,
  farCityVertex,
  fullscreenVertex: screenVertex,
  fireworkFragment,
  fireworkVertex,
  genericFragment,
  genericVertex,
  instancedFragment,
  instancedSimpleFragment,
  instancedVertex,
  commonLibrary: commonLibGlsl,
  skyFragment,
  skyVertex,
  wallFragment,
  wallVertex,
  waterFragment,
  waterVertex,
};
