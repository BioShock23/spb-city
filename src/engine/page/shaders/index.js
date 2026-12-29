import { waterFragment, waterVertex } from '../water/shaders.js';
import { commonLibGlsl, commonUniformsGlsl } from './common.js';
import { wallFragment, wallVertex } from './wall.js';
import { genericFragment, genericVertex, instancedFragment, instancedSimpleFragment, instancedVertex } from './main.js';
import { skyFragmentExport, skyVertex } from './screen-quad.js';
import { ambientOcclusionFragment, occlusionBlurFragment, screenVertex } from './postprocess.js';
import { farCityVertex, farGroundFragment } from './far.js';
import { fireworkFragment, fireworkVertex } from './fireworks.js';

export const shaderSources = {
  AO_F: ambientOcclusionFragment,
  BL_F: occlusionBlurFragment,
  COMMON: commonUniformsGlsl,
  FAR_F: farGroundFragment,
  FAR_V: farCityVertex,
  FS_V: screenVertex,
  FW_F: fireworkFragment,
  FW_V: fireworkVertex,
  GEN_F: genericFragment,
  GEN_V: genericVertex,
  INS_F: instancedFragment,
  INS_PF: instancedSimpleFragment,
  INS_V: instancedVertex,
  LIB: commonLibGlsl,
  SKY_F: skyFragmentExport,
  SKY_V: skyVertex,
  WALL_F: wallFragment,
  WALL_V: wallVertex,
  WAT_F: waterFragment,
  WAT_V: waterVertex,
};
