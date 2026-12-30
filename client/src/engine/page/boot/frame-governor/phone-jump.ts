import { pushLimited, sumOf } from './frame-samples.ts';
import { isResolutionAuto, mayResize, setStep } from './quality-control.ts';
import type { Governor } from './governor-state.ts';

/** после резкого подъёма чёткости стало медленно: отступает на среднюю, потом на прежнюю ступень */
export const retreatFromJump = (governor: Governor) => {
  const { quality, phone } = governor;
  const targetStep = quality.step < phone.jump!.mid ? phone.jump!.mid : phone.jump!.low;
  if (targetStep > quality.step) {
    setStep(governor, targetStep, 700);
  }
  phone.slowStep = null;
};

/** снова пробует ступень резче, после каждого отступления ждёт вдвое дольше */
export const repeatJump = (governor: Governor) => {
  const { quality, phone } = governor;
  const time = performance.now();
  if (!(
    quality.step > phone.jump!.low ||
    phone.jump!.returnedAt.filter((returnedAt: number) => time - returnedAt < 120000).length > 1 ||
    time - quality.changedAt < 7000 * 2 ** Math.max(0, phone.jump!.returnedAt.length - 1) ||
    !mayResize(governor)
  )) {
    phone.jump!.returnedAt.push(time);
    setStep(governor, quality.step > phone.jump!.mid ? phone.jump!.mid : phone.jump!.top, 700);
    phone.jumpRecord = {
      at: time,
    };
  }
};

/** подъём прижился: дальше обычные правила */
export const settleJump = (governor: Governor) => {
  const { quality, phone } = governor;
  if (
    phone.jump &&
    quality.step <= phone.jump.top &&
    quality.step > 1 &&
    !phone.jump.returnedAt.length &&
    performance.now() - quality.changedAt > 40000
  ) {
    phone.jump = phone.jumpRecord = null;
    phone.slowStep = quality.step;
    phone.stepFloor = 1;
  }
};

/** проверяет подъём чёткости, пока телефон подгружает город */
export const watchJumpWhileLoading = (governor: Governor, frameMs: number) => {
  const { samples, quality, phone } = governor;
  if (!phone.jump || !isResolutionAuto()) {
    return;
  }
  if (frameMs < 45) {
    pushLimited(samples.busy, frameMs, 200);
  } else if (frameMs > 120) {
    phone.slowStreak = 0;
  }
  if (performance.now() - quality.changedAt < 500) {
    samples.busy.length = 0;
    return;
  }
  const sum = sumOf(samples.busy);
  const average = sum / samples.busy.length;
  if (
    sum > 2000 &&
    average > Math.max(20, ((phone.jumpRecord && phone.jumpRecord.averageMs) || 0) * 1.12) &&
    quality.step < phone.jump.low &&
    phone.jumpRecord
  ) {
    samples.busy.length = phone.slowStreak = 0;
    if (performance.now() - phone.jumpRecord.at > 12000) {
      phone.jumpRecord = null;
    } else {
      retreatFromJump(governor);
    }
    return;
  }
  if (!(sum < (quality.step > phone.jump.top ? 1000 : 2100))) {
    samples.busy.length = 0;
    if (quality.step > phone.jump.top) {
      phone.slowStreak = average < 17.3 ? phone.slowStreak + 1 : 0;
      if (phone.slowStreak > 6) {
        phone.slowStreak = 0;
        repeatJump(governor);
      }
    }
  }
};
