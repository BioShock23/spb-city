import reticleFragment from './shaders/reticle.frag.glsl';
import { REST } from './catalog.ts';
import lensFragment from './shaders/lens.frag.glsl';
import { SOLID } from './shaders.ts';
import glowFragment from './shaders/glow.frag.glsl';
import spriteVertex from './shaders/sprite.vert.glsl';
import smokeFragment from './smoke/shaders/smoke.frag.glsl';
import type { GunLight } from './light.ts';
import type { PartPlace } from './parts.ts';
import type { Held } from './projection.ts';

export type GunRenderer = NonNullable<ReturnType<typeof createRenderer>>;

/** деталь на видеокарте */
export type MeshBuffer = ReturnType<typeof createBuffer>;

interface DrawnParts extends Held {
  /** null: деталь не видна */
  parts: Record<string, PartPlace | null>;
  lens: number[];
  light: GunLight;
  flash: number;
}

const SOLID_LAYOUT = [3, 3, 3];
const SPRITE_LAYOUT = [4, 4, 2];
const SPRITE_VALUES = SPRITE_LAYOUT.reduce((sum, size) => sum + size, 0);
const SOLID_UNIFORMS = ['offset', 'turn', 'shift', 'twist', 'pivot', 'lens', 'sun', 'sunColor', 'sky', 'earth', 'flash'];

const createProgram = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as [number, string][]) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader)!);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)!);
  return program;
};

const createBuffer = (gl: WebGL2RenderingContext, data: number[] | null, sizes: number[]) => {
  const vao = gl.createVertexArray();
  const vbo = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  if (data) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const stride = sizes.reduce((sum, size) => sum + size, 0);
  let start = 0;
  sizes.forEach((size: number, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, start * 4);
    start += size;
  });
  return { vao, vbo, count: data ? data.length / stride : 0 };
};

/** Рисует оружие поверх игры на своём холсте. Без WebGL2 отдаёт null. */
export const createRenderer = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const solid = createProgram(gl, SOLID.vertex, SOLID.fragment);
  const glow = createProgram(gl, spriteVertex, glowFragment);
  const smoke = createProgram(gl, spriteVertex, smokeFragment);
  const reticle = createProgram(gl, spriteVertex, reticleFragment);
  const eyepiece = createProgram(gl, spriteVertex, lensFragment);
  const softness = gl.getUniformLocation(smoke, 'soft');
  const uniforms = Object.fromEntries(SOLID_UNIFORMS.map((name) => [name, gl.getUniformLocation(solid, name)]));
  const sprites = createBuffer(gl, null, SPRITE_LAYOUT);

  const drawSprites = (data: number[], { hidden = false, replacing = false } = {}) => {
    if (!data.length) return;
    gl[hidden ? 'enable' : 'disable'](gl.DEPTH_TEST);
    gl[replacing ? 'disable' : 'enable'](gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(sprites.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, sprites.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / SPRITE_VALUES);
  };

  const drawPart = ({ vao, count }: MeshBuffer, { shift = REST, turn = REST, pivot = REST }: PartPlace) => {
    gl.uniform3fv(uniforms.shift, shift);
    gl.uniform3fv(uniforms.twist, turn);
    gl.uniform3fv(uniforms.pivot, pivot);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };

  return {
    upload: (data: number[]) => createBuffer(gl, data, SOLID_LAYOUT),
    clear() {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const [width, height] = [Math.round(innerWidth * ratio), Math.round(innerHeight * ratio)];
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    },
    drawParts(meshes: Record<string, MeshBuffer>, { offset, turn, parts, lens, light, flash }: DrawnParts) {
      gl.useProgram(solid);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.uniform3fv(uniforms.offset, offset);
      gl.uniform3fv(uniforms.turn, turn);
      gl.uniform2fv(uniforms.lens, lens);
      for (const name of ['sun', 'sunColor', 'sky', 'earth'] as const) gl.uniform3fv(uniforms[name], light[name]);
      gl.uniform1f(uniforms.flash, flash);
      for (const [name, part] of Object.entries(parts)) if (part && meshes[name]) drawPart(meshes[name], part);
    },
    drawSmoke(data: number[], soft: boolean) {
      gl.useProgram(smoke);
      gl.uniform1f(softness, soft ? 1 : 0);
      drawSprites(data);
    },
    drawReticle(data: number[]) {
      gl.useProgram(reticle);
      drawSprites(data, { hidden: true });
    },
    /** Окуляр стирает оружие под собой, поэтому сквозь него видно игру. */
    drawLens(data: number[]) {
      gl.useProgram(eyepiece);
      drawSprites(data, { replacing: true });
    },
    /** hidden: свечение не видно там, где его закрывает оружие. */
    drawGlow(data: number[], hidden?: boolean) {
      gl.useProgram(glow);
      drawSprites(data, { hidden });
    },
  };
};
