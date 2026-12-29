/** прогревает программы по одной в простые кадры */
export function createShaderWarmup({ key: getProgramKey, busy: isBusy, draw: drawScene }) {
  const seenKeys = new Set();
  const now = () => performance.now();
  let isRunning = false;
  let isDrawing = false;
  let startedAt = 0;
  let notBefore = 0;
  let emptyPasses = 0;
  let compiledMaterial = null;
  let onDone = null;
  let settleFrames = 0;
  let worstFrame = 0;
  let lastStepAt = 0;
  const finish = () => {
    isRunning = false;
    const callback = onDone;
    onDone = null;
    return callback;
  };
  const finishLater = () => {
    const callback = finish();
    if (callback) {
      setTimeout(callback, 60);
    }
  };
  return {
    get on() {
      return isRunning;
    },
    get q() {
      return isDrawing;
    },
    get n() {
      return seenKeys.size;
    },
    start() {
      isRunning = true;
      startedAt = now();
      notBefore = startedAt + 400;
      emptyPasses = settleFrames = 0;
    },
    stop: finish,
    after(callback) {
      onDone = callback;
    },
    cut(objects) {
      for (const object of objects) {
        const material = Array.isArray(object.material) ? object.material[0] : object.material;
        const key = getProgramKey(material);
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          compiledMaterial = material;
          objects.length = 1;
          objects[0] = object;
          return;
        }
      }
      objects.length = 0;
    },
    step() {
      const now2 = now();
      const frameTime = now2 - lastStepAt;
      lastStepAt = now2;
      if (!!isRunning) {
        if (now2 - startedAt > 20000) {
          return finishLater();
        }
        if (
          !(
            settleFrames &&
            ((worstFrame = Math.max(worstFrame, frameTime)),
            --settleFrames || (notBefore = now2 + (worstFrame > 60 ? Math.min(500, worstFrame) : 0)),
            !onDone)
          ) &&
          !(!onDone && (now2 < notBefore || isBusy()))
        ) {
          compiledMaterial = null;
          isDrawing = true;
          try {
            drawScene();
          } finally {
            isDrawing = false;
          }
          if (compiledMaterial) {
            emptyPasses = 0;
            settleFrames = 3;
            worstFrame = 0;
          } else if (++emptyPasses > 2 || onDone) {
            finishLater();
          }
        }
      }
    },
  };
}
