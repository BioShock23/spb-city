import { BufferGeometry, Mesh, PerspectiveCamera, Scene } from 'three';
import {
  liteAtlasFragment,
  liteCloudDomeFragment,
  liteGenericFragment,
  liteInstancedFragment,
  litePeopleFragment,
  liteVehicleFragment,
  liteWaterFragment,
} from '../shaders/lite.js';
import { waterFragment, waterVertex } from '../water/shaders.js';
import { wallFragment, wallVertex } from '../shaders/wall.js';
import { genericFragment, genericVertex, instancedFragment } from '../shaders/main.js';
import { skyFragmentExport } from '../shaders/screen-quad.js';
import { farGroundFragment } from '../shaders/far.js';
import { createGpuFences } from './material-bake.js';
import { createCompileScheduler, createDrawGate, makeShaderClassifier } from './shader-compile.js';
import { farDetailFragment, farFacadeFragment } from '../shaders/far-lite.js';
import { createShaderWarmup } from './shadow-cascades.js';
import { personFragment } from '../people/shader.js';
import { crowdFragment } from '../people/crowd/create-crowd.js';
import { carFragment, carLightsFragment } from '../traffic/car-rendering.js';
import { createShaderWarmup as createShaderWarmupShaderWarmup } from './shader-warmup.js';
import { treeFragment, treeImpostorFragment } from '../props/trees.js';
import { lightDotFragment } from './night-lights/create-night-lights.js';
import { urlParams } from '../boot/page-context.js';
import { gl, inlineGrade, isMobile, mustCompileInSequence, renderer } from './webgl-renderer.js';
import { createMaterial, liteFragmentFor, liteFragments, shaderIdOf } from './materials.js';
import { coverBriefly, enterCityState, isVeilUp } from '../boot/enter-city.js';
import { frameStats, qualityLevel } from '../boot/quality-level.js';
import { shadowMaps, useSimpleShadows } from './shadow-maps.js';
import { meshes, scene } from './mesh-registry.js';
import { detailTiles, tileStreamingState, tiles } from '../tiles/tile-streaming.js';
import { visibilityStateVisibility } from '../tiles/visibility.js';
import { placementState, player } from '../player/placement.js';
import { camera } from './render-frame.js';
import { postPipeline, postProcessingState } from './post-processing.js';
import { drawPass } from './draw-pass.js';

export const shaderQueueState = {
  isBootCompile: true,
  nextSequentialCompileAt: 0,
  wallUpgradeWaitStart: 0,
  fullShadersNotBefore: 0,
  shaderPumpQuietUntil: 0,
  shaderRequestStart: 0,
  requestedShaderCount: 0,
};

export const shaderTickets = new Map();

export const sequentialTickets = [];

export let gpuFences;

export let sequentialJob = null;

export let calmFrames = 0;

let stillPlayerX = 0;

let stillPlayerY = 0;

let stillPlayerYaw = 0;

export let lastPlayerMoveAt = 0;

export class ShaderTicket {
  constructor(shaderArgs, isCheap) {
    this.a = shaderArgs;
    this.l = isCheap;
    this.r = this.w = this.h = 0;
    this.n = -1000000000;
    this.g = null;
  }
  want(priority) {
    if (priority > this.w) {
      this.w = priority;
    }
  }
  see(priority) {
    this.want(priority);
    this.n = performance.now();
  }
  get v() {
    return this.r || (this.see(2), 0);
  }
  set v(isReady) {
    this.r = isReady;
  }
}

/** очередь сборки по виду шейдера, меньше раньше */
export const shaderRank = (ticket) => {
  const fragment = ticket.a[1];
  const defines = ticket.a[2];
  return defines.includes('DEPTH')
    ? fragment === wallFragment
      ? 5
      : fragment === genericFragment
        ? 5.1
        : fragment === carFragment
          ? 5.2
          : 5.4
    : defines.includes('DECAL')
      ? 1
      : defines.includes('CORN')
        ? 6.5
        : fragment === genericFragment || fragment === liteGenericFragment || fragment === wallFragment || fragment === skyFragmentExport
          ? 0
          : fragment === farGroundFragment || fragment === farFacadeFragment || fragment === farDetailFragment
            ? 0.1
            : fragment === waterFragment || fragment === liteWaterFragment
              ? 0.2
              : fragment === liteCloudDomeFragment
                ? 2.6
                : fragment === carFragment || fragment === liteVehicleFragment
                  ? 2
                  : fragment === crowdFragment || fragment === litePeopleFragment
                    ? 3
                    : fragment === personFragment || fragment === liteAtlasFragment
                      ? 3.5
                      : fragment === treeFragment ||
                          fragment === treeImpostorFragment ||
                          (liteFragments && fragment === liteFragments.get(treeFragment))
                        ? 4
                        : fragment === carLightsFragment
                          ? 5.3
                          : fragment === liteInstancedFragment
                            ? 4.5
                            : fragment === instancedFragment || fragment === lightDotFragment
                              ? 6
                              : ticket.w >= 4
                                ? 2.5
                                : ticket.w > 3
                                  ? 4.2
                                  : 7;
};

let classifyShader;

export let compileScheduler;

let schedulerPlayerX = 0;

let schedulerPlayerY = 0;

let schedulerPlayerYaw = 0;

export let drawGate;

let warmupTarget = null;

export let shaderWarmup;

export const pendingTickets = [];

export let compilingCount = 0;

export let compileQuietUntil = 0;

export let urgentCompilingCount = 0;

export let hintedCompilingCount = 0;

const cpuCoreCount = navigator.hardwareConcurrency || 4;

const maxUrgentCompiles = cpuCoreCount > 7 ? 4 : cpuCoreCount > 4 ? 3 : 2;

const maxHintedCompiles = cpuCoreCount > 7 ? 2 : 1;

export const requestShader = (vertex, fragment, defines) => {
  const key = shaderIdOf(vertex) + '|' + shaderIdOf(fragment) + '|' + defines + (useSimpleShadows() ? '|1' : '');
  let ticket = shaderTickets.get(key);
  if (!ticket) {
    shaderTickets.set(
      key,
      (ticket = new ShaderTicket(
        [vertex, fragment, defines],
        /DEPTH|DECAL|CORN/.test(defines) || (vertex != genericVertex && vertex != wallVertex && vertex != waterVertex),
      )),
    );
    ticket.s1 = useSimpleShadows();
    if (mustCompileInSequence) {
      sequentialTickets.push(ticket);
    } else if (shaderQueueState.isBootCompile) {
      ticket.v = 1;
    } else {
      pendingTickets.push(ticket);
    }
  }
  return ticket;
};

let primedProgramIndex = 0;

const primeProgram = (program) => {
  if (!program || program.u_) {
    return;
  }
  program.u_ = 1;
  const gl = renderer.getContext();
  if (gl.getProgramParameter(program.program, gl.LINK_STATUS) === false && !gl.isContextLost()) {
    console.error('программа не собралась', program.name, gl.getProgramInfoLog(program.program));
  }
  program.getUniforms();
  program.getAttributes();
};

export const primeNextProgram = () => {
  const programs = renderer.info.programs;
  for (; primedProgramIndex < programs.length && programs[primedProgramIndex].u_;) {
    primedProgramIndex++;
  }
  if (primedProgramIndex < programs.length && programs[primedProgramIndex].isReady()) {
    primeProgram(programs[primedProgramIndex++]);
  }
};

/** начинает параллельную сборку заявки */
const startCompile = (ticketIndex, urgency) => {
  const ticket = pendingTickets.splice(ticketIndex, 1)[0];
  const compileScene = new Scene();
  compilingCount++;
  if (frameStats) {
    frameStats.note(classifyShader(ticket.a)[0]);
  }
  ticket.t0 = performance.now();
  if (urgency == 1) {
    urgentCompilingCount++;
  }
  if (urgency == 2) {
    hintedCompilingCount++;
  }
  compileScene.add(
    new Mesh(
      new BufferGeometry(),
      (ticket.m = createMaterial(
        ticket.a[0],
        ticket.a[1],
        {},
        {
          def: ticket.a[2],
        },
      )),
    ),
  );
  const startedAt = performance.now();
  const compilation = renderer.compileAsync(compileScene, new PerspectiveCamera());
  if (compileScheduler) {
    compileScheduler.link(performance.now() - startedAt);
  }
  if (frameStats) {
    frameStats.m('s', performance.now() - startedAt);
  }
  compilation.then(() => {
    if (frameStats) {
      frameStats.note(classifyShader(ticket.a)[0]);
    }
    if (drawGate) {
      drawGate.next();
    }
    if (isMobile) {
      primeProgram(renderer.properties.get(ticket.m).currentProgram);
    }
    if (ticket.g) {
      shaderWarmupShaderQueue.own(ticket.m);
      ticket.g.n--;
    } else {
      ticket.v = 1;
    }
    compilingCount--;
    if (urgency == 1) {
      urgentCompilingCount--;
    }
    if (urgency == 2) {
      hintedCompilingCount--;
    }
    if (compileScheduler) {
      compileScheduler.done();
    }
    compileQuietUntil = performance.now() + 1500;
    if (!ticket.g) {
      if (ticket.f) {
        ticket.f();
      }
    }
  });
};

/** выбирает следующую заявку и начинает сборку */
export const pumpShaderQueue = (minPriority = 0, ignoreTileQueue) => {
  if (enterCityState.isWorldReady && !isVeilUp && drawGate && drawGate.hold()) {
    return;
  }
  if (
    compileScheduler &&
    !enterCityState.isWorldReady &&
    isVeilUp &&
    (ignoreTileQueue || !tileStreamingState.queuedPayloadCount.n()) &&
    !compilingCount
  ) {
    const ticketIndex = compileScheduler.pick(pendingTickets, true, 2);
    if (ticketIndex >= 0) {
      return startCompile(ticketIndex, 1);
    }
  }
  if (compileScheduler && enterCityState.isWorldReady) {
    if (isVeilUp && !compileScheduler.on() ? urgentCompilingCount >= maxUrgentCompiles : compilingCount) {
      return;
    }
    const ticketIndex = compileScheduler.pick(pendingTickets, isVeilUp || compileScheduler.veil());
    if (!(ticketIndex < 0)) {
      startCompile(ticketIndex, pendingTickets[ticketIndex].w < pendingTickets[ticketIndex].h ? 2 : 1);
    }
    return;
  }
  let bestIndex = -1;
  let bestPriority = -1;
  for (let i = 0; i < pendingTickets.length; i++) {
    const priority = Math.max(pendingTickets[i].w, pendingTickets[i].h);
    if (priority > bestPriority) {
      bestPriority = priority;
      bestIndex = i;
    }
  }
  if (!(bestIndex < 0 || bestPriority < minPriority)) {
    if (bestPriority) {
      if (pendingTickets[bestIndex].w < pendingTickets[bestIndex].h) {
        if (hintedCompilingCount < maxHintedCompiles && (urgentCompilingCount < 2 || cpuCoreCount > 7)) {
          startCompile(bestIndex, 2);
        }
      } else if (urgentCompilingCount < maxUrgentCompiles) {
        startCompile(bestIndex, 1);
      }
    } else {
      if (isMobile && !qualityLevel) {
        return;
      }
      if (!compilingCount && performance.now() > compileQuietUntil) {
        startCompile(bestIndex, 0);
      }
    }
  }
};

export const isWantedOrHinted = (ticket) => (ticket.w > 0 || ticket.h > 0) && (!compileScheduler || compileScheduler.has(ticket));

export const isWanted = (ticket) => ticket.w > 0 && (!compileScheduler || compileScheduler.has(ticket));

export const urgentShadersLeft = () =>
  urgentCompilingCount +
  (compileScheduler && compileScheduler.on()
    ? compileScheduler.left(pendingTickets)
    : pendingTickets.filter((ticket) => ticket.w > 1 && !(compileScheduler && compileScheduler.late(ticket))).length);

let fullShaderParam;

export function startShaderQueue() {
  gpuFences = mustCompileInSequence && createGpuFences(gl);
  classifyShader = makeShaderClassifier([
    [genericFragment, 'ground', 1490],
    [wallFragment, 'wall', 2370],
    [waterFragment, 'water', 820],
    [carFragment, 'car', 730],
    [treeFragment, 'tree', 590],
    [personFragment, 'scene', 560],
    [crowdFragment, 'people', 370],
    [instancedFragment, 'things', 370],
    [skyFragmentExport, 'sky', 280],
    [treeImpostorFragment, 'tree', 110],
    [farFacadeFragment, 'farwall', 270],
    [farDetailFragment, 'farground', 110],
    [farGroundFragment, 'far', 190],
    [carLightsFragment, 'fx', 190],
  ]);
  compileScheduler =
    isMobile && !mustCompileInSequence
      ? createCompileScheduler({
          wt: (shaderArgs) => classifyShader(shaderArgs)[1],
          low: () => !qualityLevel,
          still: () =>
            Math.abs(player.x - schedulerPlayerX) + Math.abs(player.y - schedulerPlayerY) + Math.abs(player.yaw - schedulerPlayerYaw) * 9 <
              0.02 || ((schedulerPlayerX = player.x), (schedulerPlayerY = player.y), (schedulerPlayerYaw = player.yaw), false),
          cls: shaderRank,
          has: (shaderArgs) => !!liteFragmentFor(shaderArgs[1], shaderArgs[2]),
          skip: (shaderArgs) =>
            shaderArgs[1] === carFragment ||
            /CORN|DEPTH/.test(shaderArgs[2]) ||
            (shaderArgs[2].includes('DECAL') && shaderArgs[1] === genericFragment),
        })
      : null;
  drawGate =
    compileScheduler &&
    createDrawGate({
      prog: classifyShader,
      busy: () => compilingCount > 0,
      rest: () => compileScheduler.rest(),
      took: (programName) => {
        compileScheduler.pause();
        if (frameStats) {
          frameStats.note('pano.' + programName);
        }
      },
    });
  shaderWarmup =
    compileScheduler &&
    createShaderWarmup({
      key: (material) => {
        const program = renderer.properties.get(material).currentProgram;
        return (program ? program.id : 'm' + material.id) + '|' + material.blending + '|' + material.blendDst + '|' + material.colorWrite;
      },
      busy: () => compilingCount > 0,
      draw() {
        warmupTarget ||= postPipeline.probe();
        inlineGrade.raw(true);
        postProcessingState.usesInlineGrade = false;
        renderer.setRenderTarget(warmupTarget);
        renderer.clear();
        try {
          drawPass('m', camera);
        } finally {
          postProcessingState.usesInlineGrade = true;
          inlineGrade.raw(false);
          renderer.setRenderTarget(null);
        }
      },
    });
  fullShaderParam = urlParams.get('ff');
}

const liteShaderOfTicket = (ticket) => liteFragmentFor(ticket.a[1], ticket.a[2]);

const canStayLite = (ticket) =>
  !qualityLevel &&
  fullShaderParam != 'full' &&
  (ticket.a[1] !== genericFragment || !ticket.a[2].includes('LM')) &&
  ticket.a[1] !== waterFragment;

export const sequentialPriority = (ticket, now) =>
  ticket.mk && ticket.w < 2
    ? now - lastPlayerMoveAt > 1500
      ? 6
      : 0
    : !ticket.w || fullShaderParam == 'full' || !liteShaderOfTicket(ticket)
      ? ticket.w
      : fullShaderParam == 'easy' || canStayLite(ticket)
        ? 0
        : enterCityState.isWorldReady
          ? isVeilUp ||
            (now - lastPlayerMoveAt > 1500 && now > shaderQueueState.fullShadersNotBefore && placementState.playerMode == 'walk')
            ? ticket.w
            : 0
          : ticket.w;

export const hasSequentialWork = () => {
  if (sequentialJob) {
    return true;
  }
  const now = performance.now();
  return sequentialTickets.some((ticket) => sequentialPriority(ticket, now) > 0);
};

/** завершает текущую сборку или начинает следующую */
export const pumpSequentialQueue = () => {
  const now = performance.now();
  if (
    enterCityState.isWorldReady &&
    !isVeilUp &&
    Math.abs(player.x - stillPlayerX) + Math.abs(player.y - stillPlayerY) + Math.abs(player.yaw - stillPlayerYaw) * 9 > 0.02
  ) {
    stillPlayerX = player.x;
    stillPlayerY = player.y;
    stillPlayerYaw = player.yaw;
    lastPlayerMoveAt = now;
  }
  if (isVeilUp) {
    shaderQueueState.fullShadersNotBefore = now + 5000;
  }
  if (sequentialJob) {
    if (!gpuFences.done(sequentialJob.y)) {
      return;
    }
    const ticket = sequentialJob.o;
    const program = renderer.properties.get(ticket.m).currentProgram;
    program.getUniforms();
    program.getAttributes();
    ticket.v = 1;
    if (ticket.f) {
      ticket.f();
    }
    const compileDuration = now - sequentialJob.t;
    sequentialJob = null;
    shaderQueueState.nextSequentialCompileAt =
      !enterCityState.isWorldReady || isVeilUp
        ? 0
        : now + Math.min(4000, Math.max(700, compileDuration * (now - lastPlayerMoveAt < 900 ? 4 : 2)));
    if (liteShaderOfTicket(ticket)) {
      shaderQueueState.fullShadersNotBefore = now + 9000;
    }
    return;
  }
  if (!sequentialTickets.length || now < shaderQueueState.nextSequentialCompileAt) {
    calmFrames = 0;
    return;
  }
  let bestIndex = 0;
  const priorityOf = (ticket) => sequentialPriority(ticket, now);
  if (!shaderQueueState.isBootCompile) {
    for (let i = 1; i < sequentialTickets.length; i++) {
      if (priorityOf(sequentialTickets[i]) > priorityOf(sequentialTickets[bestIndex])) {
        bestIndex = i;
      }
    }
  }
  const ticket = sequentialTickets[bestIndex];
  if (!shaderQueueState.isBootCompile && !priorityOf(ticket)) {
    calmFrames = 0;
    return;
  }
  if (!shaderQueueState.isBootCompile && !ticket.l && ++calmFrames < 4) {
    return;
  }
  calmFrames = 0;
  sequentialTickets.splice(bestIndex, 1);
  const compileScene = new Scene();
  compileScene.add(
    new Mesh(
      new BufferGeometry(),
      (ticket.m = ticket.mk
        ? ticket.mk()
        : createMaterial(
            ticket.a[0],
            ticket.a[1],
            {},
            {
              def: ticket.a[2],
            },
          )),
    ),
  );
  renderer.compile(compileScene, new PerspectiveCamera());
  sequentialJob = {
    o: ticket,
    l: ticket.l,
    t: now,
    y: gpuFences.mark(),
  };
};

export const shaderRevealQueue = [];

export const stepShaderReveal = () => {
  const shaderGroup = shaderRevealQueue[0];
  if (
    !(!shaderGroup || shaderGroup.n) &&
    ((shaderGroup.t ||= performance.now()), !(!shaderWarmupShaderQueue.step(allMeshLists()) && performance.now() - shaderGroup.t < 1500))
  ) {
    shaderRevealQueue.shift();
    if (enterCityState.isWorldReady && !isVeilUp) {
      coverBriefly();
    }
    for (const ticket of shaderGroup.o) {
      ticket.g = null;
      ticket.v = 1;
      if (ticket.f) {
        ticket.f();
      }
    }
    visibilityStateVisibility.sceneVersion++;
  }
};

let shaderWaitStart = 0;

export const shouldWaitForShaders = (now) => {
  if (!shaderRevealQueue.length) {
    return false;
  }
  shaderWaitStart ||= now;
  let waitingCount = 0;
  for (const shaderGroup of shaderRevealQueue) {
    waitingCount += shaderGroup.n;
  }
  const elapsed = now - shaderQueueState.shaderRequestStart;
  return (
    now - shaderWaitStart < 1000 &&
    (elapsed < 250 || (waitingCount * elapsed) / (shaderQueueState.requestedShaderCount - waitingCount + 1) < 1000)
  );
};

export let shaderWarmupShaderQueue;

export function startShaderWarmup() {
  shaderWarmupShaderQueue =
    mustCompileInSequence || isMobile
      ? null
      : createShaderWarmupShaderWarmup({
          R: renderer,
          scene,
          cam: camera,
          RT: () => postPipeline.RT,
          SM: shadowMaps,
        });
}

export const allMeshLists = function* () {
  yield meshes;
  for (const tile of tiles.values()) {
    yield tile.m;
  }
  for (const tile of detailTiles.values()) {
    yield tile.m;
  }
};
