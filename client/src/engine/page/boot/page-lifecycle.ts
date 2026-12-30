const pageDocument = document;

export const waitUntilVisible = (shouldWait: boolean) =>
  !shouldWait || !pageDocument.hidden
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        const onShown = () => {
          if (!pageDocument.hidden) {
            pageDocument.removeEventListener('visibilitychange', onShown);
            removeEventListener('pageshow', onShown);
            resolve();
          }
        };
        pageDocument.addEventListener('visibilitychange', onShown);
        addEventListener('pageshow', onShown);
      });

export function suspendWhenHidden(suspend: () => unknown, resume: () => void, delayMs = 2500) {
  let timer: ReturnType<typeof setTimeout> | 0 = 0;
  let isSuspended = false;
  const onVisibilityChange = () => {
    clearTimeout(timer);
    if (pageDocument.hidden) {
      timer = setTimeout(() => {
        if (pageDocument.hidden && !isSuspended) {
          isSuspended = suspend() !== false;
        }
      }, delayMs);
    } else if (isSuspended) {
      isSuspended = false;
      resume();
    }
  };
  pageDocument.addEventListener('visibilitychange', onVisibilityChange);
  addEventListener('pageshow', onVisibilityChange);
  onVisibilityChange();
}

export function afterVisibleTime(requiredMs: number, callback: () => void) {
  let visibleMs = 0;
  let previousTime = performance.now();
  const interval = setInterval(() => {
    const now = performance.now();
    const delta = now - previousTime;
    previousTime = now;
    if (!pageDocument.hidden && delta < 3000 && (visibleMs += delta) > requiredMs) {
      clearInterval(interval);
      callback();
    }
  }, 1000);
}
