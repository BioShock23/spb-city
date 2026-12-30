import type { BufferAttribute, IUniform, InterleavedBuffer, Texture } from 'three';

/** Внутренности three, которых нет в его описании типов: на них опирается пачечная отрисовка. */

/** Один uniform собранной программы: умеет записать значение в видеокарту и помнит последнее записанное. */
export interface ProgramUniform {
  id: string;
  type: number;
  addr: WebGLUniformLocation;
  size?: number;
  seq?: ProgramUniform[];
  cache: number[] | Float64Array;
  setValue(gl: WebGL2RenderingContext, value: unknown, textures: ThreeTextures): void;
  /** наша отметка: версия общего значения, которая уже записана */
  gt?: number;
}

export type UniformMap = { [name: string]: IUniform };

export interface ThreeTextures {
  resetTextureUnits(): void;
  allocateTextureUnit(): number;
}

export type UploadUniforms = (gl: WebGL2RenderingContext, uniformList: ProgramUniform[], values: UniformMap, textures: ThreeTextures) => void;

export interface ProgramUniforms {
  map: { [name: string]: ProgramUniform };
  constructor: { upload: UploadUniforms };
}

export interface ThreeProgram {
  id: number;
  name: string;
  program: WebGLProgram;
  isReady(): boolean;
  getUniforms(): ProgramUniforms;
  getAttributes(): { [name: string]: { location: number } };
  /** наша отметка: uniforms и атрибуты уже прочитаны */
  u_?: number;
}

/** Что three хранит про материал: renderer.properties.get(material) */
export interface MaterialProps {
  currentProgram: ThreeProgram;
  uniformsList: ProgramUniform[];
  uniforms: UniformMap;
  needsLights: boolean;
  __version: number;
}

/** Что three хранит про текстуру: renderer.properties.get(texture) */
export interface TextureProps {
  __webglTexture?: WebGLTexture | null;
  __version?: number;
}

export type AnyTexture = Texture & { version: number };

/** Массив, лежащий в видеокарте, с нашими отметками о том, что туда уже ушло. */
export type UploadedBuffer = (BufferAttribute | InterleavedBuffer) & {
  isInstancedBufferAttribute?: boolean;
  isInstancedInterleavedBuffer?: boolean;
  /** наш массив, который сам освобождает память */
  own?: boolean | number;
  upV?: number;
  upN?: number;
  tv?: number;
};
