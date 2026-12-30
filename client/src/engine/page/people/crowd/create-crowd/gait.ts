import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { clamp, lerp } from '../../../../shared/math/scalar.ts';
import { crowdClips } from '../../crowd-animation.ts';
import { TAU } from '../../poses.ts';
import type { CrowdPerson } from '../../walkers/kit.ts';

/** шаги под пройденный путь: фаза ног и насколько человек идёт, а не стоит */
export function updateGait(person: CrowdPerson, now: number) {
  const dt = now - (person.gaitTime ?? now);
  if (dt === 0 && person.gaitPhase !== undefined) {
    return;
  }
  person.gaitTime = now;
  if (person.gaitPhase === undefined || dt < 0 || dt > 0.5) {
    person.gaitPhase = person.gaitPhase ?? person.seed * TAU;
    person.walkAmount = person.walkAmount || 0;
    person.previousX = person.x;
    person.previousY = person.y;
    return;
  }
  const distance = vectorLength(person.x - person.previousX!, person.y - person.previousY!);
  person.previousX = person.x;
  person.previousY = person.y;
  if (person.sit || distance > 2) {
    person.walkAmount = 0;
    return;
  }
  const speed = distance / dt / person.heightScale;
  person.gaitSpeed = lerp(person.gaitSpeed ?? speed, speed, Math.min(1, dt * 6));
  const walkAmount = person.gaitSpeed < 0.12 ? 0 : clamp(0.42 + person.gaitSpeed * 0.55, 0, 1);
  person.walkAmount = lerp(person.walkAmount!, walkAmount, Math.min(1, dt * (person.act && person.act.clip == 'fear' ? 16 : 5)));
  if (person.walkAmount > 0.03) {
    const clip = crowdClips[person.walkClip || 'w'];
    person.gaitPhase =
      (person.gaitPhase +
        (distance / ((person.appearance ? person.appearance.heightScale : 1) * clip.strideLength * Math.max(person.walkAmount, 0.45))) *
          TAU) %
      TAU;
  }
}

/** кадр анимации на месте в этот момент */
export const standFrameAt = (clipName: string, time: number, phase: number) => {
  const clip = crowdClips[clipName];
  return clip.firstFrame + ((time / clip.period + phase) % 1) * clip[0];
};
