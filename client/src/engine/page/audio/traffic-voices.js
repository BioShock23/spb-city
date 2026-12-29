const SOUND_SPEED = 340;
const CRUISE = 13;
const NEAR = 9;
const TURN = 0.12;
const FORGET = 0.6;

/**
 * Как звучит машина на таком расстоянии и скорости: громкость шин и мотора, их высота и сколько верха долетает.
 * approach: с какой скоростью она приближается, от этого тон выше на подъезде и ниже вслед.
 */
export const carTone = ({ distance, speed, approach = 0, isBig = false, seed = 0 }) => {
  const near = 1 / (1 + (distance / NEAR) ** 1.35);
  const pace = Math.min(1.5, speed / CRUISE);
  const gear = (pace * 3) % 1;
  const doppler = SOUND_SPEED / (SOUND_SPEED - approach);
  return {
    roll: 1.5 * near * pace * (isBig ? 1.3 : 1),
    motor: near * (0.35 + 0.3 * gear * Math.min(1, pace * 4)) * (isBig ? 1.7 : 1),
    rollRate: (0.7 + 0.45 * pace) * doppler,
    motorRate: (0.92 + 0.16 * seed) * (1 + 0.35 * pace + 0.55 * gear * Math.min(1, pace * 4)) * (isBig ? 0.58 : 1) * doppler,
    air: 18000 / (1 + distance / 30),
  };
};

/** голоса ближайших машин и трамвая: у каждой машины свой, он едет вместе с ней, пока её слышно */
export function createTrafficVoices(context, output, loadClip) {
  const clips = {};
  for (const name of ['car-roll', 'car-wet', 'car-idle']) {
    loadClip(`city/${name}`).then((clip) => (clips[name] = clip));
  }
  const voices = new Map();
  let tramVoice = null;
  loadClip('city/tram').then((clip) => (clips.tram = clip));

  const loop = (clip, target) => {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = clip;
    source.loop = true;
    source.loopStart = 0.1;
    source.loopEnd = clip.duration - 0.1;
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(target);
    source.start(0, 0.1 + Math.random() * (clip.duration - 0.2));
    return { source, gain: gain.gain, rate: source.playbackRate };
  };
  const createVoice = () => {
    const air = context.createBiquadFilter();
    const panner = context.createStereoPanner();
    air.type = 'lowpass';
    air.connect(panner);
    panner.connect(output);
    const dry = loop(clips['car-roll'], air);
    const wet = loop(clips['car-wet'], air);
    const motor = loop(clips['car-idle'], air);
    return { air: air.frequency, pan: panner.pan, panner, dry, wet, motor, seed: Math.random(), distance: null, approach: 0 };
  };
  const release = (car, voice) => {
    voices.delete(car);
    for (const { source, gain } of [voice.dry, voice.wet, voice.motor]) {
      gain.setTargetAtTime(0, context.currentTime, TURN);
      source.stop(context.currentTime + FORGET);
    }
    setTimeout(() => voice.panner.disconnect(), FORGET * 1500);
  };

  const driveTram = (tram) => {
    if (!clips.tram || (!tram && !tramVoice)) return;
    if (!tramVoice) {
      const panner = context.createStereoPanner();
      panner.connect(output);
      tramVoice = { ...loop(clips.tram, panner), pan: panner.pan };
    }
    const pace = tram ? Math.min(1.3, tram.speed / 9) : 0;
    const glide = (parameter, value) => parameter.setTargetAtTime(value, context.currentTime, TURN * 2);
    glide(tramVoice.gain, tram ? (1.5 * pace ** 1.2) / (1 + (tram.distance / 14) ** 1.6) : 0);
    glide(tramVoice.rate, 0.72 + 0.32 * pace);
    if (tram) glide(tramVoice.pan, tram.pan);
  };

  return function update({ cars, tram, wetness = 0 }, dt) {
    driveTram(tram);
    if (!clips['car-roll'] || !clips['car-wet'] || !clips['car-idle']) return;
    const heard = new Set(cars.map(({ car }) => car));
    for (const [car, voice] of voices) {
      if (!heard.has(car)) release(car, voice);
    }
    const now = context.currentTime;
    for (const { car, distance, speed, pan, isBig } of cars) {
      if (!voices.has(car)) voices.set(car, createVoice());
      const voice = voices.get(car);
      if (voice.distance !== null && dt > 0) {
        const approach = Math.max(-30, Math.min(30, (voice.distance - distance) / dt));
        voice.approach += (approach - voice.approach) * 0.5;
      }
      voice.distance = distance;
      const tone = carTone({ distance, speed, approach: voice.approach, isBig, seed: voice.seed });
      const glide = (parameter, value) => parameter.setTargetAtTime(value, now, TURN);
      glide(voice.dry.gain, tone.roll * (1 - 0.8 * wetness));
      glide(voice.wet.gain, tone.roll * 1.2 * wetness);
      glide(voice.motor.gain, tone.motor);
      glide(voice.dry.rate, tone.rollRate);
      glide(voice.wet.rate, tone.rollRate);
      glide(voice.motor.rate, tone.motorRate);
      glide(voice.air, tone.air);
      glide(voice.pan, pan);
    }
  };
}
