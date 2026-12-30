/** контекст с пометками о видеокарте телефона */
export interface PatchedContext extends WebGL2RenderingContext {
  slowG?: boolean;
  lowG?: boolean;
  hidG?: boolean;
  /** 1, если телефон рисует кадр сразу на экран */
  pho?: number;
}

const WEAK_GPU_PATTERN = /Adreno \(TM\) ([345]\d\d|6[01]\d)\b|Mali-([4T]|G31|G51|G52|G57)|PowerVR/;

const SLOW_GPU_STORAGE_KEY = 'spbgs';

export const rememberSlowGpu = (isSlow: number) => {
  try {
    if (isSlow) {
      localStorage.setItem(SLOW_GPU_STORAGE_KEY, Date.now() as unknown as string);
    } else {
      localStorage.removeItem(SLOW_GPU_STORAGE_KEY);
    }
  } catch {}
};

const wasSlowGpu = () => {
  try {
    return Date.now() - (+localStorage.getItem(SLOW_GPU_STORAGE_KEY)! || 0) < 2592000000;
  } catch {
    return false;
  }
};

/** создаёт WebGL2, на слабых Android без сглаживания */
export const createGlContext = (canvas: HTMLCanvasElement, forceSlow: boolean) => {
  let isMaskedAdreno = false;
  let isLowEnd = !!forceSlow;
  const requestContext = (target: HTMLCanvasElement, antialias: boolean) =>
    target.getContext('webgl2', {
      alpha: false,
      antialias,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
    }) as PatchedContext | null;
  try {
    let gl = requestContext(canvas, !forceSlow);
    if (gl && !forceSlow && /Android/.test(navigator.userAgent)) {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      const gpuName = gl.getParameter(debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      isMaskedAdreno = /^Adreno.*or similar/.test(gpuName);
      const wasSlow = isMaskedAdreno && wasSlowGpu();
      if (WEAK_GPU_PATTERN.test(gpuName) || wasSlow) {
        isLowEnd = wasSlow || !/or similar/.test(gpuName);
        const freshCanvas = canvas.cloneNode(false) as HTMLCanvasElement;
        const freshGl = requestContext(freshCanvas, false);
        if (freshGl) {
          canvas.replaceWith(freshCanvas);
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          gl = freshGl;
          forceSlow = true;
        }
      }
    }
    if (gl) {
      const attributes = gl.getContextAttributes();
      gl.slowG = !!forceSlow;
      gl.lowG = !!forceSlow && isLowEnd;
      gl.hidG = isMaskedAdreno;
      gl.pho = attributes && (attributes.antialias || forceSlow) ? 1 : 0;
    }
    return gl;
  } catch {
    return null;
  }
};
