// @ts-nocheck
import { cityEnabled } from '../../shared/driving/enabled.ts';
import { roadClear } from './street.ts';
import { addMarkings } from './build-street-tile/markings.ts';
import { voLayer } from '../facades/layer.ts';
import { outlineRoads } from './build-street-tile/road-outline.ts';
import { cutCityBlocks, addBlockGround, addRoadwayGround } from './build-street-tile/city-blocks.ts';
import { createRoadRibbon } from './build-street-tile/road-ribbon.ts';
import { addRoadSurfaces } from './build-street-tile/road-surfaces.ts';
import { addCrosswalks } from './build-street-tile/crosswalks.ts';
import { addPassages } from './build-street-tile/passages.ts';
import { createEntranceTest, createParkTest, createLandmarkTest } from './build-street-tile/no-parking-zones.ts';
import { parkAlongRoads, removeCarsInsideBuildings } from './build-street-tile/roadside-parking.ts';
import { fillYards } from './build-street-tile/yards.ts';
import { placePorchesAndBalconies, removePorchesUnderRoads } from './build-street-tile/porches-and-balconies.ts';
import { placeWindowTrim } from './build-street-tile/window-trim.ts';
import { addIcicles } from './build-street-tile/icicles.ts';
import { createNearestRoadFinder, createRoadwayTest } from './build-street-tile/road-probes.ts';
import { placeMappedObjects } from './build-street-tile/mapped-objects.ts';
import { placeTrafficSignals } from './build-street-tile/traffic-signals.ts';
import { placeParkBenches } from './build-street-tile/park-benches.ts';
import { addArchGates } from './build-street-tile/arch-gates.ts';
import { addSiteFences } from './build-street-tile/site-fences.ts';
import { placeStreetProps } from './build-street-tile/street-props.ts';
import { createWireDrawer, addContactNetwork } from './build-street-tile/overhead-wires.ts';
import { placePlaygrounds } from './build-street-tile/playgrounds.ts';
import { buildSignsWithLights, packInstances, packGroundMask, collectYardPaths } from './build-street-tile/tile-output.ts';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_SIZE } from '../../shared/city/grid.ts';
import { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import { facadeTrimBuilders } from '../../shared/geometry/facade-trim.ts';
import { isOnBridgeApproach } from '../landmarks/nevsky-bridge.ts';
import { createStreetKit } from '../props/street-clutter.ts';
import { createLooseKit } from '../props/loose-placement.ts';
import { extendStreetKit } from '../props/sidewalk-furniture/extend-street-kit.ts';
import { createYardKit } from '../places/courtyards.ts';
import { getStatuePrototypes } from '../landmarks/central-sights.ts';
import { workerCityState } from './worker-city.ts';
import { SubTileMeshBuilder, TileMeshBuilder, roadSegmentsAt } from './tile-geometry.ts';
import { collectObstacleCells } from './obstacle-cells.ts';
import { clipperScale, toClipperPath } from '../geometry/polygon-clipping.ts';
import { liftLinesOntoBridges } from '../geometry/roads.ts';
import { paintGroundMask } from './ground-mask.ts';
import { addBox } from '../geometry/facades.ts';

/** уличный слой плитки: дороги, тротуары, машины, реквизит, провода */
export function buildStreetTile(tile: number) {
  const column = tile % TILE_COLUMNS;
  const row = (tile / TILE_COLUMNS) | 0;
  const originX = CITY_MIN_X + column * TILE_SIZE;
  const originY = CITY_MIN_Y + row * TILE_SIZE;
  const transfers = [];
  const ground = new TileMeshBuilder();
  const decals = new TileMeshBuilder();
  const roads = (workerCityState.roadsByTileWorkerCity.get(tile) || []).filter((road) => road.roadClass < 6);
  const groundMask = paintGroundMask(tile, 1024, true, originX, originY);
  const ponds = workerCityState.workerCity.waterByTile.get(tile) || [];
  const pondPaths = ponds.map((pond) => toClipperPath(pond.outline, originX, originY));
  const tileUnits = TILE_SIZE * clipperScale;
  const tramLines = liftLinesOntoBridges(tile, roads);
  const roadPolygons = outlineRoads({ tramLines, originX, originY, roads });
  const { blocks, tileSquare } = cutCityBlocks({ tileUnits, roadPolygons, tile, originX, originY });
  addBlockGround({ blocks, pondPaths, tileUnits, ground });
  addRoadwayGround({ ponds, tileSquare, pondPaths, ground });
  const addRoadRibbon = createRoadRibbon({ tile, originX, originY, decals, roads });
  addRoadSurfaces({ roads, addRoadRibbon, tramLines, tile });
  if (!cityEnabled) addCrosswalks({ tile, originX, originY, roads, decals });
  addPassages({ tile, originX, originY, ground });
  const solids = new SubTileMeshBuilder();
  const snowMesh = new TileMeshBuilder();
  const propKit = extendStreetKit(solids, addBox, snowMesh, decals, createStreetKit(solids, addBox, snowMesh));
  const looseProps = [];
  Object.assign(propKit, createLooseKit(looseProps, originX, originY), createYardKit(solids, addBox, propKit));
  const onLane = cityEnabled && roadClear.corridor(roads).overlaps;
  if (onLane) roadClear.props(propKit, solids, collectObstacleCells, onLane, originX, originY);
  const isAtEntrance = createEntranceTest(originX, originY, tile);
  const isInPark = createParkTest(tile);
  const isNearLandmark = createLandmarkTest(originX, originY);
  const cars = [];
  parkAlongRoads({ tile, roads, isAtEntrance, isInPark, isNearLandmark, originX, originY, cars });
  fillYards({ tile, originX, originY, isAtEntrance, ponds, cars, isInPark, isNearLandmark, decals, solids, propKit });
  const instances = {
    panelBalcony: [],
    glazedBalcony: [],
    porch: [],
    ironBalcony: [],
    trafficLight: [],
    stop: [],
    metro: [],
    stat: [],
    bust: [],
    bench: [],
    crossingSign: [],
    play: [],
    swing: [],
    mdoor: [],
    metroStairs: [],
  };
  const segments = roadSegmentsAt(tile);
  const buildings = workerCityState.workerCity.buildings;
  const first = buildings.firstInTile[tile];
  const isInTile = (x: number, y: number) => x >= originX && x < originX + TILE_SIZE && y >= originY && y < originY + TILE_SIZE;
  const addInstance = (kind: number, x: number, y: number, height: number, angle, ...extra) =>
    (height < 0.6 && isOnBridgeApproach(x, y, 0.5)) || instances[kind].push(x - originX, height, -(y - originY), angle, ...extra);
  const busy = new Set();
  placePorchesAndBalconies({ busy, first, buildings, tile, segments, addInstance });
  for (const kind in facadeTrimBuilders) {
    instances[kind] = [];
  }
  placeWindowTrim({ busy, first, buildings, tile, segments, addInstance });
  addIcicles({ first, originX, originY, buildings, tile, segments, snowMesh });
  const findNearestRoad = createNearestRoadFinder(roads);
  removePorchesUnderRoads({ tile, instances, originX, originY });
  const isOnRoad = (x: number, y: number) => {
    const near = findNearestRoad(x, y, 30);
    return !!near && near.distance < near.r.w / 2 + 0.3;
  };
  placeMappedObjects({ tile, isInTile, findNearestRoad, addInstance, buildings, instances, isOnRoad, originX, originY });
  const isOnRoadway = createRoadwayTest(roads);
  if (cityEnabled) addMarkings({tile, roads, tramLines, ground, decals, originX, originY, isInTile, addInstance, instances});
  else placeTrafficSignals({ tile, isInTile, isOnRoadway, findNearestRoad, addInstance, instances, originX, originY });
  const isOnLawn = (x: number, y: number) => {
    const pixel =
      (Math.min(1023, Math.max(0, Math.floor(((TILE_SIZE - (y - originY)) * 1024) / TILE_SIZE))) * 1024 +
        Math.min(1023, Math.max(0, Math.floor(((x - originX) * 1024) / TILE_SIZE)))) *
      4;
    return groundMask[pixel] > 200 && groundMask[pixel + 1] < 60 && groundMask[pixel + 2] < 60;
  };
  placeParkBenches({ originX, originY, addInstance, isInTile, tile, isOnLawn, segments });
  addArchGates({ first, buildings, tile, segments, originX, originY, isInTile, solids });
  addSiteFences({ solids, originX, originY, segments, tile, first, buildings });
  placeStreetProps({ instances, originX, originY, tile, segments, propKit, looseProps, roads, isOnLawn, cars, snowMesh });
  const addWire = createWireDrawer({ isInTile, decals, originX, originY });
  for (const wire of workerCityState.linesByTile.get(tile) || []) {
    addWire(...wire);
  }
  placePlaygrounds(tile, isInTile, addInstance);
  if (looseProps.yard) {
    looseProps.yard();
  }
  addContactNetwork({ isInTile, originX, originY, blocks, tile, isOnRoadway, ground, addWire, tramLines, roads });
  if (onLane) roadClear.detail(instances, looseProps, onLane, originX, originY);
  const looseArray = new Float32Array(looseProps);
  transfers.push(looseArray.buffer);
  const furniture = buildSignsWithLights({ tile, originX, originY, transfers, instances });
  const instanceArrays = packInstances(instances, transfers);
  removeCarsInsideBuildings({ cars, tile, originX, originY });
  const carArray = new Float32Array(cars);
  const { grassBits, maskImage } = packGroundMask(groundMask);
  transfers.push(maskImage.buffer, carArray.buffer, grassBits.buffer);
  const yardData = collectYardPaths(tile, isInTile);
  if (voLayer) voLayer.append(tile, buildings, ground, originX, originY);
  const solidData = solids.out(transfers);
  return [
    {
      tileIndex: tile,
      kind: 1,
      solidCells: solidData ? collectObstacleCells(solidData, transfers) : null,
      loose: looseArray,
      yardPaths: new Float32Array(yardData),
      seat: new Float32Array(propKit.seats || []),
      vases: new Float32Array(propKit.vases || []),
      originX,
      originY,
      ground: ground.out(transfers),
      prop: solidData,
      snow: snowMesh.out(transfers),
      decals: decals.out(transfers),
      groundImage: maskImage,
      grassMask: grassBits,
      park: carArray,
      inst: instanceArrays,
      statueGeometries: instanceArrays.stat || instanceArrays.bust ? getStatuePrototypes(MeshBuilder) : 0,
      ...furniture,
    },
    transfers,
  ];
}
