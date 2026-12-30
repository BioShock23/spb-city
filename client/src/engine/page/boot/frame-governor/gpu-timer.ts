import { pushLimited } from './frame-samples.ts';

/** время видеокарты на кадр; ответ приходит через несколько кадров */
/** EXT_disjoint_timer_query_webgl2, в lib.dom его нет */
export interface TimerQueryExtension {
  TIME_ELAPSED_EXT: number;
  GPU_DISJOINT_EXT: number;
}

export type GpuTimer = ReturnType<typeof createGpuTimer>;

export function createGpuTimer(gl: WebGL2RenderingContext, timerExt: TimerQueryExtension, gpuSamples: number[]) {
  const freeQueries: WebGLQuery[] = [];
  const pendingQueries: WebGLQuery[] = [];
  let activeQuery: WebGLQuery | null = null;

  const read = () => {
    const isDisjoint = gl.getParameter(timerExt.GPU_DISJOINT_EXT);
    for (; pendingQueries.length && gl.getQueryParameter(pendingQueries[0], gl.QUERY_RESULT_AVAILABLE);) {
      const query = pendingQueries.shift()!;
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
