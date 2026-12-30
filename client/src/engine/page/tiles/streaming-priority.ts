export const viewDistanceForAltitude = (altitude: number) =>
  altitude <= 25 ? 4200 : altitude >= 300 ? 9500 : 4200 + 5300 * Math.pow((altitude - 25) / 275, 0.6);

/** скорость и направление игрока для очерёдности плиток */
export function createMotionTracker(player: { x: number; y: number; eyeHeight: number }) {
  let lastX = 0;
  let lastY = 0;
  let lastAltitude = 0;
  let lastSampleTime = 0;
  let directionX = 0;
  let directionY = 0;
  let speed = 0;
  let climbSpeed = 0;
  return {
    get speed() {
      return speed;
    },
    get fast() {
      return speed > 25 || climbSpeed > 12;
    },
    step() {
      const now = performance.now();
      const elapsed = (now - lastSampleTime) / 1000;
      if (elapsed < 0.25) {
        return;
      }
      climbSpeed = elapsed > 2 ? 0 : climbSpeed * 0.5 + ((player.eyeHeight - lastAltitude) / elapsed) * 0.5;
      lastAltitude = player.eyeHeight;
      const dx = player.x - lastX;
      const dy = player.y - lastY;
      const moved = Math.sqrt(dx * dx + dy * dy);
      lastX = player.x;
      lastY = player.y;
      lastSampleTime = now;
      if (elapsed > 2 || moved > 400 * Math.max(elapsed, 1)) {
        speed = 0;
        return;
      }
      const sampleSpeed = moved / elapsed;
      speed += (sampleSpeed - speed) * 0.5;
      if (moved > 1) {
        directionX = dx / moved;
        directionY = dy / moved;
      }
    },
    key(x: number, y: number, distance: number) {
      if (speed < 25) {
        return distance;
      }
      const ahead = (x - player.x) * directionX + (y - player.y) * directionY;
      return distance - ahead * Math.min(0.6, speed * 0.008);
    },
    past(x: number, y: number, distance: number) {
      return speed > 25 && distance > 1200 && (x - player.x) * directionX + (y - player.y) * directionY < -0.5 * distance;
    },
    keep(x: number, y: number, limit: number) {
      return speed > 25 && (x - player.x) * directionX + (y - player.y) * directionY < 0 ? Math.min(limit, 500) : limit;
    },
  };
}
