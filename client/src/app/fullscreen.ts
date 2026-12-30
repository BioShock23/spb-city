/** Клавиши, которые в полном экране достаются игре: Esc открывает меню, а Ctrl+W, Ctrl+T и Ctrl+N ничего не закрывают и не открывают. */
const GAME_KEYS = ['Escape', 'KeyW', 'KeyT', 'KeyN'];

interface FullscreenPage extends HTMLElement {
  requestFullscreen(options?: FullscreenOptions & { keyboardLock?: 'browser' }): Promise<void>;
}
type KeyboardNavigator = Navigator & { keyboard?: { lock?(codes: string[]): Promise<void> } };

const enter = async () => {
  try {
    await (document.documentElement as FullscreenPage).requestFullscreen({ navigationUI: 'hide', keyboardLock: 'browser' });
    await (navigator as KeyboardNavigator).keyboard?.lock?.(GAME_KEYS);
  } catch {}
};

/** Кнопка в меню, а в своём окне ещё и сам: с первого щелчка по игре. */
export const startFullscreen = ({ ownWindow }: { ownWindow: boolean }) => {
  if (!document.fullscreenEnabled || !matchMedia('(pointer:fine)').matches) return;
  const button = document.getElementById('bfull') as HTMLButtonElement;
  const canvas = document.getElementById('c')!;
  button.hidden = false;
  button.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : enter()));
  document.addEventListener('fullscreenchange', () => {
    const title = document.fullscreenElement ? 'Выйти из полного экрана' : 'На весь экран';
    button.title = title;
    button.setAttribute('aria-label', title);
    button.classList.toggle('on', Boolean(document.fullscreenElement));
  });
  if (!ownWindow) return;

  const first = new AbortController();
  const begin = async () => {
    first.abort();
    if (document.fullscreenElement) return;
    await enter();
    // Переход в полный экран может отпустить мышь, а игрок только что вошёл в игру.
    if (document.fullscreenElement && !document.pointerLockElement) canvas.requestPointerLock?.()?.catch?.(() => {});
  };
  for (const target of [canvas, document.getElementById('go')!]) target.addEventListener('click', (event) => event.isTrusted && begin(), { signal: first.signal });
};
