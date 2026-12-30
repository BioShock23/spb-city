import crowdVertex from '../../people/crowd/create-crowd/shaders/crowd.vert.glsl';
import { slowPeopleFragment } from '../../shaders/lite.ts';
import { metroLines } from '../metro-data.ts';
import { metroFragment, metroVertexHighp } from '../metro-shaders.ts';
import { createMaterial } from './materials.ts';
import { layoutOf } from './station.ts';
import type { Material } from 'three';
import type { ShaderTicket } from '../../render/shader-queue.ts';
import type { MetroContext, MetroPlace } from '../metro-ride.ts';
import type { CrowdShaders } from './crowd-shaders.ts';
import type { MetroStage } from './stage.ts';

/** ставит сборку материала в общую очередь */
export type QueueCompile = (startCompile: () => Material, onReady: () => void) => ShaderTicket;

/** подготовка шейдеров метро до спуска */
export interface ShaderWarmup {
  prep: (stationName?: string, priority?: number) => Promise<void>;
  isStationReady: (stationName: string) => boolean;
}

interface WarmupParts {
  context: MetroContext;
  metro: MetroPlace;
  stage: MetroStage;
  build: () => void;
  addShaderSample: () => void;
  crowdShaders: CrowdShaders;
}

type SceneWarmupParts = Pick<WarmupParts, 'metro' | 'stage' | 'build' | 'addShaderSample'> & Pick<MetroContext, 'renderer'>;

type QueuedWarmupParts = Pick<WarmupParts, 'crowdShaders' | 'build'> & { queueCompile: QueueCompile };

interface ShaderSet {
  programs: [ShaderTicket, Promise<void>][];
  completion: Promise<void>;
  /** 1: всё собрано */
  ok?: number;
}

const variantForStation = (stationName: string) =>
  layoutOf(
    stationName,
    metroLines.findIndex((lineList) => lineList.includes(stationName)),
  ) == 'gnd'
    ? 'OG'
    : 'UG';

/** готовит шейдеры всей сцены разом, пока игрок ещё на улице */
const createSceneWarmup = ({ metro, stage, renderer, build, addShaderSample }: SceneWarmupParts): ShaderWarmup => {
  let preparing: Promise<void> | null = null;
  const prepare = () => {
    build();
    addShaderSample();
    return Promise.race([renderer.compileAsync(stage.scene, stage.camera), new Promise((resolve) => setTimeout(resolve, 25000))])
      .catch(() => {})
      .then(() => {
        metro.ready = true;
      });
  };
  return {
    prep: () => (preparing ||= prepare()),
    isStationReady: () => metro.ready,
  };
};

/** слабые машины собирают шейдеры по одному в общей очереди, отдельно для станций под землёй и снаружи */
const createQueuedWarmup = ({ queueCompile, crowdShaders, build }: QueuedWarmupParts): ShaderWarmup => {
  const shaderSets: Record<string, ShaderSet> = {};
  const createShaderSet = (variant: string) => {
    const programs = (
      [
      [metroVertexHighp, metroFragment, 1],
      [metroVertexHighp, metroFragment, 2],
      [crowdShaders.vertex(crowdVertex), crowdShaders.fragment(slowPeopleFragment), 0],
    ] as [string, string, number][]
    ).map((spec): [ShaderTicket, Promise<void>] => {
      let compileJob: ShaderTicket;
      const compiled = new Promise<void>((done) => {
        compileJob = queueCompile(() => createMaterial(variant, ...spec, {}), done);
      });
      return [compileJob!, compiled];
    });
    const shaderSet: ShaderSet = {
      programs,
      completion: Promise.all(programs.map((programPair) => programPair[1])).then(() => {
        shaderSet.ok = 1;
      }),
    };
    return shaderSet;
  };
  return {
    prep: (stationName?: string, priority = 8) => {
      build();
      const variant = variantForStation(stationName!);
      const shaderSet = (shaderSets[variant] ||= createShaderSet(variant));
      for (const [job] of shaderSet.programs) {
        job.want(priority);
      }
      return shaderSet.completion;
    },
    isStationReady: (stationName: string) => !!shaderSets[variantForStation(stationName)]?.ok,
  };
};

export const createShaderWarmup = ({ context, metro, stage, build, addShaderSample, crowdShaders }: WarmupParts) =>
  context.slow
    ? createQueuedWarmup({ queueCompile: context.slow, crowdShaders, build })
    : createSceneWarmup({ metro, stage, renderer: context.renderer, build, addShaderSample });
