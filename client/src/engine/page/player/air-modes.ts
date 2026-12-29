// @ts-nocheck
const AIRBORNE = new Set(['fly', 'plane', 'glide']);
const CARRIED = new Set(['plane', 'glide']);

/** игрок в воздухе: своим полётом, в самолёте или под куполом */
export const isAirborne = (mode: string) => AIRBORNE.has(mode);

/** самолёт и параплан: выйти из них клавишами режимов нельзя */
export const isCarried = (mode: string) => CARRIED.has(mode);
