import { leaveQuietly } from '../engine/page/boot/leaving.ts';

const PERIOD = 5 * 60_000;
const IMPATIENT_PERIOD = 5000;

const latestBuild = async () => {
  try {
    const response = await fetch('version.json', { cache: 'no-store' });
    return response.ok ? ((await response.json()) as { build: string }).build : null;
  } catch {
    return null;
  }
};

const isFresh = (latest: string | null) => Boolean(latest) && latest !== document.documentElement.dataset.build;

/** Сервер обновляется раньше сайта, поэтому после отказа по версии новая страница появляется не сразу. */
export const awaitUpdate = (reload: () => void) => {
  const timer = setInterval(async () => {
    if (!isFresh(await latestBuild())) return;
    clearInterval(timer);
    reload();
  }, IMPATIENT_PERIOD);
};

/** Игру не закрывают днями, поэтому новую версию ищет она сама. До входа обновляется молча, во время игры предлагает кнопку в меню. */
export const startUpdates = ({ say, enterAtOnce }: { say: (text: string) => void; enterAtOnce: () => void }) => {
  const button = document.getElementById('fresh') as HTMLButtonElement;
  const isPlaying = () => document.body.classList.contains('play');
  const reload = () => leaveQuietly(() => location.reload());

  const check = async () => {
    if (!button.hidden || document.hidden) return;
    if (!isFresh(await latestBuild())) return;
    if (!isPlaying()) return reload();
    button.hidden = false;
    say('Вышло обновление, кнопка в меню');
  };

  button.addEventListener('click', () => {
    enterAtOnce();
    reload();
  });
  document.addEventListener('visibilitychange', check);
  setInterval(check, PERIOD);
};
