import { isUserChanged } from '../ui/graphics-settings.js';

/** пробные кадры: экран держит 30 или 60 */
function createCadenceProbe(onDetected) {
  let framesLeft = 0;
  let retries = 0;
  const frameTimes = [];
  const probe = {
    who: 0,
    get on() {
      return framesLeft > 0;
    },
    ask(frameCount = 3) {
      frameTimes.length = 0;
      framesLeft = frameCount;
    },
    stop() {
      framesLeft = frameTimes.length = 0;
    },
    reset() {
      framesLeft = frameTimes.length = probe.who = retries = 0;
    },
    feed(frameMs) {
      if (!framesLeft || (frameTimes.push(frameMs), --framesLeft)) {
        return false;
      }
      const fastest = Math.min(...frameTimes.slice(frameTimes.length > 3 ? 3 : 1));
      probe.who = fastest > 28 && fastest < 38 ? 30 : fastest < 24 || ++retries > 2 ? 60 : 0;
      if (probe.who && onDetected) {
        onDetected(probe.who);
      }
      return true;
    },
  };
  return probe;
}

const gpuCostByLevel = [1, 2.1, 2.3, 3];

const cpuCostByLevel = [1, 1.45, 1.7, 1.9];

const resolutionSteps = [
  [1, 0.85, 0.7, 0.58],
  [1, 0.87, 0.75],
  [1, 0.87, 0.75],
  [1, 0.87],
];

const mobileResolutionSteps = [1.143, 1, 0.93, 0.86, 0.79, 0.72, 0.66, 0.6, 0.55, 0.5];

const MOBILE_START_STEP = 5;

const MOBILE_SLOW_STEP = 7;

const MIN_RECOVERY_MID_STEP = 3;

export const initialResolutionScale = (isMobile, hasUserResolution, slowness) =>
  isMobile && !hasUserResolution
    ? mobileResolutionSteps[slowness > 1 ? mobileResolutionSteps.length - 1 : slowness ? MOBILE_SLOW_STEP : MOBILE_START_STEP]
    : 1;

/** по времени кадра меняет уровень, чёткость и экономию */
export function createFrameGovernor(host) {
  const { MOB: isMobile } = host;
  const gl = host.R.getContext();
  const timerExt = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const now = () => performance.now();
  if (isMobile) {
    resolutionSteps[0] = mobileResolutionSteps;
  }
  const startStep = () =>
    isMobile && !host.lq() && !isUserChanged('res')
      ? host.low?.()
        ? mobileResolutionSteps.length - 1
        : host.slow?.()
          ? MOBILE_SLOW_STEP
          : MOBILE_START_STEP
      : 0;
  let halfRateFloor = 0;
  let isHalfRate = 0;
  let halfRateSince = 0;
  let halfRateExits = 0;
  const isSlowDevice = () => !!host.slow?.();
  const setHalfRate = (isOn) => {
    isHalfRate = isOn;
    halfRateSince = now();
    host.half(!!isOn);
  };
  let isAuto = host.on;
  let levelLimit = 3;
  let isOnBattery = false;
  let disjointCount = 0;
  const freeQueries = [];
  const pendingQueries = [];
  const gpuSamples = [];
  const cpuSamples = [];
  const submitSamples = [];
  let activeQuery = null;
  let beginAt = 0;
  const frameWindow = [];
  let windowMs = 0;
  const unusedZero = 0;
  let ignoreUntil = 0;
  let goodWindows = 0;
  let recoveries = 0;
  let firstSlowMs = 0;
  let isStuck = false;
  let step = 0;
  let eco = 0;
  let probeState = 0;
  let blindUpgrades = 0;
  let probeStartedAt = 0;
  let lastMedianMs = 0;
  let badWindows = 0;
  let limitRaises = 0;
  let plannedStart = null;
  let previousSetup = null;
  let runningSince = 0;
  let wasDowngraded = false;
  let wasBusy = false;
  let stallAt = -1000000000;
  let hitchMs = 0;
  let hitchCount = 0;
  let baselineMs = 17;
  let lastWindow = [];
  let busyDowngrade = null;
  const busyFrames = [];
  const recentFrames = [];
  step = startStep();
  if (!timerExt && !isMobile) {
    try {
      const saved = +localStorage.getItem('spbau');
      if (saved > 0 && saved < 4) {
        plannedStart = [saved, 0];
        blindUpgrades = saved;
      }
    } catch {}
  }
  if (!timerExt && host.apple && !plannedStart) {
    plannedStart = [1, 0];
  }
  navigator
    .getBattery?.()
    .then((battery) => {
      const updateBattery = () => (isOnBattery = !battery.charging);
      updateBattery();
      battery.addEventListener('chargingchange', updateBattery);
    })
    .catch(() => {});
  const median = (samples) => {
    if (!samples.length) {
      return 0;
    }
    const sorted = samples.slice().sort((a, b) => a - b);
    return sorted[sorted.length >> 1];
  };
  const pushLimited = (samples, sample, limit) => {
    samples.push(sample);
    if (samples.length > limit) {
      samples.shift();
    }
  };
  const gpuMedian = () => (gpuSamples.length > 5 ? median(gpuSamples) : 0);
  const effectiveLimit = () => Math.min(levelLimit, isMobile || host.np ? 0 : isOnBattery ? 1 : 3);
  const gpuBudget = () => (isMobile ? 6 : isOnBattery ? 8 : 12.5);
  const pixelLoad = (level, stepIndex) => (Math.min(host.dpr(), host.resOf(level)) * resolutionSteps[level][stepIndex]) ** 2;
  const estimateGpu = (ms, level, stepIndex) =>
    ((ms * gpuCostByLevel[level]) / gpuCostByLevel[host.lq()]) *
    (0.2 + ((0.8 * pixelLoad(level, stepIndex)) / pixelLoad(host.lq(), step)) * 1);
  const estimateCpu = (ms, level) => (ms * cpuCostByLevel[level]) / cpuCostByLevel[host.lq()];
  const cpuBudget = () => (isOnBattery ? 8 : 12);
  const pickUpgrade = (gpuMs, cpuMs) => {
    for (let level = effectiveLimit(); level > host.lq(); level--) {
      if (estimateCpu(cpuMs, level) < cpuBudget()) {
        for (let stepIndex = 0; stepIndex < (level > 1 ? 2 : 1); stepIndex++) {
          if (estimateGpu(gpuMs, level, stepIndex) < gpuBudget()) {
            return [level, stepIndex];
          }
        }
      }
    }
    return null;
  };
  const discardSamples = (pauseMs) => {
    frameWindow.length = gpuSamples.length = cpuSamples.length = 0;
    windowMs = goodWindows = badWindows = 0;
    ignoreUntil = now() + pauseMs;
  };
  const applyResolution = () => host.size(resolutionSteps[host.lq()][step] ?? 1);
  const isResolutionAuto = () => !isUserChanged('res');
  const switchLevel = (level, stepIndex, reason) => {
    if (level > host.lq()) {
      baselineMs = median(recentFrames) || 17;
    }
    host.level(level, reason, resolutionSteps[level][stepIndex]);
    step = stepIndex;
    eco = 0;
    isStuck = false;
    firstSlowMs = 0;
    runningSince = now();
    discardSamples(level > 1 ? 2600 : 1800);
  };
  let trial = null;
  let stuckSince = 0;
  let stuckRetries = 0;
  let isCapped30 = 0;
  let slowCount = 0;
  let fastCount = 0;
  let hasRestoredAt30 = 0;
  let setupBefore30 = [0, 0];
  let revertedAt = -1000000000;
  const resetToSharpest = () => {
    trial = null;
    isCapped30 = 0;
    step = 0;
    eco = 0;
    host.eco(0);
    applyResolution();
  };
  const enterCap30 = () => {
    if (hasRestoredAt30) {
      trial = null;
    } else {
      setupBefore30 = [step, eco];
      resetToSharpest();
    }
    isCapped30 = 1;
    slowCount = 0;
    discardSamples(500);
  };
  const isMostly30 = (samples, share = 0.7) => samples.filter((ms) => ms > 29 && ms < 38).length > samples.length * share;
  let submitProbeLeft = 0;
  let submitProbeAt = -1000000000;
  const submitProbeSamples = [];
  const startSubmitProbe = () => {
    if (!timerExt && host.wait && !submitProbeLeft && now() - submitProbeAt > 6000) {
      submitProbeSamples.length = 0;
      submitProbeLeft = 3;
      submitProbeAt = now();
    }
  };
  const workMs = () =>
    timerExt
      ? gpuSamples.length > 5
        ? Math.max(median(gpuSamples), median(cpuSamples))
        : 0
      : submitProbeSamples.length > 2
        ? Math.max(Math.min(...submitProbeSamples), median(cpuSamples))
        : 0;
  const cadence = createCadenceProbe(host.cad);
  const feedCadence = (frameMs) => {
    if (!cadence.on) {
      return false;
    }
    if (cadence.feed(frameMs)) {
      if (isMobile) {
        return true;
      }
      if (cadence.who == 30 && workMs() > 26) {
        cadence.who = 60;
      }
      if (cadence.who == 30) {
        enterCap30();
      } else {
        discardSamples(cadence.who ? 300 : 1500);
      }
    }
    return true;
  };
  const stepDesktop30 = (frameMs, gpuMs, cpuMs, isSteady30) => {
    if (isCapped30) {
      if (frameMs < 26) {
        isCapped30 = 0;
        cadence.reset();
        discardSamples(300);
      } else if (frameMs > 38 && (slowCount += frameMs > 50 ? 2 : 1) > 3) {
        slowCount = 0;
        if (hasRestoredAt30 || (!setupBefore30[0] && !setupBefore30[1])) {
          isCapped30 = 0;
          revertedAt = -1000000000;
          isStuck = false;
        } else {
          hasRestoredAt30 = 1;
          step = setupBefore30[0];
          eco = setupBefore30[1];
          host.eco(eco);
          applyResolution();
        }
        discardSamples(300);
      } else if (frameMs <= 38) {
        slowCount = 0;
        if (isAuto && !hasRestoredAt30 && gpuMs && gpuMs < 9 && cpuMs < 12 && host.lq() < levelLimit && !host.queue() && !host.build()) {
          if (++fastCount > 7) {
            fastCount = 0;
            switchLevel(host.lq() + 1, 0);
          }
        } else {
          fastCount = 0;
        }
      }
      return true;
    }
    if (trial) {
      const trial2 = trial;
      trial = null;
      if (frameMs > 18.4 && frameMs > trial2.m * (trial2.k == 's' && step - trial2.l > 1 ? 0.87 : 0.93)) {
        if (trial2.k == 's') {
          step = trial2.l;
          applyResolution();
          revertedAt = now();
        } else {
          eco = trial2.e;
          host.eco(eco);
          if (isSteady30 && trial2.even && workMs() < 26) {
            enterCap30();
            return true;
          }
          isStuck = true;
        }
        discardSamples(500);
        return true;
      }
    }
    if (frameMs > 29 && frameMs < 38 && isSteady30 && cadence.who != 60 && !isHalfRate) {
      if (cadence.who == 30) {
        enterCap30();
      } else {
        cadence.ask();
      }
      return true;
    }
    return false;
  };
  const downgrade = (gpuMs, cpuMs, frameMs) => {
    if (isMobile && !isHalfRate && (step > 2 || !isResolutionAuto() || (gpuMs ? gpuMs < frameMs * 0.4 : cpuMs > frameMs * 0.55))) {
      setHalfRate(1);
      discardSamples(900);
      return;
    }
    const isCpuBound = gpuMs ? gpuMs < frameMs * 0.5 : cpuMs > frameMs * 0.5;
    const lastStep = resolutionSteps[host.lq()].length - 1;
    const isEvenPace = isMostly30(lastWindow);
    if (((isMobile && !isHalfRate) || (!isCpuBound && now() - revertedAt > 60000)) && step < lastStep && isResolutionAuto()) {
      if (!isMobile) {
        trial = {
          k: 's',
          m: frameMs,
          l: step,
          even: isEvenPace,
        };
      }
      step = !isMobile && frameMs > 30 ? lastStep : step + 1;
      applyResolution();
      discardSamples(500);
      return;
    }
    if (isAuto && host.lq()) {
      const back =
        previousSetup && frameMs > previousSetup.m * 0.92
          ? previousSetup
          : {
              q: host.lq(),
              l: step,
              m: frameMs,
            };
      let level = host.lq() - 1;
      for (; level && cpuMs > 11 && estimateCpu(cpuMs, level) > 11;) {
        level--;
      }
      levelLimit = level;
      switchLevel(level, 0);
      previousSetup = back;
    } else if (host.lq() < 1 && eco < 2) {
      if (!isMobile) {
        trial = {
          k: 'g',
          m: frameMs,
          e: eco,
          even: isEvenPace,
        };
      }
      eco = !isMobile && frameMs > 40 ? 2 : eco + 1;
      host.eco(eco);
      discardSamples(700);
    } else {
      isStuck = true;
    }
  };
  let slowStep = null;
  let stepFloor = 1;
  let relapses = 0;
  let failedTrials = 0;
  let changedAt = 0;
  let sharpenTrial = null;
  let trialFailedAt = -1000000000;
  let trialsWon = 0;
  let ecoTrials = 0;
  let halfCheckedAt = 0;
  let heavyWindows = 0;
  let returnStep = null;
  let returnCount = 0;
  let stepBeforeHalf = 0;
  let averageSlow = 0;
  let emergency = null;
  let loadingAt = 0;
  const deepenEmergency = () => {
    const targetStep = step < emergency.mid ? emergency.mid : emergency.low;
    if (targetStep > step) {
      setStep(targetStep, 700);
    }
    slowStep = null;
    return targetStep;
  };
  const mayResize = () => !isMobile || !host.calm || host.calm();
  const leaveEmergency = () => {
    const now2 = now();
    if (!(
      step > emergency.low ||
      emergency.r.filter((time) => now2 - time < 120000).length > 1 ||
      now2 - changedAt < 7000 * 2 ** Math.max(0, emergency.r.length - 1) ||
      !mayResize()
    )) {
      emergency.r.push(now2);
      setStep(step > emergency.mid ? emergency.mid : emergency.top, 700);
      jumpRecord = {
        l: emergency.low,
        t: now2,
      };
    }
  };
  let slowStreak = 0;
  let busySlowCount = 0;
  let relapsedAt = -1000000000;
  const relapsesByStep = [];
  const busySamples = [];
  const setStep = (stepIndex, pauseMs) => {
    busySamples.length = busySlowCount = 0;
    if (stepIndex != step) {
      step = stepIndex;
      applyResolution();
    }
    changedAt = now();
    discardSamples(pauseMs);
  };
  const setEco = (level) => {
    eco = level;
    host.eco(level);
    discardSamples(700);
  };
  const adaptMobile = (frameMs, gpuMs, cpuMs, slowShare) => {
    const lastStep = mobileResolutionSteps.length - 1;
    const now2 = now();
    const isLoading = now2 - loadingAt < 1500;
    const isAutoResolution = isResolutionAuto();
    if (isHalfRate) {
      if (frameMs > 41) {
        goodWindows = 0;
        if (++badWindows > 2) {
          if (isSlowDevice() || host.low?.()) {
            if (isAutoResolution && step < lastStep) {
              halfRateFloor = step + 1;
              setStep(step + 1, 700);
            }
          } else if (eco < 2) {
            setEco(eco + 1);
          }
        }
        return;
      }
      badWindows = 0;
      goodWindows++;
      if (!isSlowDevice() && cpuMs < 10 && (!gpuMs || gpuMs < 20) && now2 - halfRateSince > (halfRateExits < 3 ? 25000 : 60000)) {
        halfRateExits++;
        setHalfRate(0);
        return setStep(isAutoResolution ? Math.max(step, stepBeforeHalf) : step, 900);
      }
      if (isAutoResolution && step > Math.max(MOBILE_START_STEP, halfRateFloor) && goodWindows > 8) {
        setStep(step - 1, 600);
      }
      return;
    }
    if (sharpenTrial) {
      const trial = sharpenTrial;
      trial.s += frameMs;
      if (++trial.n < (trialsWon ? 4 : 2)) {
        return;
      }
      frameMs = trial.s / trial.n;
      sharpenTrial = null;
      if (frameMs > 18.4 && frameMs > trial.a * (trial.eco ? 0.97 : 0.9)) {
        if (trial.eco) {
          ecoTrials = 2;
          return setEco(trial.eco - 1);
        }
        trialFailedAt = now2;
        trialsWon++;
        if (frameMs > 40) {
          returnStep = trial.lv;
          returnCount = 0;
          return;
        }
        return setStep(trial.lv, 700);
      }
      if (!trial.eco && ++failedTrials > 2) {
        stepFloor = step;
      }
    }
    if (returnStep !== null && frameMs < 23.8 && ++returnCount > 2) {
      const back = returnStep;
      returnStep = null;
      return setStep(back, 700);
    }
    if (frameMs > 18.9) {
      goodWindows = 0;
      averageSlow += (frameMs - averageSlow) / ++badWindows;
      if (badWindows < (isLoading ? 4 : 2)) {
        return;
      }
      frameMs = averageSlow;
      if (isAutoResolution && emergency && step < emergency.low) {
        return badWindows < (isLoading ? 5 : 2) ? undefined : deepenEmergency();
      }
      if (isAutoResolution && slowStep !== null && step < slowStep) {
        if (isLoading) {
          relapsesByStep[step] = (relapsesByStep[step] || 0) + 1;
          if (relapsesByStep[step] > 1) {
            stepFloor = Math.max(stepFloor, step + 1);
          }
        } else {
          relapses++;
          stepFloor = relapses > 1 ? slowStep : Math.min(slowStep, step + 1);
        }
        return setStep(Math.min(slowStep, isLoading ? step + 2 : slowStep), 700);
      }
      if (
        isAutoResolution &&
        step < lastStep &&
        trialsWon < 2 &&
        now2 - trialFailedAt > 60000 &&
        (gpuMs ? gpuMs > frameMs * 0.6 : cpuMs < frameMs * 0.55)
      ) {
        slowStep = null;
        sharpenTrial = {
          lv: step,
          a: frameMs,
          s: 0,
          n: 0,
        };
        return setStep(Math.min(lastStep, step + 2), 700);
      }
      if (!eco && ecoTrials < 2) {
        ecoTrials++;
        sharpenTrial = {
          eco: 1,
          a: frameMs,
          s: 0,
          n: 0,
        };
        return setEco(1);
      }
      if (frameMs > 23.8 && now2 - halfCheckedAt > 15000) {
        if (++heavyWindows >= (isLoading ? 10 : 5)) {
          heavyWindows = 0;
          stepBeforeHalf = step;
          setHalfRate(1);
          discardSamples(900);
        }
      } else {
        heavyWindows = 0;
      }
      return;
    }
    badWindows = heavyWindows = averageSlow = 0;
    if (frameMs >= 18.4 || slowShare > 0.15) {
      goodWindows = 0;
      return;
    }
    if (!(now2 - stallAt < 4000)) {
      goodWindows++;
      expireEmergency();
      if (now2 - changedAt > 30000 && (slowStep === null || step < slowStep)) {
        slowStep = step;
      }
      if (eco) {
        if (goodWindows > 10) {
          setEco(eco - 1);
        }
        return;
      }
      if (isAutoResolution && emergency && step > emergency.top) {
        if (goodWindows > 6 && frameMs < 17.3) {
          leaveEmergency();
        }
        return;
      }
      if (
        isAutoResolution &&
        step > stepFloor &&
        goodWindows > (relapses || failedTrials ? 14 : 3) &&
        (!gpuMs || (gpuMs * pixelLoad(0, step - 1)) / pixelLoad(0, step) < 12)
      ) {
        if (slowStep === null || step > slowStep) {
          slowStep = step;
        }
        setStep(step - 1, 600);
      }
    }
  };
  let jumpRecord = null;
  let smoothSince = 0;
  let submitProbes = 0;
  let areProbesDone = !isMobile || !host.wait;
  let waitedBefore = 0;
  let waitedAtBegin = 0;
  const unusedZeroProbe = 0;
  let isProbing = 0;
  const probeFrames = [];
  const shouldProbeSubmit = () =>
    !areProbesDone &&
    smoothSince &&
    !host.lq() &&
    now() - smoothSince >
      (submitProbes < 5 ? 300 + submitProbes * 350 : submitProbes < 15 ? submitProbes * 1800 - 7300 : submitProbes * 3000 - 25300);
  const judgeProbeFrames = () => {
    if (areProbesDone || probeFrames.length < 4) {
      return;
    }
    if (submitProbes > 32) {
      areProbesDone = true;
      return;
    }
    const sorted = probeFrames.slice().sort((a, b) => a[0] - b[0]);
    const [totalMs, submitMs] = sorted[1];
    const gpuShare = Math.max(0, totalMs - submitMs);
    const frameMedian = median(recentFrames);
    probeState = totalMs;
    if (totalMs > 24 && gpuShare > 14 && frameMedian > 26) {
      areProbesDone = true;
      host.weak?.();
      if (isResolutionAuto() && step < mobileResolutionSteps.length - 2) {
        setStep(mobileResolutionSteps.length - 2, 900);
      }
      return;
    }
    if (isHalfRate && host.low?.() && step > MOBILE_START_STEP && !halfRateFloor && totalMs < 14 && isResolutionAuto()) {
      probeFrames.length = 0;
      return setStep(MOBILE_START_STEP, 700);
    }
    if (
      now() - stallAt < 1500 ||
      frameMedian > 18.4 ||
      recentFrames.filter((ms) => ms > 24).length > 6 ||
      median(cpuSamples) > 9 ||
      !isResolutionAuto() ||
      !host.jump() ||
      eco ||
      isHalfRate
    ) {
      return;
    }
    let targetStep = host.jump() - 1;
    const estimateAt = (stepIndex) => gpuShare * (0.2 + (0.8 * pixelLoad(0, stepIndex)) / pixelLoad(0, step));
    for (; targetStep < step && (estimateAt(targetStep) > 13 || submitMs + estimateAt(targetStep) > 16);) {
      targetStep++;
    }
    if (targetStep < step - 1) {
      areProbesDone = true;
      jumpRecord = {
        l: step,
        t: now(),
        a: recentFrames.reduce((sum, ms) => sum + Math.min(ms, 45), 0) / recentFrames.length,
      };
      emergency = {
        top: targetStep,
        mid: Math.max(MIN_RECOVERY_MID_STEP, targetStep + 1),
        low: step,
        r: [],
      };
      slowStep = null;
      stepFloor = targetStep;
      busyFrames.length = 0;
      setStep(targetStep, 700);
    }
  };
  const watchBusyRecovery = (frameMs) => {
    if (!emergency || !isResolutionAuto()) {
      return;
    }
    if (frameMs < 45) {
      pushLimited(busyFrames, frameMs, 200);
    } else if (frameMs > 120) {
      slowStreak = 0;
    }
    if (now() - changedAt < 500) {
      busyFrames.length = 0;
      return;
    }
    const sum = busyFrames.reduce((a, ms) => a + ms, 0);
    const average = sum / busyFrames.length;
    if (sum > 2000 && average > Math.max(20, ((jumpRecord && jumpRecord.a) || 0) * 1.12) && step < emergency.low && jumpRecord) {
      busyFrames.length = slowStreak = 0;
      if (now() - jumpRecord.t > 12000) {
        jumpRecord = null;
      } else {
        deepenEmergency();
      }
      return;
    }
    if (!(sum < (step > emergency.top ? 1000 : 2100))) {
      busyFrames.length = 0;
      if (step > emergency.top) {
        slowStreak = average < 17.3 ? slowStreak + 1 : 0;
        if (slowStreak > 6) {
          slowStreak = 0;
          leaveEmergency();
        }
      }
    }
  };
  const expireEmergency = () => {
    if (emergency && step <= emergency.top && step > 1 && !emergency.r.length && now() - changedAt > 40000) {
      emergency = jumpRecord = null;
      slowStep = step;
      stepFloor = 1;
    }
  };
  const watchBusySlowdown = (frameMs) => {
    expireEmergency();
    if (emergency || sharpenTrial || isHalfRate || eco || !isResolutionAuto() || host.lq()) {
      return;
    }
    pushLimited(busySamples, frameMs, 200);
    const sum = busySamples.reduce((a, b) => a + b, 0);
    if (sum < 1000) {
      return;
    }
    const count = busySamples.length;
    const average = sum / count;
    const slowShare = busySamples.filter((ms) => ms > 24).length / count;
    busySamples.length = 0;
    if (slowStep !== null && step < slowStep && average > 20) {
      if (++slowStreak > 1) {
        slowStreak = 0;
        relapsedAt = now();
        relapsesByStep[step] = (relapsesByStep[step] || 0) + 1;
        if (relapsesByStep[step] > 1) {
          stepFloor = Math.max(stepFloor, step + 1);
        }
        setStep(Math.min(slowStep, step + 2), 700);
      }
      return;
    }
    slowStreak = 0;
    if (average > 18.4 || slowShare > 0.12 || now() - stallAt < 4000) {
      busySlowCount = 0;
      return;
    }
    if (!(++busySlowCount < (relapses ? 10 : 4) || step <= stepFloor || now() - relapsedAt < 15000 || !mayResize())) {
      if (slowStep === null || step > slowStep) {
        slowStep = step;
      }
      setStep(step - 1, 600);
    }
  };
  let cadencePhase = 0;
  let windows30 = 0;
  let stepBefore30 = 0;
  let ecoBefore30 = 0;
  let recoverWindows = 0;
  let slowWindows30 = 0;
  const window30 = [];
  const stepForWork = (workMs, targetMs) => {
    const cpuPart = timerExt ? 0 : Math.min(workMs, median(cpuSamples) * 0.7);
    let stepIndex = 1;
    for (; stepIndex < step && cpuPart + (workMs - cpuPart) * (0.2 + (0.8 * pixelLoad(0, stepIndex)) / pixelLoad(0, step)) > targetMs;) {
      stepIndex++;
    }
    return stepIndex;
  };
  const handlePhone30 = (frameMs, isBusy) => {
    if (isHalfRate || host.lq() || !isResolutionAuto()) {
      windows30 = isCapped30 = 0;
      window30.length = 0;
      return false;
    }
    if (frameMs < 120) {
      pushLimited(window30, frameMs, 200);
    }
    const sum = window30.reduce((a, b) => a + b, 0);
    if (sum < 1000) {
      return !!isCapped30 || (windows30 > 0 && cadence.who != 60);
    }
    const average = sum / window30.length;
    const is30 = isMostly30(window30, 0.85);
    window30.length = 0;
    if (isCapped30) {
      if (average < 25) {
        if (++recoverWindows > 1) {
          isCapped30 = recoverWindows = windows30 = 0;
          cadence.reset();
          sharpenTrial = returnStep = jumpRecord = emergency = null;
          relapses = failedTrials = trialsWon = 0;
          slowStep = null;
          stepFloor = 1;
          const workMs2 = workMs();
          const currentStep = step;
          if (workMs2 > 13) {
            for (; step < MOBILE_START_STEP && workMs2 * (0.2 + (0.8 * pixelLoad(0, step)) / pixelLoad(0, currentStep)) > 13;) {
              step++;
            }
          }
          const newStep = step;
          step = currentStep;
          setStep(newStep, 300);
        }
        return !!isCapped30;
      }
      if (cadencePhase == 2) {
        cadencePhase = 3;
        if (cadence.who == 60) {
          isCapped30 = windows30 = 0;
          relapses = failedTrials = 0;
          slowStep = null;
          stepFloor = 1;
          discardSamples(300);
          return false;
        }
        cadence.who = 30;
      }
      if (!cadencePhase && !isBusy && smoothSince && now() - smoothSince > 40000) {
        cadencePhase = 2;
        cadence.ask(6);
        return true;
      }
      recoverWindows = 0;
      startSubmitProbe();
      const workMs2 = workMs();
      if (!isBusy && (average > 38 || workMs2 > 26)) {
        if (++slowWindows30 > 3 && step < mobileResolutionSteps.length - 1) {
          slowWindows30 = 0;
          setStep(step + 1, 500);
        }
      } else if (((slowWindows30 = 0), is30 && workMs2 && step > 1 && now() - changedAt > (step < MOBILE_START_STEP ? 6000 : 1500))) {
        const targetStep = stepForWork(workMs2, 20);
        if (targetStep < step && mayResize()) {
          setStep(targetStep, 500);
        }
      }
      return true;
    }
    if (is30) {
      if (!windows30++) {
        stepBefore30 = step;
        ecoBefore30 = eco;
      }
      if (cadence.who == 60) {
        return false;
      }
      if (windows30 < 2) {
        return true;
      }
      if (cadence.who != 30) {
        cadence.ask();
        return true;
      }
      if (!(stepBefore30 < step && !mayResize())) {
        cadencePhase = 0;
        isCapped30 = 1;
        recoverWindows = slowWindows30 = 0;
        sharpenTrial = returnStep = null;
        if (eco > ecoBefore30) {
          eco = ecoBefore30;
          host.eco(eco);
        }
        submitProbeAt = -1000000000;
        submitProbeSamples.length = 0;
        setStep(Math.min(step, stepBefore30), 500);
      }
      return true;
    }
    windows30 = 0;
    cadence.reset();
    return false;
  };
  const readGpuQueries = () => {
    const isDisjoint = timerExt && gl.getParameter(timerExt.GPU_DISJOINT_EXT);
    for (; pendingQueries.length && gl.getQueryParameter(pendingQueries[0], gl.QUERY_RESULT_AVAILABLE);) {
      const query = pendingQueries.shift();
      const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1000000;
      freeQueries.push(query);
      if (!isDisjoint && ms > 0.02 && ms < 500) {
        pushLimited(gpuSamples, ms, 24);
      } else {
        disjointCount++;
      }
    }
  };
  return {
    get skip() {
      return cadence.on;
    },
    get state() {
      return {
        f30: isHalfRate,
        c30: isCapped30,
        kd: cadence.who,
        on: isAuto,
        cap: levelLimit,
        lv: step,
        eco,
        stuck: isStuck,
        bat: isOnBattery,
        gpu: gpuMedian(),
        cpu: median(cpuSamples),
        ms: lastMedianMs,
        pr: probeState,
        fin: probeFrames.map((samples) => samples.map((ms) => +ms.toFixed(1))),
        fd: areProbesDone,
        mr: median(recentFrames),
      };
    },
    get on() {
      return isAuto;
    },
    get lv() {
      return step;
    },
    set(isOn) {
      isAuto = isOn;
      trial = null;
      isCapped30 = hasRestoredAt30 = 0;
      cadence.reset();
      revertedAt = -1000000000;
      levelLimit = 3;
      blindUpgrades = 0;
      previousSetup = null;
      isStuck = wasDowngraded = false;
      discardSamples(300);
    },
    reset() {
      slowStep = sharpenTrial = returnStep = jumpRecord = emergency = trial = null;
      relapsesByStep.length = 0;
      isCapped30 = hasRestoredAt30 = 0;
      cadence.reset();
      revertedAt = -1000000000;
      stuckRetries = 0;
      stepFloor = 1;
      relapses = failedTrials = trialsWon = ecoTrials = heavyWindows = 0;
      trialFailedAt = -1000000000;
      changedAt = halfCheckedAt = now();
      eco = recoveries = firstSlowMs = 0;
      step = startStep();
      if (isHalfRate) {
        setHalfRate(0);
      }
      halfRateExits = 0;
      if (isSlowDevice() || host.low?.()) {
        setHalfRate(1);
      }
      previousSetup = null;
      runningSince = now();
      isStuck = false;
      discardSamples(1200);
    },
    begin(isForced) {
      if (shouldProbeSubmit() || submitProbeLeft) {
        waitedBefore = host.wait();
        waitedAtBegin = host.wait();
        isProbing = 1;
      }
      beginAt = now();
      if (!(!timerExt || activeQuery || pendingQueries.length > 5 || (isFixedQuality && !isForced))) {
        activeQuery = freeQueries.pop() || gl.createQuery();
        gl.beginQuery(timerExt.TIME_ELAPSED_EXT, activeQuery);
      }
    },
    end() {
      const now2 = now();
      pushLimited(submitSamples, now2 - beginAt, 24);
      if (isProbing) {
        isProbing = 0;
        submitProbes++;
        const waited = waitedAtBegin - waitedBefore;
        const submitMs = now2 - beginAt;
        const totalMs = Math.max(submitMs, host.wait() - beginAt - waited);
        if (submitProbeLeft) {
          submitProbeLeft--;
          submitProbeSamples.push(totalMs);
        }
        probeFrames.push([totalMs, submitMs]);
        if (probeFrames.length > 8) {
          probeFrames.shift();
        }
        judgeProbeFrames();
      }
      if (activeQuery) {
        gl.endQuery(timerExt.TIME_ELAPSED_EXT);
        pendingQueries.push(activeQuery);
        activeQuery = null;
      }
      if (pendingQueries.length) {
        readGpuQueries();
      }
    },
    probe() {
      if (!isAuto || probeState > 1 || !timerExt || isMobile || isFixedQuality || isOnBattery) {
        return false;
      }
      if (!probeState) {
        probeState = 1;
        probeStartedAt = now();
        discardSamples(0);
      }
      readGpuQueries();
      if (gpuSamples.length > 13 || now() - probeStartedAt > 2500) {
        probeState = 2;
        const gpuMs = gpuSamples.length > 5 ? gpuSamples.slice().sort((a, b) => a - b)[gpuSamples.length >> 2] : 0;
        const choice = gpuMs && pickUpgrade(gpuMs, median(submitSamples));
        if (choice) {
          plannedStart = choice;
          host.prep(choice[0]);
        }
        return false;
      }
      return pendingQueries.length < 3;
    },
    work(ms) {
      pushLimited(cpuSamples, ms, 30);
    },
    step(frameMs, isActive) {
      if (frameMs > 19 && frameMs < 25.5 && host.hz90?.()) {
        const gpuMs = gpuMedian() || probeState;
        if (gpuMs && Math.max(gpuMs, median(cpuSamples)) < 15) {
          frameMs = 16.7;
        }
      }
      if (isMobile && !document.hidden) {
        if (isActive) {
          if (frameMs > 120) {
            stallAt = now();
            goodWindows = 0;
          }
        } else {
          jumpRecord = null;
          if (sharpenTrial) {
            if (!sharpenTrial.eco) {
              step = sharpenTrial.lv;
              applyResolution();
            }
            sharpenTrial = null;
          }
          frameWindow.length = gpuSamples.length = 0;
          windowMs = goodWindows = badWindows = hitchMs = hitchCount = 0;
          stallAt = now();
        }
        if (frameMs > 100) {
          hitchMs += frameMs;
          hitchCount++;
        } else {
          hitchMs = hitchCount = 0;
        }
      }
      if (!isActive || document.hidden || frameMs > 1200 || isFixedQuality) {
        smoothSince = 0;
        cadence.stop();
        return;
      }
      if (feedCadence(frameMs)) {
        return;
      }
      smoothSince ||= now();
      halfCheckedAt ||= now();
      pushLimited(recentFrames, frameMs, 24);
      runningSince ||= now();
      if (plannedStart && host.ready() && now() - runningSince > 700 && cpuSamples.length > 19) {
        const plan = plannedStart;
        plannedStart = null;
        if (isAuto && !host.lq() && plan[0] <= effectiveLimit()) {
          let level = plan[0];
          for (; level && estimateCpu(median(cpuSamples), level) > cpuBudget();) {
            level--;
          }
          if (level) {
            return switchLevel(level, level == plan[0] ? plan[1] : 0);
          }
        }
      }
      if (isMobile && (host.build() || host.queue() || (host.load && host.load()))) {
        loadingAt = now();
      }
      const isLoading = (host.queue() && now() - runningSince < 20000) || (host.build() && now() - runningSince < 14000);
      const isHandled30 = isMobile && handlePhone30(frameMs, isLoading);
      if (isMobile && isLoading) {
        if (!isHandled30) {
          watchBusyRecovery(frameMs);
          watchBusySlowdown(frameMs);
        }
        frameWindow.length = gpuSamples.length = 0;
        windowMs = badWindows = goodWindows = hitchMs = hitchCount = 0;
        ignoreUntil = now() + 1200;
        return;
      }
      if (isLoading && !(timerExt && !host.lq() && isAuto && host.ready() && !host.build() && now() - runningSince > 1500)) {
        frameWindow.length = 0;
        windowMs = 0;
        ignoreUntil = Math.max(ignoreUntil, now() + 350);
        wasBusy = true;
        pushLimited(busyFrames, frameMs, 40);
        const busyMedian = median(busyFrames);
        if (!isMobile && isAuto && host.lq()) {
          if (busyFrames.length > 23 && now() - runningSince > 1200 && busyMedian > Math.max(22, baselineMs * 1.25)) {
            const lastStep = resolutionSteps[host.lq()].length - 1;
            const gpuMs = gpuMedian();
            const cpuMs = median(cpuSamples);
            if (busyMedian < 34 && step < lastStep && isResolutionAuto() && (timerExt ? gpuMs > 14 : cpuMs < busyMedian * 0.5)) {
              step = busyMedian > 27 ? lastStep : step + 1;
              applyResolution();
            } else if (busyMedian > Math.max(24, baselineMs * 1.25)) {
              levelLimit = host.lq() - 1;
              switchLevel(levelLimit, 0);
            } else {
              return;
            }
            wasDowngraded = true;
            busyFrames.length = gpuSamples.length = 0;
          }
          return;
        }
        if (!isMobile && revertedAt > 0 && now() - revertedAt < 60000) {
          return;
        }
        if (
          busyFrames.length > 17 &&
          now() - runningSince > (isMobile ? 2500 : 1500) &&
          busyMedian > 26 &&
          (!timerExt || gpuMedian() > 18) &&
          isResolutionAuto()
        ) {
          if (busyDowngrade && !isMobile && busyMedian > busyDowngrade.w * 0.9) {
            step = busyDowngrade.l;
            applyResolution();
            revertedAt = now();
            busyDowngrade = null;
            busyFrames.length = gpuSamples.length = 0;
            return;
          }
          if (step >= resolutionSteps[host.lq()].length - 1) {
            return;
          }
          busyDowngrade = {
            w: busyMedian,
            l: step,
          };
          step = Math.min(resolutionSteps[host.lq()].length - 1, step + (busyMedian > 42 || !isMobile ? 2 : 1));
          applyResolution();
          wasDowngraded = true;
          busyFrames.length = gpuSamples.length = 0;
        }
        return;
      }
      if (isMobile && hitchMs > 800 && hitchCount > 2 && !host.lq() && step < MOBILE_SLOW_STEP && isResolutionAuto()) {
        hitchMs = hitchCount = returnCount = 0;
        slowStep = sharpenTrial = null;
        returnStep = step;
        return setStep(MOBILE_SLOW_STEP, 500);
      }
      if (isMobile && !host.lq() && step >= MOBILE_SLOW_STEP && host.queue()) {
        frameWindow.length = gpuSamples.length = 0;
        windowMs = badWindows = goodWindows = 0;
        ignoreUntil = now() + 1200;
        return;
      }
      if (isHandled30) {
        frameWindow.length = 0;
        windowMs = badWindows = goodWindows = 0;
        return;
      }
      if (wasBusy) {
        wasBusy = false;
        busyFrames.length = gpuSamples.length = 0;
      }
      pushLimited(frameWindow, frameMs, 60);
      windowMs += frameMs;
      if (now() < ignoreUntil && frameMs < 120) {
        windowMs = 0;
        frameWindow.length = 0;
        return;
      }
      if ((frameWindow.length < 40 && (frameWindow.length < 10 || windowMs < 900)) || windowMs < 600) {
        return;
      }
      const frameMedian = median(frameWindow);
      const gpuMs = gpuMedian();
      const cpuMs = median(cpuSamples);
      const level = host.lq();
      const under100 = frameWindow.filter((ms) => ms < 100);
      const under45 = frameWindow.filter((ms) => ms < 45);
      const used =
        isMobile && frameWindow.length - under45.length < 5 && under45.length > 20 && under45.filter((ms) => ms > 24).length < 3
          ? under45
          : under100.length > frameWindow.length * 0.8
            ? under100
            : frameWindow;
      const mean = used.reduce((sum, ms) => sum + ms, 0) / used.length;
      const slowShare = frameWindow.filter((ms) => ms > (isHalfRate ? 44 : 24)).length / frameWindow.length;
      const rateFactor = isHalfRate ? 2 : 1;
      lastMedianMs = frameMedian;
      if (isStuck) {
        if (
          !isMobile &&
          stuckRetries < 6 &&
          step < resolutionSteps[level].length - 1 &&
          frameMedian > 28 &&
          (gpuMs ? gpuMs > 18 && gpuMs > frameMedian * 0.4 : cpuMs < frameMedian * 0.5) &&
          now() - stuckSince > 3000 * 2 ** stuckRetries
        ) {
          stuckRetries++;
          isStuck = false;
          revertedAt = -1000000000;
          trial = null;
          badWindows = 0;
        }
      } else {
        stuckSince = now();
      }
      lastWindow = frameWindow.slice();
      frameWindow.length = 0;
      windowMs = 0;
      if (isMobile && !level) {
        return adaptMobile(mean, gpuMs, cpuMs, slowShare);
      }
      if (
        !(!isMobile && !isLoading && stepDesktop30(frameMedian, gpuMs, cpuMs, isMostly30(lastWindow))) &&
        !(isLoading && (frameMedian >= 18.4 * rateFactor || slowShare > 0.15))
      ) {
        if (frameMedian > 20.5 * rateFactor || slowShare > (isHalfRate ? 0.12 : 0.35)) {
          goodWindows = 0;
          if (isStuck || ++badWindows < (!gpuMs || gpuMs > 9 || cpuMs > 11 || isMobile ? 1 : 3)) {
            return;
          }
          badWindows = 0;
          if (previousSetup) {
            const previous = previousSetup;
            if (frameMedian > previous.m * 0.92 && cpuMs < 7 && gpuMs && gpuMs < 7) {
              previousSetup = null;
              levelLimit = previous.q;
              switchLevel(previous.q, previous.l);
              isStuck = true;
              return;
            }
          }
          wasDowngraded = true;
          firstSlowMs ||= frameMedian;
          return downgrade(gpuMs, cpuMs, frameMedian);
        }
        badWindows = 0;
        previousSetup = null;
        if (frameMedian >= 18.4 * rateFactor || slowShare > 0.15) {
          goodWindows = 0;
          return;
        }
        if (!(isMobile && now() - stallAt < 4000)) {
          goodWindows++;
          if (isHalfRate) {
            if (step && goodWindows > 8 && isResolutionAuto() && (gpuMs ? gpuMs < 14 : step > 2 && cpuMs < 14)) {
              goodWindows = 0;
              step--;
              applyResolution();
              return discardSamples(600);
            }
            if (
              halfRateExits < 2 &&
              cpuMs < 9 &&
              (!gpuMs || gpuMs < 10) &&
              now() - halfRateSince > (gpuMs ? 20000 : 60000) * (1 + halfRateExits * 3)
            ) {
              halfRateExits++;
              setHalfRate(0);
              discardSamples(900);
            }
            return;
          }
          if (isAuto && goodWindows == 25 && !timerExt && !isMobile) {
            try {
              localStorage.setItem('spbau', host.lq());
            } catch {}
          }
          if (goodWindows == 70 && levelLimit < 3 && !limitRaises) {
            limitRaises = 1;
            levelLimit++;
            blindUpgrades = Math.min(blindUpgrades, host.lq());
          }
          if (
            !gpuMs &&
            !isMobile &&
            isAuto &&
            !step &&
            !eco &&
            limitRaises < 2 &&
            (levelLimit < 3 || wasDowngraded) &&
            goodWindows >= (limitRaises ? 50 : 22)
          ) {
            limitRaises++;
            levelLimit = Math.min(3, Math.max(levelLimit, host.lq() + 1));
            wasDowngraded = isStuck = false;
            blindUpgrades = Math.min(blindUpgrades, host.lq());
          }
          if (
            (step || eco) &&
            recoveries < (isMobile ? 6 : gpuMs ? 2 : 1) &&
            goodWindows > (recoveries ? (isMobile ? 10 : 20) : gpuMs || isMobile ? 6 : 15) &&
            (!gpuMs || gpuMs * (pixelLoad(level, Math.max(0, step - 1)) / pixelLoad(level, step)) < (isMobile ? 11 : gpuBudget() + 1))
          ) {
            goodWindows = 0;
            recoveries++;
            if (eco) {
              eco--;
              host.eco(eco);
            } else {
              step--;
              applyResolution();
            }
            return discardSamples(600);
          }
          if (!(!isAuto || eco || level >= effectiveLimit() || host.busy())) {
            if (gpuMs) {
              const choice = pickUpgrade(gpuMs, cpuMs);
              if (choice) {
                switchLevel(choice[0], choice[1]);
              }
            } else if (
              !isMobile &&
              !wasDowngraded &&
              goodWindows >= 4 + blindUpgrades * 3 &&
              estimateCpu(cpuMs, level + 1) < cpuBudget() &&
              frameMedian < 17.6
            ) {
              blindUpgrades++;
              switchLevel(level + 1, 0);
            }
          }
        }
      }
    },
  };
}

const isFixedQuality = !!new URLSearchParams(location.search).get('fix');
