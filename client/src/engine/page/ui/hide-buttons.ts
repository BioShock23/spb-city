const readFlag = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return 1;
  }
};

const setFlag = (key: string) => {
  try {
    localStorage.setItem(key, 1 as unknown as string);
  } catch {}
};

/** кнопка прятать кнопки и всплывающие подсказки к ней */
export function initHideButtonsToggle() {
  const button = document.querySelector<HTMLElement>('#bhid')!;
  const hint = document.querySelector<HTMLElement>('#hh')!;
  const bodyClasses = document.body.classList;
  let hideTimer: number | ReturnType<typeof setTimeout> = 0;
  const visibleButtonRect = () => {
    const rect = button.getBoundingClientRect();
    return rect.width > 2 && getComputedStyle(button).visibility != 'hidden' ? rect : null;
  };
  const closeHint = () => {
    clearTimeout(hideTimer);
    hint.classList.remove('on');
    button.classList.remove('hi');
  };
  const showHint = (flagKey: string, text: string, duration: number) => {
    const rect = visibleButtonRect();
    if (!rect || readFlag(flagKey)) {
      return !!rect;
    }
    setFlag(flagKey);
    hint.textContent = text;
    const rightOffset = Math.max(10, innerWidth - rect.right - 8);
    hint.style.top = rect.bottom + 12 + 'px';
    hint.style.right = rightOffset + 'px';
    hint.style.setProperty('--a', innerWidth - rightOffset - rect.left - rect.width / 2 - 7 + 'px');
    hint.classList.add('on');
    button.classList.add('hi');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(closeHint, duration);
    return true;
  };
  hint.onclick = closeHint;
  button.onclick = () => {
    button.blur();
    closeHint();
    setFlag('spbh1');
    const isHidden = bodyClasses.toggle('hid');
    button.ariaLabel = isHidden ? 'Показать кнопки' : 'Спрятать кнопки';
    if (isHidden) {
      showHint('spbh2', 'Кнопки вернутся, если нажать сюда ещё раз', 4500);
    }
  };
  return () => {
    if (readFlag('spbh1')) {
      return;
    }
    let attempts = 0;
    const poll = setInterval(() => {
      if (
        ++attempts > 400 ||
        readFlag('spbh1') ||
        (attempts > 40 && showHint('spbh1', 'Здесь можно спрятать кнопки, чтобы ничего не мешало смотреть на город', 9000))
      ) {
        clearInterval(poll);
      }
    }, 1500);
  };
}
