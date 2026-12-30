/** играет запись один раз; air: верхняя частота, которая долетает, delay: через сколько секунд, возвращает источник */
export const playClip = (context: AudioContext, clip: AudioBuffer, output: AudioNode, { level = 1, rate = 1, pan = 0, air = 0, delay = 0 } = {}) => {
  const source = context.createBufferSource();
  const gain = context.createGain();
  const panner = context.createStereoPanner();
  source.buffer = clip;
  source.playbackRate.value = rate;
  gain.gain.value = level;
  panner.pan.value = pan;
  if (air) {
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = air;
    source.connect(filter);
    filter.connect(gain);
  } else {
    source.connect(gain);
  }
  gain.connect(panner);
  panner.connect(output);
  source.start(context.currentTime + delay);
  return source;
};

/** запускает замкнутую в кольцо запись, сначала неслышно; края у файла повторены, поэтому стыка нет */
export type LoopedClip = ReturnType<typeof loopClip>;

export const loopClip = (context: AudioContext, clip: AudioBuffer, output: AudioNode) => {
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = clip;
  source.loop = true;
  source.loopStart = 0.1;
  source.loopEnd = clip.duration - 0.1;
  gain.gain.value = 0;
  source.connect(gain);
  gain.connect(output);
  source.start(0, 0.1 + Math.random() * (clip.duration - 0.2));
  return { source, gain: gain.gain, rate: source.playbackRate };
};
