import metroVertexSource from './shaders/metro.vert.glsl';
import metroFragmentSource from './shaders/metro.frag.glsl';
import { withDefines } from '../../shared/glsl.ts';
import { ESCALATOR_SLOPE } from './metro-station/kit.ts';

export const metroVertexHighp = withDefines(metroVertexSource, { ESCALATOR_SLOPE });

export const metroFragment = withDefines(metroFragmentSource, { ESCALATOR_SLOPE });
