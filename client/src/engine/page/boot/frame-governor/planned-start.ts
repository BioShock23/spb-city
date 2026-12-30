import { discardSamples, median } from './frame-samples.ts';
import { switchLevel } from './quality-control.ts';
import { cpuBudget, effectiveLimit, estimateCpu, pickUpgrade } from './quality-steps.ts';
import type { Governor } from './governor-state.ts';
import type { GpuTimer } from './gpu-timer.ts';

/** без замера видеокарты начинает с уровня, на котором закончили в прошлый раз */
export const planStartWithoutTimer = ({ host, isMobile, hasGpuTimer, desktop }: Governor) => {
  if (!hasGpuTimer && !isMobile) {
    try {
      const saved = +localStorage.getItem('spbau')!;
      if (saved > 0 && saved < 4) {
        desktop.plannedStart = [saved, 0];
        desktop.blindUpgrades = saved;
      }
    } catch {}
  }
  if (!hasGpuTimer && host.apple && !desktop.plannedStart) {
    desktop.plannedStart = [1, 0];
  }
};

/** измеряет видеокарту до входа в город; true, если нужен ещё один пробный кадр */
export const probeStartLevel = (governor: Governor, gpuTimer: GpuTimer) => {
  const { host, samples, desktop, probe } = governor;
  if (!probe.state) {
    probe.state = 1;
    probe.startedAt = performance.now();
    discardSamples(governor, 0);
  }
  gpuTimer.read();
  if (samples.gpu.length > 13 || performance.now() - probe.startedAt > 2500) {
    probe.state = 2;
    const gpuMs = samples.gpu.length > 5 ? samples.gpu.slice().sort((a: number, b: number) => a - b)[samples.gpu.length >> 2] : 0;
    const choice = gpuMs && pickUpgrade(governor, gpuMs, median(samples.submit));
    if (choice) {
      desktop.plannedStart = choice;
      host.prep(choice[0]);
    }
    return false;
  }
  return gpuTimer.pendingCount < 3;
};

/** после входа в город включает намеченный уровень; true, если уровень сменился */
export const applyPlannedStart = (governor: Governor) => {
  const { host, samples, quality, desktop } = governor;
  const isReady = desktop.plannedStart && host.ready() && performance.now() - quality.runningSince > 700 && samples.cpu.length > 19;
  if (!isReady) {
    return false;
  }
  const [plannedLevel, plannedStep] = desktop.plannedStart!;
  desktop.plannedStart = null;
  if (!quality.isAuto || host.qualityLevel() || plannedLevel > effectiveLimit(governor)) {
    return false;
  }
  let level = plannedLevel;
  for (; level && estimateCpu(governor, median(samples.cpu), level) > cpuBudget(governor);) {
    level--;
  }
  if (!level) {
    return false;
  }
  switchLevel(governor, level, level == plannedLevel ? plannedStep : 0);
  return true;
};
