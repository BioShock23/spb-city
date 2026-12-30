/** Бой включает ссылка ?battle: по ней же можно позвать друзей. */
export const isBattle = ({ search }: Pick<Location, 'search'>) => new URLSearchParams(search).has('battle');
