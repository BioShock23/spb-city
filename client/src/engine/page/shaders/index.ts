import { waterFragment, waterVertex } from '../water/shaders.ts';
import { commonLibGlsl, commonUniformsGlsl } from './common.ts';
import { wallFragment, wallVertex } from './wall.ts';
import { genericFragment, genericVertex, instancedFragment, instancedSimpleFragment, instancedVertex } from './main.ts';
import { skyFragmentExport, skyVertex } from './screen-quad.ts';
import { ambientOcclusionFragment, occlusionBlurFragment, screenVertex } from './postprocess.ts';
import { farCityVertex, farGroundFragment } from './far.ts';
import { fireworkFragment, fireworkVertex } from './fireworks.ts';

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
  skyFragment: skyFragmentExport,
  skyVertex,
  wallFragment,
  wallVertex,
  waterFragment,
  waterVertex,
};
