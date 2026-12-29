// @ts-nocheck
import { createCadenceProbe } from './cadence-probe.ts';
import { discardSamples } from './frame-samples.ts';
import { startStep } from './quality-control.ts';
import { resolutionStepsFor } from './quality-steps.ts';

/** давно в прошлом: отсчёт от события, которого ещё не было */
export const LONG_AGO = -1000000000;

/** замеры времени кадра */
const createSamples = () => ({
  gpu: [],
  cpu: [],
  submit: [],
  recent: [],
  /** кадры во время загрузки */
  busy: [],
  /** окно, по которому принимается следующее решение */
  window: [],
  windowMs: 0,
  lastWindow: [],
  lastMedianMs: 0,
  /** обычное время кадра до последнего повышения уровня */
  baselineMs: 17,
  ignoreUntil: 0,
  goodWindows: 0,
  badWindows: 0,
  smoothSince: 0,
  stallAt: LONG_AGO,
  hitchMs: 0,
  hitchCount: 0,
});

/** что сейчас включено */
const createQuality = (host) => ({
  isAuto: host.on,
  /** ступень чёткости, 0 самая резкая */
  step: 0,
  /** ступень экономии эффектов */
  economyLevel: 0,
  levelLimit: 3,
  isOnBattery: false,
  /** упрощать больше нечего */
  isStuck: false,
  isHalfRate: 0,
  halfRateSince: 0,
  halfRateExits: 0,
  /** экран сам держит 30 кадров в секунду */
  isCapped30: 0,
  runningSince: 0,
  changedAt: 0,
});

/** решения на компьютере и на телефоне с повышенным уровнем */
const createDesktopState = () => ({
  /** упрощение, которое откатят, если кадр не ускорился */
  trial: null,
  stuckSince: 0,
  stuckRetries: 0,
  slowCount: 0,
  fastCount: 0,
  hasRestoredAt30: 0,
  setupBefore30: [0, 0],
  revertedAt: LONG_AGO,
  previousSetup: null,
  /** уровень и чёткость, на которые перейти сразу после входа в город */
  plannedStart: null,
  /** повышения без замера видеокарты: каждое следующее ждёт дольше */
  blindUpgrades: 0,
  recoveries: 0,
  limitRaises: 0,
  wasDowngraded: false,
  wasBusy: false,
  busyDowngrade: null,
});

/** решения на телефоне */
const createPhoneState = () => ({
  /** ступень, на которой было медленно: выше неё поднимаются осторожно */
  slowStep: null,
  /** резче этой ступени не поднимаются */
  stepFloor: 1,
  relapses: 0,
  relapsesByStep: [],
  relapsedAt: LONG_AGO,
  /** упрощение, которое откатят, если кадр не ускорился */
  trial: null,
  failedTrials: 0,
  trialsWon: 0,
  trialFailedAt: LONG_AGO,
  ecoTrials: 0,
  halfCheckedAt: 0,
  heavyWindows: 0,
  averageSlow: 0,
  stepBeforeHalf: 0,
  halfRateFloor: 0,
  returnStep: null,
  returnCount: 0,
  /** резкий подъём чёткости после пробных кадров: ступени, на которые можно отступить */
  jump: null,
  jumpRecord: null,
  loadingAt: 0,
  slowStreak: 0,
  busySlowCount: 0,
  busySamples: [],
});

/** телефон, экран которого держит 30 кадров в секунду */
const createPhone30State = () => ({
  window: [],
  slowWindows: 0,
  overloadedWindows: 0,
  recoverWindows: 0,
  stepBefore: 0,
  ecoBefore: 0,
  cadencePhase: 0,
});

/** замер полного времени кадра ожиданием видеокарты */
const createProbeState = (host, isMobile) => ({
  state: 0,
  startedAt: 0,
  count: 0,
  isDone: !isMobile || !host.wait,
  isProbing: 0,
  beginAt: 0,
  waitedBefore: 0,
  waitedAtBegin: 0,
  frames: [],
  workLeft: 0,
  workAskedAt: LONG_AGO,
  workSamples: [],
});

/** всё, что помнит регулятор */
export const createGovernorState = (host, hasGpuTimer: boolean) => {
  const isMobile = host.isMobile;
  const governor = {
    host,
    isMobile,
    hasGpuTimer,
    resolutionSteps: resolutionStepsFor(isMobile),
    cadence: createCadenceProbe(host.onCadence),
    samples: createSamples(),
    quality: createQuality(host),
    desktop: createDesktopState(),
    phone: createPhoneState(),
    phone30: createPhone30State(),
    probe: createProbeState(host, isMobile),
  };
  governor.quality.step = startStep(governor);
  return governor;
};

/** забывает выводы о компьютере и начинает замеры заново */
export const forgetDesktopDecisions = (governor) => {
  const { cadence, quality, desktop } = governor;
  desktop.trial = null;
  quality.isCapped30 = desktop.hasRestoredAt30 = 0;
  cadence.reset();
  desktop.revertedAt = LONG_AGO;
  quality.levelLimit = 3;
  desktop.blindUpgrades = 0;
  desktop.previousSetup = null;
  quality.isStuck = desktop.wasDowngraded = false;
  discardSamples(governor, 300);
};

/** забывает, на каких ступенях телефону было медленно */
export const forgetPhoneDecisions = ({ phone, quality }) => {
  phone.slowStep = phone.trial = phone.returnStep = phone.jumpRecord = phone.jump = null;
  phone.relapsesByStep.length = 0;
  phone.stepFloor = 1;
  phone.relapses = phone.failedTrials = phone.trialsWon = phone.ecoTrials = phone.heavyWindows = 0;
  phone.trialFailedAt = LONG_AGO;
  quality.changedAt = phone.halfCheckedAt = performance.now();
};
