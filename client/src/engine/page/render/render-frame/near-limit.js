import { placementState } from '../../player/placement.js';
import { rideState } from '../../player/ride-mode.js';

const FARTHEST = 8;
const LINES = 0.8;

/** с высоты ближнюю границу кадра отодвигают ради точности дали, но купол, стропы и самолёт рядом она резать не должна */
export function nearestLimit() {
  switch (placementState.playerMode) {
    case 'glide':
      return LINES;
    case 'plane':
      return Math.min(FARTHEST, Math.max(0.12, rideState.distance * 0.2));
    default:
      return FARTHEST;
  }
}
