/** играет запись один раз; air: верхняя частота, которая долетает, delay: через сколько секунд, возвращает источник */
export const playClip = (context, clip, output, { level = 1, rate = 1, pan = 0, air = 0, delay = 0 } = {}) => {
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
