import { CustomBlending, OneFactor, Vector2 } from 'three';
import { ambientOcclusionFragment, occlusionBlurFragment } from '../../shaders/postprocess.js';
import { deviceModeFlags, gs } from '../../ui/graphics-settings.js';
import {
  average16Fragment,
  bloomDownsampleFragment,
  bloomUpsampleFragment,
  downsampleColorDepthFragment,
  halfResOcclusionFragment,
  indirectBlurFragment,
  indirectLightFragment,
  lightShaftsFragment,
  postPrecisionPrefix,
  screenReflectionFragment,
  shaftsBlurFragment,
  starburstFragment,
  temporalAntialiasFragment,
  wideBloomFragment,
} from '../../shaders/post-effects.js';
import { makeUniform } from '../shared-uniforms.js';

/** материалы проходов по текущим настройкам графики */
export const createPrograms = ({ getMaterial, sharedUniforms }) => {
  const sharedOnly = () => ({
    ...sharedUniforms,
  });
  const blurUniforms = () => ({
    tA: makeUniform(null),
    uD: makeUniform(new Vector2()),
    uT: makeUniform(1),
  });
  return {
    wd: () => getMaterial('wd', average16Fragment, blurUniforms),
    wb: () => getMaterial('wb', wideBloomFragment, blurUniforms),
    ao4: () =>
      deviceModeFlags.mid()
        ? getMaterial(
            'ao5',
            `#define G4
` + halfResOcclusionFragment,
            () => ({
              uPx: makeUniform(new Vector2()),
            }),
          )
        : getMaterial(
            'ao4',
            `#define G4
` + ambientOcclusionFragment,
            () => ({
              uPx: makeUniform(new Vector2()),
            }),
          ),
    ao: () =>
      gs.ao > 1
        ? getMaterial('gtao', halfResOcclusionFragment, () => ({
            uPx: makeUniform(new Vector2()),
          }))
        : getMaterial('ao', ambientOcclusionFragment, () => ({
            uPx: makeUniform(new Vector2()),
          })),
    bl: () => getMaterial('bl', occlusionBlurFragment, blurUniforms),
    sh: () => {
      const highShafts = gs.shafts > 1 ? 1 : 0;
      return getMaterial(
        'sh' + highShafts,
        () =>
          postPrecisionPrefix +
          `#define NLM 32
#define STN ${highShafts ? 36 : 20}
#define STL ${highShafts ? '700.' : '420.'}
` +
          lightShaftsFragment,
        sharedOnly,
      );
    },
    shb: () => getMaterial('shb', shaftsBlurFragment, blurUniforms),
    g0: () =>
      getMaterial(
        'gi0',
        () =>
          `#define GMX 6.
` + downsampleColorDepthFragment,
        () => ({
          tC: makeUniform(null),
          uPx: makeUniform(new Vector2()),
        }),
      ),
    g1: () =>
      getMaterial('gi1', indirectLightFragment, () => ({
        tA: makeUniform(null),
        uPx: makeUniform(new Vector2()),
      })),
    gb: () => getMaterial('gib', indirectBlurFragment, blurUniforms),
    rf: () => {
      const highReflections = gs.refl > 2 ? 1 : 0;
      return getMaterial(
        'rf' + highReflections,
        () =>
          postPrecisionPrefix +
          `#define SSN ${highReflections ? 26 : 18}
` +
          screenReflectionFragment,
        () => ({
          ...sharedUniforms,
          tC: makeUniform(null),
          uPx: makeUniform(new Vector2()),
        }),
      );
    },
    taa: () =>
      getMaterial('taa', temporalAntialiasFragment, () => ({
        tC: makeUniform(null),
        tH: makeUniform(null),
        uRe: makeUniform(0),
      })),
    dn: (isFirst, isCheap) =>
      getMaterial(
        'dn' + isFirst + isCheap,
        () =>
          (isFirst
            ? `#define FIRST
`
            : '') +
          (isCheap
            ? `#define CHEAP
`
            : '') +
          bloomDownsampleFragment,
        blurUniforms,
      ),
    up: () =>
      getMaterial('up', bloomUpsampleFragment, blurUniforms, {
        m: {
          blending: CustomBlending,
          blendSrc: OneFactor,
          blendDst: OneFactor,
          transparent: true,
        },
      }),
    st: () => getMaterial('st', starburstFragment, blurUniforms),
  };
};
