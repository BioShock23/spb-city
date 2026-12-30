import { reportStage } from './telemetry.ts';

const CARE_STORAGE_KEY = 'spbcare';

const RECENT_CRASH_MS = 900000;

const CARE_MEMORY_MS = 172800000;

interface CareState {
  l?: number;
  t?: number;
  on?: number;
  w?: number;
}

const saveCareState = (state: CareState) => {
  try {
    localStorage.setItem(CARE_STORAGE_KEY, JSON.stringify(state));
  } catch {}
};

const qualityLevels = [
  {
    r: 1,
    pixelBudgetScale: 1,
    shadowMapSize: 1024,
    crowdScale: 1,
    landmarkDistanceScale: 1,
    wait: 0,
  },
  {
    r: 0.62,
    pixelBudgetScale: 0.4,
    shadowMapSize: 512,
    crowdScale: 0.6,
    landmarkDistanceScale: 0.7,
    wait: 2,
  },
  {
    r: 0.45,
    pixelBudgetScale: 0.27,
    shadowMapSize: 256,
    crowdScale: 0,
    landmarkDistanceScale: 0.45,
    wait: 2,
  },
];

export interface Quality {
  /** ступень бережного режима после падений */
  lv: number;
  /** множитель дальности подробных плиток */
  r: number;
  pixelBudgetScale: number;
  shadowMapSize: number;
  crowdScale: number;
  landmarkDistanceScale: number;
  wait: number;
  weak: boolean;
  mid: boolean;
  go: boolean;
  hold?: boolean;
  onWeak: (() => void)[];
  setWeak?: (reason?: string) => void;
}

type QualityCap = 'r' | 'crowdScale' | 'pixelBudgetScale' | 'landmarkDistanceScale';

export const quality: Quality = {
  lv: 0,
  ...qualityLevels[0],
  weak: false,
  mid: false,
  go: false,
  onWeak: [],
};

const weakQualityCaps = {
  r: 0.8,
  crowdScale: 0.48,
  pixelBudgetScale: 0.6,
  landmarkDistanceScale: 0.7,
};

const WEAK_MEMORY_MS = 2592000000;

const SLOW_OPEN_MS = 2200;

let weakSince = 0;

let canAutoWeaken = false;

let persistCareState = () => {};

let startFrameSamples: number[][] | null = [];

let openDurationMs = 0;

let weakReason = '';

let startFrameMedian = -1;

let pendingWeakReason = '';

const applyWeakCaps = () => {
  quality.weak = true;
  quality.mid = false;
  for (const key in weakQualityCaps) {
    quality[key as QualityCap] = Math.min(quality[key as QualityCap], weakQualityCaps[key as QualityCap]);
  }
};

const notifyWeakListeners = () => {
  for (const listener of quality.onWeak) {
    try {
      listener();
    } catch (error) {
      console.error('облегчённый режим', error);
    }
  }
};

const enableWeakMode = (reason = '') => {
  if (!(!canAutoWeaken || quality.weak)) {
    weakSince = Date.now();
    weakReason = reason;
    applyWeakCaps();
    persistCareState();
    reportStage('weak-' + reason);
    notifyWeakListeners();
  }
};

quality.setWeak = (reason = '') => {
  if (startFrameMedian < 0) {
    pendingWeakReason = reason || 'x';
  } else if (startFrameMedian > 40) {
    enableWeakMode(reason);
  }
};

export const reportOpenDuration = (duration: number) => {
  openDurationMs = duration;
  if (canUseMidMode && duration > 1300 && duration <= SLOW_OPEN_MS) {
    setMidMode(true, 'open' + Math.round(duration / 100));
  }
  if (duration > SLOW_OPEN_MS) {
    enableWeakMode('open' + Math.round(duration / 100));
  }
};

/** по первым кадрам включает или снимает слабый режим */
export const sampleStartFrame = (frameMs: number, now: number) => {
  if (
    !canAutoWeaken ||
    !startFrameSamples ||
    (startFrameSamples.push([frameMs, now]), startFrameSamples.length < 5 || now - startFrameSamples[0][1] < 2500)
  ) {
    return;
  }
  const median = startFrameSamples.map((sample) => sample[0]).sort((a, b) => a - b)[startFrameSamples.length >> 1];
  startFrameSamples = null;
  startFrameMedian = median;
  if (median > 55) {
    enableWeakMode('cpu' + Math.round(median));
  } else if (pendingWeakReason && median > 40) {
    enableWeakMode(pendingWeakReason);
  } else if (quality.weak && weakReason.startsWith('open') && median < 20 && openDurationMs < 3400) {
    weakSince = 0;
    persistCareState();
    quality.weak = false;
    for (const key in weakQualityCaps) {
      quality[key as QualityCap] = qualityLevels[quality.lv][key as QualityCap];
    }
    reportStage('weak-off');
    notifyWeakListeners();
  }
};

let canUseMidMode = false;

let midSampleStart = 0;

let fastWindows = 0;

let midEnterCount = 0;

const midFrameSamples: number[] = [];

const setMidMode = (isOn: boolean, reason?: string) => {
  if (quality.mid != isOn) {
    quality.mid = isOn;
    fastWindows = 0;
    if (isOn) {
      midEnterCount++;
    }
    reportStage('mid-' + (isOn ? reason : 'off'));
  }
};

export const sampleFrameForMidMode = (frameMs: number, now: number) => {
  if (
    !canUseMidMode ||
    quality.weak ||
    quality.lv ||
    (midFrameSamples.length || (midSampleStart = now),
    midFrameSamples.push(frameMs),
    now - midSampleStart < 1500 || midFrameSamples.length < 8)
  ) {
    return;
  }
  const median = midFrameSamples.sort((a, b) => a - b)[midFrameSamples.length >> 1];
  midFrameSamples.length = 0;
  if (quality.mid) {
    if (midEnterCount < 2 && median < 13) {
      if (++fastWindows > 6) {
        setMidMode(false);
      }
    } else {
      fastWindows = 0;
    }
  } else if (median > 26) {
    setMidMode(true, 'cpu' + Math.round(median));
  }
};

const isLowMemoryDevice = () => navigator.deviceMemory! <= 3;

/** уровень качества по прошлым падениям, false если сдаёмся */
export function startCrashCare(isEnabled: boolean, forcedLevel: string | null, weakParam: string | null, midParam: string | null) {
  if (!isEnabled) {
    return true;
  }
  canUseMidMode = midParam == null && /Android/.test(navigator.userAgent);
  quality.mid = midParam == '1';
  let saved: CareState = {};
  try {
    saved = JSON.parse(localStorage.getItem(CARE_STORAGE_KEY)!) || {};
  } catch {}
  const now = Date.now();
  const diedWhileLoading = /^(gl|run|unpack|raw|open|workers|tex|marks|blocks|shaders|loop|near|ready|in|in10|gpu|in25|lmend|care\d)$/.test(
    self.__died || '',
  );
  const hasCrashed = saved.on ? now - saved.t! < RECENT_CRASH_MS : diedWhileLoading && !saved.t;
  let level = now - (saved.t || 0) < CARE_MEMORY_MS ? saved.l! | 0 : 0;
  if (hasCrashed) {
    level++;
  }
  if (forcedLevel != null && forcedLevel !== '') {
    level = +forcedLevel || 0;
  }
  if (level > 2) {
    saveCareState({
      l: 2,
      t: now,
      on: 0,
      ...(saved.w
        ? {
            w: saved.w,
          }
        : {}),
    });
    reportStage('care3');
    return false;
  }
  canAutoWeaken = !weakParam && /Android/.test(navigator.userAgent);
  weakSince = Date.now() - (saved.w || 0) < WEAK_MEMORY_MS ? saved.w! : 0;
  let lastAlive = 1;
  const saveAlive = (isAlive: number) => {
    lastAlive = isAlive;
    saveCareState({
      l: level,
      t: Date.now(),
      on: isAlive,
      ...(weakSince
        ? {
            w: weakSince,
          }
        : {}),
    });
  };
  persistCareState = () => saveAlive(lastAlive);
  saveAlive(1);
  quality.lv = level;
  Object.assign(quality, qualityLevels[level]);
  quality.hold = quality.wait > 1;
  if (level) {
    reportStage('care' + level);
  }
  if (weakParam == '1' || (canAutoWeaken && (weakSince || isLowMemoryDevice()))) {
    applyWeakCaps();
    reportStage('weak');
  }
  addEventListener('pagehide', () => saveAlive(0));
  addEventListener('pageshow', (pageEvent) => pageEvent.persisted && saveAlive(1));
  document.addEventListener('visibilitychange', () => saveAlive(document.hidden ? 0 : 1));
  setInterval(() => document.hidden || saveAlive(1), 20000);
  return true;
}
