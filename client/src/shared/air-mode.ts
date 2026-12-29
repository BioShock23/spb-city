// @ts-nocheck
/** Как игрок движется для других: под куполом glide, без купола fall. */
export const airMode = ({ mode, glider }) => (mode === 'glide' && glider && !glider.isOpen ? 'fall' : mode);

export const isInAir = (mode: string) => mode === 'glide' || mode === 'fall';
