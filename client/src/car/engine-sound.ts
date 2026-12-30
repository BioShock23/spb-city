import { engineProcessor } from './engine-processor.ts';

export type Engine = ReturnType<typeof createEngine>;

const BANKS = ['exhaustLoad', 'exhaustCoast', 'intakeLoad', 'intakeCoast'];

export const prepare = (context: BaseAudioContext) => {
  const link = URL.createObjectURL(new Blob([`(${engineProcessor})()`], { type: 'text/javascript' }));
  return context.audioWorklet.addModule(link).finally(() => URL.revokeObjectURL(link));
};

export const createEngine = (context: BaseAudioContext, buffer: AudioBuffer, cycles: Record<string, number[][]>) => {
  const node = new AudioWorkletNode(context, 'car-engine', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [1, 1] });
  node.port.postMessage({ samples: buffer.getChannelData(0), banks: BANKS.map((name) => cycles[name]) });
  return {
    node,
    rpm: node.parameters.get('rpm')!,
    load: node.parameters.get('load')!,
    stop: () => node.port.postMessage(null),
  };
};
