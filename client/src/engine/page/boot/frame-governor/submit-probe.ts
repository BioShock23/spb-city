import { gpuMedian, median } from './frame-samples.ts';
import { isResolutionAuto, setStep } from './quality-control.ts';
import { mobileResolutionSteps, MOBILE_START_STEP, pixelLoad } from './quality-steps.ts';
import type { Governor } from './governor-state.ts';

const MIN_RECOVERY_MID_STEP = 3;

/** просит измерить полное время трёх кадров, не чаще раза в шесть секунд */
export const askWorkProbe = (governor: Governor) => {
  const { host, hasGpuTimer, probe } = governor;
  if (!hasGpuTimer && host.wait && !probe.workLeft && performance.now() - probe.workAskedAt > 6000) {
    probe.workSamples.length = 0;
    probe.workLeft = 3;
    probe.workAskedAt = performance.now();
  }
};

/** сколько на самом деле занимает кадр без ожидания экрана, 0 если неизвестно */
export const workMs = (governor: Governor) => {
  const { hasGpuTimer, samples, probe } = governor;
  if (hasGpuTimer) {
    return samples.gpu.length > 5 ? Math.max(gpuMedian(samples), median(samples.cpu)) : 0;
  }
  return probe.workSamples.length > 2 ? Math.max(Math.min(...probe.workSamples), median(samples.cpu)) : 0;
};

/** сначала пробы частые, потом всё реже */
const isJumpProbeDue = (governor: Governor) => {
  const { host, samples, probe } = governor;
  return (
    !probe.isDone &&
    samples.smoothSince &&
    !host.qualityLevel() &&
    performance.now() - samples.smoothSince >
      (probe.count < 5 ? 300 + probe.count * 350 : probe.count < 15 ? probe.count * 1800 - 7300 : probe.count * 3000 - 25300)
  );
};

/** слабая видеокарта: больше не пробует и сразу убирает чёткость */
const markWeak = (governor: Governor) => {
  const { host, quality, probe } = governor;
  probe.isDone = true;
  host.weak?.();
  if (isResolutionAuto() && quality.step < mobileResolutionSteps.length - 2) {
    setStep(governor, mobileResolutionSteps.length - 2, 900);
  }
};

/** поднимает чёткость сразу на несколько ступеней, если видеокарте хватит запаса */
const jumpToSharpest = (governor: Governor, submitMs: number, gpuShare: number) => {
  const { host, samples, quality, phone, probe } = governor;
  let targetStep = host.jump() - 1;
  const estimateAt = (stepIndex: number) => gpuShare * (0.2 + (0.8 * pixelLoad(governor, 0, stepIndex)) / pixelLoad(governor, 0, quality.step));
  for (; targetStep < quality.step && (estimateAt(targetStep) > 13 || submitMs + estimateAt(targetStep) > 16);) {
    targetStep++;
  }
  if (targetStep < quality.step - 1) {
    probe.isDone = true;
    phone.jumpRecord = {
      at: performance.now(),
      averageMs: samples.recent.reduce((sum: number, ms: number) => sum + Math.min(ms, 45), 0) / samples.recent.length,
    };
    phone.jump = {
      top: targetStep,
      mid: Math.max(MIN_RECOVERY_MID_STEP, targetStep + 1),
      low: quality.step,
      returnedAt: [],
    };
    phone.slowStep = null;
    phone.stepFloor = targetStep;
    samples.busy.length = 0;
    setStep(governor, targetStep, 700);
  }
};

const judgeProbeFrames = (governor: Governor) => {
  const { host, samples, quality, phone, probe } = governor;
  if (probe.isDone || probe.frames.length < 4) {
    return;
  }
  if (probe.count > 32) {
    probe.isDone = true;
    return;
  }
  const sorted = probe.frames.slice().sort((a: number[], b: number[]) => a[0] - b[0]);
  const [totalMs, submitMs] = sorted[1];
  const gpuShare = Math.max(0, totalMs - submitMs);
  const frameMedian = median(samples.recent);
  probe.state = totalMs;
  if (totalMs > 24 && gpuShare > 14 && frameMedian > 26) {
    markWeak(governor);
    return;
  }
  if (
    quality.isHalfRate &&
    host.low?.() &&
    quality.step > MOBILE_START_STEP &&
    !phone.halfRateFloor &&
    totalMs < 14 &&
    isResolutionAuto()
  ) {
    probe.frames.length = 0;
    setStep(governor, MOBILE_START_STEP, 700);
    return;
  }
  if (
    performance.now() - samples.stallAt < 1500 ||
    frameMedian > 18.4 ||
    samples.recent.filter((ms: number) => ms > 24).length > 6 ||
    median(samples.cpu) > 9 ||
    !isResolutionAuto() ||
    !host.jump() ||
    quality.economyLevel ||
    quality.isHalfRate
  ) {
    return;
  }
  jumpToSharpest(governor, submitMs, gpuShare);
};

export const beginSubmitProbe = (governor: Governor) => {
  const { host, probe } = governor;
  if (isJumpProbeDue(governor) || probe.workLeft) {
    probe.waitedBefore = host.wait!();
    probe.waitedAtBegin = host.wait!();
    probe.isProbing = 1;
  }
};

export const endSubmitProbe = (governor: Governor, endAt: number) => {
  const { host, probe } = governor;
  if (probe.isProbing) {
    probe.isProbing = 0;
    probe.count++;
    const waited = probe.waitedAtBegin - probe.waitedBefore;
    const submitMs = endAt - probe.beginAt;
    const totalMs = Math.max(submitMs, host.wait!() - probe.beginAt - waited);
    if (probe.workLeft) {
      probe.workLeft--;
      probe.workSamples.push(totalMs);
    }
    probe.frames.push([totalMs, submitMs]);
    if (probe.frames.length > 8) {
      probe.frames.shift();
    }
    judgeProbeFrames(governor);
  }
};
