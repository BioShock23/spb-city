/** Высота деки самоката: на ней едут стоя. */
export const DECK = 0.15;

/** На сколько метров опускаются глаза и грудь. */
export const LOWERED = { stand: 0, crouch: 0.62, slide: 0.86, ride: -DECK };

/** Высота тела для пуль. low: на сколько метров оно опустилось. */
export const bodyHeight = (low = 0) => 1.84 - low;
