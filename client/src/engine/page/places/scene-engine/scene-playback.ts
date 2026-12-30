import type { TimeOfDay } from '../../render/time-of-day.ts';
import type { SceneEntry, SceneView } from '../scene-engine.ts';

/** запускает, останавливает и двигает во времени построенную сценку */
export function playScene(
  entry: SceneEntry,
  dt: number,
  season: TimeOfDay,
  { distance, flatDistance, nearRadius, isFacing, isShaderReady }: SceneView,
) {
  const def = entry.description;
  const scene = entry.stage!;
  const canStart = distance < nearRadius && isFacing && isShaderReady;
  if (entry.elapsed < 0) {
    if (canStart && (!def.when || def.when(season))) {
      entry.elapsed = 0;
      scene.dirty = true;
    }
  } else {
    entry.elapsed += dt;
    if (distance > nearRadius * 1.9 || (entry.elapsed > (def.len || 24) && ((!isFacing && flatDistance > 6) || distance > nearRadius))) {
      if ((entry.away += dt) > (distance > nearRadius * 1.9 ? 5 : 2.5)) {
        rewindScene(entry);
      }
    } else {
      entry.away = 0;
    }
  }
  scene.elapsed = entry.elapsed;
  if (entry.elapsed >= 0 || def.loop) {
    const edgeDistance = distance - (def.size || 0) * 0.4;
    const tickEvery = edgeDistance > 70 ? 4 : edgeDistance > 38 || (!isFacing && edgeDistance > 9) ? 2 : 1;
    entry.pendingTime = (entry.pendingTime || 0) + dt;
    if (tickEvery == 1 || (entry.frameCount = (entry.frameCount || 0) + 1) % tickEvery == 0) {
      scene.act.tick?.(entry.elapsed, Math.min(entry.pendingTime, 0.12), scene);
      entry.pendingTime = 0;
    }
  }
  scene.flush();
}

/** возвращает сценку к началу, следующий показ пойдёт заново */
export function rewindScene(entry: SceneEntry) {
  entry.elapsed = -1;
  entry.away = 0;
  if (entry.stage && !entry.stage.hasFailed) {
    entry.stage.act.reset?.(entry.stage);
    entry.stage.act.tick?.(-1, 0, entry.stage);
  }
}
