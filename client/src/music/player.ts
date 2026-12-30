import { createSoundFiles } from '../shared/sound-files.ts';
import type { Tune } from './score.ts';

export interface MusicSound {
  audioContext: BaseAudioContext | undefined;
  musicOut: AudioNode | undefined;
}

interface Playing {
  tune: Tune;
  gain: GainNode;
  sources: AudioBufferSourceNode[];
  piece: string | null;
  /** когда вступил первый кусок и когда вступит следующий */
  startedAt: number | null;
  nextAt: number;
}

/** за сколько секунд ставить следующий кусок */
const AHEAD = 0.4;
const LEAST = 0.03;
const CUT = 0.12;

const following = (pieces: string[], piece: string | null) => pieces[(pieces.indexOf(piece ?? '') + 1) % pieces.length]!;

/** Держит в памяти только те записи, что нужны сейчас и скоро. */
const createShelf = (context: BaseAudioContext) => {
  const files = createSoundFiles(context, 'sounds/music/');
  const clips = new Map<string, AudioBuffer | null>();
  return {
    get: (name: string) => clips.get(name),
    keep(names: string[]) {
      for (const name of clips.keys()) if (!names.includes(name)) clips.delete(name);
      for (const name of names) {
        if (clips.has(name)) continue;
        clips.set(name, null);
        files.clip(name).then((clip) => clips.has(name) && clips.set(name, clip), (error) => console.warn(error));
      }
    },
  };
};

/**
 * Играет куски встык по часам звука.
 * step(tune, ahead, isDone): isDone просит закончить последним ударом, а не затихнуть.
 */
export const createPlayer = (sound: () => MusicSound) => {
  let shelf: ReturnType<typeof createShelf> | undefined;
  let playing: Playing | null = null;

  const start = (context: BaseAudioContext, output: AudioNode, buffer: AudioBuffer, at: number) => {
    const source = Object.assign(context.createBufferSource(), { buffer });
    source.connect(output);
    source.start(at);
    return source;
  };

  const createGain = (context: BaseAudioContext, output: AudioNode, level: number) => {
    const gain = context.createGain();
    gain.gain.value = level;
    gain.connect(output);
    return gain;
  };

  const leave = ({ tune, gain, sources, startedAt, piece, nextAt }: Playing, context: BaseAudioContext, output: AudioNode, isDone: boolean) => {
    const now = context.currentTime;
    const { ending } = tune;
    const last = ending && shelf!.get(ending.piece);
    const strikes = Boolean(isDone && last && startedAt !== null);
    const at = strikes ? startedAt! + Math.max(0, Math.ceil((now + LEAST - startedAt!) / ending!.bar)) * ending!.bar : now;
    const time = strikes ? CUT : tune.fade / 3;
    const next = !tune.once && piece && nextAt > now && nextAt < at + tune.fade && !strikes && shelf!.get(following(tune.pieces, piece));
    const fading = next ? [...sources, start(context, gain, next, nextAt)] : sources;
    gain.gain.setTargetAtTime(0, at, time);
    for (const source of fading) source.stop(at + time * 6);
    if (strikes) start(context, createGain(context, output, tune.level), last!, at);
  };

  const goOn = (now: Playing, context: BaseAudioContext) => {
    const { tune, piece, nextAt } = now;
    if (nextAt - context.currentTime > AHEAD || (tune.once && piece)) return;
    const name = following(tune.pieces, piece);
    const clip = shelf!.get(name);
    if (!clip) return;
    const at = Math.max(nextAt, context.currentTime + LEAST);
    if (at > nextAt || now.startedAt === null) now.startedAt = at;
    now.sources = [...now.sources.slice(-1), start(context, now.gain, clip, at)];
    Object.assign(now, { piece: name, nextAt: at + tune.step });
  };

  return {
    step(tune: Tune | null, ahead: string[] = [], isDone = false) {
      const { audioContext: context, musicOut: output } = sound();
      if (!context || !output) return;
      shelf ??= createShelf(context);
      if (playing && playing.tune.name !== tune?.name) {
        leave(playing, context, output, isDone);
        playing = null;
      }
      shelf.keep([...(tune?.pieces ?? []), ...ahead]);
      if (!tune) return;
      playing ??= { tune, gain: createGain(context, output, tune.level), sources: [], piece: null, startedAt: null, nextAt: context.currentTime };
      playing.tune = tune;
      goOn(playing, context);
    },
  };
};
