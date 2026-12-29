// @ts-nocheck
import { approach, lerp } from '../shared/smoothing.ts';
import { LOWERED } from '../shared/stance.ts';

const TOP_PACE = 9;
const RUNNING = 3;
const KICK_FADE = 12;
const TURN_OVER = 6;
const SINK = 13;
const STEP_LENGTH = { run: 2.7, walk: 1.45 };

/** Шаг, падение и отдача того, кого ведёт другая игра. */
export const walk = (peer, place, dt: number) => {
  const { shown } = peer;
  const pace = shown && dt > 0 ? Math.hypot(place.x - shown.x, place.y - shown.y) / dt : 0;
  peer.pace = Math.min(TOP_PACE, (peer.pace ?? 0) + (pace - (peer.pace ?? 0)) * Math.min(1, dt * 10));
  peer.phase += (peer.pace * dt * Math.PI * 2) / (peer.pace > RUNNING ? STEP_LENGTH.run : STEP_LENGTH.walk);
  peer.prone = (peer.prone ?? 0) + (Number(place.mode === 'fall') - (peer.prone ?? 0)) * Math.min(1, dt * TURN_OVER);
  const sink = shown && dt > 0 ? (shown.height - place.height) / dt : 0;
  peer.sink = lerp(peer.sink ?? 0, sink, approach(dt, SINK));
  peer.crouched = lerp(peer.crouched ?? 0, Number(place.stance === 'crouch' || place.stance === 'slide'), approach(dt, SINK));
  peer.sliding = lerp(peer.sliding ?? 0, Number(place.stance === 'slide'), approach(dt, SINK));
  peer.lowered = peer.crouched * lerp(LOWERED.crouch, LOWERED.slide, peer.sliding);
  peer.shown = place;
  peer.dead = peer.health ? 0 : peer.dead + dt;
  peer.kick = (peer.kick ?? 0) * Math.exp(-dt * KICK_FADE);
};
