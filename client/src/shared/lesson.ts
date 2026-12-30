/** Знает ли игрок этот приём: подсказка нужна, пока он не сделал так сам. Если браузер не даёт запомнить, помнит до закрытия страницы. */
export const createLesson = (name: string) => {
  const key = `lesson-${name}`;
  let learned = false;
  try {
    learned = localStorage.getItem(key) !== null;
  } catch {}
  return {
    get learned() {
      return learned;
    },
    learn() {
      if (learned) return;
      learned = true;
      try {
        localStorage.setItem(key, '1');
      } catch {}
    },
  };
};
