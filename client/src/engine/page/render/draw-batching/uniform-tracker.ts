// @ts-nocheck
const NUMBER = 0;
const VECTOR = 1;
const MATRIX = 2;
/** вид значения «текстура» */
export const TEXTURE = 3;

const kindOf = (initial) => {
  if (typeof initial == 'number') {
    return NUMBER;
  }
  if (initial && initial.elements) {
    return MATRIX;
  }
  return (initial && initial.isTexture) || initial === null ? TEXTURE : VECTOR;
};

const updateNumber = (cache, current) => {
  if (cache[0] === current) {
    return false;
  }
  cache[0] = current;
  return true;
};

const updateVector = (cache, current) => {
  const x = current.x === undefined ? current.r : current.x;
  const y = current.x === undefined ? current.g : current.y;
  const z = current.x === undefined ? current.b : current.z;
  const w = current.w;
  if (cache[0] !== x || cache[1] !== y || (z !== undefined && cache[2] !== z) || (w !== undefined && cache[3] !== w)) {
    cache[0] = x;
    cache[1] = y;
    cache[2] = z;
    cache[3] = w;
    return true;
  }
  return false;
};

const updateMatrix = (cache, current) => {
  const elements = current.elements;
  for (let i = 0; i < 16; i++) {
    if (cache[i] !== elements[i]) {
      for (let j = 0; j < 16; j++) {
        cache[j] = elements[j];
      }
      return true;
    }
  }
  return false;
};

/** следит, какие общие значения шейдеров изменились с прошлой проверки */
export function createUniformTracker(glProperties, batchStats) {
  const trackedByUniform = new Map();
  const updateTexture = (tracked, current) => {
    if (current == null) {
      if (current !== tracked.lastValue) {
        tracked.lastValue = current;
        return true;
      }
      return false;
    }
    const textureProps = glProperties.get(current);
    const glTexture = textureProps.__webglTexture;
    if (
      current !== tracked.lastValue ||
      !glTexture ||
      glTexture !== tracked.w ||
      (current.version > 0 && textureProps.__version !== current.version)
    ) {
      tracked.lastValue = current;
      tracked.w = glTexture;
      return true;
    }
    return false;
  };
  /** запоминает новое значение; true, если оно отличается от прошлого */
  const updateTracked = (tracked) => {
    const current = tracked.uniform.value;
    const kind = tracked.kind;
    if (kind == TEXTURE) {
      return updateTexture(tracked, current);
    }
    if (kind == NUMBER) {
      return updateNumber(tracked.components, current);
    }
    return kind == MATRIX ? updateMatrix(tracked.components, current) : updateVector(tracked.components, current);
  };
  const tracker = {
    /** растёт, когда изменилось хотя бы одно значение */
    version: 1,
    trackedList: [],
    trackUniform(uniform) {
      let tracked = trackedByUniform.get(uniform);
      if (!tracked) {
        const initial = uniform.value;
        trackedByUniform.set(
          uniform,
          (tracked = {
            uniform,
            changedVersion: tracker.version,
            lastValue: undefined,
            w: undefined,
            kind: kindOf(initial),
            components: new Float64Array(16).fill(NaN),
          }),
        );
        tracker.trackedList.push(tracked);
      }
      return tracked;
    },
    refreshVersions() {
      const { trackedList } = tracker;
      const nextVersion = tracker.version + 1;
      let hasChanged = 0;
      if (batchStats.off) {
        tracker.version = nextVersion;
        for (const tracked of trackedList) {
          tracked.changedVersion = nextVersion;
        }
        return;
      }
      for (let i = 0; i < trackedList.length; i++) {
        const tracked = trackedList[i];
        if (updateTracked(tracked)) {
          tracked.changedVersion = nextVersion;
          hasChanged = 1;
        }
      }
      if (hasChanged) {
        tracker.version = nextVersion;
      }
    },
  };
  return tracker;
}
