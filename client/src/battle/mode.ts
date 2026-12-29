// @ts-nocheck
/** Бой включает ссылка ?battle: по ней же можно позвать друзей. */
export const isBattle = ({ search }) => new URLSearchParams(search).has('battle');
