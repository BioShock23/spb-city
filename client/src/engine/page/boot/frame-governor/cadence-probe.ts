/** пробные кадры: экран держит 30 или 60 */
export function createCadenceProbe(onDetected?: (refreshRate: number) => void) {
  let framesLeft = 0;
  let retries = 0;
  const frameTimes: number[] = [];
  const probe = {
    who: 0,
    get on() {
      return framesLeft > 0;
    },
    start(frameCount = 3) {
      frameTimes.length = 0;
      framesLeft = frameCount;
    },
    stop() {
      framesLeft = frameTimes.length = 0;
    },
    reset() {
      framesLeft = frameTimes.length = probe.who = retries = 0;
    },
    feed(frameMs: number) {
      if (!framesLeft || (frameTimes.push(frameMs), --framesLeft)) {
        return false;
      }
      const fastest = Math.min(...frameTimes.slice(frameTimes.length > 3 ? 3 : 1));
      probe.who = fastest > 28 && fastest < 38 ? 30 : fastest < 24 || ++retries > 2 ? 60 : 0;
      if (probe.who && onDetected) {
        onDetected(probe.who);
      }
      return true;
    },
  };
  return probe;
}
