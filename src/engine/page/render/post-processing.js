import { DataTexture, GLSL3, RawShaderMaterial } from 'three';
import { reportStage } from '../boot/telemetry.js';
import { screenVertex } from '../shaders/postprocess.js';
import { ExposureAdapter } from './exposure.js';
import { createPostPipeline } from './post-pipeline.js';
import { sharedUniforms } from './shared-uniforms.js';
import { colorBufferType, inlineGrade, msaaSamples, mustCompileInSequence, renderer } from './webgl-renderer.js';
import { requestedQuality } from '../boot/quality-level.js';

export const postProcessingState = {
  exposureSnapFrames: 1,
  exposureDt: 0,
  usesInlineGrade: undefined,
};

export let postPipeline;

export let screenScene;

export let screenMesh;

export let screenCamera;

export let runScreenPass;

export const createScreenMaterial = (fragmentShader, uniforms) =>
  new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: 'precision highp float;' + screenVertex,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

export let exposureAdapter;

export const neutralExposure = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);

export function startPostProcessing() {
  reportStage('gl');
  postPipeline = createPostPipeline({
    renderer,
    sharedUniforms,
    maxSamples: msaaSamples,
    colorBufferType,
    mustCompileInSequence,
  });
  screenScene = postPipeline.scene;
  screenMesh = postPipeline.mesh;
  screenCamera = postPipeline.camera;
  runScreenPass = postPipeline.pass;
  exposureAdapter = new ExposureAdapter(runScreenPass);
  neutralExposure.needsUpdate = true;
  postProcessingState.usesInlineGrade = !!inlineGrade && !requestedQuality;
}
