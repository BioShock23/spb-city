export const samplerTypesOf = (gl: WebGL2RenderingContext) =>
  new Set<number>([
    gl.SAMPLER_2D,
    gl.SAMPLER_3D,
    gl.SAMPLER_CUBE,
    gl.SAMPLER_2D_SHADOW,
    gl.SAMPLER_2D_ARRAY,
    gl.SAMPLER_2D_ARRAY_SHADOW,
    gl.SAMPLER_CUBE_SHADOW,
    gl.INT_SAMPLER_2D,
    gl.UNSIGNED_INT_SAMPLER_2D,
    gl.INT_SAMPLER_3D,
    gl.UNSIGNED_INT_SAMPLER_3D,
    gl.INT_SAMPLER_2D_ARRAY,
    gl.UNSIGNED_INT_SAMPLER_2D_ARRAY,
  ]);

/** сколько чисел занимает значение каждого типа */
export const floatSizesOf = (gl: WebGL2RenderingContext): Record<number, number> => ({
  [gl.FLOAT]: 1,
  [gl.FLOAT_VEC2]: 2,
  [gl.FLOAT_VEC3]: 3,
  [gl.FLOAT_VEC4]: 4,
  [gl.FLOAT_MAT4]: 16,
});
