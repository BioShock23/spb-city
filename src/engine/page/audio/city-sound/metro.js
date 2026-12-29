/** метро: гул поезда, эскалатор, стук колёс, шаги и двери */
export function createMetroSound(audio, { now, glide, playTone, playNoise }) {
  let lastStepPhase = 0;
  return {
    sub1(kind) {
      if (!(!audio.context || !audio.isOn)) {
        if (kind == 'chime') {
          playTone(784, 0.5, 0.09, 0, 'triangle');
          setTimeout(() => audio.context && playTone(587, 0.7, 0.09, 0, 'triangle'), 260);
        } else {
          playNoise(900, 0.8, 0.35, 0.12);
          playNoise(240, 0.8, 0.25, 0.2, 'lowpass');
        }
      }
    },
    sub(metro, dt) {
      if (!audio.context) {
        return;
      }
      if (!metro) {
        glide(audio.channels.trainRumble.g, 0);
        glide(audio.channels.engine.g, 0);
        glide(audio.channels.railHiss.g, 0);
        return;
      }
      if (!audio.isOn) {
        return;
      }
      for (const channelName of ['wind', 'rain', 'rlow', 'city', 'leaf', 'water', 'tram']) {
        glide(audio.channels[channelName].g, 0);
      }
      for (const channel of audio.carChannels) {
        glide(channel.g, 0);
      }
      const trainNoise = Math.max(metro.rideShake, metro.near * 0.8);
      glide(audio.channels.trainRumble.g, 0.05 + trainNoise * 0.6);
      audio.channels.trainRumble.frequency.setTargetAtTime(130 + trainNoise * 520, now(), 0.2);
      glide(audio.channels.railHiss.g, metro.near * 0.05 + metro.rideShake * 0.03);
      audio.channels.railHiss.pan.setTargetAtTime(0, now(), 0.1);
      glide(audio.channels.engine.g, metro.isOnEscalator * 0.32);
      audio.channels.engine.frequency.setTargetAtTime(170, now(), 0.2);
      if (metro.rideShake > 0.1) {
        audio.nextSoundTimer -= dt * metro.rideShake;
        if (audio.nextSoundTimer < 0) {
          audio.nextSoundTimer = 0.95;
          playNoise(150, 1, 0.12, 0.3 * metro.rideShake, 'lowpass');
          setTimeout(() => audio.isOn && playNoise(150, 1, 0.12, 0.26 * metro.rideShake, 'lowpass'), 120);
        }
      }
      const stepPhase = Math.floor(metro.bobPhase / Math.PI);
      if (metro.step && stepPhase != lastStepPhase) {
        lastStepPhase = stepPhase;
        playNoise(1700 + Math.random() * 400, 1.4, 0.05, 0.12);
        playNoise(190, 1.1, 0.09, 0.16, 'lowpass');
      }
    },
    metro() {
      if (!audio.context) {
        return;
      }
      const startTime = now();
      audio.channels.trainRumble.g.setTargetAtTime(0.9, startTime, 0.15);
      audio.channels.trainRumble.frequency.setValueAtTime(200, startTime);
      audio.channels.trainRumble.frequency.linearRampToValueAtTime(700, startTime + 1);
      audio.channels.trainRumble.g.setTargetAtTime(0, startTime + 1.15, 0.35);
    },
  };
}
