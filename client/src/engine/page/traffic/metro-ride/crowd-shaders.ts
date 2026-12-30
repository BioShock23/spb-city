import metroCrowdLightingGlsl from './shaders/metro-crowd-lighting.glsl';
import metroCrowdHeaderGlsl from './shaders/metro-crowd-header.glsl';
import { fillSlots, withDefines } from '../../../shared/glsl.ts';
import { ESCALATOR_SLOPE } from '../metro-station/kit.ts';
import metroFragmentSource from '../shaders/metro.frag.glsl';

export type CrowdShaders = ReturnType<typeof createCrowdShaders>;

/** добавляет к шейдерам прохожих свет метро: лампы станции вместо солнца и уличных фонарей */
export const createCrowdShaders = () => {
  const lampShaderChunk = metroFragmentSource.slice(
    metroFragmentSource.indexOf(' if(m==20||m==22'),
    metroFragmentSource.indexOf(' if((m==6||m==23)&&uIn<.5)'),
  );
  const lightingHeader = withDefines(fillSlots(metroCrowdLightingGlsl, { stationLamps: lampShaderChunk }), { ESCALATOR_SLOPE });
  return {
    vertex: (source: string) => metroCrowdHeaderGlsl + source,
    fragment: (source: string) => metroCrowdHeaderGlsl + lightingHeader + source,
  };
};
