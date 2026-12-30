import waterVertexSource from './shaders/water.vert.glsl';
import waterFragmentSource from './shaders/water.frag.glsl';
import lampGlintSource from './shaders/lamp-glint.frag.glsl';
import { fillSlots } from '../../shared/glsl.ts';
import { waveGlsl } from './waves.ts';

export const waterVertex = fillSlots(waterVertexSource, { waves: waveGlsl });

export const waterFragment = fillSlots(waterFragmentSource, { waves: waveGlsl });

export const lampGlintFragment = fillSlots(lampGlintSource, { waves: waveGlsl });
