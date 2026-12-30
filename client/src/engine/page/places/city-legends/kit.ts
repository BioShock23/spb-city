import { makeWalkPose, namedPoses, walkCycleLength } from '../../people/pose-library.ts';
import { RADIANS_PER_DEGREE, actorToWorldSpace, poseWithHands, sampleTrack } from '../scene-kit.ts';
import { makeHandPose } from '../scene-kit/kit.ts';
import { smoothStepPose } from '../../people/pose-math.ts';
import { fract, lerp, lerpDegrees } from '../../../shared/math/scalar.ts';
import type { Scene } from '../scene-engine.ts';
import type { Stage } from '../scene-engine/stage.ts';
import type { Pose } from '../../people/pose-library.ts';
import type { PersonSpec } from '../scene-engine/stage.ts';

/** позы глядящих на звёзды */
export type StargazerPose = keyof typeof stargazerPoses;

export const stargazerPoses = {
  a: {
    ...namedPoses.stars,
    torso: [-34, 0, 3],
    head: [-34, 8, 10],
  },
  b: namedPoses.stars2,
  c: {
    torso: [28, 24, 34],
    head: [34, 20, 20],
    leftArm: [20, 10, 0],
    rightArm: [46, 22, 0],
    leftElbow: 4,
    rightElbow: 10,
    leftLeg: [26, 5],
    rightLeg: [8, 8],
    leftKnee: 46,
    rightKnee: 22,
    roll: -5,
  },
  d: {
    torso: [78, 0, -6],
    head: [26, 0, 0],
    leftArm: [74, 6, 0],
    rightArm: [82, 4, 0],
    leftElbow: 4,
    rightElbow: 4,
    leftLeg: [34, 5],
    rightLeg: [30, 6],
    leftKnee: 58,
    rightKnee: 52,
    tilt: -7,
  },
  e: {
    tilt: -6,
    torso: [-30, -20, -12],
    head: [-46, -24, -10],
    leftArm: [-44, 24, 0],
    rightArm: [70, 10, 0],
    leftElbow: 8,
    rightElbow: 84,
    leftLeg: [30, 6],
    rightLeg: [14, 5],
    leftKnee: 52,
    rightKnee: 26,
  },
};

export const swayPose = (pose: Pose, time: number, seed: number): Pose => ({
  ...pose,
  tilt: (pose.tilt || 0) + 2.2 * Math.sin(time * 0.45 + seed * 1.7),
  roll: (pose.roll || 0) + 3.2 * Math.sin(time * 0.37 + seed * 2.3),
  torso: [
    pose.torso![0] + 5 * Math.sin(time * 0.3 + seed),
    pose.torso![1] + 3 * Math.sin(time * 0.23 + seed * 3),
    pose.torso![2] + 3 * Math.sin(time * 0.41 + seed * 2),
  ],
  head: [pose.head![0] + 5 * Math.sin(time * 0.52 + seed * 4), pose.head![1], pose.head![2] + 4 * Math.sin(time * 0.33 + seed)],
  leftKnee: pose.leftKnee! + 5 * Math.sin(time * 0.45 + seed * 1.7),
  rightKnee: pose.rightKnee! + 5 * Math.sin(time * 0.45 + seed * 1.7),
});

const signOfCrossPose = (t: number) => {
  const keyframes = [
    [118, -14, 124],
    [34, -10, 92],
    [66, 14, 138],
    [66, -34, 122],
  ];
  const index = Math.min(3, Math.floor(t * 4));
  const next = Math.min(3, index + 1);
  const mix = smoothStepPose(fract(t * 4), 0.45, 1);
  const from = keyframes[index];
  const to = keyframes[next];
  return {
    rightArm: [lerp(from[0], to[0], mix), lerp(from[1], to[1], mix), 0],
    rightElbow: lerp(from[2], to[2], mix),
  };
};

/** бабушка с тележкой на колёсиках */
export const buildCartGranny = (stage: Stage, look: PersonSpec = {}) => {
  const granny = stage.man({
    isFemale: 1,
    height: 1.54,
    top: '#6b4a5e',
    skirt: 2,
    skirtc: look.top || '#6b4a5e',
    hat: 'hood',
    hatc: '#cfc5b2',
    hair: '#a9a6a0',
    legs: '#5a4a40',
    leftHandPose: 1,
    ...look,
  });
  const cart = stage.bone();
  stage.mesh(
    {
      bone: cart,
    },
    (cartMesh) => {
      const bagColor = stage.color('#35557a').concat(0);
      const metal = [0.4, 0.41, 0.43, 0.1];
      cartMesh.box(0, 0.14, 0, 0.34, 0.56, 0.24, bagColor, 0.9);
      cartMesh.box(0, 0.7, 0, 0.36, 0.05, 0.26, [0.6, 0.58, 0.52, 0]);
      for (const side of [-1, 1]) {
        cartMesh.box(side * 0.15, 0.1, -0.13, 0.02, 0.92, 0.02, metal);
        cartMesh.box(side * 0.2, 0, -0.06, 0.03, 0.16, 0.16, [0.03, 0.03, 0.03, 0]);
      }
      cartMesh.box(0, 1, -0.13, 0.32, 0.025, 0.025, metal);
    },
  );
  return {
    g: granny,
    cart,
  };
};

/** ведёт бабушку с тележкой по маршруту, крестится мимо зевак */
export const walkCartGranny = (cartGranny: ReturnType<typeof buildCartGranny>, route: number[][], time: number, lookYaw: number, gazeAt: number) => {
  let routeTime = Math.max(0, time);
  {
    const legDuration = route[route.length - 1][0] + 7;
    const doubled = routeTime % (2 * legDuration);
    if (doubled > legDuration) {
      const end = route[route.length - 1][0];
      route = [...route].reverse().map(([t, x, z]) => [end - t, x, z]);
      gazeAt = end - gazeAt - 5.2;
    }
    routeTime = doubled % legDuration;
  }
  const at = sampleTrack(route, routeTime);
  const { g: woman, cart } = cartGranny;
  const stopped = smoothStepPose(routeTime, gazeAt - 0.8, gazeAt - 0.3) * (1 - smoothStepPose(routeTime, gazeAt + 4.6, gazeAt + 5.2));
  const crossProgress = (routeTime - gazeAt) / 2.1;
  const yaw = lerpDegrees(at.a, lookYaw, stopped);
  woman.at(at.x, at.z, yaw);
  const stride = at.isMoving ? makeWalkPose((at.travelled / walkCycleLength) * 1.3, 0.6) : namedPoses.relax;
  const headShake = routeTime > gazeAt + 6.4 && at.isMoving ? 55 * Math.sin(Math.min(1, (routeTime - gazeAt - 6.4) / 2.4) * Math.PI) : 0;
  const handle = [0.27, 0.9, -0.17];
  woman.pose(
    poseWithHands(
      {
        ...stride,
        torso: [14 - 6 * stopped, 0, 0],
        head: [-4, headShake, stopped * 6 * Math.sin(routeTime * 5)],
        ...(crossProgress > 0 && crossProgress < 2 ? signOfCrossPose(fract(crossProgress)) : {}),
      },
      null,
      makeHandPose('L', handle, [-1, 0, 0], [0, 0, -1], [0.5, -0.4, -1], {
        root: 1,
      }),
    ),
  );
  const hand = actorToWorldSpace(woman, handle);
  const forwardX = Math.sin(at.a * RADIANS_PER_DEGREE);
  const forwardZ = -Math.cos(at.a * RADIANS_PER_DEGREE);
  cart.set({
    x: hand[0] + forwardX * 0.42,
    y: 0,
    z: hand[2] + forwardZ * 0.42,
    a: at.a + 180,
    pitch: -22,
    scale: 0.85,
  });
};

/** то, чем сценка отличается от образца */
type SceneSpec = Omit<Scene, 'build'>;

export const stargazerScene = (spec: SceneSpec, setup: (stage: Stage) => (time: number, elapsed: number) => void): Scene => ({
  words: 'звёзды звездочёты любуются на звёзды',
  see: 200,
  near: 40,
  r: 26,
  clear: 7,
  loop: 1,
  ...spec,
  build(stage) {
    let elapsed = 0;
    const animate = setup(stage);
    return {
      tick(time, delta) {
        elapsed += delta || 0;
        animate(time, elapsed);
      },
    };
  },
});
