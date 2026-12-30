import litePeopleSource from './lite/lite-people.frag.glsl';
import liteLightGlsl from './lite/lite-light.glsl';
import slowLightGlsl from './lite/slow-light.glsl';
import liteFoliageSource from './lite/lite-foliage.frag.glsl';
import liteDecalSource from './lite/lite-decal.frag.glsl';
import { fillSlots } from '../../shared/glsl.ts';

export const litePeopleFragment = fillSlots(litePeopleSource, { light: liteLightGlsl });

export const slowPeopleFragment = fillSlots(litePeopleSource, { light: slowLightGlsl });

/** строит лёгкий шейдер листвы из обычного */
export const makeLiteFoliageFragment = (source: string) => source.slice(0, source.indexOf('/* fr:')) + '\n' + liteFoliageSource;

/** вырезает разметку из общего шейдера в лёгкий */
export const makeLiteDecalFragment = (source: string, decalGlsl: string) => {
  const start = source.indexOf(' else if(m==5){');
  const end = source.indexOf('#elif defined(LM)', start);
  if (start < 0 || end < 0) {
    throw Error('PF_DEC');
  }
  return fillSlots(liteDecalSource, { roadDecals: decalGlsl, markings: source.slice(start, end) });
};
