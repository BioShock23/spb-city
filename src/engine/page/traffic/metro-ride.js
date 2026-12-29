import { vectorLength } from '../../shared/math/vector-length.js';
import { slowPeopleFragment } from '../shaders/lite.js';
import { createCrowd, crowdFragment, crowdVertex } from '../people/crowd/create-crowd.js';
import { metroStationStyles, paintStationArt } from './metro-art.js';
import { ESCALATOR_SLOPE, coatColors, pickStationRandom, trainDoorPositions } from './metro-station/kit.js';
import { ESCALATOR_SPACING, buildMetroStation, stationLiftByLayout } from './metro-station/build-metro-station.js';
import { StationMeshBuilder } from './metro-station/station-mesh-builder.js';
import { addStationDecor } from './metro-station/add-station-decor.js';
import { threeClasses } from './metro-station.js';
import { buildMetroTrain } from './metro-train.js';
import { metroFragment, metroVertexHighp } from './metro-shaders.js';
import { layoutByStation, metroLines, metroTransfers, stationPalette } from './metro-data.js';

const carDoorOffsets = [-7.05, -2.35, 2.35, 7.05];

const TRACK_X = 11.35;

const TRAIN_SPEED = 19;

const TRAIN_ACCELERATION = 1.25;

const ESCALATOR_SPEED = 1.9;

/** режим метро: станции, поезда, пассажиры, ходьба и переходы */
export function createMetro(context) {
  const { renderer, player, citySound: sound, toast, makeUniform: uniform } = context;
  let isBuilt = null;
  let trainMeshes;
  let trainPeople;
  let scene;
  let signCanvas;
  let signTexture;
  let exitTexture;
  let lineMapCanvas;
  let lineMapTexture;
  const stationMeshes = {};
  const camera = new threeClasses.PerspectiveCamera(70, 1, 0.07, 520);
  const mirrorCamera = camera.clone();
  const metro = {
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
  };
  const vectorUniform = (...components) => uniform(new threeClasses.Vector3(...components));
  const uniforms = {
    uVP: uniform(new threeClasses.Matrix4()),
    uCam: vectorUniform(),
    uCa: vectorUniform(),
    uCb: vectorUniform(),
    uRf: uniform(null),
    uSg: uniform(null),
    uEx: uniform(null),
    uLn: uniform(null),
    uRes: uniform(new threeClasses.Vector2()),
    uPd: uniform(new threeClasses.Vector2()),
    uSh: uniform(0),
    uGls: uniform(0),
    uOne: uniform(0),
    uPt: uniform(new threeClasses.Vector4()),
    uFc: vectorUniform(),
    uAc: vectorUniform(),
    uVa: vectorUniform(),
    uWf: vectorUniform(),
    uRb: vectorUniform(),
    uEn: uniform(null),
    uMd: uniform(null),
    uPn: uniform(null),
    uOut: uniform(0),
    uSun: context.sharedUniforms.uSun,
    uSunC: context.sharedUniforms.uSunC,
    uAmbT: context.sharedUniforms.uAmbT,
    uAmbB: context.sharedUniforms.uAmbB,
    uZen: context.sharedUniforms.uZen,
    uHor: context.sharedUniforms.uHor,
    uNight: context.sharedUniforms.uNight,
    uWinter: context.sharedUniforms.uWinter,
    uI: uniform(0),
    uRon: uniform(0),
    uClip: uniform(0),
    uIn: uniform(0),
    uGl: uniform(5),
    uEsc: uniform(0),
    uEt: uniform(0),
  };
  let shaderVariant = '';
  const variantMaterials = new Set();
  const withDefines = (variant, pass) =>
    variant &&
    `#define ${variant}
${
  pass
    ? `#define P${pass}
`
    : ''
}`;
  const syncShaderVariant = () => {
    const wantedVariant = context.slow ? (metro.out ? 'OG' : 'UG') : '';
    if (wantedVariant != shaderVariant) {
      shaderVariant = wantedVariant;
      for (const material of variantMaterials) {
        material.fragmentShader = withDefines(wantedVariant, material.k_) + material.f_;
        material.needsUpdate = true;
      }
    }
  };
  const createMaterial = (materialVariant, vertexSource, fragmentSource, materialPass, materialUniforms) => {
    const rawMaterial = new threeClasses.RawShaderMaterial({
      glslVersion: threeClasses.GLSL3,
      vertexShader: vertexSource,
      fragmentShader: withDefines(materialVariant, materialPass) + fragmentSource,
      side: threeClasses.DoubleSide,
      uniforms: materialUniforms,
    });
    rawMaterial.k_ = materialPass;
    rawMaterial.f_ = fragmentSource;
    return rawMaterial;
  };
  const makeVariantMaterial = (...materialArguments) => {
    const variantMaterial = createMaterial(shaderVariant, ...materialArguments);
    variantMaterials.add(variantMaterial);
    return variantMaterial;
  };
  const addMesh = (builder, extraUniforms) => {
    const geometry = new threeClasses.BufferGeometry();
    for (const [attributeName, numbers, itemSize] of [
      ['aP', builder.positions, 4],
      ['aN', builder.normals, 3],
      ['aK', builder.colors, 4],
      ['aT', builder.uvs, 2],
    ]) {
      geometry.setAttribute(attributeName, new threeClasses.BufferAttribute(new Float32Array(numbers), itemSize));
    }
    geometry.setIndex(builder.indices);
    extraUniforms = {
      ...uniforms,
      ...extraUniforms,
    };
    if (context.slow) {
      const firstIndices = [];
      const restIndices = [];
      for (let i = 0; i < builder.indices.length; i += 3) {
        ([1, 2, 3, 14, 15].includes(builder.positions[builder.indices[i] * 4 + 3]) ? firstIndices : restIndices).push(
          builder.indices[i],
          builder.indices[i + 1],
          builder.indices[i + 2],
        );
      }
      geometry.setIndex(firstIndices.concat(restIndices));
      geometry.addGroup(0, firstIndices.length, 0);
      geometry.addGroup(firstIndices.length, restIndices.length, 1);
    }
    const mesh = new threeClasses.Mesh(
      geometry,
      context.slow
        ? [
            makeVariantMaterial(metroVertexHighp, metroFragment, 1, extraUniforms),
            makeVariantMaterial(metroVertexHighp, metroFragment, 2, extraUniforms),
          ]
        : makeVariantMaterial(metroVertexHighp, metroFragment, 0, extraUniforms),
    );
    mesh.un = extraUniforms;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const createCanvas = (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  };
  function paintStationSign(stationName) {
    const signContext = signCanvas.getContext('2d');
    const signWidth = signCanvas.width;
    signContext.clearRect(0, 0, signWidth, signCanvas.height);
    let fontSize = 92;
    const caption = stationName.toUpperCase();
    do {
      signContext.font = `700 ${fontSize--}px "Segoe UI",system-ui,sans-serif`;
    } while (signContext.measureText(caption).width > signWidth - 40);
    signContext.textAlign = 'center';
    signContext.textBaseline = 'middle';
    signContext.fillStyle = '#fff';
    signContext.fillText(caption, signWidth / 2, 66);
    signTexture.needsUpdate = true;
  }
  const lineColors = ['#d6243b', '#0072bc', '#009a49', '#ea7125', '#702785', '#7d4b2a'];
  function paintLineMap() {
    const mapContext = lineMapCanvas.getContext('2d');
    const stations = metroLines[metro.lineIndex];
    const mapWidth = lineMapCanvas.width;
    const stationCount = stations.length;
    const stationGap = (mapWidth - 170) / (stationCount - 1);
    mapContext.fillStyle = '#f4f2ec';
    mapContext.fillRect(0, 0, mapWidth, 248);
    mapContext.strokeStyle = lineColors[metro.lineIndex];
    mapContext.lineWidth = 12;
    mapContext.beginPath();
    mapContext.moveTo(50, 206);
    mapContext.lineTo(50 + stationGap * (stationCount - 1), 206);
    mapContext.stroke();
    stations.forEach((station, stationNumber) => {
      const dotX = 50 + stationGap * stationNumber;
      const isCurrent = stationNumber == metro.stationIndex;
      mapContext.fillStyle = isCurrent ? '#111' : '#fff';
      mapContext.strokeStyle = isCurrent ? '#111' : lineColors[metro.lineIndex];
      mapContext.lineWidth = 6;
      mapContext.beginPath();
      mapContext.arc(dotX, 206, isCurrent ? 17 : 12, 0, 7);
      mapContext.fill();
      mapContext.stroke();
      mapContext.save();
      mapContext.translate(dotX - 4, 180);
      mapContext.rotate(-0.62);
      mapContext.fillStyle = '#16181b';
      mapContext.font = `${isCurrent ? 800 : 600} ${stationCount > 16 ? 21 : 24}px "Segoe UI",system-ui,sans-serif`;
      mapContext.fillText(station, 0, 0);
      mapContext.restore();
    });
    lineMapTexture.needsUpdate = true;
  }
  function build() {
    if (isBuilt) {
      return;
    }
    scene = new threeClasses.Scene();
    scene.matrixWorldAutoUpdate = false;
    signCanvas = createCanvas(1024, 128);
    signTexture = new threeClasses.CanvasTexture(signCanvas);
    const exitCanvas = createCanvas(512, 80);
    const exitContext = exitCanvas.getContext('2d');
    exitContext.fillStyle = '#0b2f6b';
    exitContext.fillRect(0, 0, 512, 80);
    exitContext.fillStyle = '#fff';
    exitContext.font = '700 44px "Segoe UI",system-ui,sans-serif';
    exitContext.textAlign = 'center';
    exitContext.textBaseline = 'middle';
    exitContext.fillText('Выход в город', 256, 42);
    exitTexture = new threeClasses.CanvasTexture(exitCanvas);
    lineMapCanvas = createCanvas(1536, 248);
    lineMapTexture = new threeClasses.CanvasTexture(lineMapCanvas);
    lineMapTexture.anisotropy = 8;
    uniforms.uLn.value = lineMapTexture;
    uniforms.uSg.value = signTexture;
    uniforms.uEx.value = exitTexture;
    const trainModel = buildMetroTrain();
    trainPeople = trainModel.people || [];
    isBuilt = 1;
    trainMeshes = [1, -1].map((trackSide) =>
      addMesh(trainModel, {
        uO: vectorUniform(),
        uDoor: uniform(0),
        uFl: uniform(trackSide),
      }),
    );
    initCrowd();
  }
  function ensureStationMesh(layout) {
    if (stationMeshes[layout]) {
      return;
    }
    const stationModel = buildMetroStation(layout);
    stationMeshes[layout] = addMesh(stationModel, {
      uO: vectorUniform(),
      uDoor: uniform(0),
      uFl: uniform(1),
    });
    stationMeshes[layout].ppl = stationModel.people || [];
  }
  const artTextures = {};
  let decorMesh = null;
  function applyStationStyle(styleLayout) {
    const style = metroStationStyles[metro.name] || {};
    const palette = stationPalette(metro.name);
    const setColor = (uniformName, rgb) => uniforms[uniformName].value.set(...rgb);
    setColor('uCa', style.a || palette[0]);
    setColor('uCb', style.b || palette[1]);
    setColor('uFc', style.floorColor || [0.3, 0.275, 0.255]);
    setColor('uAc', style.accentColor || [0.07, 0.06, 0.06]);
    setColor('uVa', style.vaultColor || [0.6, 0.57, 0.51]);
    setColor('uWf', style.wallFriezeColor || [0, 0, 0]);
    setColor('uRb', style.columnBaseColor || style.b || [0, 0, 0]);
    uniforms.uPt.value.set(
      style.wallPattern || 0,
      style.columnPattern || 0,
      style.floorPattern || 0,
      style.hasNoLamps ? 2 : style.floorColor ? 1 : 0,
    );
    uniforms.uGls.value = style.columnPattern == 1 ? 1 : 0;
    if (decorMesh) {
      scene.remove(decorMesh);
      decorMesh.geometry.dispose();
      for (const oldMaterial of [decorMesh.material].flat()) {
        variantMaterials.delete(oldMaterial);
        oldMaterial.dispose();
      }
      decorMesh = null;
    }
    if (!metroStationStyles[metro.name]) {
      return;
    }
    for (const [artKind, styleKey, samplerName, artWidth, artHeight] of [
      ['end', 'end', 'uEn', 1024, 768],
      ['md', 'medallion', 'uMd', 1024, 512],
      ['wall', 'wall', 'uPn', 4096, 256],
    ]) {
      if (style[styleKey]) {
        if (!artTextures[artKind]) {
          const artCanvas = createCanvas(artWidth, artHeight);
          artTextures[artKind] = new threeClasses.CanvasTexture(artCanvas);
          artTextures[artKind].anisotropy = 8;
          uniforms[samplerName].value = artTextures[artKind];
        }
        paintStationArt(metro.name, artTextures[artKind].image, artKind);
        artTextures[artKind].needsUpdate = true;
      }
    }
    const decorModel = addStationDecor(new StationMeshBuilder(), metro.name, styleLayout, stationLiftByLayout[styleLayout] || 0);
    if (decorModel.vertexCount) {
      decorMesh = addMesh(decorModel, {
        uO: vectorUniform(),
        uDoor: uniform(0),
        uFl: uniform(1),
      });
    }
  }
  const transferTarget = (transfer) => (transfer[0] == metro.name ? 'линию ' + (transfer[1] + 1) : '«' + transfer[0] + '»');
  const transferPhrase = (transferInfo) => (transferInfo[0] == metro.name ? '' : 'станцию ') + transferTarget(transferInfo);
  const validStep = (delta) => (metroLines[metro.lineIndex][metro.stationIndex + delta] ? delta : -delta);
  const stepForTrain = (trainSide) => validStep(trainSide * metro.lineDirection);
  const nextStationName = (side) => metroLines[metro.lineIndex][metro.stationIndex + stepForTrain(side)];
  const terminusName = (side2) => {
    const lineStations = metroLines[metro.lineIndex];
    return stepForTrain(side2) > 0 ? lineStations[lineStations.length - 1] : lineStations[0];
  };
  function setStation(lineIndex, stationIndex) {
    metro.lineIndex = lineIndex;
    metro.stationIndex = stationIndex;
    metro.name = metroLines[lineIndex][stationIndex];
    const stationLayout = (metro.layout = layoutByStation[metro.name] || layoutByStation[metro.name + '@' + lineIndex] || 'col');
    ensureStationMesh(stationLayout);
    for (const layoutKey in stationMeshes) {
      stationMeshes[layoutKey].visible = layoutKey == stationLayout;
    }
    metro.trackShift = stationLiftByLayout[stationLayout] || 0;
    uniforms.uSh.value = metro.trackShift;
    uniforms.uOne.value = stationLayout == 'one' ? 1 : 0;
    uniforms.uOut.value = stationLayout == 'gnd' ? 1 : 0;
    metro.out = stationLayout == 'gnd' ? 1 : 0;
    syncShaderVariant();
    applyStationStyle(stationLayout);
    paintStationSign(metro.name);
    paintLineMap();
    metro.transfers = [];
    for (const transferGroup of metroTransfers) {
      const entries = transferGroup.map((entry) => entry.split('@'));
      if (entries.some(([entryName, entryLine]) => entryName == metro.name && (entryLine === undefined || +entryLine == lineIndex))) {
        for (const [otherName, otherLine] of entries) {
          if (otherName != metro.name || (otherLine !== undefined && +otherLine != lineIndex)) {
            metro.transfers.push([
              otherName,
              otherLine === undefined ? metroLines.findIndex((list) => list.includes(otherName)) : +otherLine,
            ]);
          }
        }
      }
    }
    const surfaceEntrance = context.findEntrance(metro.name);
    if (surfaceEntrance) {
      player.x = surfaceEntrance[1];
      player.y = surfaceEntrance[2];
    }
  }
  const resetTrains = (firstDelay, secondDelay) =>
    (metro.trains = [
      {
        g: 1,
        trackOffset: 900,
        speed: 0,
        doorOpenness: 0,
        phase: 'away',
        phaseTimer: firstDelay,
      },
      {
        g: -1,
        trackOffset: 900,
        speed: 0,
        doorOpenness: 0,
        phase: 'away',
        phaseTimer: secondDelay,
      },
    ]);
  let preparing = null;
  metro.ready = false;
  metro.prep = () =>
    (preparing ||=
      (build(),
      (addCrowdMesh(new threeClasses.BufferGeometry(), crowdVertex, crowdFragment, {}).visible = false),
      crowdMeshes.pop(),
      Promise.race([renderer.compileAsync(scene, camera), new Promise((resolve) => setTimeout(resolve, 25000))])
        .catch(() => {})
        .then(() => {
          metro.ready = true;
        })));
  metro.isStationReady = () => metro.ready;
  if (context.slow) {
    const shaderSets = {};
    const variantForStation = (askedStation) =>
      (layoutByStation[askedStation] ||
        layoutByStation[askedStation + '@' + metroLines.findIndex((lineList) => lineList.includes(askedStation))]) == 'gnd'
        ? 'OG'
        : 'UG';
    metro.isStationReady = (wantedStation) => !!shaderSets[variantForStation(wantedStation)]?.ok;
    metro.prep = (preparedStation, priority = 8) => {
      build();
      const preparedVariant = variantForStation(preparedStation);
      const shaderSet = (shaderSets[preparedVariant] ||= (() => {
        const programs = [
          [metroVertexHighp, metroFragment, 1],
          [metroVertexHighp, metroFragment, 2],
          [shaderHeader + crowdVertex, shaderHeader + lightingHeader + slowPeopleFragment, 0],
        ].map((spec) => {
          let compileJob;
          const compiled = new Promise((done) => {
            compileJob = context.slow(() => createMaterial(preparedVariant, ...spec, {}), done);
          });
          return [compileJob, compiled];
        });
        const record = {
          programs,
          completion: Promise.all(programs.map((programPair) => programPair[1])).then(() => {
            record.ok = 1;
          }),
        };
        return record;
      })());
      for (const [job] of shaderSet.programs) {
        job.want(priority);
      }
      return shaderSet.completion;
    };
  }
  function enter(enterName, enterLine, enterZ) {
    build();
    const foundLine = enterLine ?? metroLines.findIndex((names) => names.includes(enterName));
    if (foundLine < 0) {
      return false;
    }
    metro.on = true;
    metro.lineDirection = 1;
    metro.in = 0;
    setStation(foundLine, metroLines[foundLine].indexOf(enterName));
    resetTrains(enterZ === undefined ? 5 : 2, enterZ === undefined ? 20 : 14);
    spawnCrowd();
    metro.x = enterZ === undefined && !metro.out ? -ESCALATOR_SPACING - 0.16 : 0;
    metro.z = enterZ ?? (metro.out ? 57 : 101);
    metro.y = Math.max(0, metro.z - 64) * ESCALATOR_SLOPE;
    player.yaw = 0;
    player.pitch = enterZ === undefined && !metro.out ? -0.12 : 0;
    return true;
  }
  function updateTrain(train, trainDt) {
    const isRiding = metro.in == train.g;
    if (train.phase == 'away') {
      train.phaseTimer -= trainDt;
      if (train.phaseTimer <= 0) {
        train.phase = 'in';
        train.trackOffset = 360;
        train.speed = TRAIN_SPEED;
      }
    } else if (train.phase == 'in') {
      train.speed = Math.min(
        train.speed + TRAIN_ACCELERATION * trainDt,
        TRAIN_SPEED,
        Math.sqrt(2 * TRAIN_ACCELERATION * Math.max(train.trackOffset, 0)) + 0.05,
      );
      train.trackOffset -= train.speed * trainDt;
      if (train.trackOffset < 0.02) {
        train.trackOffset = 0;
        train.speed = 0;
        train.phase = 'open';
        train.phaseTimer = 17;
        sound.sub1('door');
        if (isRiding) {
          toast(
            'Станция «' +
              metro.name +
              '»' +
              (metro.transfers.length
                ? '. Переход на ' +
                  (metro.transfers.length > 1
                    ? 'станции ' + metro.transfers.map(transferTarget).join(' и ')
                    : transferPhrase(metro.transfers[0]))
                : ''),
          );
        }
      }
    } else if (train.phase == 'open') {
      train.phaseTimer -= trainDt;
      train.doorOpenness =
        train.phaseTimer > 1.4 ? Math.min(1, train.doorOpenness + trainDt / 1.1) : Math.max(0, train.doorOpenness - trainDt / 1.1);
      if (!train.w && train.phaseTimer < 4) {
        train.w = 1;
        if (isRiding || (Math.abs(metro.x) > 5 - metro.trackShift && metro.x * train.g > 0)) {
          toast('Осторожно, двери закрываются. Следующая станция «' + nextStationName(train.g) + '»');
          sound.sub1('chime');
        }
      }
      if (train.phaseTimer <= 0) {
        train.doorOpenness = 0;
        train.w = 0;
        train.phase = 'go';
        if (isRiding) {
          metro.dir = stepForTrain(train.g);
        }
      }
    } else if (train.phase == 'go') {
      train.speed = Math.min(TRAIN_SPEED, train.speed + TRAIN_ACCELERATION * trainDt);
      train.trackOffset -= train.speed * trainDt;
      if (isRiding && train.trackOffset < -190) {
        train.phase = 'tun';
        train.phaseTimer = 9;
        if (context.slow) {
          metro.prep(metroLines[metro.lineIndex][metro.stationIndex + metro.dir]);
        }
      } else if (train.trackOffset < -420) {
        train.phase = 'away';
        train.phaseTimer = 11 + Math.random() * 9;
        train.trackOffset = 900;
      }
    } else if (train.phase == 'tun') {
      train.phaseTimer -= trainDt;
      train.speed = TRAIN_SPEED;
      train.trackOffset -= train.speed * trainDt;
      if (train.phaseTimer > 0) {
        if (train.trackOffset < -200) {
          train.trackOffset += 10;
        }
      } else if (train.trackOffset < -200) {
        metro.lineDirection = metro.dir * train.g;
        setStation(metro.lineIndex, metro.stationIndex + metro.dir);
        const oppositeTrain = metro.trains[train.g > 0 ? 1 : 0];
        oppositeTrain.phase = 'away';
        oppositeTrain.trackOffset = 900;
        oppositeTrain.phaseTimer = 16;
        oppositeTrain.doorOpenness = 0;
        train.trackOffset += 400;
        train.phase = 'in';
        spawnCrowd(1);
      }
    }
  }
  const distanceToDoor = (alongZ) => {
    let nearestDoor = 9;
    for (let carNumber = 0; carNumber < 6; carNumber++) {
      for (const doorOffset of carDoorOffsets) {
        nearestDoor = Math.min(nearestDoor, Math.abs(alongZ - (carNumber - 2.5) * 19.6 - doorOffset));
      }
    }
    return nearestDoor;
  };
  function canStandInTrain(trainX, trainZ, boardTrain) {
    if (Math.abs(trainZ) > 56.3) {
      return false;
    }
    const doorDistance = distanceToDoor(trainZ);
    const isDoorOpen = boardTrain.phase == 'open' && boardTrain.doorOpenness > 0.65;
    let aisleHalf = doorDistance < 0.72 ? 0.98 : 0.56;
    const carPhase = (((trainZ / 19.6) % 1) + 1) % 1;
    if (Math.min(carPhase, 1 - carPhase) * 19.6 < 0.55) {
      aisleHalf = 0.34;
    }
    const fromAxis = trainX - TRACK_X;
    return (fromAxis <= aisleHalf && fromAxis >= -aisleHalf) || (fromAxis < 0 && isDoorOpen && doorDistance < 0.42 && trainX > 9.4);
  }
  function canStandOnStation(x, z) {
    const absX = Math.abs(x);
    if (metro.out && z > 59.2) {
      return false;
    }
    if (z > 62.2) {
      return [-ESCALATOR_SPACING, 0, ESCALATOR_SPACING].some((lane) => Math.abs(x - lane) < 0.36) && z < 150;
    }
    if ((z > 59.4 && absX > 4.1) || z < -59.5 || absX > 9.15 - metro.trackShift - (metro.trackShift ? 0.25 : 0)) {
      return false;
    }
    const stationStyle = metroStationStyles[metro.name];
    if (
      stationStyle &&
      ((stationStyle.statue && absX < 1.15 && z < -57.4) ||
        (stationStyle.torch && vectorLength(absX - 3.86, z + 51 - Math.min(9, Math.max(0, Math.round((z + 51) / 12))) * 12) < 0.5))
    ) {
      return false;
    }
    const columnIndex = Math.round((z + 57) / 6);
    const columnDelta = Math.abs(z + 57 - columnIndex * 6);
    const stationType = metro.layout;
    if (
      columnIndex >= 0 &&
      columnIndex < 20 &&
      ((stationType == 'col' && vectorLength(absX - 5, columnDelta) < 0.98) ||
        (stationType == 'gnd' && vectorLength(absX - 5, columnDelta) < 0.5) ||
        (stationType == 'pyl' && absX > 3.92 && absX < 6.7 && columnDelta > -1 && columnDelta < 1.98))
    ) {
      return false;
    }
    const benchOrigin = stationType == 'pyl' ? 57 : 48;
    const benchIndex = Math.round((z + benchOrigin) / 12);
    return !(
      benchIndex >= 0 &&
      benchIndex < 9 &&
      Math.abs(absX - (stationType == 'pyl' ? 3.86 : stationType == 'lift' ? 0.32 : 4.9)) < 0.5 &&
      Math.abs(z + benchOrigin - benchIndex * 12) < 1.55
    );
  }
  function isInsidePylon(px, pz) {
    const absPx = Math.abs(px);
    const pylonIndex = Math.round((pz + 57) / 6);
    return pylonIndex >= 0 && pylonIndex < 20 && absPx > 4.1 && absPx < 6.5 && Math.abs(pz + 57 - pylonIndex * 6) < 1.85;
  }
  function stepPlayer(stepX, stepZ) {
    if (metro.in) {
      const ridingSide = metro.in;
      const ridingTrain = metro.trains[ridingSide > 0 ? 0 : 1];
      const carPosition = metro.carPosition;
      const canStandInside = (lx, lz) => canStandInTrain(lx, lz, ridingTrain);
      const nextLx = carPosition[0] + ridingSide * stepX;
      const nextLz = carPosition[1] + ridingSide * stepZ;
      if (canStandInside(nextLx, nextLz)) {
        carPosition[0] = nextLx;
        carPosition[1] = nextLz;
      } else if (canStandInside(carPosition[0], nextLz)) {
        carPosition[1] = nextLz;
      } else if (canStandInside(nextLx, carPosition[1])) {
        carPosition[0] = nextLx;
      }
      if (carPosition[0] < 9.75 - (metro.trackShift ? 0.2 : 0)) {
        metro.in = 0;
        metro.x = ridingSide * (8.85 - metro.trackShift);
        metro.z = ridingSide * (carPosition[1] + ridingTrain.trackOffset);
      }
      return;
    }
    const nextX = metro.x + stepX;
    const nextZ = metro.z + stepZ;
    const boardSide = nextX > 0 ? 1 : -1;
    const sideTrain = metro.trains[boardSide > 0 ? 0 : 1];
    if (
      Math.abs(nextX) > 9.15 - metro.trackShift - (metro.trackShift ? 0.25 : 0) &&
      sideTrain.phase == 'open' &&
      sideTrain.doorOpenness > 0.65 &&
      distanceToDoor(boardSide * nextZ) < 0.42 &&
      Math.abs(nextZ) < 56
    ) {
      metro.in = boardSide;
      metro.carPosition = [9.8, boardSide * nextZ];
      return;
    }
    const wasStandable = canStandOnStation(metro.x, metro.z);
    if (canStandOnStation(nextX, nextZ) || (!wasStandable && Math.abs(nextX) < 8.9 - metro.trackShift && Math.abs(nextZ) < 59)) {
      metro.x = nextX;
      metro.z = nextZ;
    } else if (canStandOnStation(metro.x, nextZ)) {
      metro.z = nextZ;
    } else if (canStandOnStation(nextX, metro.z)) {
      metro.x = nextX;
    }
  }
  function move(dt, forward, strafe, isRunning) {
    metro.elapsed += dt;
    for (const eachTrain of metro.trains) {
      updateTrain(eachTrain, dt);
    }
    const cosYaw = Math.cos(player.yaw);
    const sinYaw = Math.sin(player.yaw);
    const inputLength = Math.max(1, vectorLength(forward, strafe));
    const pace = ((isRunning ? 5.2 : 2.3) / inputLength) * dt;
    const moveX = (sinYaw * forward + cosYaw * strafe) * pace;
    const moveZ = -(cosYaw * forward - sinYaw * strafe) * pace;
    const substeps = Math.ceil(vectorLength(moveX, moveZ) / 0.12) || 1;
    for (let substep = 0; substep < substeps; substep++) {
      stepPlayer(moveX / substeps, moveZ / substeps);
    }
    if (!metro.in && (metro.z > 63.3 || (metro.z > 61.7 && Math.abs(metro.x + ESCALATOR_SPACING) < 0.4))) {
      const escalatorDirection = metro.x < -1 ? -1 : 1;
      const escalatorZ = metro.z + escalatorDirection * ESCALATOR_SPEED * dt;
      if (canStandOnStation(metro.x, escalatorZ) || escalatorZ < 62.4) {
        metro.z = escalatorZ;
      }
      if (metro.z > 107 && escalatorDirection > 0 && !metro.lift) {
        metro.lift = 1;
        context.out();
      }
      if (metro.z > 112) {
        metro.z = 112;
      }
    }
    if (metro.out && !metro.in && !metro.lift && metro.z > 58.8 && Math.abs(metro.x) < 4.8 && moveZ > 0) {
      metro.lift = 1;
      context.out();
    }
    if (metro.in) {
      const carriedSide = metro.in;
      const carriedTrain = metro.trains[carriedSide > 0 ? 0 : 1];
      const carriedPosition = metro.carPosition;
      if (carriedTrain.phase == 'open' && carriedTrain.doorOpenness < 0.6 && carriedTrain.phaseTimer < 1 && carriedPosition[0] < 10.35) {
        carriedPosition[0] = Math.min(10.4, carriedPosition[0] + dt * 2);
      }
      metro.x = carriedSide * (carriedPosition[0] - metro.trackShift);
      metro.z = carriedSide * (carriedPosition[1] + carriedTrain.trackOffset);
      metro.speed = carriedTrain.speed;
    } else {
      metro.speed = 0;
    }
    updateCrowd(dt);
    const walkSpeed = vectorLength(forward, strafe) > 0.05 ? (isRunning ? 5.2 : 2.3) : 0;
    player.bobPhase += walkSpeed * dt * 2;
    const rideShake = metro.speed / TRAIN_SPEED;
    metro.y =
      (metro.in ? 0.03 : Math.max(0, metro.z - 64) * ESCALATOR_SLOPE) +
      1.66 +
      Math.abs(Math.sin(player.bobPhase)) * 0.035 * Math.min(1, walkSpeed) +
      (Math.sin(metro.elapsed * 8.1) * 0.004 + Math.sin(metro.elapsed * 2.7) * 0.007) * rideShake;
    metro.roll = (Math.sin(metro.elapsed * 1.3) * 0.004 + Math.sin(metro.elapsed * 5.1) * 0.0016) * rideShake;
    const trainLoudness = metro.trains.reduce((loudest, passingTrain) => {
      if (passingTrain.phase == 'away' || passingTrain.g == metro.in) {
        return loudest;
      }
      const gap = Math.max(0, Math.abs(passingTrain.g * passingTrain.trackOffset - metro.z) - 58);
      return Math.max(loudest, passingTrain.speed / TRAIN_SPEED / (1 + (gap * gap) / 2500));
    }, 0);
    sound.sub(
      {
        rideShake,
        near: trainLoudness,
        isOnEscalator: metro.z > 55 && !metro.in && !metro.out ? 1 : 0,
        step: walkSpeed,
        bobPhase: player.bobPhase,
      },
      dt,
    );
  }
  const CROWD_SIZE = 60;
  const crowd = [];
  const random = Math.random;
  const lampShaderChunk = metroFragment.slice(
    metroFragment.indexOf(' if(m==20||m==22'),
    metroFragment.indexOf(' if((m==6||m==23)&&uIn<.5)'),
  );
  const shaderHeader = 'precision highp float;precision highp int;precision highp sampler2D;uniform vec3 uCam;uniform float uTime,uClip;';
  const lightingHeader =
    `uniform vec3 uSun,uSunC,uAmbT,uAmbB;uniform float uNight,uWinter,uOut,uSh,uOne;float h2(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}const vec3 W=vec3(1.,.86,.66);
#define lit lit_
vec3 mlit(vec3 c,vec3 N,vec3 vP){int m=abs(vP.x)>9.7-uSh&&uOut<2.?20:12;vec2 vT=vec2(0);vec3 L=vec3(0),Sp=L,V=normalize(uCam-vP),RV=reflect(-V,N),Q=vP,vL=vP;Q.x+=sign(Q.x)*uSh;float az=abs(vP.z),d=length(uCam-vP);` +
    lampShaderChunk +
    ` return c*L;}
#undef lit
vec3 lit(vec3 c,vec3 N,vec3 P,float ao,float s){return mlit(c,N,P)*(.35+.65*ao);}float sp_=0.;float shadow(vec3 P,vec3 N){return 1.;}vec3 lamps(vec3 P,vec3 N){return mlit(vec3(1),N,P);}vec3 litS(vec3 c,vec3 N,float ao,float S,vec3 L){return c*L*(.35+.65*ao);}vec3 env(vec3 v){return vec3(.30,.26,.20)*(.6+.4*v.y);}vec3 fog(vec3 c,vec3 P){return c;}
#define uSunC (uSunC*uOut)
#define uAmbT mix(vec3(.26,.22,.17),uAmbT,uOut)
#define uWinter 0.
`;
  const crowdViewer = {
    x: 0,
    y: 0,
    yaw: 0,
    eyeHeight: 1.62,
  };
  const crowdMeshes = [];
  const actorByKey = new Map();
  let peopleRenderer;
  const addCrowdMesh = (crowdGeometry, crowdVertex, crowdFragment2, crowdUniforms, unusedOption, unusedOption2) => {
    const crowdMesh = new threeClasses.Mesh(
      crowdGeometry,
      makeVariantMaterial(
        shaderHeader + crowdVertex,
        shaderHeader + lightingHeader + (context.slow && crowdFragment2 === crowdFragment ? slowPeopleFragment : crowdFragment2),
        0,
        {
          ...uniforms,
          uTime: context.sharedUniforms.uTime,
          ...crowdUniforms,
        },
      ),
    );
    crowdMesh.frustumCulled = false;
    scene.add(crowdMesh);
    crowdMeshes.push(crowdMesh);
    return crowdMesh;
  };
  const actorFor = (actorKey, actorX, actorHeight, actorZ, actorYaw, actorOptions) => {
    let actor = actorByKey.get(actorKey);
    if (!actor) {
      actor = {
        seed: random(),
        heightScale: 0.93 + random() * 0.13,
        isStationary: 1,
        speed: 1,
      };
      actorByKey.set(actorKey, actor);
    }
    if (actorOptions.sit) {
      actor.sit = 1;
      actor.act ||= {
        clip: ['sit', 'sitPh', 'sitPh', 'sitTalk'][(random() * 4) | 0],
        endsAt: 1000000000,
      };
    }
    actor.x = actorX;
    actor.y = -actorZ;
    actor.z = actorHeight - (actorOptions.sit ? 0.14 : 0.17);
    actor.yaw = actorYaw;
    if (actorOptions.still) {
      actor.previousX = actor.x - actorOptions.still;
      actor.previousY = actor.y;
    }
    return actor;
  };
  function drawPeople(frameDt) {
    const visibleActors = [];
    for (const passenger of crowd) {
      if (!passenger.on) {
        actorByKey.delete(passenger);
        continue;
      }
      if (Math.abs(passenger.z - metro.z) > 130) {
        continue;
      }
      const passengerActor = actorFor(
        passenger,
        passenger.x,
        Math.abs(passenger.x) > 9.45 - metro.trackShift ? 0.03 : 0,
        passenger.z,
        passenger.a,
        passenger.state == 'ride'
          ? {
              still: passenger.walkAmount > 0.1 ? 1.1 * frameDt : 0.000001,
            }
          : {},
      );
      if (Math.abs(passenger.z - metro.z) < 20) {
        peopleRenderer.live(passengerActor, frameDt);
      }
      visibleActors.push(passengerActor);
    }
    for (const stationPerson of stationMeshes[metro.layout].ppl) {
      if (stationPerson.materialId == TRAIN_SPEED) {
        const rideDirection = Math.sign(stationPerson.a);
        const travelled = (((Math.abs(stationPerson.a) - rideDirection * uniforms.uEt.value) % 68) + 68) % 68;
        if (travelled < 1) {
          continue;
        }
        const riderActor = actorFor(
          stationPerson,
          stationPerson.x,
          stationPerson.y + travelled * ESCALATOR_SLOPE,
          stationPerson.z + travelled,
          stationPerson.r,
          {
            still: 0.000001,
          },
        );
        if (stationPerson.lastTravelled !== undefined && Math.abs(travelled - stationPerson.lastTravelled) > 30) {
          actorByKey.delete(stationPerson);
        }
        stationPerson.lastTravelled = travelled;
        visibleActors.push(riderActor);
      } else if (Math.abs(stationPerson.z - metro.z) < 60) {
        visibleActors.push(
          actorFor(stationPerson, stationPerson.x, stationPerson.y, stationPerson.z, stationPerson.r, {
            sit: stationPerson.sit,
            still: 0.000001,
          }),
        );
      }
    }
    metro.trains.forEach((visibleTrain, trainIndex) => {
      if (visibleTrain.phase == 'away') {
        return;
      }
      const trainSide2 = visibleTrain.g;
      trainPeople.forEach((carRider, carRiderIndex) => {
        const riderZ = trainSide2 * (carRider.z + visibleTrain.trackOffset);
        const riderX = trainSide2 * (carRider.x - metro.trackShift);
        if (Math.abs(riderZ - metro.z) < 60) {
          visibleActors.push(
            actorFor(trainIndex * 1000 + carRiderIndex, riderX, carRider.y, riderZ, carRider.r + (trainSide2 < 0 ? Math.PI : 0), {
              sit: carRider.sit,
              still: 0.000001,
            }),
          );
        }
      });
    });
    crowdViewer.x = metro.x;
    crowdViewer.y = -metro.z;
    crowdViewer.yaw = player.yaw;
    peopleRenderer.draw(visibleActors, [0, 0]);
    for (const peopleMesh of crowdMeshes) {
      peopleMesh.visible = !!peopleMesh.userData.on;
    }
  }
  function initCrowd() {
    peopleRenderer = createCrowd({
      add: addCrowdMesh,
      player: crowdViewer,
      time: () => context.sharedUniforms.uTime.value,
      winter: context.winter || (() => false),
      rain: () => 0,
      night: () => 1,
      qual: context.qual || (() => 1),
      dry: 1,
    });
    for (let crowdIndex = 0; crowdIndex < CROWD_SIZE; crowdIndex++) {
      crowd.push({
        coatColor: pickStationRandom(coatColors).map((channel) => channel * (0.8 + random() * 0.5)),
        lookSeed: random(),
        hairSeed: random() * random(),
        paceFactor: 0.93 + random() * 0.12,
        stepPhase: random() * 6,
        walkAmount: 0,
        on: 0,
        x: 0,
        z: 0,
        a: 0,
        w: [],
        timer: 0,
      });
    }
  }
  const chooseWaitingSpot = (waiter) => {
    waiter.g = random() < 0.5 ? 1 : -1;
    waiter.doorZ = trainDoorPositions[(2 + random() * 20) | 0] * waiter.g;
    waiter.waitX = waiter.g * (metro.trackShift ? 4.3 + random() * 0.9 : 7.3 + random() * 1.2);
    waiter.waitZ = waiter.doorZ + (random() < 0.5 ? -1 : 1) * (0.95 + random() * 1.1);
  };
  const snapToGap = (aroundZ) =>
    -54 + 12 * Math.max(0, Math.min(9, Math.round((aroundZ + 54) / 12 + (random() - 0.5) * 0.6))) + (random() - 0.5) * 1.1;
  const routeToSpot = (arriving, startX, startZ) => {
    const gapZ = snapToGap((arriving.waitZ + startZ) / 2);
    const crossX = (random() - 0.5) * 4;
    arriving.w = metro.trackShift
      ? [
          [crossX + Math.sign(crossX) * 1.2, gapZ],
          [arriving.waitX, arriving.waitZ],
        ]
      : [
          [crossX, gapZ],
          [arriving.g * 7, gapZ + (random() - 0.5) * 0.6],
          [arriving.waitX, arriving.waitZ],
        ];
  };
  const routeToExit = (leaving) => {
    const exitGapZ = snapToGap(leaving.z);
    const midX = (random() - 0.5) * 3 + (metro.trackShift ? 1.9 * Math.sign(random() - 0.5) : 0);
    const exitLane = random() < 0.5 ? 0 : ESCALATOR_SPACING;
    leaving.w = metro.out
      ? [
          [leaving.g * 7, exitGapZ],
          [leaving.g * 3, exitGapZ],
          [midX, Math.max(exitGapZ, 40)],
          [[-2.1, 0, 2.1][(random() * 3) | 0], 59.7],
        ]
      : metro.trackShift
        ? [
            [midX, leaving.z + 4 * random()],
            [midX, 54],
            [exitLane, 62.6],
          ]
        : [
            [leaving.g * 7, exitGapZ],
            [leaving.g * 3, exitGapZ],
            [midX, Math.max(exitGapZ, 40)],
            [midX * 0.4 + exitLane * 0.6, 58],
            [exitLane, 62.6],
          ];
    leaving.state = 'up';
  };
  function spawnCrowd(shouldKeepRiders) {
    for (const [spawnIndex, spawned] of crowd.entries()) {
      if (!(shouldKeepRiders && spawned.on && spawned.state == 'ride' && spawned.g == metro.in)) {
        spawned.on = 1;
        spawned.timer = 0;
        spawned.w = [];
        if (spawnIndex < 24) {
          chooseWaitingSpot(spawned);
          spawned.x = spawned.waitX;
          spawned.z = spawned.waitZ;
          spawned.state = 'wait';
          spawned.a = (spawned.g * Math.PI) / 2 + (random() - 0.5) * 0.7;
        } else if (spawnIndex < 34) {
          chooseWaitingSpot(spawned);
          spawned.x = -ESCALATOR_SPACING;
          spawned.z = 30 + random() * 32;
          spawned.x = (random() - 0.5) * 3 + (metro.trackShift ? 2 : 0);
          routeToSpot(spawned, spawned.x, spawned.z);
          spawned.state = 'in';
        } else {
          spawned.on = 0;
          spawned.state = '';
          spawned.timer = random() * 30;
        }
      }
    }
  }
  function updateCrowd(crowdDt) {
    for (const [personIndex, person] of crowd.entries()) {
      if (!person.on) {
        if (personIndex < 40 && (person.timer -= crowdDt) < 0) {
          chooseWaitingSpot(person);
          person.on = 1;
          person.x = metro.out ? [-3.9, 3.9][(random() * 2) | 0] : -ESCALATOR_SPACING;
          person.z = metro.out ? 59.7 : 62.4;
          person.a = 0;
          routeToSpot(person, person.x, person.z);
          person.state = 'in';
        } else {
          person.walkAmount = 0;
        }
        continue;
      }
      const personTrain = metro.trains[person.g > 0 ? 0 : 1];
      if (person.state == 'ride') {
        if (personTrain.phase == 'away') {
          person.on = 0;
          person.state = '';
          person.timer = 2 + random() * 20;
          continue;
        }
        const toSeatX = person.targetCarX - person.carX;
        const toSeatZ = person.targetCarZ - person.carZ;
        const seatDistance = vectorLength(toSeatX, toSeatZ);
        if (seatDistance > 0.06) {
          const seatStep = Math.min(seatDistance, 1.1 * crowdDt);
          person.carX += (toSeatX / seatDistance) * seatStep;
          person.carZ += (toSeatZ / seatDistance) * seatStep;
          person.stepPhase += seatStep * 4.1;
          person.walkAmount += (0.8 - person.walkAmount) * Math.min(1, crowdDt * 6);
          const seatYaw = Math.atan2(person.g * toSeatX, -person.g * toSeatZ);
          person.a += Math.atan2(Math.sin(seatYaw - person.a), Math.cos(seatYaw - person.a)) * Math.min(1, crowdDt * 6);
        } else {
          person.walkAmount = Math.max(0, person.walkAmount - crowdDt * 4);
        }
        person.x = person.g * (person.carX - metro.trackShift);
        person.z = person.g * (person.carZ + personTrain.trackOffset);
        continue;
      }
      if (person.state == 'wait') {
        person.walkAmount = Math.max(0, person.walkAmount - crowdDt * 4);
        const waitYaw = (person.g * Math.PI) / 2;
        person.a += Math.atan2(Math.sin(waitYaw - person.a), Math.cos(waitYaw - person.a)) * Math.min(1, crowdDt * 3);
        if (
          personTrain.phase == 'open' &&
          personTrain.doorOpenness > 0.9 &&
          personTrain.phaseTimer > 3.5 &&
          personTrain.phaseTimer < 15.4 - person.paceFactor * 3 + random()
        ) {
          person.state = 'board';
          person.w = [
            [person.g * (8.7 - metro.trackShift), person.doorZ + (random() - 0.5) * 0.5],
            [person.g * (10.6 - metro.trackShift), person.doorZ + (random() - 0.5) * 0.3],
          ];
        }
        continue;
      }
      if (person.state == 'board') {
        if (Math.abs(person.x) > 9.9 - metro.trackShift || (personTrain.phase != 'open' && Math.abs(person.x) > 9.3 - metro.trackShift)) {
          person.state = 'ride';
          person.w = [];
          person.carX = Math.abs(person.x) + metro.trackShift;
          person.carZ = person.g * person.z - personTrain.trackOffset;
          person.targetCarX = 11 + random() * 0.7;
          person.targetCarZ = person.carZ + (random() < 0.5 ? -1 : 1) * (0.3 + random() * 1.9);
          continue;
        }
        if (personTrain.phase != 'open') {
          person.state = 'wait';
          person.w = [];
          continue;
        }
      }
      const waypoint = person.w[0];
      if (!waypoint) {
        if (person.state == 'in') {
          person.state = 'wait';
        } else {
          person.on = 0;
          person.timer = 4 + random() * 30;
          person.state = '';
        }
        continue;
      }
      const toX = waypoint[0] - person.x;
      const toZ = waypoint[1] - person.z;
      const remaining = vectorLength(toX, toZ);
      if (remaining < 0.25) {
        person.w.shift();
        continue;
      }
      const dirX = toX / remaining;
      const dirZ = toZ / remaining;
      const toPlayerX = metro.x - person.x;
      const toPlayerZ = metro.z - person.z;
      const playerDistance = vectorLength(toPlayerX, toPlayerZ);
      const isBlocked = !metro.in && playerDistance < 1.3 && toPlayerX * dirX + toPlayerZ * dirZ > 0;
      const personSpeed = isBlocked ? 0 : 1.35 * person.paceFactor;
      {
        let newX = person.x + dirX * personSpeed * crowdDt;
        let newZ = person.z + dirZ * personSpeed * crowdDt;
        if (metro.layout == 'pyl' && isInsidePylon(newX, newZ) && !isInsidePylon(person.x, person.z)) {
          const passageZ = Math.floor((person.z + 57) / 6) * 6 - 54;
          newX = person.x;
          newZ = person.z + Math.sign(passageZ - person.z) * Math.max(personSpeed, 0.5) * crowdDt;
        }
        person.x = newX;
        person.z = newZ;
      }
      if (isBlocked && (Math.abs(person.x) > 9 - metro.trackShift || canStandOnStation(person.x + dirZ * 0.3, person.z - dirX * 0.3))) {
        person.x += dirZ * crowdDt * 0.7;
        person.z -= dirX * crowdDt * 0.7;
      }
      if (!metro.in && playerDistance < 0.8 && canStandOnStation(person.x - toPlayerX * 0.2, person.z - toPlayerZ * 0.2)) {
        person.x -= toPlayerX * crowdDt * 2.5;
        person.z -= toPlayerZ * crowdDt * 2.5;
      }
      person.walkAmount += ((isBlocked ? 0.3 : 1) - person.walkAmount) * Math.min(1, crowdDt * 6);
      person.stepPhase += personSpeed * crowdDt * 4.1;
      const walkYaw = Math.atan2(dirX, -dirZ);
      person.a += Math.atan2(Math.sin(walkYaw - person.a), Math.cos(walkYaw - person.a)) * Math.min(1, crowdDt * 7);
    }
    for (const openTrain of metro.trains) {
      if (openTrain.phase != 'open') {
        openTrain.hasSwappedRiders = 0;
      } else if (!openTrain.hasSwappedRiders && openTrain.doorOpenness > 0.8) {
        openTrain.hasSwappedRiders = 1;
        let leaveCount = (5 + random() * 6) | 0;
        for (const rider of crowd) {
          if (rider.on && rider.state == 'ride' && rider.g == openTrain.g && random() < 0.45) {
            leaveCount--;
            const exitDoorZ =
              trainDoorPositions.reduce((closest, candidate) =>
                Math.abs(candidate - rider.carZ) < Math.abs(closest - rider.carZ) ? candidate : closest,
              ) * rider.g;
            routeToExit(rider);
            rider.w.unshift(
              [rider.g * (10.8 - metro.trackShift), exitDoorZ],
              [rider.g * (8.3 - metro.trackShift), exitDoorZ + (random() - 0.5) * 0.4],
            );
          }
        }
        for (const [freeIndex, newcomer] of crowd.entries()) {
          if (!newcomer.on && freeIndex > 39 && leaveCount-- > 0) {
            newcomer.g = openTrain.g;
            const newDoorZ = trainDoorPositions[(2 + random() * 20) | 0] * openTrain.g;
            newcomer.on = 1;
            newcomer.x = openTrain.g * (10.4 - metro.trackShift);
            newcomer.z = newDoorZ;
            newcomer.a = (-openTrain.g * Math.PI) / 2;
            routeToExit(newcomer);
            newcomer.w.unshift([openTrain.g * (8.3 - metro.trackShift), newDoorZ + (random() - 0.5) * 0.4]);
          }
        }
      }
    }
  }
  let lastPeopleTime = 0;
  function animatePeople() {
    const now = context.sharedUniforms.uTime.value;
    const peopleDt = Math.min(0.1, Math.max(0, now - lastPeopleTime));
    lastPeopleTime = now;
    drawPeople(peopleDt);
  }
  const actionLabel = () =>
    metro.in
      ? ''
      : metro.z < -46 && metro.transfers.length
        ? 'Перейти на ' + transferPhrase(metro.transfers[metro.x > 0 && metro.transfers[1] ? 1 : 0])
        : metro.z > 66 && metro.x < -1
          ? ''
          : 'Выйти на улицу';
  function useAction() {
    const label = actionLabel();
    if (label) {
      if (label[0] == 'П') {
        const [targetName, targetLine] = metro.transfers[metro.x > 0 && metro.transfers[1] ? 1 : 0];
        context.fade(() => {
          enter(targetName, targetLine, -40);
          player.yaw = Math.PI;
          toast('Станция «' + targetName + '», линия ' + (targetLine + 1));
        });
      } else {
        context.out();
      }
    }
  }
  const hudText = () => {
    const currentTrain = metro.in && metro.trains[metro.in > 0 ? 0 : 1];
    return [
      currentTrain && currentTrain.phase != 'open' && currentTrain.phase != 'in'
        ? 'Следующая «' + nextStationName(metro.in) + '»'
        : 'Метро «' + metro.name + '»',
      metro.in || Math.abs(metro.x) > 5.7 - metro.trackShift * 0.7
        ? 'Поезд до станции «' + terminusName(metro.in || Math.sign(metro.x)) + '»'
        : metro.z > 66
          ? metro.x < -1
            ? 'Спускаемся в метро'
            : 'Поднимаемся в город'
          : 'Линия ' +
            (metro.lineIndex + 1) +
            (metro.transfers.length
              ? '. В дальнем конце зала переход на ' +
                (metro.transfers.length > 1
                  ? 'станции ' + metro.transfers.map(transferTarget).join(' и ')
                  : transferPhrase(metro.transfers[0]))
              : ''),
    ];
  };
  function render(target, mirrorTarget, viewWidth, viewHeight, reflectionQuality, antialias) {
    uniforms.uEsc.value = ((metro.elapsed * ESCALATOR_SPEED) / 0.4) % 1;
    uniforms.uEt.value = metro.elapsed * ESCALATOR_SPEED;
    uniforms.uIn.value = metro.in ? 1 : 0;
    trainMeshes.forEach((trainMesh, meshIndex) => {
      const meshTrain = metro.trains[meshIndex];
      trainMesh.visible = meshTrain.phase != 'away';
      trainMesh.un.uO.value.set(-meshTrain.g * metro.trackShift, 0, meshTrain.g * meshTrain.trackOffset);
      trainMesh.un.uDoor.value = meshTrain.doorOpenness * meshTrain.doorOpenness * (3 - 2 * meshTrain.doorOpenness);
    });
    uniforms.uPd.value.set(
      ...metro.trains.map((doorTrain) => doorTrain.doorOpenness * doorTrain.doorOpenness * (3 - 2 * doorTrain.doorOpenness)),
    );
    animatePeople();
    camera.aspect = mirrorCamera.aspect = viewWidth / viewHeight;
    camera.fov = viewWidth < viewHeight ? 78 : 70;
    camera.position.set(metro.x, metro.y, metro.z);
    camera.rotation.set(player.pitch, -player.yaw, metro.roll || 0, 'YXZ');
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    uniforms.uRes.value.set(viewWidth, viewHeight);
    uniforms.uRf.value = null;
    uniforms.uRon.value = 0;
    const renderView = (viewCamera, viewTarget, clipLevel) => {
      uniforms.uVP.value.multiplyMatrices(viewCamera.projectionMatrix, viewCamera.matrixWorldInverse);
      uniforms.uCam.value.copy(viewCamera.position);
      uniforms.uClip.value = clipLevel;
      renderer.setRenderTarget(viewTarget);
      renderer.setClearColor(0, 1);
      renderer.clear();
      renderer.render(scene, viewCamera);
    };
    if (reflectionQuality > 0 && metro.z < 68 && !metro.out) {
      mirrorCamera.fov = camera.fov;
      mirrorCamera.position.set(metro.x, -metro.y, metro.z);
      mirrorCamera.rotation.set(-player.pitch, -player.yaw, -(metro.roll || 0), 'YXZ');
      mirrorCamera.updateMatrixWorld();
      mirrorCamera.updateProjectionMatrix();
      antialias.jitR(mirrorCamera);
      renderView(mirrorCamera, mirrorTarget, 1);
      uniforms.uRf.value = mirrorTarget.texture;
      uniforms.uRon.value = 1;
    }
    antialias.jitterCamera(camera);
    renderView(camera, target, 0);
    antialias.unjit(camera);
    return camera;
  }
  return Object.assign(metro, {
    crowd,
    enter,
    move,
    act: actionLabel,
    key: useAction,
    label: hudText,
    draw: render,
    has: (query) => metroLines.some((lineNames) => lineNames.includes(query)),
    lines: metroLines,
    set: (setX, setZ) => {
      metro.x = setX;
      metro.z = setZ;
      metro.in = 0;
    },
  });
}
