let expected = false;

/** Игра сама уходит со страницы или перезагружает её: вопрос не нужен. */
export const leaveQuietly = (leave: () => void) => {
  expected = true;
  leave();
};

/** Ctrl+W посреди игры не должен её закрывать: браузер переспросит. */
export const guardLeaving = () =>
  addEventListener('beforeunload', (event) => {
    if (!expected && document.body.classList.contains('play')) event.preventDefault();
  });
