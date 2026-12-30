/** Чем заканчивать подсказку о прыжке. На телефоне кнопка и так на экране, слова не нужны. */
export const jumpHint = (what: string) => (globalThis.matchMedia?.('(pointer:coarse)').matches ? '' : `Пробел${what}`);
