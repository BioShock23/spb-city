// @ts-nocheck
/** один вызов рисования: вершина это список её атрибутов */
export interface DrawCall {
  layer: string;
  count: number;
  vertices: number[][][];
  uniforms: Record<string, number[]>;
  depth: boolean;
  blend: number[] | null;
}

export interface GlDouble {
  context: object;
  viewport: () => number[] | null;
  take: () => DrawCall[];
}

const SIGNS = { solid: 'uniform vec3 sun', smoke: 'uniform float soft', lens: 'discard', reticle: 'fwidth' };
const CONSTANTS = [
  'VERTEX_SHADER', 'FRAGMENT_SHADER', 'COMPILE_STATUS', 'LINK_STATUS', 'ARRAY_BUFFER', 'STATIC_DRAW', 'DYNAMIC_DRAW', 'FLOAT', 'TRIANGLES',
  'DEPTH_TEST', 'BLEND', 'ONE', 'ONE_MINUS_SRC_ALPHA', 'COLOR_BUFFER_BIT', 'DEPTH_BUFFER_BIT',
];

const layerOf = (sources) => Object.keys(SIGNS).find((name) => sources.includes(SIGNS[name])) ?? 'glow';

/** Поддельный WebGL2: держит состояние, как настоящий, и записывает каждый вызов рисования вместе с этим состоянием. */
export const createGl = ({ brokenShaders = false }: { brokenShaders?: boolean } = {}): GlDouble => {
  const enabled = new Set();
  let [program, vao, buffer, viewport, blend, draws] = [null, null, null, null, null, []];

  const setUniform = (location, value) => {
    if (location.program !== program) throw new Error(`Параметр ${location.name} записан не в ту программу`);
    program.uniforms[location.name] = value;
  };
  const vertexReader = () => {
    const attributes = vao.attributes.map(({ buffer: { data }, ...layout }) => ({ data, ...layout }));
    return (index: number) => attributes.map(({ data, size, stride, offset }) => {
      const start = (stride * index + offset) / 4;
      return Array.from(data.subarray(start, start + size));
    });
  };

  const gl = {
    ...Object.fromEntries(CONSTANTS.map((name, i) => [name, 1 << i])),
    createProgram: () => ({ sources: '', uniforms: {} }),
    createShader: (type) => ({ type }),
    shaderSource: (shader, source) => (shader.source = source),
    compileShader() {},
    getShaderParameter: () => !brokenShaders,
    getShaderInfoLog: () => 'шейдер не собран',
    attachShader: (target, { source }) => (target.sources += source),
    linkProgram: (target) => (target.layer = layerOf(target.sources)),
    getProgramParameter: () => true,
    getProgramInfoLog: () => '',
    getUniformLocation: (target, name) => ({ program: target, name }),
    createVertexArray: () => ({ attributes: [] }),
    createBuffer: () => ({ data: null }),
    bindVertexArray: (value) => (vao = value),
    bindBuffer: (_, value) => (buffer = value),
    bufferData: (_, data) => (buffer.data = data),
    enableVertexAttribArray: (index: number) => (vao.attributes[index] = {}),
    vertexAttribPointer: (index: number, size, type, normalized, stride, offset) => Object.assign(vao.attributes[index], { buffer, size, stride, offset }),
    useProgram: (value) => (program = value),
    uniform1f: setUniform,
    uniform2fv: (location, value) => setUniform(location, [...value]),
    uniform3fv: (location, value) => setUniform(location, [...value]),
    enable: (name) => enabled.add(name),
    disable: (name) => enabled.delete(name),
    blendFunc: (...factors) => (blend = factors),
    viewport: (...area) => (viewport = area),
    clearColor() {},
    clear() {},
    drawArrays(_, first: number, count) {
      const vertexAt = vertexReader();
      draws.push({
        layer: program.layer,
        count,
        get vertices() {
          return Array.from({ length: count }, (_unused, i) => vertexAt(first + i));
        },
        uniforms: { ...program.uniforms },
        depth: enabled.has(gl.DEPTH_TEST),
        blend: enabled.has(gl.BLEND) ? blend : null,
      });
    },
  };

  return {
    context: gl,
    viewport: () => viewport,
    /** Отдаёт накопленные вызовы рисования и начинает запись заново. */
    take() {
      const taken = draws;
      draws = [];
      return taken;
    },
  };
};
