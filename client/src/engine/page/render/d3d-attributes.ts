// @ts-nocheck
import { BufferAttribute, BufferGeometry, IntType } from 'three';

const INTEGER_ATTRIBUTES = {
  aP: 'i',
  aN: 'i',
  aT: 'i',
  aE: 'i',
  aK: 'u',
  aY: 'u',
  aC: 'u',
  aF: 'u',
  aH: 'u',
  aB: 'u',
};

const FIXED_POINT_SCALE = 1024;

const isIntegerArray = (array) => array && !(array instanceof Float32Array) && !(array instanceof Float64Array);

let isDirect3D = false;

/** на Direct3D объявляет целые атрибуты как целые */
export function enableD3dIntegerAttributes(renderer: WebGLRenderer) {
  const gl = renderer.getContext();
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  isDirect3D = /Direct3D|D3D1/.test(String(gl.getParameter(debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  if (!isDirect3D) {
    return false;
  }
  const geometryProto = BufferGeometry.prototype;
  const originalSetAttribute = geometryProto.setAttribute;
  geometryProto.setAttribute = function (attributeName, attribute) {
    if (
      INTEGER_ATTRIBUTES[attributeName] &&
      !attribute.normalized &&
      !attribute.isInterleavedBufferAttribute &&
      isIntegerArray(attribute.array)
    ) {
      attribute.gpuType = IntType;
    }
    return originalSetAttribute.call(this, attributeName, attribute);
  };
  return true;
}

export const rewriteShaderIntegerInputs = (source: string) =>
  isDirect3D
    ? source.replace(/\bin vec([234]) ([a-zA-Z, ]+);/g, (_match, size, names: string) => {
        let declarations = '';
        let defines = '';
        for (const attributeName of names.split(',').map((part: string) => part.trim())) {
          const kind = INTEGER_ATTRIBUTES[attributeName];
          if (kind) {
            declarations += `in ${kind == 'u' ? 'u' : 'i'}vec${size} ${attributeName};`;
            defines += `
#define ${attributeName} vec${size}(${attributeName})
`;
          } else {
            declarations += `in vec${size} ${attributeName};`;
          }
        }
        return declarations + defines;
      })
    : source;

/** переводит дробные координаты мелочи в целые */
export function toFixedPointGeometry(geometry, uniforms, shaderSource) {
  if (
    !isDirect3D ||
    !shaderSource.includes(`#define LM
`) ||
    !(geometry.attributes.aP && geometry.attributes.aP.array instanceof Float32Array)
  ) {
    return uniforms;
  }
  for (const [attributeName, itemSize] of [
    ['aP', 4],
    ['aT', 2],
  ]) {
    const attribute = geometry.attributes[attributeName];
    if (!attribute) {
      continue;
    }
    const source = attribute.array;
    const fixed = new Int32Array(source.length);
    for (let i = 0; i < source.length; i++) {
      fixed[i] = Math.round(itemSize == 4 && (i & 3) == 3 ? source[i] : source[i] * FIXED_POINT_SCALE);
    }
    const converted = new BufferAttribute(fixed, itemSize);
    if (attribute.onUploadCallback) {
      converted.onUploadCallback = attribute.onUploadCallback;
    }
    geometry.setAttribute(attributeName, converted);
  }
  return {
    ...uniforms,
    uS: {
      value: uniforms.uS.value / FIXED_POINT_SCALE,
    },
  };
}
