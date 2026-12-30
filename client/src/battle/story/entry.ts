import { rememberNickname } from '../../net/nickname.ts';
import { changeCity, crossOver } from './passage.ts';

const TITLE = 'Батл-рояль в Петербурге';

const whenReady = (screen: Element, act: () => void) => {
  const check = () => screen.classList.contains('ready') && (observer.disconnect(), act());
  const observer = new MutationObserver(check);
  observer.observe(screen, { attributes: true, attributeFilter: ['class'] });
  check();
};

/** Переход между городом и боем: кнопки на стартовом экране и в меню, вход без стартового экрана. */
export const startEntry = ({ battling, online }: { battling: boolean; online: boolean }) => {
  const root = document.documentElement;
  const [screen, go, menuButton] = ['start', 'go', 'bgame'].map((id) => document.getElementById(id)!);
  if (battling) {
    document.title = TITLE;
    menuButton.textContent = 'Выйти в город';
    menuButton.classList.add('out');
  }
  document.getElementById('gbr')!.addEventListener('click', () => {
    rememberNickname();
    crossOver();
  });
  menuButton.addEventListener('click', crossOver);
  document.getElementById('gcity')!.addEventListener('click', () => {
    rememberNickname();
    changeCity();
  });
  document.getElementById('bcity')!.addEventListener('click', changeCity);

  const alone = battling && !online;
  root.classList.toggle('alone', alone);
  if (alone) root.classList.remove('hurry');
  if (root.classList.contains('hurry')) whenReady(screen, () => {
    root.classList.remove('hurry');
    go.click();
  });
};
