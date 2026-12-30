/** Судно, от которого расходятся волны. */
export interface WakeBoat {
  x: number;
  y: number;
  heading: number;
  speed: number;
}

let wakeBoats: WakeBoat[] = [];

export const setWakeBoats = (boats: WakeBoat[]) => {
  wakeBoats = boats;
};

/** высота кильватерных волн катеров в точке */
export function getWakeHeight(x: number, y: number, unusedArg?: number) {
  let waveHeight = 0;
  for (let i = 0; i < wakeBoats.length; i++) {
    const boat = wakeBoats[i];
    const dx = x - boat.x;
    const dy = y - boat.y;
    if (dx > 90 || dx < -90 || dy > 90 || dy < -90 || !(boat.speed > 0.6)) {
      continue;
    }
    const sinHeading = Math.sin(boat.heading);
    const cosHeading = Math.cos(boat.heading);
    const behind = -(dx * sinHeading + dy * cosHeading) + 5;
    const lateral = Math.abs(dx * cosHeading - dy * sinHeading);
    if (behind < -3 || behind > 80) {
      continue;
    }
    const strength = Math.min(1.25, boat.speed / 3.6);
    const fade = Math.exp(-Math.max(0, behind) / 42) * strength;
    const crestOffset = (lateral - 1.7 - Math.max(0, behind) * 0.34) / 1.05;
    waveHeight += 0.36 * fade * (Math.exp(-crestOffset * crestOffset) - 0.55 * Math.exp(-(crestOffset + 1.7) * (crestOffset + 1.7)));
    if (crestOffset < 0 && behind > 0) {
      waveHeight += 0.07 * fade * Math.cos(behind * 1.25);
    }
  }
  return waveHeight;
}
