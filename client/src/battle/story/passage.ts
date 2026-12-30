/** Отметка для загрузчика страницы (page/loader.ts): войти сразу, не показывая стартовый экран. */
export const HURRY = 'start-now';

const BATTLE = 'battle';

/** Та же страница на другой стороне: из города в бой или обратно. Остальное в адресе сохраняется. */
export const otherSide = (href: string) => {
  const url = new URL(href);
  const rest = url.search.slice(1).split('&').filter((part) => part && part.split('=')[0] !== BATTLE);
  if (!url.searchParams.has(BATTLE)) rest.push(BATTLE);
  url.search = rest.join('&');
  return url.href;
};

/** Ссылка для друзей: без своего места в городе. */
export const inviteLink = (href: string) => {
  const url = new URL(href);
  url.search = url.search.slice(1).split('&').filter((part) => part && part.split('=')[0] !== 'at').join('&');
  url.hash = '';
  return url.href;
};

export const crossOver = () => {
  try {
    sessionStorage.setItem(HURRY, '1');
  } catch {}
  location.assign(otherSide(location.href));
};
