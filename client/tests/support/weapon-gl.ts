interface BufferDouble {
  data: Float32Array | null;
}

interface Layout {
  buffer: BufferDouble;
  size: number;
  stride: number;
  offset: number;
}

interface ProgramDouble {
  sources: string;
  uniforms: Record<string, unknown>;
  layer: string;
}

interface LocationDouble {
  program: ProgramDouble;
  name: string;
}

interface ShaderDouble {
  type: number;
  source: string;
}

type Constants = Record<'DEPTH_TEST' | 'BLEND', number>;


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

const layerOf = (sources: string) => (Object.keys(SIGNS) as (keyof typeof SIGNS)[]).find((name) => sources.includes(SIGNS[name])) ?? 'glow';

/** Поддельный WebGL2: держит состояние, как настоящий, и записывает каждый вызов рисования вместе с этим состоянием. */
export const createGl = ({ brokenShaders = false }: { brokenShaders?: boolean } = {}): GlDouble => {
  const enabled = new Set<number>();
  let [program, vao, buffer, viewport, blend, draws] = [null, null, null, null, null, []] as unknown as [ProgramDouble, { attributes: Layout[] }, BufferDouble, number[] | null, number[] | null, DrawCall[]];

  const setUniform = (location: LocationDouble, value: unknown) => {
    if (location.program !== program) throw new Error(`Параметр ${location.name} записан не в ту программу`);
    program.uniforms[location.name] = value;
  };
  const vertexReader = () => {
    const attributes = vao.attributes.map(({ buffer: { data }, ...layout }) => ({ data, ...layout }));
    return (index: number) => attributes.map(({ data, size, stride, offset }) => {
      const start = (stride * index + offset) / 4;
      return Array.from(data!.subarray(start, start + size));
    });
  };

  const gl = {
    ...(Object.fromEntries(CONSTANTS.map((name, i) => [name, 1 << i])) as Constants),
    createProgram: () => ({ sources: '', uniforms: {} }),
    createShader: (type: number) => ({ type }),
    shaderSource: (shader: ShaderDouble, source: string) => (shader.source = source),
    compileShader() {},
    getShaderParameter: () => !brokenShaders,
    getShaderInfoLog: () => 'шейдер не собран',
    attachShader: (target: ProgramDouble, { source }: ShaderDouble) => (target.sources += source),
    linkProgram: (target: ProgramDouble) => (target.layer = layerOf(target.sources)),
    getProgramParameter: () => true,
    getProgramInfoLog: () => '',
    getUniformLocation: (target: ProgramDouble, name: string) => ({ program: target, name }),
    createVertexArray: () => ({ attributes: [] }),
    createBuffer: () => ({ data: null }),
    bindVertexArray: (value: typeof vao) => (vao = value),
    bindBuffer: (_: number, value: BufferDouble) => (buffer = value),
    bufferData: (_: number, data: Float32Array) => (buffer.data = data),
    enableVertexAttribArray: (index: number) => (vao.attributes[index] = {} as Layout),
    vertexAttribPointer: (index: number, size: number, type: number, normalized: boolean, stride: number, offset: number) => Object.assign(vao.attributes[index], { buffer, size, stride, offset }),
    useProgram: (value: ProgramDouble) => (program = value),
    uniform1f: setUniform,
    uniform2fv: (location: LocationDouble, value: Iterable<number>) => setUniform(location, [...value]),
    uniform3fv: (location: LocationDouble, value: Iterable<number>) => setUniform(location, [...value]),
    enable: (name: number) => enabled.add(name),
    disable: (name: number) => enabled.delete(name),
    blendFunc: (...factors: number[]) => (blend = factors),
    viewport: (...area: number[]) => (viewport = area),
    clearColor() {},
    clear() {},
    drawArrays(_: number, first: number, count: number) {
      const vertexAt = vertexReader();
      draws.push({
        layer: program.layer,
        count,
        get vertices() {
          return Array.from({ length: count }, (_unused, i) => vertexAt(first + i));
        },
        uniforms: { ...program.uniforms } as DrawCall['uniforms'],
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
