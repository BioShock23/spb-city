import { h } from './element.ts';

const HOLD = 800;

const STYLE = `
#bfinish{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;background-image:linear-gradient(#d8412f,#d8412f)!important;background-repeat:no-repeat!important;background-size:0 100%!important;transition:background-size .15s}
#bfinish.held{background-size:100% 100%!important;transition:background-size ${HOLD}ms linear}
#bfinish[hidden]{display:none!important}`;

/** Кнопка в меню кончает бой для всех, поэтому её надо подержать: она заполняется цветом. */
export const createFinish = (finish: () => unknown) => {
  document.head.append(h('style', { textContent: STYLE }));
  const root = h('button', { id: 'bfinish', hidden: true }, 'Завершить матч');
  document.getElementById('ma')!.append(root);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const release = () => {
    clearTimeout(timer);
    root.classList.remove('held');
  };
  root.addEventListener('pointerdown', ({ button }) => {
    if (button) return;
    release();
    root.classList.add('held');
    timer = setTimeout(() => {
      release();
      finish();
    }, HOLD);
  });
  for (const name of ['pointerup', 'pointerleave', 'pointercancel']) root.addEventListener(name, release);
  /** Короткое нажатие не закрывает меню: видно, что кнопка начала заполняться. */
  root.addEventListener('click', (event) => event.stopPropagation());
  root.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    show(isOn: boolean) {
      if (root.hidden === !isOn) return;
      root.hidden = !isOn;
      release();
    },
  };
};
