// @ts-nocheck
import { gripLibrary } from '../../people/pose-library.ts';
import { makeHandPose } from './kit.ts';

export const aimHandAt = gripLibrary.phoneGripAt;

export const handPoses = {
  ...gripLibrary,
  phoneAtEar: aimHandAt([-0.118, 1.615, 0.035], [0.4, 1.6, 0.02], [-0.6, -1, 0.3], -22),
  handOnFace: {
    handPoint: [0, 1.675, 0.125],
    fingerDirection: [0.55, 0.8, -0.1],
    palmNormal: [0.05, 0.1, -1],
    elbowDirection: [-0.5, -1, 0.3],
  },
  handOnHead: {
    handPoint: [-0.095, 1.765, 0.035],
    fingerDirection: [0.45, 0.72, -0.5],
    palmNormal: [0.85, -0.5, -0.1],
    elbowDirection: [-1, 0.1, 0.35],
  },
  handOnCheek: {
    handPoint: [-0.088, 1.635, 0.055],
    fingerDirection: [0.12, 0.95, -0.25],
    palmNormal: [1, -0.1, -0.25],
    elbowDirection: [-0.55, -1, 0.35],
  },
  handAtMouth: {
    handPoint: [-0.055, 1.6, 0.15],
    fingerDirection: [0.55, 0.8, 0.12],
    palmNormal: [0.65, -0.1, -0.7],
    elbowDirection: [-0.7, -1, 0.2],
  },
  handOnChin: {
    handPoint: [-0.012, 1.575, 0.12],
    fingerDirection: [0.5, 0.72, -0.2],
    palmNormal: [0.2, 0.35, -1],
    elbowDirection: [-0.25, -1, 0.25],
  },
  shadeEyes: {
    handPoint: [-0.045, 1.745, 0.125],
    fingerDirection: [0.95, 0.1, 0.05],
    palmNormal: [0, -1, -0.15],
    elbowDirection: [-1, -0.1, 0.2],
  },
  waveHand: {
    handPoint: [-0.36, 1.7, 0.2],
    fingerDirection: [-0.1, 1, 0.05],
    palmNormal: [0.15, 0.05, 1],
    elbowDirection: [-0.7, -1, -0.2],
  },
  shrugHand: {
    handPoint: [-0.33, 1.13, 0.24],
    fingerDirection: [-0.62, 0.1, 0.78],
    palmNormal: [0.15, 1, 0.1],
    elbowDirection: [-0.35, -1, -0.35],
  },
  giveHand: {
    handPoint: [-0.1, 1.14, 0.46],
    fingerDirection: [0.05, 0.1, 1],
    palmNormal: [0.25, 1, -0.1],
    elbowDirection: [-0.45, -1, -0.2],
  },
  showHand: {
    handPoint: [-0.33, 1.3, 0.5],
    fingerDirection: [-0.35, 0.1, 1],
    palmNormal: [0.75, 0.45, 0],
    elbowDirection: [-0.5, -1, -0.1],
  },
  stopHand: {
    handPoint: [-0.14, 1.38, 0.52],
    fingerDirection: [0, 1, 0.12],
    palmNormal: [0.05, -0.05, 1],
    elbowDirection: [-0.6, -1, -0.1],
  },
  handOnHeart: {
    handPoint: [0.015, 1.32, 0.155],
    fingerDirection: [0.92, 0.3, -0.12],
    palmNormal: [0.1, 0, -1],
    elbowDirection: [-0.7, -1, 0.1],
  },
  handOnHip: {
    handPoint: [-0.17, 1.005, 0.075],
    fingerDirection: [0.55, -0.62, 0.45],
    palmNormal: [0.75, 0.1, -0.55],
    elbowDirection: [-1, 0.05, -0.45],
  },
  handBehindBack: {
    handPoint: [-0.02, 0.985, -0.165],
    fingerDirection: [0.85, -0.45, -0.1],
    palmNormal: [0.05, 0, 1],
    elbowDirection: [-1, -0.1, -0.6],
  },
  handOnBelly: {
    handPoint: [-0.03, 1.09, 0.165],
    fingerDirection: [0.92, 0.05, -0.15],
    palmNormal: [0, -0.05, -1],
    elbowDirection: [-0.8, -0.8, -0.1],
  },
  handOnShoulder: {
    handPoint: [0.135, 1.33, 0.12],
    fingerDirection: [0.72, 0.55, -0.42],
    palmNormal: [-0.25, -0.1, -0.95],
    elbowDirection: [-0.35, -1, 0.35],
  },
  handOnNape: {
    handPoint: [-0.065, 1.69, -0.105],
    fingerDirection: [0.9, 0.25, -0.1],
    palmNormal: [0.1, 0, 1],
    elbowDirection: [-1, 0.15, 0.05],
  },
  clapHand: {
    handPoint: [-0.012, 1.24, 0.3],
    fingerDirection: [0.1, 0.75, 0.65],
    palmNormal: [1, 0.05, -0.05],
    elbowDirection: [-0.7, -1, -0.2],
  },
  holdCup: makeHandPose('R', [-0.105, 1.16, 0.3], [0.02, 1, 0.02], [0.85, 0, -0.52], [-0.55, -1, -0.25]),
  sipCup: makeHandPose('R', [-0.03, 1.495, 0.215], [0, 0.8, -0.6], [0.7, 0.1, -0.7], [-0.9, -1, 0.15]),
};
