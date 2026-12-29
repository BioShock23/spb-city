/** На сколько метров опускаются глаза и грудь. */
export const LOWERED = { stand: 0, crouch: 0.62, slide: 0.86 };

/** Высота тела для пуль. low: на сколько метров оно опустилось. */
export const bodyHeight = (low = 0) => 1.84 - low;
