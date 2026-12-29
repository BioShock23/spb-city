// @ts-nocheck
import { voLayer } from '../../facades/layer.ts';
import { addSplitWall, createWallWriter, addMainWall } from './buildings/walls.ts';
import { addOldFacadeRelief } from './buildings/facade-relief.ts';
import { describeBuilding } from './buildings/describe-building.ts';
import { describeEdge } from './buildings/describe-edge.ts';
import { addLoggias } from './buildings/loggias.ts';
import { splitRingsByCover } from './buildings/covered-edges.ts';
import { addBuildingRoof } from '../../geometry/buildings/add-building-roof.ts';
import { addCanopySupports, addSoffit } from '../../geometry/facades.ts';
import { workerCityState } from '../worker-city.ts';
import { toClipperPath, clipToPolygons, triangulatePolygon } from '../../geometry/polygon-clipping.ts';

/** все дома плитки: стены по рёбрам, навесы, крыши, возвращает высоту самой верхней точки */
export function addBuildings({
  tile,
  originX,
  originY,
  buildings,
  firstBuilding,
  roadSegments,
  context,
  wallData,
  mesh,
  roofItems,
  dormerList,
}) {
  let topY = 5;
  if (firstBuilding >= 0) {
    for (let buildingIndex = firstBuilding; buildingIndex < firstBuilding + buildings.countInTile[tile]; buildingIndex++) {
      if (buildings.heightQuarters[buildingIndex] <= buildings.baseHeightQuarters[buildingIndex]) {
        continue;
      }
      const building = describeBuilding({ buildingIndex, buildings, tile, roadSegments, context, originX, originY });
      const { rings, facadeKind, baseY, eaveY, isNewBuild, metrics, canopy, wallFrom, wallTo, arches, firewallColor, edgeCover } = building;
      topY = Math.max(topY, eaveY + buildings.roofHeightQuarters[buildingIndex] / 4);
      const facade = voLayer && voLayer.owner(buildings, buildingIndex, rings[0]);
      let edgeCounter = 0;
      const addWall = createWallWriter({ building, wallData, originX, originY });
      rings.forEach((ring, ringIndex) => {
        const pointCount = ring.length;
        for (let edgeStart = 0; edgeStart < pointCount; edgeStart += 2) {
          let doorwayCode = 0;
          if (arches) {
            for (const arch of arches) {
              if (arch[0] == edgeCounter) {
                doorwayCode = Math.round(arch[1] * 5) * 2 + arch[2] + 1;
              }
            }
          }
          edgeCounter++;
          const edge = describeEdge({ building, doorwayCode, edgeStart, pointCount, ring, ringIndex, roadSegments, buildings });
          if (!edge) {
            continue;
          }
          const owned = !ringIndex && facade && facade.edges.includes(edgeStart);
          if (owned) {
            const face = facade.starts ? facade.starts.get(edgeStart) : edgeStart === facade.edges[0] ? facade : null;
            if (face) topY = Math.max(topY, voLayer.add(mesh, originX, originY, eaveY, face));
            if (!facade.house.stockRise) continue;
          }
          const { archCode, width, flags, isEndWall } = edge;
          const spans = edgeCover && edgeCover[ringIndex][edgeStart / 2];
          if (spans && spans.length > 1 && !(flags & 4) && !archCode) {
            addSplitWall({ edge, building, spans, addWall });
            continue;
          }
          if (!owned) addMainWall({ edge, building, ringIndex, wallData, originX, originY });
          if (facadeKind > 2 && !ringIndex && !isEndWall && baseY < 1 && width > 5.4) {
            addLoggias({ edge, building, tile, addWall, mesh, originX, originY });
          }
          if (ringIndex || !(flags & 4) || isNewBuild || facadeKind || canopy) {
            continue;
          }
          // A stock turret spans the next edge and would overlap a replacement on that side.
          const nextCustom = facade && facade.edges.includes((edgeStart + 2) % pointCount);
          topY = addOldFacadeRelief({ edge, building, mesh, originX, originY, ring, edgeStart, roadSegments, addWall, topY, nextCustom });
        }
      });
      if (canopy) {
        addCanopySupports(mesh, rings, canopy, metrics, originX, originY);
        const canopyPaths = rings.map((ring) => toClipperPath(ring, originX, originY));
        const polygons = clipToPolygons(1, canopyPaths, []);
        addSoffit(mesh, polygons, wallFrom, canopy.kind ? [150, 152, 152] : [226, 228, 226]);
        if (buildings.roofShape[buildingIndex] < 2) {
          for (const polygon of polygons) {
            triangulatePolygon(mesh, polygon, (x, y: number) => mesh.addVertex(x, wallTo, -y, 9, 0, 1, 0, 150, 154, 156));
          }
          continue;
        }
      }
      if (buildingIndex >= workerCityState.workerCity.header.nb && baseY > 3) {
        addSoffit(
          mesh,
          clipToPolygons(
            1,
            rings.map((ring) => toClipperPath(ring, originX, originY)),
            [],
          ),
          baseY,
          [150, 148, 144],
        );
      }
      const { splitRings, coverFlags } = splitRingsByCover(building);
      addBuildingRoof(mesh, rings, buildingIndex, splitRings, wallTo, originX, originY, roofItems, dormerList, coverFlags, firewallColor);
    }
  }
  return topY;
}
