import { createAmbience } from './city-sound/ambience.ts';
import { createExplosions } from './city-sound/explosions.ts';
import { createImpacts } from './city-sound/impacts.ts';
import { createMetroSound } from './city-sound/metro.ts';
import { makeNoise } from './city-sound/noise.ts';
import { createSignals } from './city-sound/signals.ts';
import { createVoices } from './city-sound/voices.ts';
import { createMixer } from './mixer.ts';
import { createBank } from './bank.ts';
import { createClips } from './clips.ts';
import { playClip } from './play-clip.ts';
import { createScape } from './scape.ts';
import { createSteps } from './steps.ts';
import { createTrafficVoices } from './traffic-voices.ts';
import { createVolume } from './volume.ts';
import type { AudioState } from './city-sound/voices.ts';
import type { HeardTraffic } from './traffic-voices.ts';
import type { SoundPlace } from './scape/mood.ts';
import type { Space } from './space.ts';
import type { Surroundings } from './city-sound/ambience.ts';

/** сколько записей в каждом наборе, файлы sounds/city/<набор>-<номер>.m4a */
const SETS = {
  'thunder-near': 2, 'thunder-far': 2, firework: 3, cannon: 1, splash: 1, horn: 1, purr: 1, ouch: 2, whizz: 4,
  'hit-metal': 2, 'hit-wood': 2, 'hit-body': 2, 'hit-glass': 2, 'metro-doors': 1,
};

/** весь звук города: пульт, фон места, машины, шаги, погода, метро и удары */
/** в Safari страница сама говорит, что звук важен */
type SessionNavigator = Navigator & { audioSession?: { type: string } };

export type CitySound = ReturnType<typeof createCitySound>;

export function createCitySound() {
  let preparedContext: AudioContext | undefined;
  let mixer: ReturnType<typeof createMixer> | undefined;
  let scape: ReturnType<typeof createScape> | undefined;
  let traffic: ReturnType<typeof createTrafficVoices> | undefined;
  let recordedStep: ReturnType<typeof createSteps> | undefined;
  let churchBell: AudioBuffer | null | undefined;
  const strikeBell = (level: number, rate: number) => churchBell && playClip(audio.context, churchBell, audio.world, { level, rate, air: 3500 });
  const audio: AudioState = {
    context: undefined!,
    /** дорожки пульта: разовые звуки и постоянный фон */
    world: undefined!,
    city: undefined!,
    isOn: true,
    /** петли синтеза, их громкость меняется каждый кадр */
    channels: {},
    /** загрузка записи по имени и случайная запись из набора, есть после start() */
    loadClip: undefined!,
    pick: undefined,
    whiteNoise: undefined!,
  };
  const volume = createVolume({ getItem: (key) => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) });
  const applyVolume = () => {
    audio.isOn = volume.on;
    mixer?.turn(volume.gain);
  };
  const step = (surface?: string) => {
    if (audio.isOn) recordedStep?.(surface || 'stone');
  };
  const voices = createVoices(audio);
  const impacts = createImpacts(audio, voices);
  const explosions = createExplosions(audio);
  const signals = createSignals(audio, voices);
  const metroSound = createMetroSound(audio, voices, (surface: string) => step(surface));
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
      return mixer && { shots: mixer.shots, hands: mixer.hands, signs: mixer.signs };
    },
    get musicOut() {
      return mixer?.music;
    },
    level: () => mixer?.level() ?? null,
    /** пульту: на что похоже место вокруг, см. space.ts */
    place: (space: Space) => mixer?.place(space),
    duck: (loudness: number) => mixer?.duck(loudness),
    volume,
    setVolume(level: number) {
      volume.set(level);
      applyVolume();
    },
    toggle() {
      volume.toggle();
      applyVolume();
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
      if ((navigator as SessionNavigator).audioSession) {
        (navigator as SessionNavigator).audioSession!.type = 'playback';
      }
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        preparedContext = new AudioContextClass();
        audio.whiteNoise = makeNoise(preparedContext, 4);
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
      mixer = createMixer(audio.context, volume.gain);
      audio.world = mixer.world;
      audio.city = mixer.city;
      const loadClip = (audio.loadClip = createClips(audio.context));
      audio.pick = createBank(loadClip, SETS);
      scape = createScape(audio.context, mixer, loadClip);
      traffic = createTrafficVoices(audio.context, mixer.city, loadClip);
      recordedStep = createSteps(audio.context, mixer.world, loadClip);
      signals.useBell(loadClip);
      loadClip('city/bell').then((clip) => (churchBell = clip));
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
    step,
    whizz: impacts.whizz,
    update: createAmbience(audio, strikeBell) as (surroundings: Surroundings, dt: number) => void,
    /** фон места: что слышно вокруг, см. scape/mood.ts */
    surround(place: SoundPlace, dt: number) {
      if (scape && audio.isOn) scape(place, dt);
    },
    /** ближайшие машины и трамвай, см. traffic-voices.ts */
    drive(around: HeardTraffic, dt: number) {
      if (traffic && audio.isOn) traffic(around, dt);
    },
  };
}
