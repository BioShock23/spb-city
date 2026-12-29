import { cityEnabled } from '../../shared/driving/enabled.js';
import { installRoadSigns, roadArrow } from '../../shared/driving/road-render-signs.js';
import { TILE_SIZE } from '../../shared/city/grid.js';
import { buildParapetPost, buildParapetPostFar } from './parapet-posts.js';
import { playgroundBuilders } from './structures.js';
import { facadeTrimBuilders } from '../../shared/geometry/facade-trim.js';
import { createGreenery } from './greenery.js';
import { sharedUniforms } from '../render/shared-uniforms.js';
import { isMobile, renderer } from '../render/webgl-renderer.js';
import { createMaterial } from '../render/materials.js';
import { qualityLevel } from '../boot/quality-level.js';
import { addMesh, withBoundingSphere } from '../render/mesh-registry.js';
import { detailTiles, tileStreamingState, tiles } from '../tiles/tile-streaming.js';
import { instancedGeometry } from '../tiles/visibility.js';
import { player } from '../player/placement.js';
import { buildPropGeometry, grassField, propGeometries } from './prop-geometries.js';
import { postPipeline, postProcessingState } from '../render/post-processing.js';
import {
  drawGlazedBalcony,
  drawGlazedBalconyFar,
  drawIronBalcony,
  drawIronBalconyFar,
  drawPanelBalcony,
  drawPanelBalconyFar,
} from './prop-catalog/balconies.js';
import { drawBench, drawPorch } from './prop-catalog/courtyard-furniture.js';
import { drawMetroDoors, drawMetroSign, drawMetroStairs } from './prop-catalog/metro-entrances.js';
import { drawBust, drawStatue } from './prop-catalog/monuments.js';
import { drawBusStop, drawCrossingSign, drawTrafficLight } from './prop-catalog/road-furniture.js';
import { drawAntenna, drawChimney, drawDormer } from './prop-catalog/roof-details.js';
import { drawModernLamp, drawNevskyLamp, drawNevskyLampFar, drawOldLamp, drawOldLampFar } from './prop-catalog/street-lamps.js';
import { drawTourBoat } from './prop-catalog/tour-boat.js';

/** создаёт деревья и сетки фонарей, балконов, светофоров, остановок, метро, катера */
export function buildPropCatalog() {
  for (const kind in facadeTrimBuilders) {
    propGeometries[kind] = buildPropGeometry(facadeTrimBuilders[kind]);
  }
  for (const kind in playgroundBuilders) {
    propGeometries[kind] = buildPropGeometry(playgroundBuilders[kind]);
  }
  tileStreamingState.treeField = createGreenery({
    add: addMesh,
    createMaterial,
    sphere: withBoundingSphere,
    inst: instancedGeometry,
    renderer,
    sharedUniforms,
    player,
    tiles,
    small: isMobile || (qualityLevel < 1 && innerWidth < 900),
    isMultisampled: () => postProcessingState.usesInlineGrade || (postPipeline.sceneTarget && postPipeline.sceneTarget.samples > 0),
    detailTiles,
    city: () => tileStreamingState.city,
    tileSize: TILE_SIZE,
    lawn: (x, y) => grassField.lawn(x, y),
  });
  propGeometries.post = buildPropGeometry(buildParapetPost);
  propGeometries.postLo = buildPropGeometry(buildParapetPostFar);
  propGeometries.lampNev = buildPropGeometry(drawNevskyLamp);
  propGeometries.lampNvL = buildPropGeometry(drawNevskyLampFar);
  propGeometries.lampLo = buildPropGeometry(drawOldLampFar);
  propGeometries.lampOld = buildPropGeometry(drawOldLamp);
  propGeometries.lampNew = buildPropGeometry(drawModernLamp);
  propGeometries.dorm = buildPropGeometry(drawDormer);
  propGeometries.antenna = buildPropGeometry(drawAntenna);
  propGeometries.chim = buildPropGeometry(drawChimney);
  propGeometries.ironBalconyLo = buildPropGeometry(drawIronBalconyFar);
  propGeometries.ironBalcony = buildPropGeometry(drawIronBalcony);
  propGeometries.panelBalcony = buildPropGeometry(drawPanelBalcony);
  propGeometries.glazedBalcony = buildPropGeometry(drawGlazedBalcony);
  propGeometries.panelBalconyLo = buildPropGeometry(drawPanelBalconyFar);
  propGeometries.glazedBalconyLo = buildPropGeometry(drawGlazedBalconyFar);
  if (cityEnabled) installRoadSigns(propGeometries, buildPropGeometry, roadArrow);
  propGeometries.trafficLight = buildPropGeometry(drawTrafficLight);
  propGeometries.crossingSign = buildPropGeometry(drawCrossingSign);
  propGeometries.stop = buildPropGeometry(drawBusStop);
  propGeometries.mdoor = buildPropGeometry(drawMetroDoors);
  propGeometries.metroStairs = buildPropGeometry(drawMetroStairs);
  propGeometries.metro = buildPropGeometry(drawMetroSign);
  propGeometries.stat = buildPropGeometry(drawStatue);
  propGeometries.bust = buildPropGeometry(drawBust);
  propGeometries.porch = buildPropGeometry(drawPorch);
  propGeometries.bench = buildPropGeometry(drawBench);
  propGeometries.boat = buildPropGeometry(drawTourBoat);
}
