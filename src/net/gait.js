const TOP_PACE = 9;
const RUNNING = 3;
const KICK_FADE = 12;
const STEP_LENGTH = { run: 2.7, walk: 1.45 };

/** Шаг, падение и отдача того, кого ведёт другая игра. */
export const walk = (peer, place, dt) => {
  const { shown } = peer;
  const pace = shown && dt > 0 ? Math.hypot(place.x - shown.x, place.y - shown.y) / dt : 0;
  peer.pace = Math.min(TOP_PACE, (peer.pace ?? 0) + (pace - (peer.pace ?? 0)) * Math.min(1, dt * 10));
  peer.phase += (peer.pace * dt * Math.PI * 2) / (peer.pace > RUNNING ? STEP_LENGTH.run : STEP_LENGTH.walk);
  peer.shown = place;
  peer.dead = peer.health ? 0 : peer.dead + dt;
  peer.kick = (peer.kick ?? 0) * Math.exp(-dt * KICK_FADE);
};
