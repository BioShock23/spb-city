import { leaveQuietly } from '../engine/page/boot/leaving.ts';

const PERIOD = 5 * 60_000;

const latestBuild = async () => {
  try {
    const response = await fetch('version.json', { cache: 'no-store' });
    return response.ok ? ((await response.json()) as { build: string }).build : null;
  } catch {
    return null;
  }
};

/** Игру не закрывают днями, поэтому новую версию ищет она сама. До входа обновляется молча, во время игры предлагает кнопку в меню. */
export const startUpdates = ({ say, enterAtOnce }: { say: (text: string) => void; enterAtOnce: () => void }) => {
  const own = document.documentElement.dataset.build;
  const button = document.getElementById('fresh') as HTMLButtonElement;
  const isPlaying = () => document.body.classList.contains('play');
  const reload = () => leaveQuietly(() => location.reload());

  const check = async () => {
    if (!button.hidden || document.hidden) return;
    const latest = await latestBuild();
    if (!latest || latest === own) return;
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
