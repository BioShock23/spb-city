import { startFullscreen } from './fullscreen.ts';
import { startInstall } from './install.ts';
import { guardLeaving } from '../engine/page/boot/leaving.ts';
import { startUpdates } from './update.ts';
import { isOwnWindow } from './window-kind.ts';

/** Игра как программа: своё окно, полный экран, установка и обновления. Внутри та же страница, отдельной сборки нет. */
export const startApp = ({ battling, say, enterAtOnce }: { battling: boolean; say: (text: string) => void; enterAtOnce: () => void }) => {
  const ownWindow = isOwnWindow();
  guardLeaving();
  startFullscreen({ ownWindow });
  startInstall({ ownWindow });
  if (!battling) startUpdates({ say, enterAtOnce });
};
