import seaMistVertexSource from './shaders/sea-mist.vert.glsl';
import { fillSlots } from '../../../shared/glsl.ts';

import { waveGlsl } from '../waves.ts';

export const seaMistVertex = fillSlots(seaMistVertexSource, { waves: waveGlsl });
