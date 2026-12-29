import { createAmbience } from './city-sound/ambience.js';
import { createExplosions } from './city-sound/explosions.js';
import { createImpacts } from './city-sound/impacts.js';
import { createMetroSound } from './city-sound/metro.js';
import { makeNoise } from './city-sound/noise.js';
import { createSignals } from './city-sound/signals.js';
import { createVoices } from './city-sound/voices.js';
import { createMixer } from './mixer.js';
import { createClips } from './clips.js';
import { playClip } from './play-clip.js';
import { createScape } from './scape.js';
import { createSteps } from './steps.js';
import { createTrafficVoices } from './traffic-voices.js';

/** весь звук города синтезом: ветер, дождь, машины, трамвай, птицы, куранты */
export function createCitySound() {
  let preparedContext;
  let mixer;
  let scape;
  let traffic;
  let recordedStep;
  let churchBell;
  const strikeBell = (level, rate) => churchBell && playClip(audio.context, churchBell, audio.world, { level, rate, air: 3500 });
  const audio = {
    context: undefined,
    /** дорожки пульта: разовые звуки и постоянный фон */
    world: undefined,
    city: undefined,
    isOn: true,
    /** постоянно звучащие петли, их громкость меняется каждый кадр */
    channels: {},
    whiteNoise: undefined,
    brownNoise: undefined,
    /** один отсчёт на стук колёс в метро и на пение птиц */
    nextSoundTimer: 0,
  };
  const voices = createVoices(audio);
  const { makeLoopChannel } = voices;
  const impacts = createImpacts(audio, voices);
  const explosions = createExplosions(audio, voices);
  const signals = createSignals(audio, voices);
  const metroSound = createMetroSound(audio, voices);
  const startChannels = () => {
    audio.channels.engine = makeLoopChannel(audio.brownNoise, 'lowpass', 150, 2);
    audio.channels.railHiss = makeLoopChannel(audio.whiteNoise, 'bandpass', 1900, 3, 1);
    audio.channels.trainRumble = makeLoopChannel(audio.brownNoise, 'lowpass', 420, 2);
  };
  return {
    hit: impacts.hit,
    ouch: impacts.ouch,
    bump: impacts.bump,
    get on() {
      return audio.isOn;
    },
    get audioContext() {
      return audio.context;
    },
    get out() {
      return audio.world;
    },
    /** куда играет оружие: выстрелы и всё, что делают руки */
    get gunOuts() {
      return mixer && { shots: mixer.shots, hands: mixer.hands };
    },
    level: () => mixer?.level() ?? null,
    /** пульту: на что похоже место вокруг, см. space.js */
    place: (space) => mixer?.place(space),
    duck: (loudness) => mixer?.duck(loudness),
    toggle() {
      audio.isOn = !audio.isOn;
      mixer?.turn(audio.isOn);
      return audio.isOn;
    },
    wake() {
      if (audio.context && audio.context.state != 'running' && !document.hidden) {
        audio.context.resume().catch(() => {});
      }
    },
    sleep() {
      if (audio.context && audio.context.state == 'running') {
        audio.context.suspend().catch(() => {});
      }
    },
    prep() {
      if (preparedContext) {
        return;
      }
      if (navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        preparedContext = new AudioContextClass();
        audio.whiteNoise = makeNoise(preparedContext, 4);
        audio.brownNoise = makeNoise(preparedContext, 5, 1);
      }
    },
    start() {
      if (audio.context) {
        return this.wake();
      }
      this.prep();
      if (!preparedContext) {
        return;
      }
      audio.context = preparedContext;
      if (audio.context.state != 'running') {
        audio.context.resume().catch(() => {});
      }
      mixer = createMixer(audio.context, audio.isOn);
      audio.world = mixer.world;
      audio.city = mixer.city;
      const loadClip = createClips(audio.context);
      scape = createScape(audio.context, mixer, loadClip);
      traffic = createTrafficVoices(audio.context, mixer.city, loadClip);
      recordedStep = createSteps(audio.context, mixer.world, loadClip);
      signals.useBell(loadClip);
      explosions.useThunder(loadClip);
      loadClip('city/bell').then((clip) => (churchBell = clip));
      startChannels();
    },
    siren: signals.siren,
    tramBell: signals.tramBell,
    purr: impacts.purr,
    sub1: metroSound.sub1,
    sub: metroSound.sub,
    metro: metroSound.metro,
    boom: explosions.boom,
    thunder: explosions.thunder,
    cannon: explosions.cannon,
    step(surface) {
      if (audio.isOn && !recordedStep?.(surface || 'stone')) impacts.step(surface);
    },
    update: createAmbience(audio, voices, strikeBell),
    /** фон места: что слышно вокруг, см. scape/mood.js */
    surround(place, dt) {
      if (scape && audio.isOn) scape(place, dt);
    },
    /** ближайшие машины и трамвай, см. traffic-voices.js */
    drive(around, dt) {
      if (traffic && audio.isOn) traffic(around, dt);
    },
  };
}
