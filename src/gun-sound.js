(() => {
  const BRASS = ['casing-1', 'casing-2', 'casing-3', 'casing-4'];
  const SOUNDS = {
    'pistol-shot': { files: ['pistol-shot-1', 'pistol-shot-2'], level: 0.9 },
    'rifle-shot': { files: ['rifle-shot-1', 'rifle-shot-2'], level: 0.85 },
    'shotgun-shot': { files: ['shotgun-shot-1', 'shotgun-shot-2', 'shotgun-shot-3'], level: 1.4 },
    'pistol-magazineOut': { files: ['pistol-magazineOut'], level: 0.4 },
    'pistol-magazineIn': { files: ['pistol-magazineIn'], level: 0.35 },
    'pistol-bolt': { files: ['pistol-bolt'], level: 0.28 },
    'rifle-magazineOut': { files: ['rifle-magazineOut'], level: 0.32 },
    'rifle-magazineIn': { files: ['rifle-magazineIn'], level: 0.45 },
    'rifle-bolt': { files: ['rifle-bolt'], level: 0.45 },
    'shotgun-shell': { files: ['shotgun-shell-1', 'shotgun-shell-2'], level: 0.28 },
    'shotgun-pump': { files: ['shotgun-pump'], level: 0.26 },
    'pistol-raise': { files: ['pistol-magazineOut'], level: 0.25, rate: 0.85 },
    'rifle-raise': { files: ['rifle-magazineOut'], level: 0.13, rate: 0.9 },
    'shotgun-raise': { files: ['rifle-magazineOut'], level: 0.13, rate: 0.75 },
    'pistol-casing': { files: BRASS, level: 0.3, rate: 1.08 },
    'rifle-casing': { files: BRASS, level: 0.3, rate: 0.92 },
    'shotgun-casing': { files: ['shotgun-casing-1', 'shotgun-casing-2'], level: 0.3 },
    dry: { files: ['pistol-magazineOut'], level: 0.4, rate: 1.5 },
    pickup: { files: ['shotgun-shell-2'], level: 0.3, rate: 0.9 },
  };
  const SILENCE = 0.02;
  const PITCH_SPREAD = 0.03;

  const soundStart = (buffer) => {
    const samples = buffer.getChannelData(0);
    const first = samples.findIndex((value) => Math.abs(value) > SILENCE);
    return Math.max(0, first / buffer.sampleRate - 0.001);
  };

  const createGunSound = (context, output, folder = 'sounds/') => {
    const clips = new Map();
    const load = async (file) => {
      const response = await fetch(`${folder}${file}.m4a`);
      if (!response.ok) throw new Error(`Звук ${file}: ${response.status}`);
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      clips.set(file, { buffer, start: soundStart(buffer) });
    };
    const ready = Promise.all([...new Set(Object.values(SOUNDS).flatMap(({ files }) => files))].map(load))
      .catch((error) => console.warn(error.message));
    const last = new Map();

    const play = (step, weapon, loudness = 1, pan = 0) => {
      const name = `${weapon}-${step}` in SOUNDS ? `${weapon}-${step}` : step;
      const { files, level, rate = 1 } = SOUNDS[name];
      const fresh = files.filter((file) => files.length === 1 || file !== last.get(name));
      const file = fresh[Math.floor(Math.random() * fresh.length)];
      last.set(name, file);
      const clip = clips.get(file);
      if (!clip) return;
      const source = Object.assign(context.createBufferSource(), { buffer: clip.buffer });
      const gain = context.createGain();
      gain.gain.value = level * loudness;
      source.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * PITCH_SPREAD);
      source.connect(gain);
      if (pan) gain.connect(new StereoPannerNode(context, { pan })).connect(output);
      else gain.connect(output);
      source.start(0, clip.start);
    };
    return { play, ready };
  };

  window.__gunSound = { createGunSound };
})();
