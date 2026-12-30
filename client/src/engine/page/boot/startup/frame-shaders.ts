import { placementState } from '../../player/placement.ts';
import { bakeQuietUntil, materialBaker, stepMaterialBake } from '../../render/materials.ts';
import {
  compileScheduler,
  compilingCount,
  hasSequentialWork,
  pendingTickets,
  pumpSequentialQueue,
  pumpShaderQueue,
  sequentialJob,
  shaderQueueState,
  shaderWarmupShaderQueue,
  urgentShadersLeft,
} from '../../render/shader-queue.ts';
import { isMobile, mustCompileInSequence } from '../../render/webgl-renderer.ts';
import { areTilesReady } from '../../tiles/tile-streaming.ts';
import { isVeilUp } from '../enter-city.ts';
import { qualityLevel } from '../quality-level.ts';
import { reportStage } from '../telemetry.ts';
import { requestDesktopShaders, requestLiteShaders } from './shader-requests.ts';
import type { LoopState } from './frame-loop.ts';

/** после первых шейдеров заказывает следующие */
export function requestNextShaders(loop: LoopState, precompilePromise: Promise<unknown> | null, isDirect3D: boolean) {
  if (precompilePromise) {
    precompilePromise.then(() => {
      loop.areFirstShadersReady = true;
      if (shaderWarmupShaderQueue && !isDirect3D) {
        requestDesktopShaders();
      }
      if (compileScheduler) {
        requestLiteShaders();
      }
      reportStage('shaders');
    });
  }
}

/** доля сборки шейдеров и материалов в этом кадре */
export function stepShaders(loop: LoopState, now: number, elapsed: number) {
  if (
    mustCompileInSequence &&
    (sequentialJob ||
      (!loop.areStartTilesReady &&
        (loop.isCityReady || !areTilesReady(loop.startSpot[1], loop.startSpot[2], 900, qualityLevel < 1 ? 400 : 500)) &&
        (!isVeilUp || placementState.playerMode == 'intro')))
  ) {
    pumpSequentialQueue();
  }
  if (
    mustCompileInSequence
      ? !sequentialJob && now > bakeQuietUntil && (!materialBaker.texture || isVeilUp || !hasSequentialWork())
      : loop.isCityReady &&
        (compileScheduler
          ? !compilingCount &&
            (isVeilUp ? !materialBaker.texture || !compileScheduler.need(pendingTickets) : compileScheduler.canBakeMaterial(pendingTickets))
          : materialBaker.left > (isMobile ? 4 : 11) || !materialBaker.texture || (!urgentShadersLeft() && !(isMobile && compilingCount)))
  ) {
    stepMaterialBake();
  }
  if (compileScheduler && loop.isCityReady) {
    compileScheduler.frame(elapsed, compilingCount > 0);
  }
  if (
    !mustCompileInSequence &&
    (loop.isCityReady
      ? performance.now() > shaderQueueState.shaderPumpQuietUntil || (compileScheduler && compileScheduler.holes(pendingTickets))
      : loop.areFirstShadersReady)
  ) {
    pumpShaderQueue(loop.isCityReady ? 0 : isVeilUp ? (isMobile ? 9 : 3.1) : 0.8);
  }
}
