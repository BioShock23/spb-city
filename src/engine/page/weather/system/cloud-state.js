import { cloudParamsByWeather } from '../sky.js';

export const CLOUD_WIND = [7.5, -3.2];

/** форма облаков, их параметры в шейдерах и места, откуда снят нарисованный купол */
export function createCloudState({ three, uniforms }) {
  const uniform = (value) => ({
    value,
  });
  const Vector3 = three.Vector3;
  const Vector4 = three.Vector4;
  const cloudUniforms = {
    uN3: uniform(null),
    uK0: uniform(new Vector4()),
    uK1: uniform(new Vector4()),
    uK2: uniform(new Vector4()),
    uO: uniform(new Vector3()),
    uJ: uniform(0),
    uNs: uniform(40),
    uAc: uniform(new Vector4()),
    uPv: uniform(null),
  };
  const lightUniformNames = ['uSun', 'uSunC', 'uAmbT', 'uAmbB', 'uZen', 'uHor', 'uHr2', 'uGlow', 'uNight', 'uFog', 'uWinter'];
  for (const key of lightUniformNames) {
    if (uniforms[key]) {
      cloudUniforms[key] = uniform(uniforms[key].value.clone ? uniforms[key].value.clone() : uniforms[key].value);
    }
  }
  const cloudParams = cloudParamsByWeather.clear.slice();
  const domeCaptures = {
    A: {
      p: new Vector3(),
      t: 0,
    },
    B: {
      p: new Vector3(),
      t: 0,
    },
    C: {
      p: new Vector3(),
      t: 0,
    },
  };
  const clouds = { offset: [0, 0], urgentFrames: 2, domeFrames: 0 };
  /** запоминает свет неба, при котором рисуется новый купол */
  const copyLight = () => {
    for (const key of lightUniformNames) {
      if (cloudUniforms[key]) {
        if (cloudUniforms[key].value.copy) {
          cloudUniforms[key].value.copy(uniforms[key].value);
        } else {
          cloudUniforms[key].value = uniforms[key].value;
        }
      }
    }
  };
  const shiftCapture = (capture, shift, now, eye, cloudHeight) => {
    const inverseHeight = 1 / Math.max(300, (cloudHeight || 1600) - eye.y);
    const age = now - capture.t;
    shift.set((eye.x - capture.p.x - CLOUD_WIND[0] * age) * inverseHeight, 0, (eye.z - capture.p.z - CLOUD_WIND[1] * age) * inverseHeight);
  };
  /** сдвигает снятые купола на движение игрока и ветер */
  const shiftCaptures = (now, eye, cloudHeight) => {
    shiftCapture(domeCaptures.A, uniforms.uCa.value, now, eye, cloudHeight);
    shiftCapture(domeCaptures.B, uniforms.uCb.value, now, eye, cloudHeight);
  };
  return { cloudUniforms, cloudParams, domeCaptures, clouds, copyLight, shiftCaptures };
}
