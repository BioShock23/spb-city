/** Открыта ли игра своим окном, а не вкладкой. Спрашивать до полного экрана: в нём вкладка неотличима от окна. */
export const isOwnWindow = () => !matchMedia('(display-mode: browser)').matches;
