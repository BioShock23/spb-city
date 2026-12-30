const KEY = 'spbvol';

type Storage = Pick<typeof localStorage, 'getItem' | 'setItem'>;

const read = (storage: Storage) => {
  try {
    const level = Number(storage.getItem(KEY));
    return level > 0 && level <= 1 ? level : 1;
  } catch {
    return 1;
  }
};

/** Громкость от 0 до 1. Ноль выключает звук, а включается он с той громкости, на которой игрок остановился раньше. */
export function createVolume(storage: Storage) {
  let level = read(storage);
  let kept = level;
  let isOn = true;
  return {
    get on() {
      return isOn;
    },
    get level() {
      return isOn ? level : 0;
    },
    /** множитель для пульта: слух сжимает громкое, поэтому середина ползунка это не половина сигнала */
    get gain() {
      return this.level ** 2;
    },
    set(next: number) {
      const wanted = Math.min(1, Math.max(0, next));
      isOn = wanted > 0;
      if (isOn) level = wanted;
    },
    /** игрок отпустил ползунок: эту громкость и запомнить */
    keep() {
      if (!isOn) return;
      kept = level;
      try {
        storage.setItem(KEY, String(level));
      } catch {}
    },
    toggle() {
      isOn = !isOn;
      level = kept;
    },
  };
}
