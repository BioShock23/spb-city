// @ts-nocheck
/** зацикленный белый шум, стык начала с концом сглажен */
export const makeNoise = (audioContext: AudioContext, seconds: number) => {
  const buffer = audioContext.createBuffer(1, seconds * audioContext.sampleRate, audioContext.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = Math.random() * 2 - 1;
  }
  const fadeLength = 2000;
  for (let i = 0; i < fadeLength; i++) {
    samples[i] = samples[i] * (i / fadeLength) + samples[samples.length - fadeLength + i] * (1 - i / fadeLength);
  }
  return buffer;
};
