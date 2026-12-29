// @ts-nocheck
import { pushLimited } from './frame-samples.ts';

/** время видеокарты на кадр; ответ приходит через несколько кадров */
export function createGpuTimer(gl, timerExt, gpuSamples: number[]) {
  const freeQueries = [];
  const pendingQueries = [];
  let activeQuery = null;

  const read = () => {
    const isDisjoint = gl.getParameter(timerExt.GPU_DISJOINT_EXT);
    for (; pendingQueries.length && gl.getQueryParameter(pendingQueries[0], gl.QUERY_RESULT_AVAILABLE);) {
      const query = pendingQueries.shift();
      const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1000000;
      freeQueries.push(query);
      if (!isDisjoint && ms > 0.02 && ms < 500) {
        pushLimited(gpuSamples, ms, 24);
      }
    }
  };

  return {
    read,
    get pendingCount() {
      return pendingQueries.length;
    },
    begin() {
      if (!activeQuery && pendingQueries.length <= 5) {
        activeQuery = freeQueries.pop() || gl.createQuery();
        gl.beginQuery(timerExt.TIME_ELAPSED_EXT, activeQuery);
      }
    },
    end() {
      if (activeQuery) {
        gl.endQuery(timerExt.TIME_ELAPSED_EXT);
        pendingQueries.push(activeQuery);
        activeQuery = null;
      }
      if (pendingQueries.length) {
        read();
      }
    },
  };
}
