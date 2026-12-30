import { createSoundFiles } from '../../shared/sound-files.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';

const CLIPS = ['slide-1', 'slide-2'];
const LEVEL = 0.5;
const CUT = 0.05;
const NOTHING = () => {};

/** Шарканье подката через звук игры: записи грузятся, когда игра включила свой. */
export const createSlideSound = ({ citySound }: Pick<Game, 'citySound'>, folder = 'sounds/') => {
  const clips: AudioBuffer[] = [];
  let asked = false;

  const load = (context: AudioContext) => {
    asked = true;
    const files = createSoundFiles(context, folder);
    Promise.all(CLIPS.map(async (name) => clips.push(await files.clip(name)))).catch((error) => console.warn(error.message));
  };

  return {
    prepare() {
      if (!asked && citySound.audioContext && citySound.out) load(citySound.audioContext);
    },
    /** Возвращает, чем оборвать звук раньше времени. */
    play(loudness = 1, pan = 0) {
      const { audioContext: context, out, on } = citySound;
      if (!clips.length || on === false || context!.state !== 'running') return NOTHING;
      const source = Object.assign(context!.createBufferSource(), { buffer: clips[Math.floor(Math.random() * clips.length)] });
      const gain = context!.createGain();
      gain.gain.value = LEVEL * loudness;
      source.playbackRate.value = 0.94 + Math.random() * 0.12;
      source.connect(gain).connect(new StereoPannerNode(context!, { pan })).connect(out!);
      source.start();
      return () => gain.gain.setTargetAtTime(0, context!.currentTime, CUT);
    },
  };
};
