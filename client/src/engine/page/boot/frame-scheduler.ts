import type { Flag } from '../../shared/math/scalar.ts';

/** прореживает обновления систем и тяжёлые задачи под нагрузкой */
export type UpdateScheduler = ReturnType<typeof createUpdateScheduler>;
export type GeneratorQueue = ReturnType<typeof createGeneratorQueue>;

export function createUpdateScheduler(
  isAdaptive: () => boolean,
  isHeavyScene: () => boolean = () => false,
  isThrottled: () => boolean = () => false,
) {
  const pendingTime: Record<string, number> = {};
  const isStale: Record<string, Flag> = {};
  const phases: Record<string, number[]> = {
    people: [0, 0, 0],
    cars: [1, 1, 1],
    scenes: [1, 2, 2],
    looseProps: [1, 2, 3],
    animals: [0, 1, 3],
    effects: [0, 0, 0],
  };
  const jobQueue: string[] = [];
  let frameTime = 1 / 60;
  let cpuTime = 5;
  let divisor = 1;
  let frameIndex = 0;
  let jobCooldownUntil = 0;
  let currentJob: string | null = null;
  let isJobTaken = false;
  let isEnabled = false;
  return {
    pendingTime,
    get on() {
      return isEnabled;
    },
    get frameDivisor() {
      return divisor;
    },
    get cpu() {
      return cpuTime;
    },
    get now() {
      return currentJob;
    },
    get used() {
      return isJobTaken;
    },
    step(dt: number) {
      isEnabled = isAdaptive();
      if (dt > 0 && dt < 0.2) {
        frameTime += (dt - frameTime) * 0.1;
      }
      let target = 1;
      if (isEnabled) {
        target = frameTime < 0.0105 ? 3 : frameTime < (divisor > 1 ? 0.0225 : 0.02) ? 2 : 1;
        const load = cpuTime * (divisor > 1 ? 1.15 : 1);
        if (load > 9) {
          target = Math.max(target, 2);
        }
        if (load > 16) {
          target = Math.max(target, 3);
        }
        if (load > 25) {
          target = 4;
        }
        if (isHeavyScene()) {
          target = Math.max(target, 3);
        }
        target = Math.max(isThrottled() ? 2 : 1, Math.min(target, Math.max(1, Math.round(0.13 / frameTime))), cpuTime > 25 ? 2 : 1);
      }
      divisor = target;
      frameIndex = (frameIndex + 1) % divisor;
      isJobTaken = false;
      currentJob = null;
      if (jobQueue.length && performance.now() > jobCooldownUntil) {
        currentJob = jobQueue.shift()!;
      }
    },
    work(workMs: number) {
      cpuTime += (Math.min(workMs, 120) - cpuTime) * 0.12;
      if (isJobTaken) {
        jobCooldownUntil = performance.now() + Math.min(250, workMs * 1.5);
      }
    },
    go(system: string, dt: number, isForced?: unknown) {
      const pending = (pendingTime[system] || 0) + dt;
      if (isEnabled && isStale[system] && !isForced) {
        if (this.job(system)) {
          isStale[system] = 0;
          pendingTime[system] = 0;
          return Math.min(pending, 0.05) || 0.000001;
        }
        pendingTime[system] = pending;
        return 0;
      }
      let isDue = isForced || divisor == 1 || frameIndex == phases[system][divisor - 2] % divisor;
      if (isEnabled && currentJob && !isForced) {
        isDue = currentJob == system || pending > 0.4;
      }
      if (isDue) {
        pendingTime[system] = 0;
        return Math.min(pending, 0.15) || 0.000001;
      }
      pendingTime[system] = pending;
      return 0;
    },
    fresh() {
      for (const system in phases) {
        isStale[system] = 1;
      }
      pendingTime.scenes = 0;
      cpuTime = Math.max(cpuTime, 22);
    },
    getPendingTime(system: string) {
      return Math.min(pendingTime[system] || 0, 0.2);
    },
    job(job: string) {
      if (isEnabled) {
        if (currentJob == job && !isJobTaken) {
          return (isJobTaken = true);
        }
        if (!jobQueue.includes(job)) {
          jobQueue.push(job);
        }
        return false;
      }
      return true;
    },
  };
}

export function createWarmupRunner(tasks: (() => unknown)[], maxRuns = 600) {
  let index = 0;
  let runs = 0;
  return (budgetMs = 5) => {
    for (const startTime = performance.now(); runs < maxRuns && tasks.length && performance.now() - startTime < budgetMs;) {
      runs++;
      index = (index + 1) % tasks.length;
      let isDone;
      try {
        isDone = tasks[index]();
      } catch (error) {
        console.error('разогрев', error);
        isDone = true;
      }
      if (isDone === true) {
        tasks.splice(index, 1);
      }
    }
  };
}

export function createGeneratorQueue() {
  const queue: Iterator<unknown>[] = [];
  return {
    put(generator: Iterator<unknown>) {
      queue.push(generator);
    },
    get queuedCount() {
      return queue.length;
    },
    step(budgetMs: number) {
      for (const startTime = performance.now(); queue.length;) {
        let step: { done?: boolean };
        try {
          step = queue[0].next();
        } catch (error) {
          console.error('порция', error);
          step = {
            done: true,
          };
        }
        if (step.done) {
          queue.shift();
        }
        if (performance.now() - startTime >= budgetMs) {
          return;
        }
      }
    },
  };
}
