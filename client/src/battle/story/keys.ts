// @ts-nocheck
/** Клавиши экранов боя. Нажатие, которое пригодилось здесь, до игры не доходит. */
export const listenKeys = (act) => {
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target?.closest?.('input,select,button') && event.code !== 'KeyA' && event.code !== 'KeyD') return;
    if (!act(event.code, event.repeat)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
};
