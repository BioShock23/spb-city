// @ts-nocheck
import { metroLines } from './metro-data.ts';
import { ESCALATOR_SPACING } from './metro-station/build-metro-station.ts';
import { ESCALATOR_SLOPE } from './metro-station/kit.ts';
import { threeClasses } from './metro-station.ts';
import { buildMetroTrain } from './metro-train.ts';
import { actionLabel, hudText } from './metro-ride/captions.ts';
import { createCrowdDrawing } from './metro-ride/crowd-drawing.ts';
import { createCrowdShaders } from './metro-ride/crowd-shaders.ts';
import { createMetroMaterials } from './metro-ride/materials.ts';
import { createMovement } from './metro-ride/movement.ts';
import { createPassengers } from './metro-ride/passengers.ts';
import { nearestTransfer } from './metro-ride/route.ts';
import { createShaderWarmup } from './metro-ride/shader-warmup.ts';
import { createMetroSigns } from './metro-ride/signs.ts';
import { createMetroStage } from './metro-ride/stage.ts';
import { createStationSwitch } from './metro-ride/station.ts';
import { createStationStyle } from './metro-ride/station-style.ts';
import { createTrainDriver, createTrains } from './metro-ride/trains.ts';
import { createMetroView } from './metro-ride/view.ts';

/** Где игрок в метро: станция, ветка, место в зале или в вагоне. */
interface MetroPlace {
  on: boolean;
  lineIndex: number;
  stationIndex: number;
  lineDirection: number;
  /** в каком поезде едет: 1, -1 или 0 */
  in: number;
  x: number;
  y: number;
  z: number;
  carPosition: number[];
  elapsed: number;
  trains: ReturnType<typeof createTrains> | null;
  name: string;
  speed: number;
  ready: boolean;
  /** 1: станция наверху, под открытым небом */
  out?: number;
  /** 1: эскалатор довёз, выход уже начат */
  lift?: number;
}

/** режим метро: станции, поезда, пассажиры, ходьба и переходы */
export function createMetro(context) {
  const { renderer, player, toast } = context;
  const metro: MetroPlace = {
    on: false,
    lineIndex: 0,
    stationIndex: 0,
    lineDirection: 1,
    in: 0,
    x: 0,
    y: 0,
    z: 0,
    carPosition: [0, 0],
    elapsed: 0,
    trains: null,
    name: '',
    speed: 0,
    ready: false,
  };
  const stage = createMetroStage(context);
  const materials = createMetroMaterials({ context, metro, stage });
  const crowdShaders = createCrowdShaders();
  const passengers = createPassengers(metro);
  const { crowd, spawnCrowd, updateCrowd } = passengers;
  const crowdDrawing = createCrowdDrawing({ context, metro, stage, materials, crowdShaders, crowd });
  let setStation;

  /** сцена строится при первом спуске, а не при запуске игры */
  function build() {
    if (stage.scene) {
      return;
    }
    stage.scene = new threeClasses.Scene();
    stage.scene.matrixWorldAutoUpdate = false;
    setStation = createStationSwitch({
      metro,
      stage,
      materials,
      applyStationStyle: createStationStyle({ stage, materials }),
      signs: createMetroSigns(stage.uniforms),
      player,
      findEntrance: context.findEntrance,
    });
    const trainModel = buildMetroTrain();
    stage.trainPeople = trainModel.people || [];
    stage.trainMeshes = [1, -1].map((trackSide) => materials.addMesh(trainModel, stage.placementUniforms(trackSide)));
    crowdDrawing.start();
    passengers.createAll();
  }

  function enter(stationName: string, line?: number, startZ?: number) {
    build();
    const lineIndex = line ?? metroLines.findIndex((names) => names.includes(stationName));
    if (lineIndex < 0) {
      return false;
    }
    const isFromStreet = startZ === undefined;
    metro.on = true;
    metro.lineDirection = 1;
    metro.in = 0;
    setStation(lineIndex, metroLines[lineIndex].indexOf(stationName));
    metro.trains = createTrains(isFromStreet ? 5 : 2, isFromStreet ? 20 : 14);
    spawnCrowd();
    metro.x = isFromStreet && !metro.out ? -ESCALATOR_SPACING - 0.16 : 0;
    metro.z = startZ ?? (metro.out ? 57 : 101);
    metro.y = Math.max(0, metro.z - 64) * ESCALATOR_SLOPE;
    player.yaw = 0;
    player.pitch = isFromStreet && !metro.out ? -0.12 : 0;
    return true;
  }

  /** действие по кнопке: переход на другую линию или выход в город */
  function useAction() {
    const label = actionLabel(metro);
    if (!label) {
      return;
    }
    if (label[0] == 'П') {
      const [targetName, targetLine] = nearestTransfer(metro);
      context.fade(() => {
        enter(targetName, targetLine, -40);
        player.yaw = Math.PI;
        toast('Станция «' + targetName + '», линия ' + (targetLine + 1));
      });
    } else {
      context.out();
    }
  }

  const updateTrain = createTrainDriver({
    context,
    metro,
    setStation: (lineIndex, stationIndex) => setStation(lineIndex, stationIndex),
    spawnCrowd,
  });
  return Object.assign(
    metro,
    createShaderWarmup({ context, metro, stage, build, addShaderSample: crowdDrawing.addShaderSample, crowdShaders }),
    {
      crowd,
      enter,
      move: createMovement({ context, metro, updateTrain, updateCrowd }),
      act: () => actionLabel(metro),
      key: useAction,
      label: () => hudText(metro),
      draw: createMetroView({ renderer, player, metro, stage, animatePeople: crowdDrawing.animatePeople }),
      has: (query: string) => metroLines.some((lineNames) => lineNames.includes(query)),
      lines: metroLines,
      set: (x: number, z: number) => {
        metro.x = x;
        metro.z = z;
        metro.in = 0;
      },
    },
  );
}
