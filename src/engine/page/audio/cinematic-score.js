const BEAT_SECONDS = 0.8333333333333334;

const MAIN_PROGRESSION = [
  [38, [62, 65, 69, 74]],
  [34, [62, 65, 70, 77]],
  [41, [60, 65, 69, 72]],
  [36, [60, 64, 67, 76]],
  [31, [62, 67, 70, 74]],
  [38, [62, 65, 69, 77]],
  [34, [58, 65, 70, 74]],
  [33, [61, 64, 69, 76]],
];

const FINALE_PROGRESSION = [
  [38, [62, 66, 69, 74]],
  [43, [62, 67, 71, 79]],
  [35, [62, 66, 71, 78]],
  [43, [62, 67, 71, 81]],
  [38, [62, 66, 69, 81]],
];

const ARPEGGIO_ORDER = [0, 2, 1, 3, 2, 1, 3, 2];

const MELODY = [
  [81, 3],
  [79, 1],
  [77, 4],
  [76, 3],
  [77, 1],
  [72, 4],
  [74, 3],
  [77, 1],
  [81, 4],
  [82, 3],
  [81, 1],
  [76, 4],
];

const midiToFrequency = (note) => 440 * Math.pow(2, (note - 69) / 12);

/** синтезированная музыка ролика: пэды, колокольчики, удары, мелодия */
export function createCinematicScore(audio, destination) {
  const master = audio.createGain();
  const reverb = audio.createConvolver();
  const reverbGain = audio.createGain();
  const padFilter = audio.createBiquadFilter();
  master.gain.value = 0.0001;
  master.gain.linearRampToValueAtTime(0.62, audio.currentTime + 1.5);
  reverbGain.gain.value = 0.5;
  {
    const impulseLength = (audio.sampleRate * 3.4) | 0;
    const impulse = audio.createBuffer(2, impulseLength, audio.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = impulse.getChannelData(channel);
      let smoothed = 0;
      for (let i = 0; i < impulseLength; i++) {
        const t = i / impulseLength;
        smoothed += (Math.random() * 2 - 1 - smoothed) * (0.75 - 0.6 * t);
        samples[i] = smoothed * Math.pow(1 - t, 2.6) * (i < 900 ? i / 900 : 1);
      }
    }
    reverb.buffer = impulse;
  }
  padFilter.type = 'lowpass';
  padFilter.frequency.value = 700;
  padFilter.connect(master);
  padFilter.connect(reverb);
  reverb.connect(reverbGain);
  reverbGain.connect(master);
  master.connect(destination);
  const startTime = audio.currentTime + 0.12;
  let nextBeat = 0;
  let act = 0;
  let finaleBeat = -1;
  let isStopped = 0;
  let melodyIndex = 0;
  let nextMelodyBeat = 0;
  const playVoice = (frequency, when, duration, volume, waveType, attack, output, pan = 0, detune = 0) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const panner = audio.createStereoPanner();
    oscillator.type = waveType;
    oscillator.frequency.value = frequency;
    oscillator.detune.value = detune;
    panner.pan.value = pan;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(volume, when + attack);
    gain.gain.setValueAtTime(volume, Math.max(when + attack, when + duration * 0.6));
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(gain);
    gain.connect(panner);
    panner.connect(output);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.05);
  };
  const playBell = (note, when, volume, pan) => {
    const frequency = midiToFrequency(note);
    for (const [multiple, level, decay] of [
      [1, 1, 2.6],
      [2.001, 0.36, 1.7],
      [3.004, 0.14, 1.1],
      [4.01, 0.06, 0.7],
    ]) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const panner = audio.createStereoPanner();
      oscillator.frequency.value = frequency * multiple;
      panner.pan.value = pan;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(volume * level, when + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + decay);
      oscillator.connect(gain);
      gain.connect(panner);
      panner.connect(master);
      panner.connect(reverb);
      oscillator.start(when);
      oscillator.stop(when + decay + 0.05);
    }
  };
  const playDrum = (when, volume, pitch = 62) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.setValueAtTime(pitch * 1.9, when);
    oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.62, when + 0.16);
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.75);
    oscillator.connect(gain);
    gain.connect(master);
    gain.connect(reverb);
    oscillator.start(when);
    oscillator.stop(when + 0.8);
  };
  function scheduleBeat(beat, when) {
    const bar = beat >> 2;
    const beatInBar = beat & 3;
    const isFinale = finaleBeat >= 0 && beat >= finaleBeat;
    const [bassNote, chord] = isFinale
      ? FINALE_PROGRESSION[Math.min(FINALE_PROGRESSION.length - 1, (beat - finaleBeat) >> 2)]
      : MAIN_PROGRESSION[bar % 8];
    const intensity = act / 3;
    if (!beatInBar) {
      const padSeconds = BEAT_SECONDS * 4 + 0.9;
      chord.slice(0, 3).forEach((note, i) => {
        for (const detune of [-7, 6]) {
          playVoice(
            midiToFrequency(note - 12),
            when,
            padSeconds,
            0.016 + 0.012 * intensity,
            'sawtooth',
            0.9,
            padFilter,
            (i - 1) * 0.5,
            detune,
          );
        }
      });
      if (act > 1) {
        chord.forEach((note, i) =>
          playVoice(
            midiToFrequency(note),
            when,
            padSeconds,
            0.007 + 0.006 * intensity,
            'sawtooth',
            1.1,
            padFilter,
            0.6 - i * 0.4,
            i * 4 - 6,
          ),
        );
      }
      padFilter.frequency.setTargetAtTime(600 + intensity * intensity * 2600 + (isFinale ? 900 : 0), when, 1.2);
      if (act > 0) {
        playVoice(midiToFrequency(bassNote), when, padSeconds, 0.13 + 0.05 * intensity, 'sine', 0.05, master);
        playVoice(midiToFrequency(bassNote + 12), when, padSeconds, 0.022, 'triangle', 0.05, master);
      }
    }
    for (let halfBeat = 0; halfBeat < 2; halfBeat++) {
      const step = (beatInBar * 2 + halfBeat) % 8;
      const note = chord[ARPEGGIO_ORDER[step] % chord.length] + (act > 1 && halfBeat ? 12 : 0);
      playBell(
        note,
        when + (halfBeat * BEAT_SECONDS) / 2 + Math.random() * 0.008,
        (beatInBar || halfBeat ? 0.05 : 0.085) * (1 + 0.25 * intensity),
        step % 2 ? 0.3 : -0.3,
      );
    }
    if (act > 1) {
      if (beatInBar == 0 || beatInBar == 2) {
        playDrum(when, (beatInBar ? 0.16 : 0.3) * (act > 2 ? 1.25 : 0.8));
      }
      if (act > 2 && beatInBar == 3) {
        playDrum(when + BEAT_SECONDS / 2, 0.16, 80);
        playDrum(when + BEAT_SECONDS * 0.75, 0.13, 96);
      }
    }
    if (act > 1 && beat >= nextMelodyBeat) {
      const [melodyNote, beats] = MELODY[melodyIndex++ % MELODY.length];
      const note = isFinale ? melodyNote + (melodyNote == 77 || melodyNote == 72 ? 1 : 0) : melodyNote;
      for (const detune of [-5, 5]) {
        playVoice(
          midiToFrequency(note),
          when,
          beats * BEAT_SECONDS + 0.35,
          0.011 * (act > 2 ? 1.5 : 1),
          'sawtooth',
          0.18,
          padFilter,
          detune / 12,
          detune,
        );
      }
      playVoice(midiToFrequency(note), when, beats * BEAT_SECONDS + 0.3, 0.018, 'sine', 0.15, reverb);
      nextMelodyBeat = beat + beats;
    }
  }
  const playBoom = (when) => {
    const boomLength = (audio.sampleRate * 4) | 0;
    const buffer = audio.createBuffer(1, boomLength, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    for (let i = 0; i < boomLength; i++) {
      const t = i / boomLength;
      samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.2) * (0.6 + 0.4 * Math.sin(t * 41) * Math.sin(t * 17));
    }
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, when);
    filter.frequency.exponentialRampToValueAtTime(90, when + 2.4);
    gain.gain.value = 0.9;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(when);
  };
  return {
    B: BEAT_SECONDS,
    beat: () => (audio.currentTime - startTime) / BEAT_SECONDS,
    set act(nextAct) {
      act = nextAct;
    },
    get act() {
      return act;
    },
    fin() {
      finaleBeat = Math.ceil(nextBeat / 4) * 4;
      act = 3;
      nextMelodyBeat = finaleBeat;
      melodyIndex = 0;
    },
    step() {
      const horizon = audio.currentTime + 0.35;
      for (
        startTime + nextBeat * BEAT_SECONDS < audio.currentTime - 1 &&
        (nextBeat = Math.ceil((audio.currentTime - startTime) / BEAT_SECONDS));
        !isStopped && startTime + nextBeat * BEAT_SECONDS < horizon;
      ) {
        scheduleBeat(nextBeat, startTime + nextBeat++ * BEAT_SECONDS);
      }
    },
    all(cues, endTime) {
      let cueIndex = 0;
      for (; startTime + nextBeat * BEAT_SECONDS < endTime; nextBeat++) {
        for (; cueIndex < cues.length && cues[cueIndex][0] <= nextBeat + 0.05;) {
          const cue = cues[cueIndex++];
          if (cue[1] == 'fin') {
            this.fin();
          } else if (cue[1] == 'th') {
            playBoom(startTime + cue[0] * BEAT_SECONDS + 0.35);
          } else if (cue[1] != 'end') {
            act = cue[1];
          }
        }
        const endCue = cues.find((cue) => cue[1] == 'end');
        if (endCue && nextBeat > endCue[0] + 4) {
          break;
        }
        scheduleBeat(nextBeat, startTime + nextBeat * BEAT_SECONDS);
      }
      const endCue = cues.find((cue) => cue[1] == 'end');
      if (endCue) {
        master.gain.setTargetAtTime(0.0001, startTime + endCue[0] * BEAT_SECONDS, 1);
      }
    },
    stop(fadeSeconds = 1.4) {
      if (isStopped) {
        return;
      }
      isStopped = 1;
      const now = audio.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(0.0001, now, fadeSeconds / 4);
      setTimeout(() => master.disconnect(), fadeSeconds * 1000 + 400);
    },
  };
}
