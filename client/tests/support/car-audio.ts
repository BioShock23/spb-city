// @ts-nocheck
import { readFileSync } from 'node:fs';

export interface ParamDouble {
  value: number;
  calls: { value: number; at: number; time: number }[];
  goal: number;
}

export interface MotorProcessor {
  process(inputs: unknown[], outputs: Float32Array[][], parameters: Record<string, number[]>): boolean;
}

/** узел звука: у каждого вида заполнены только свои поля, тест знает, какой узел взял */
export interface SoundNode {
  kind: string;
  type: string;
  links: SoundNode[];
  buffer: { file: string };
  started: number[];
  stopped: number;
  loop: boolean;
  loopStart: number;
  loopEnd: number;
  gain: ParamDouble;
  frequency: ParamDouble;
  Q: ParamDouble;
  pan: ParamDouble;
  playbackRate: ParamDouble;
  threshold: ParamDouble;
  knee: ParamDouble;
  ratio: ParamDouble;
  attack: ParamDouble;
  release: ParamDouble;
  parameters: Map<string, ParamDouble>;
  processor: MotorProcessor;
}

export interface MotorSound {
  exhaust: number[];
  intake: number[];
  alive: boolean;
}

export interface AudioDouble {
  context: AudioContext & { currentTime: number };
  destination: AudioNode & SoundNode;
  nodes: SoundNode[];
  blobs: Map<string, Blob>;
  requested: string[];
  path: (node: SoundNode, output?: number) => SoundNode[];
  sources: (file: string) => SoundNode[];
  motor: () => SoundNode;
  loudness: (node: SoundNode, output?: number) => number;
  tone: (node: SoundNode, output?: number) => number;
}

const sounds = new URL('../../sounds/', import.meta.url);

const createParam = (value = 0) => ({
  value,
  calls: [],
  get goal() {
    return this.calls.at(-1)?.value ?? this.value;
  },
  setTargetAtTime(target, at, time) {
    this.calls.push({ value: target, at, time });
  },
  setValueAtTime(target, at) {
    this.calls.push({ value: target, at, time: 0 });
  },
  cancelScheduledValues() {
    this.calls = [];
  },
});

/** Поддельный звук: ничего не играет, но помнит узлы, соединения и заданные значения. Процессор мотора выполняется по-настоящему. */
export const createAudio = ({ sampleRate = 8000, missing = [] }: { sampleRate?: number; missing?: string[] } = {}): AudioDouble => {
  const processors = new Map();
  const blobs = new Map();
  const nodes = [];
  const requested = [];

  const createNode = (kind: string, params = {}) => {
    const node = {
      kind,
      links: [],
      ...Object.fromEntries(Object.entries(params).map(([name, value]) => [name, createParam(value)])),
      connect(target, output = 0) {
        node.links[output] = target;
        return target;
      },
    };
    nodes.push(node);
    return node;
  };

  class AudioWorkletProcessor {
    port = { onmessage: null, postMessage() {} };
  }

  const destination = createNode('destination');
  const context = {
    currentTime: 0,
    sampleRate,
    destination,
    createGain: () => createNode('gain', { gain: 1 }),
    createBiquadFilter: () => createNode('filter', { frequency: 350, Q: 1, gain: 0 }),
    createStereoPanner: () => createNode('panner', { pan: 0 }),
    createDynamicsCompressor: () => createNode('compressor', { threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25 }),
    createBufferSource: () => Object.assign(createNode('source', { playbackRate: 1 }), {
      start(...started) {
        this.started = started;
      },
      stop(stopped) {
        this.stopped = stopped;
      },
    }),
    decodeAudioData: async ({ file }) => ({ file, getChannelData: () => new Float32Array(sampleRate * 50).fill(0.5) }),
    audioWorklet: {
      async addModule(link) {
        const code = await blobs.get(link).text();
        const register = (name, Processor) => processors.set(name, Processor);
        new Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate', code)(AudioWorkletProcessor, register, sampleRate);
      },
    },
  };

  globalThis.AudioWorkletNode = class {
    constructor(_, name, options) {
      const Processor = processors.get(name);
      const processor = new Processor();
      const parameters = Processor.parameterDescriptors.map((entry) => [entry.name, createParam(entry.defaultValue)]);
      Object.assign(this, createNode('worklet'), { options, processor, parameters: new Map(parameters) });
      this.port = { postMessage: (data) => processor.port.onmessage({ data }) };
      nodes[nodes.length - 1] = this;
    }

    connect(target, output = 0) {
      this.links[output] = target;
      return target;
    }
  };
  URL.createObjectURL = (blob) => {
    const link = `blob:${blobs.size}`;
    blobs.set(link, blob);
    return link;
  };
  URL.revokeObjectURL = (link) => blobs.delete(link);
  globalThis.fetch = async (path) => {
    const file = path.split('/').at(-1);
    requested.push(path);
    if (missing.includes(file)) return { ok: false, status: 404 };
    return { ok: true, status: 200, arrayBuffer: async () => ({ file }), json: async () => JSON.parse(readFileSync(new URL(file, sounds), 'utf8')) };
  };

  const path = (node, output = 0) => {
    const steps = [];
    for (let at = node.links[output]; at; at = at.links[0]) steps.push(at);
    return steps;
  };

  return {
    context,
    destination,
    nodes,
    blobs,
    requested,
    path,
    sources: (file) => nodes.filter((node) => node.kind === 'source' && node.started && node.buffer.file === file),
    motor: () => nodes.findLast((node) => node.kind === 'worklet'),
    /** Итоговая громкость на пути до выхода: произведение всех усилителей. */
    loudness: (node, output) => path(node, output).reduce((level, step) => (step.kind === 'gain' ? level * step.gain.goal : level), 1),
    /** Самый глухой фильтр низких частот на пути до выхода. */
    tone: (node, output) => Math.min(...path(node, output).filter((step) => step.type === 'lowpass').map((step) => step.frequency.goal)),
  };
};

/** Прогоняет процессор мотора блоками по 128 отсчётов, как это делает браузер. */
export const renderMotor = (processor: MotorProcessor, { rpm, load, blocks }: { rpm: number; load: number; blocks: number }): MotorSound => {
  const [exhaust, intake] = [[], []];
  let alive = true;
  for (let i = 0; i < blocks; i++) {
    const [first, second] = [new Float32Array(128), new Float32Array(128)];
    alive = processor.process([], [[first], [second]], { rpm: [rpm], load: [load] });
    exhaust.push(...first);
    intake.push(...second);
  }
  return { exhaust, intake, alive };
};
