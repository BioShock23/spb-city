import { adaptDesktop30 } from './desktop-30.ts';
import { discardSamples, isMostly30 } from './frame-samples.ts';
import { LONG_AGO } from './governor-state.ts';
import { downgrade } from './level-downgrade.ts';
import { applyResolution, isResolutionAuto, setHalfRate, switchLevel } from './quality-control.ts';
import { cpuBudget, effectiveLimit, estimateCpu, gpuBudget, pickUpgrade, pixelLoad } from './quality-steps.ts';
import type { FrameWindow } from './frame-window.ts';
import type { Governor } from './governor-state.ts';

/** упрощать было нечего, но видеокарта всё ещё перегружена: разрешает попробовать снова, каждый раз реже */
export const retryWhenStuck = (governor: Governor, { frameMedian, gpuMs, cpuMs }: FrameWindow) => {
  const { host, isMobile, resolutionSteps, samples, quality, desktop } = governor;
  if (quality.isStuck) {
    if (
      !isMobile &&
      desktop.stuckRetries < 6 &&
      quality.step < resolutionSteps[host.qualityLevel()].length - 1 &&
      frameMedian > 28 &&
      (gpuMs ? gpuMs > 18 && gpuMs > frameMedian * 0.4 : cpuMs < frameMedian * 0.5) &&
      performance.now() - desktop.stuckSince > 3000 * 2 ** desktop.stuckRetries
    ) {
      desktop.stuckRetries++;
      quality.isStuck = false;
      desktop.revertedAt = LONG_AGO;
      desktop.trial = null;
      samples.badWindows = 0;
    }
  } else {
    desktop.stuckSince = performance.now();
  }
};

const adaptToSlowWindow = (governor: Governor, { frameMedian, gpuMs, cpuMs }: FrameWindow) => {
  const { isMobile, samples, quality, desktop } = governor;
  samples.goodWindows = 0;
  if (quality.isStuck || ++samples.badWindows < (!gpuMs || gpuMs > 9 || cpuMs > 11 || isMobile ? 1 : 3)) {
    return;
  }
  samples.badWindows = 0;
  if (desktop.previousSetup) {
    const previous = desktop.previousSetup;
    if (frameMedian > previous.frameMs * 0.92 && cpuMs < 7 && gpuMs && gpuMs < 7) {
      desktop.previousSetup = null;
      quality.levelLimit = previous.level;
      switchLevel(governor, previous.level, previous.step);
      quality.isStuck = true;
      return;
    }
  }
  desktop.wasDowngraded = true;
  downgrade(governor, gpuMs, cpuMs, frameMedian);
};

/** через кадр и всё гладко: добавляет чёткость или возвращает полную частоту */
const improveHalfRate = (governor: Governor, { gpuMs, cpuMs }: FrameWindow) => {
  const { samples, quality } = governor;
  if (quality.step && samples.goodWindows > 8 && isResolutionAuto() && (gpuMs ? gpuMs < 14 : quality.step > 2 && cpuMs < 14)) {
    samples.goodWindows = 0;
    quality.step--;
    applyResolution(governor);
    discardSamples(governor, 600);
    return;
  }
  if (
    quality.halfRateExits < 2 &&
    cpuMs < 9 &&
    (!gpuMs || gpuMs < 10) &&
    performance.now() - quality.halfRateSince > (gpuMs ? 20000 : 60000) * (1 + quality.halfRateExits * 3)
  ) {
    quality.halfRateExits++;
    setHalfRate(governor, 0);
    discardSamples(governor, 900);
  }
};

/** долго гладко: снимает прежние запреты на повышение уровня */
const relaxLimits = (governor: Governor, gpuMs: number) => {
  const { host, isMobile, hasGpuTimer, samples, quality, desktop } = governor;
  if (quality.isAuto && samples.goodWindows == 25 && !hasGpuTimer && !isMobile) {
    try {
      localStorage.setItem('spbau', host.qualityLevel() as unknown as string);
    } catch {}
  }
  if (samples.goodWindows == 70 && quality.levelLimit < 3 && !desktop.limitRaises) {
    desktop.limitRaises = 1;
    quality.levelLimit++;
    desktop.blindUpgrades = Math.min(desktop.blindUpgrades, host.qualityLevel());
  }
  if (
    !gpuMs &&
    !isMobile &&
    quality.isAuto &&
    !quality.step &&
    !quality.economyLevel &&
    desktop.limitRaises < 2 &&
    (quality.levelLimit < 3 || desktop.wasDowngraded) &&
    samples.goodWindows >= (desktop.limitRaises ? 50 : 22)
  ) {
    desktop.limitRaises++;
    quality.levelLimit = Math.min(3, Math.max(quality.levelLimit, host.qualityLevel() + 1));
    desktop.wasDowngraded = quality.isStuck = false;
    desktop.blindUpgrades = Math.min(desktop.blindUpgrades, host.qualityLevel());
  }
};

/** возвращает эффекты или чёткость, если хватит запаса; true, если вернул */
const restoreDetail = (governor: Governor, gpuMs: number) => {
  const { host, isMobile, samples, quality, desktop } = governor;
  const level = host.qualityLevel();
  if (
    (quality.step || quality.economyLevel) &&
    desktop.recoveries < (isMobile ? 6 : gpuMs ? 2 : 1) &&
    samples.goodWindows > (desktop.recoveries ? (isMobile ? 10 : 20) : gpuMs || isMobile ? 6 : 15) &&
    (!gpuMs ||
      gpuMs * (pixelLoad(governor, level, Math.max(0, quality.step - 1)) / pixelLoad(governor, level, quality.step)) <
        (isMobile ? 11 : gpuBudget(governor) + 1))
  ) {
    samples.goodWindows = 0;
    desktop.recoveries++;
    if (quality.economyLevel) {
      quality.economyLevel--;
      host.economyLevel(quality.economyLevel);
    } else {
      quality.step--;
      applyResolution(governor);
    }
    discardSamples(governor, 600);
    return true;
  }
  return false;
};

const raiseLevel = (governor: Governor, { frameMedian, gpuMs, cpuMs }: FrameWindow) => {
  const { host, isMobile, samples, quality, desktop } = governor;
  const level = host.qualityLevel();
  if (!(!quality.isAuto || quality.economyLevel || level >= effectiveLimit(governor) || host.busy())) {
    if (gpuMs) {
      const choice = pickUpgrade(governor, gpuMs, cpuMs);
      if (choice) {
        switchLevel(governor, choice[0], choice[1]);
      }
    } else if (
      !isMobile &&
      !desktop.wasDowngraded &&
      samples.goodWindows >= 4 + desktop.blindUpgrades * 3 &&
      estimateCpu(governor, cpuMs, level + 1) < cpuBudget(governor) &&
      frameMedian < 17.6
    ) {
      desktop.blindUpgrades++;
      switchLevel(governor, level + 1, 0);
    }
  }
};

/** решение по окну кадров на компьютере и на телефоне с повышенным уровнем */
export const adaptLevel = (governor: Governor, frameWindow: FrameWindow, isLoading: boolean) => {
  const { isMobile, samples, quality, desktop } = governor;
  const { frameMedian, slowShare, gpuMs, cpuMs } = frameWindow;
  const rateFactor = quality.isHalfRate ? 2 : 1;
  if (!isMobile && !isLoading && adaptDesktop30(governor, frameMedian, gpuMs, cpuMs, isMostly30(samples.lastWindow))) {
    return;
  }
  const isRough = frameMedian >= 18.4 * rateFactor || slowShare > 0.15;
  if (isLoading && isRough) {
    return;
  }
  if (frameMedian > 20.5 * rateFactor || slowShare > (quality.isHalfRate ? 0.12 : 0.35)) {
    adaptToSlowWindow(governor, frameWindow);
    return;
  }
  samples.badWindows = 0;
  desktop.previousSetup = null;
  if (isRough) {
    samples.goodWindows = 0;
    return;
  }
  if (isMobile && performance.now() - samples.stallAt < 4000) {
    return;
  }
  samples.goodWindows++;
  if (quality.isHalfRate) {
    improveHalfRate(governor, frameWindow);
    return;
  }
  relaxLimits(governor, gpuMs);
  if (!restoreDetail(governor, gpuMs)) {
    raiseLevel(governor, frameWindow);
  }
};
