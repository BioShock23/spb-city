// @ts-nocheck
import { SHADER as RETICLE_FRAGMENT } from './aim.ts';
import { REST } from './catalog.ts';
import { SHADER as LENS_FRAGMENT } from './lens-shader.ts';
import { GLOW_FRAGMENT, SOLID, SPRITE_VERTEX } from './shaders.ts';
import { SHADER as SMOKE_FRAGMENT } from './smoke.ts';

const SOLID_LAYOUT = [3, 3, 3];
const SPRITE_LAYOUT = [4, 4, 2];
const SPRITE_VALUES = SPRITE_LAYOUT.reduce((sum, size) => sum + size, 0);
const SOLID_UNIFORMS = ['offset', 'turn', 'shift', 'twist', 'pivot', 'lens', 'sun', 'sunColor', 'sky', 'earth', 'flash'];

const createProgram = (gl, vertex: string, fragment: string) => {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
};

const createBuffer = (gl, data, sizes: number[]) => {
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
export const createRenderer = (canvas) => {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const solid = createProgram(gl, SOLID.vertex, SOLID.fragment);
  const glow = createProgram(gl, SPRITE_VERTEX, GLOW_FRAGMENT);
  const smoke = createProgram(gl, SPRITE_VERTEX, SMOKE_FRAGMENT);
  const reticle = createProgram(gl, SPRITE_VERTEX, RETICLE_FRAGMENT);
  const eyepiece = createProgram(gl, SPRITE_VERTEX, LENS_FRAGMENT);
  const softness = gl.getUniformLocation(smoke, 'soft');
  const uniforms = Object.fromEntries(SOLID_UNIFORMS.map((name) => [name, gl.getUniformLocation(solid, name)]));
  const sprites = createBuffer(gl, null, SPRITE_LAYOUT);

  const drawSprites = (data, { hidden = false, replacing = false } = {}) => {
    if (!data.length) return;
    gl[hidden ? 'enable' : 'disable'](gl.DEPTH_TEST);
    gl[replacing ? 'disable' : 'enable'](gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(sprites.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, sprites.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / SPRITE_VALUES);
  };

  const drawPart = ({ vao, count }, { shift = REST, turn = REST, pivot = REST }) => {
    gl.uniform3fv(uniforms.shift, shift);
    gl.uniform3fv(uniforms.twist, turn);
    gl.uniform3fv(uniforms.pivot, pivot);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };

  return {
    upload: (data) => createBuffer(gl, data, SOLID_LAYOUT),
    clear() {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const [width, height] = [Math.round(innerWidth * ratio), Math.round(innerHeight * ratio)];
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    },
    drawParts(meshes, { offset, turn, parts, lens, light, flash }) {
      gl.useProgram(solid);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.uniform3fv(uniforms.offset, offset);
      gl.uniform3fv(uniforms.turn, turn);
      gl.uniform2fv(uniforms.lens, lens);
      for (const name of ['sun', 'sunColor', 'sky', 'earth']) gl.uniform3fv(uniforms[name], light[name]);
      gl.uniform1f(uniforms.flash, flash);
      for (const [name, part] of Object.entries(parts)) if (part && meshes[name]) drawPart(meshes[name], part);
    },
    drawSmoke(data, soft) {
      gl.useProgram(smoke);
      gl.uniform1f(softness, soft ? 1 : 0);
      drawSprites(data);
    },
    drawReticle(data) {
      gl.useProgram(reticle);
      drawSprites(data, { hidden: true });
    },
    /** Окуляр стирает оружие под собой, поэтому сквозь него видно игру. */
    drawLens(data) {
      gl.useProgram(eyepiece);
      drawSprites(data, { replacing: true });
    },
    /** hidden: свечение не видно там, где его закрывает оружие. */
    drawGlow(data, hidden) {
      gl.useProgram(glow);
      drawSprites(data, { hidden });
    },
  };
};
