import { gpuMedian, median, pushLimited } from './frame-samples.ts';
import { applyResolution, isResolutionAuto, switchLevel } from './quality-control.ts';
import type { Governor } from './governor-state.ts';

/** на повышенном уровне загрузка тормозит кадр: убирает чёткость, а если мало, то и уровень */
const lowerWhileLoading = (governor: Governor, busyMedian: number) => {
  const { host, hasGpuTimer, resolutionSteps, samples, quality, desktop } = governor;
  const lastStep = resolutionSteps[host.qualityLevel()].length - 1;
  const gpuMs = gpuMedian(samples);
  const cpuMs = median(samples.cpu);
  if (busyMedian < 34 && quality.step < lastStep && isResolutionAuto() && (hasGpuTimer ? gpuMs > 14 : cpuMs < busyMedian * 0.5)) {
    quality.step = busyMedian > 27 ? lastStep : quality.step + 1;
    applyResolution(governor);
  } else if (busyMedian > Math.max(24, samples.baselineMs * 1.25)) {
    quality.levelLimit = host.qualityLevel() - 1;
    switchLevel(governor, quality.levelLimit, 0);
  } else {
    return;
  }
  desktop.wasDowngraded = true;
  samples.busy.length = samples.gpu.length = 0;
};

/** на минимальном уровне: убирает чёткость и возвращает, если это не помогло */
const blurWhileLoading = (governor: Governor, busyMedian: number) => {
  const { host, resolutionSteps, samples, quality, desktop } = governor;
  if (desktop.busyDowngrade && busyMedian > desktop.busyDowngrade.frameMs * 0.9) {
    quality.step = desktop.busyDowngrade.step;
    applyResolution(governor);
    desktop.revertedAt = performance.now();
    desktop.busyDowngrade = null;
    samples.busy.length = samples.gpu.length = 0;
    return;
  }
  if (quality.step >= resolutionSteps[host.qualityLevel()].length - 1) {
    return;
  }
  desktop.busyDowngrade = {
    frameMs: busyMedian,
    step: quality.step,
  };
  quality.step = Math.min(resolutionSteps[host.qualityLevel()].length - 1, quality.step + 2);
  applyResolution(governor);
  desktop.wasDowngraded = true;
  samples.busy.length = samples.gpu.length = 0;
};

/** компьютер подгружает город: обычные окна не годятся, решения только по серединному времени */
export const adaptDesktopWhileLoading = (governor: Governor, frameMs: number) => {
  const { host, hasGpuTimer, samples, quality, desktop } = governor;
  samples.window.length = 0;
  samples.windowMs = 0;
  samples.ignoreUntil = Math.max(samples.ignoreUntil, performance.now() + 350);
  desktop.wasBusy = true;
  pushLimited(samples.busy, frameMs, 40);
  const busyMedian = median(samples.busy);
  if (quality.isAuto && host.qualityLevel()) {
    if (
      samples.busy.length > 23 &&
      performance.now() - quality.runningSince > 1200 &&
      busyMedian > Math.max(22, samples.baselineMs * 1.25)
    ) {
      lowerWhileLoading(governor, busyMedian);
    }
    return;
  }
  if (desktop.revertedAt > 0 && performance.now() - desktop.revertedAt < 60000) {
    return;
  }
  if (
    samples.busy.length > 17 &&
    performance.now() - quality.runningSince > 1500 &&
    busyMedian > 26 &&
    (!hasGpuTimer || gpuMedian(samples) > 18) &&
    isResolutionAuto()
  ) {
    blurWhileLoading(governor, busyMedian);
  }
};
