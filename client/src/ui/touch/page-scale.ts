// @ts-nocheck
/** Safari увеличивает страницу жестами и двойным касанием даже поверх игры. */
export const keepPageScale = () => {
  if (!matchMedia('(pointer:coarse)').matches) return;
  const keep = (event) => event.cancelable && event.preventDefault();
  for (const type of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(type, keep, { passive: false });
};
