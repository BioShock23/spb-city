import type { Vector3, Vector4 } from 'three';
import { cloudParamsByWeather } from '../sky.ts';
import type { Data3DTexture, Texture } from 'three';
import type { DomeCapture } from '../system.ts';
import type { SharedUniforms, Uniform } from '../../render/shared-uniforms.ts';
import type { ThreeLibrary } from '../../player/car-cockpit/cockpit-mesh.ts';

export const CLOUD_WIND = [7.5, -3.2];

/** форма облаков, их параметры в шейдерах и места, откуда снят нарисованный купол */
/** свои копии света: облака считаются несколько кадров и не должны мигать */
type CloudLight = Pick<
  SharedUniforms,
  'uSun' | 'uSunC' | 'uAmbT' | 'uAmbB' | 'uZen' | 'uHor' | 'uHr2' | 'uGlow' | 'uNight' | 'uFog' | 'uWinter'
>;

export interface CloudUniforms extends CloudLight {
  uN3: Uniform<Data3DTexture | null>;
  uK0: Uniform<Vector4>;
  uK1: Uniform<Vector4>;
  uK2: Uniform<Vector4>;
  uO: Uniform<Vector3>;
  uJ: Uniform<number>;
  uNs: Uniform<number>;
  uAc: Uniform<Vector4>;
  uPv: Uniform<Texture | null>;
  [uniformName: string]: Uniform<unknown>;
}

export function createCloudState({ three, uniforms }: { three: ThreeLibrary; uniforms: SharedUniforms }) {
  const uniform = <T>(value: T): Uniform<T> => ({
    value,
  });
  const Vector3 = three.Vector3;
  const Vector4 = three.Vector4;
  const cloudUniforms = {
    uN3: uniform<Data3DTexture | null>(null),
    uK0: uniform(new Vector4()),
    uK1: uniform(new Vector4()),
    uK2: uniform(new Vector4()),
    uO: uniform(new Vector3()),
    uJ: uniform(0),
    uNs: uniform(40),
    uAc: uniform(new Vector4()),
    uPv: uniform<Texture | null>(null),
  } as CloudUniforms;
  const lightUniformNames = ['uSun', 'uSunC', 'uAmbT', 'uAmbB', 'uZen', 'uHor', 'uHr2', 'uGlow', 'uNight', 'uFog', 'uWinter'] as const;
  for (const key of lightUniformNames) {
    if (uniforms[key as 'uSun']) {
      cloudUniforms[key as 'uSun'] = uniform((uniforms[key as 'uSun'].value as { clone?: unknown }).clone ? uniforms[key as 'uSun'].value.clone() : uniforms[key as 'uSun'].value);
    }
  }
  const cloudParams = cloudParamsByWeather.clear.slice();
  const domeCaptures = {
    older: {
      eyePosition: new Vector3(),
      capturedAt: 0,
    },
    newer: {
      eyePosition: new Vector3(),
      capturedAt: 0,
    },
    working: {
      eyePosition: new Vector3(),
      capturedAt: 0,
    },
  };
  const clouds = { offset: [0, 0], urgentFrames: 2, domeFrames: 0 };
  /** запоминает свет неба, при котором рисуется новый купол */
  const copyLight = () => {
    for (const key of lightUniformNames) {
      if (cloudUniforms[key as 'uSun']) {
        if ((cloudUniforms[key as 'uSun'].value as { copy?: unknown }).copy) {
          cloudUniforms[key as 'uSun'].value.copy(uniforms[key as 'uSun'].value);
        } else {
          cloudUniforms[key as 'uSun'].value = uniforms[key as 'uSun'].value;
        }
      }
    }
  };
  const shiftCapture = (capture: DomeCapture, shift: Vector3, now: number, eye: Vector3, cloudHeight: number) => {
    const inverseHeight = 1 / Math.max(300, (cloudHeight || 1600) - eye.y);
    const age = now - capture.capturedAt;
    shift.set(
      (eye.x - capture.eyePosition.x - CLOUD_WIND[0] * age) * inverseHeight,
      0,
      (eye.z - capture.eyePosition.z - CLOUD_WIND[1] * age) * inverseHeight,
    );
  };
  /** сдвигает снятые купола на движение игрока и ветер */
  const shiftCaptures = (now: number, eye: Vector3, cloudHeight: number) => {
    shiftCapture(domeCaptures.older, uniforms.uCa.value, now, eye, cloudHeight);
    shiftCapture(domeCaptures.newer, uniforms.uCb.value, now, eye, cloudHeight);
  };
  return { cloudUniforms, cloudParams, domeCaptures, clouds, copyLight, shiftCaptures };
}
