import { waterFragment, waterVertex } from '../water/shaders.js';
import { commonLibGlsl, commonUniformsGlsl } from './common.js';
import { wallFragment, wallVertex } from './wall.js';
import { genericFragment, genericVertex, instancedFragment, instancedSimpleFragment, instancedVertex } from './main.js';
import { skyFragmentExport, skyVertex } from './screen-quad.js';
import { ambientOcclusionFragment, occlusionBlurFragment, screenVertex } from './postprocess.js';
import { farCityVertex, farGroundFragment } from './far.js';
import { fireworkFragment, fireworkVertex } from './fireworks.js';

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
