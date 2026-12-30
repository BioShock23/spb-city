import vertexLightingGlsl from './far-lite/vertex-lighting.glsl';
import farFacadeVertexSource from './far-lite/far-facade.vert.glsl';
import farDetailVertexSource from './far-lite/far-detail.vert.glsl';
import farDetailFragmentSource from './far-lite/far-detail.frag.glsl';
import { fillSlots } from '../../shared/glsl.ts';
import commonLibGlsl from './common/common-lib.glsl';
import wallFragment from './wall.frag.glsl';
import genericFragment from './surface/generic.frag.glsl';

const extractGlslFunction = (source: string, signature: string) => {
  const start = source.indexOf(signature);
  if (start < 0) {
    throw Error('pho_far: ' + signature);
  }
  let i = source.indexOf('{', start);
  let depth = 0;
  for (; i < source.length; i++) {
    if (source[i] == '{') {
      depth++;
    } else if (source[i] == '}' && !--depth) {
      break;
    }
  }
  return (
    source.slice(start, i + 1) +
    `
`
  );
};

const pickFacadeFunction = (signature: string) => extractGlslFunction(wallFragment, signature);

const pickDetailFunction = (signature: string) => extractGlslFunction(genericFragment, signature);

const pickCommonFunction = (signature: string) => extractGlslFunction(commonLibGlsl, signature);

const sliceBetween = (source: string, fromMarker: string, toMarker: string) => source.slice(source.indexOf(fromMarker), source.indexOf(toMarker));

const vertexLightingChunk = fillSlots(vertexLightingGlsl, {
  commonFunctions: [
    'float h1(float p)',
    'float h2(vec2 p)',
    'vec3 lin(vec3 c)',
    'vec3 sky(vec3 d)',
    'void amb_(vec3 P,vec3 N)',
    'vec3 lamps0(vec3 P,vec3 N)',
    'vec3 env(vec3 r)',
  ]
    .map(pickCommonFunction)
    .join(''),
});

const cloudUniformDeclarations = commonLibGlsl.match(/uniform[^;]*uCl[^;]*;/g) || [];

/** вершинный шейдер упрощённых фасадов */
export const farFacadeVertex = fillSlots(farFacadeVertexSource, {
  cloudUniforms: cloudUniformDeclarations.join(''),
  vertexLighting: vertexLightingChunk,
  cloudShadow: pickCommonFunction('float cSh(vec3 P)'),
  facadeLayout: sliceBetween(wallFragment, 'float H,L,st', '// жилые дома'),
  staircaseWindows: pickFacadeFunction('bool stc(float i)'),
  otherBuildings: sliceBetween(wallFragment, 'float k_=0.,rs_', 'void winK'),
});

export const farDetailVertex = fillSlots(farDetailVertexSource, {
  cloudUniforms: cloudUniformDeclarations.join(''),
  vertexLighting: vertexLightingChunk,
  commonFunctions: [
    'float cSh(vec3 P)',
    'float spec1(vec3 N,vec3 V,float ro,float f0)',
    'vec3 metalE(vec3 c,vec3 N,vec3 r,vec3 e,float S,vec3 L)',
    'vec3 metalS(vec3 c,vec3 N,vec3 V,float ro,float S,vec3 L)',
  ]
    .map(pickCommonFunction)
    .join(''),
});

/** фрагментный шейдер упрощённой мелочи */
export const farDetailFragment = fillSlots(farDetailFragmentSource, {
  pavingFunctions: ['float jn(float x', 'float jn2(vec2 q', 'vec3 palace(', 'vec3 slab('].map(pickDetailFunction).join(''),
});
