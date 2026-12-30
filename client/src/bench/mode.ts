/** Замер включает ссылка ?bench: её посылают другу, чтобы узнать, потянет ли его компьютер. */
export const isBench = ({ search }: Pick<Location, 'search'>) => new URLSearchParams(search).has('bench');
