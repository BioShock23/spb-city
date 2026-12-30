import { WebGLRenderTarget } from 'three';
import type { Object3D, WebGLRenderer } from 'three';
import type { TimerQueryExtension } from './frame-governor/gpu-timer.ts';

const GPU_PHASES_FALLBACK: [phase: string, frames: number][] = [
  ['-', 30],
  ['x', 3],
  ['t', 3],
  ['m', 3],
  ['z', 2],
];

const GPU_PHASES: [phase: string, frames: number][] = [
  ['-', 30],
  ['x', 6],
  ['t', 12],
  ['f', 4],
  ['o', 16],
  ['m', 6],
  ['z', 2],
  ['s', 2],
  ['g', 2],
  ['w', 2],
];

export function createGpuSync(renderer: WebGLRenderer) {
  let target: WebGLRenderTarget | null = null;
  const pixel = new Uint8Array(4);
  return () => {
    target ||= new WebGLRenderTarget(1, 1, {
      depthBuffer: false,
    });
    const previousTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel);
    renderer.setRenderTarget(previousTarget);
    return performance.now();
  };
}

const GPU_PHASES_DESKTOP: [phase: string, frames: number][] = [
  ['-', 30],
  ['x', 6],
  ['t', 6],
  ['r', 6],
  ['f', 4],
  ['o', 4],
  ['m', 6],
  ['p', 6],
  ['z', 2],
  ['s', 2],
  ['g', 2],
  ['w', 2],
];

/** однократный замер времени проходов кадра и отправка отчёта */
interface GpuProfilerParts {
  renderer: WebGLRenderer;
  send: (report: string) => void;
  parts: () => { sky: Object3D | null; water: Object3D | null };
  desk: boolean;
  getLevel: () => number | string;
}

export type GpuProfiler = ReturnType<typeof createGpuProfiler>;

export function createGpuProfiler({ renderer, send, parts: getSceneParts, desk: isDesktop, getLevel }: GpuProfilerParts) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const samples: Record<string, number[]> = {};
  const cpuSamples: Record<string, number[]> = {};
  let timerExtension: TimerQueryExtension | null = null;
  let phases = GPU_PHASES_FALLBACK;
  let phaseIndex = -1;
  let framesLeft = 0;
  let activeQuery: WebGLQuery | number | null = null;
  let isolationTarget: WebGLRenderTarget | null = null;
  const pendingQueries: [phase: string, query: WebGLQuery][] = [];
  let bindCount = 0;
  let countedFrames = 0;
  let lastFramebuffer: WebGLFramebuffer | null = null;
  let readySince = 0;
  let firstValue = 0;
  let isCollecting = 0;
  let isReported = false;
  let waitFrames = 0;
  const setCounting = (enabled: boolean) => {
    isCounting = enabled;
  };
  let isCounting = false;
  {
    const originalBind = gl.bindFramebuffer;
    gl.bindFramebuffer = function (bindTarget: number, framebuffer: WebGLFramebuffer | null) {
      if (isCounting && bindTarget !== 36008 && framebuffer !== lastFramebuffer) {
        lastFramebuffer = framebuffer;
        bindCount++;
      }
      originalBind.call(gl, bindTarget, framebuffer);
    };
  }
  const releaseIsolation = () => {
    setCounting(false);
    isolationTarget?.dispose();
    isolationTarget = null;
  };
  const addSample = (phase: string, milliseconds: number) => (samples[phase] ||= []).push(milliseconds);
  const syncGpu = createGpuSync(renderer);
  const report = () => {
    isReported = true;
    let text = timerExtension ? '' : 'fin';
    const averageTenths = (list: number[]) => Math.round((list.reduce((sum, sample) => sum + sample, 0) / list.length) * 10);
    for (const [phase] of phases) {
      if (samples[phase]) {
        text +=
          (text && '-') +
          phase +
          (phase == 'o' ? Math.round(Math.max(...samples[phase]) * 10) : averageTenths(samples[phase])) +
          (cpuSamples[phase] && 'xtm'.includes(phase) ? 'c' + averageTenths(cpuSamples[phase]) : '');
      }
    }
    send(
      (text || 'none') +
        '-b' +
        Math.round((bindCount / Math.max(1, countedFrames)) * 10) +
        '-h' +
        Math.round(firstValue) +
        (isDesktop ? '-l' + getLevel() : '') +
        (timerExtension && gl.getParameter(timerExtension.GPU_DISJOINT_EXT) ? '-d' : ''),
    );
  };
  const profiler = {
    activePhase: '',
    only: '',
    step(isActive: unknown, startValue: number, width: number, height: number, samples = 4) {
      if (isReported) {
        return;
      }
      const now = performance.now();
      if (!isActive) {
        if (phaseIndex >= 0 && !isCollecting) {
          releaseIsolation();
          isReported = true;
          profiler.activePhase = '';
        }
        readySince = 0;
        return;
      }
      if (phaseIndex < 0) {
        readySince ||= now;
        if (now - readySince < 12000) {
          return;
        }
        timerExtension = gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerQueryExtension | null;
        if (timerExtension) {
          phases = isDesktop ? GPU_PHASES_DESKTOP : GPU_PHASES;
          gl.getParameter(timerExtension.GPU_DISJOINT_EXT);
        }
        phaseIndex = 0;
        firstValue = startValue;
        framesLeft = phases[0][1];
        profiler.activePhase = '-';
        setCounting(true);
      }
      if (isCollecting) {
        for (let i = 0; i < pendingQueries.length; i++) {
          const [phase, query] = pendingQueries[i];
          if (gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
            addSample(phase, gl.getQueryParameter(query, gl.QUERY_RESULT) / 1000000);
            gl.deleteQuery(query);
            pendingQueries.splice(i--, 1);
          }
        }
        if (!pendingQueries.length || ++waitFrames > 240) {
          report();
        }
        return;
      }
      if (framesLeft-- <= 0) {
        if (++phaseIndex >= phases.length) {
          profiler.activePhase = '';
          releaseIsolation();
          isCollecting = 1;
          return;
        }
        framesLeft = phases[phaseIndex][1] - 1;
        profiler.activePhase = phases[phaseIndex][0];
        if (phaseIndex == 1) {
          setCounting(false);
        }
        if (profiler.activePhase == 'z') {
          isolationTarget = new WebGLRenderTarget(width, height, {
            samples,
          });
        }
      }
      if (!phaseIndex) {
        countedFrames++;
      }
    },
    a(phase: string) {
      if (!(profiler.activePhase != phase || activeQuery)) {
        if (timerExtension) {
          activeQuery = gl.createQuery();
          gl.beginQuery(timerExtension.TIME_ELAPSED_EXT, activeQuery as WebGLQuery);
        } else {
          activeQuery = syncGpu();
        }
      }
    },
    z(phase: string) {
      if (!(profiler.activePhase != phase || !activeQuery)) {
        if (timerExtension) {
          gl.endQuery(timerExtension.TIME_ELAPSED_EXT);
          pendingQueries.push([phase, activeQuery]);
        } else {
          const cpuTime = performance.now() - (activeQuery as number);
          addSample(phase, syncGpu() - (activeQuery as number));
          (cpuSamples[phase] ||= []).push(cpuTime);
        }
        activeQuery = null;
      }
    },
    isolate(drawScene: () => void) {
      if (!isolationTarget) {
        return;
      }
      const phase = profiler.activePhase;
      profiler.a(phase);
      renderer.setRenderTarget(isolationTarget);
      renderer.clear();
      profiler.only = phase;
      drawScene();
      profiler.only = '';
      renderer.setRenderTarget(null);
      profiler.z(phase);
      gl.flush();
    },
    cut(objects: Object3D[]) {
      const { sky, water } = getSceneParts();
      const isolated = profiler.only;
      let kept = 0;
      for (const object of objects) {
        if (isolated == 's' ? object === sky : isolated == 'w' ? object === water : isolated == 'g' && object !== sky && object !== water) {
          objects[kept++] = object;
        }
      }
      objects.length = kept;
    },
  };
  return profiler;
}
