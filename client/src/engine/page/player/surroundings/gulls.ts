import { propGeometriesState } from '../../props/prop-geometries.ts';
import { currentSky } from '../../weather/day-state.ts';
import { player } from '../placement.ts';
import type { EngineMesh } from '../../render/draw-batching.ts';

export type Gull = ReturnType<typeof createGulls>[number];

/** двенадцать чаек: r радиус круга, a угол, set уже в небе */
export const createGulls = () =>
  [...Array(12)].map((unusedValue, gullIndex) => ({
    r: 14 + ((gullIndex * 4) % 30),
    a: gullIndex * 2.4,
    height: 11 + ((gullIndex * 5) % 17),
    angularSpeed: (0.25 + (gullIndex % 4) * 0.06) * (gullIndex & 1 ? 1 : -1),
    x: 0,
    y: 0,
    flapPhase: gullIndex / 12,
    set: 0,
  }));

/** кружит чаек; новых выпускает рядом с игроком, если вокруг хватает воды и не зима */
export function moveGulls(gulls: Gull[], dt: number, waterAmount: number) {
  for (const gull of gulls) {
    gull.a += gull.angularSpeed * dt;
    const dx = gull.x - player.x;
    const dy = gull.y - player.y;
    if (!gull.set || dx * dx + dy * dy > 40000) {
      if (waterAmount < 0.12 || currentSky.win > 0.5) {
        gull.set = 0;
        continue;
      }
      const angle = Math.random() * 6.283;
      const distance = 20 + Math.random() * 90;
      gull.x = player.x + Math.cos(angle) * distance;
      gull.y = player.y + Math.sin(angle) * distance;
      gull.set = 1;
    }
  }
}

/** пишет летящих чаек в инстансы меша; крылья машут рывками */
export function drawGulls(gulls: Gull[], gullMesh: EngineMesh) {
  const gullGeometry = gullMesh.geometry;
  const attributes = gullGeometry.attributes;
  const now = performance.now();
  let shownGullCount = 0;
  for (const gull of gulls) {
    if (gull.set) {
      attributes.iA.setXYZW(
        shownGullCount,
        gull.x + Math.cos(gull.a) * gull.r - propGeometriesState.instanceOrigin[0],
        gull.height + Math.sin(gull.a * 1.7) * 3,
        -(gull.y + Math.sin(gull.a) * gull.r - propGeometriesState.instanceOrigin[1]),
        Math.PI + gull.a - (gull.angularSpeed > 0 ? 0 : Math.PI),
      );
      attributes.iB.setXYZW(
        shownGullCount++,
        1,
        1 + 1.6 * Math.sin(now / 110 + gull.flapPhase * 30) * Math.max(0, Math.sin(now / 1700 + gull.flapPhase * 9)),
        1,
        gull.flapPhase,
      );
    }
  }
  if (shownGullCount) {
    attributes.iA.needsUpdate = attributes.iB.needsUpdate = true;
  }
  gullGeometry.instanceCount = shownGullCount;
  gullMesh.userData.originUniform!.value.set(propGeometriesState.instanceOrigin[0], 0, -propGeometriesState.instanceOrigin[1]);
}
