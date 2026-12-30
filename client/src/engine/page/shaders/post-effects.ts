import atmosphereCompositeSource from './post-effects/atmosphere-composite.frag.glsl';
import compositeSource from './post-effects/composite.frag.glsl';
import { fillSlots } from '../../shared/glsl.ts';

/** строит сборку кадра с дымкой и эффектами */
export const makeAtmosphereCompositeFragment = (defines: string) => fillSlots(atmosphereCompositeSource, { effects: defines });

/** фрагментный шейдер финальной сборки кадра */
export const compositeFragment = (defines: string) => fillSlots(compositeSource, { effects: defines });
