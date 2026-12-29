/** зацикленный шум: белый или коричневый, стык начала с концом сглажен */
export const makeNoise = (audioContext, seconds, isBrown) => {
  const buffer = audioContext.createBuffer(1, seconds * audioContext.sampleRate, audioContext.sampleRate);
  const samples = buffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < samples.length; i++) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.02 * white) / 1.02;
    samples[i] = isBrown ? brown * 3.5 : white;
  }
  const fadeLength = 2000;
  for (let i = 0; i < fadeLength; i++) {
    samples[i] = samples[i] * (i / fadeLength) + samples[samples.length - fadeLength + i] * (1 - i / fadeLength);
  }
  return buffer;
};
