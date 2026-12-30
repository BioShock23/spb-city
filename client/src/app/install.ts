export interface InstallOffer extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  /** предложение установить игру, если браузер сделал его раньше, чем она загрузилась: его ловит page/loader.ts */
  var __installOffer: InstallOffer | undefined;
}

const SAFARI_WAY = 'Файл → Добавить в Dock';

/** Safari на маке ставить умеет, но только из своего меню. */
const isDesktopSafari = () => /^Apple/.test(navigator.vendor) && matchMedia('(pointer:fine)').matches;

/** Кнопка на стартовом экране. Видна, только если браузер умеет ставить игру и она ещё не стоит. */
export const startInstall = ({ ownWindow }: { ownWindow: boolean }) => {
  const button = document.getElementById('install') as HTMLButtonElement;
  if (ownWindow) return;
  let offer = globalThis.__installOffer;

  const show = () => (button.hidden = !offer && !isDesktopSafari());
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    offer = event as InstallOffer;
    show();
  });
  addEventListener('appinstalled', () => {
    offer = undefined;
    button.hidden = true;
  });
  button.addEventListener('click', async () => {
    if (!offer) {
      button.textContent = SAFARI_WAY;
      return;
    }
    const asked = offer;
    offer = undefined;
    await asked.prompt();
    show();
  });
  show();
};
