import type { PlayerMode } from '../engine/page/player/placement.ts';
import type { Flag } from '../engine/shared/math/scalar.ts';

interface Flyer {
  mode: PlayerMode;
  glider?: { isOpen: Flag } | null;
}

/** Как игрок движется для других: под куполом glide, без купола fall. */
export const airMode = ({ mode, glider }: Flyer) => (mode === 'glide' && glider && !glider.isOpen ? 'fall' : mode);

export const isInAir = (mode: string) => mode === 'glide' || mode === 'fall';
