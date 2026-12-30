import { discardSamples, isMostly30 } from './frame-samples.ts';
import { applyResolution, isResolutionAuto, setHalfRate, switchLevel } from './quality-control.ts';
import { estimateCpu } from './quality-steps.ts';
import type { Governor } from './governor-state.ts';

/** опускает уровень и запоминает прежний, чтобы вернуться, если станет хуже */
const lowerLevel = (governor: Governor, cpuMs: number, frameMs: number) => {
  const { host, quality, desktop } = governor;
  const back =
    desktop.previousSetup && frameMs > desktop.previousSetup.frameMs * 0.92
      ? desktop.previousSetup
      : {
          level: host.qualityLevel(),
          step: quality.step,
          frameMs,
        };
  let level = host.qualityLevel() - 1;
  for (; level && cpuMs > 11 && estimateCpu(governor, cpuMs, level) > 11;) {
    level--;
  }
  quality.levelLimit = level;
  switchLevel(governor, level, 0);
  desktop.previousSetup = back;
};

/** кадр слишком долгий: убирает чёткость, уровень или эффекты, смотря что тормозит */
export const downgrade = (governor: Governor, gpuMs: number, cpuMs: number, frameMs: number) => {
  const { host, isMobile, resolutionSteps, samples, quality, desktop } = governor;
  if (
    isMobile &&
    !quality.isHalfRate &&
    (quality.step > 2 || !isResolutionAuto() || (gpuMs ? gpuMs < frameMs * 0.4 : cpuMs > frameMs * 0.55))
  ) {
    setHalfRate(governor, 1);
    discardSamples(governor, 900);
    return;
  }
  const isCpuBound = gpuMs ? gpuMs < frameMs * 0.5 : cpuMs > frameMs * 0.5;
  const lastStep = resolutionSteps[host.qualityLevel()].length - 1;
  const wasMostly30 = isMostly30(samples.lastWindow);
  if (
    ((isMobile && !quality.isHalfRate) || (!isCpuBound && performance.now() - desktop.revertedAt > 60000)) &&
    quality.step < lastStep &&
    isResolutionAuto()
  ) {
    if (!isMobile) {
      desktop.trial = {
        isResolution: true,
        frameMs,
        step: quality.step,
        wasMostly30,
      };
    }
    quality.step = !isMobile && frameMs > 30 ? lastStep : quality.step + 1;
    applyResolution(governor);
    discardSamples(governor, 500);
    return;
  }
  if (quality.isAuto && host.qualityLevel()) {
    lowerLevel(governor, cpuMs, frameMs);
  } else if (host.qualityLevel() < 1 && quality.economyLevel < 2) {
    if (!isMobile) {
      desktop.trial = {
        isResolution: false,
        frameMs,
        economyLevel: quality.economyLevel,
        wasMostly30,
      };
    }
    quality.economyLevel = !isMobile && frameMs > 40 ? 2 : quality.economyLevel + 1;
    host.economyLevel(quality.economyLevel);
    discardSamples(governor, 700);
  } else {
    quality.isStuck = true;
  }
};
