import { buildingRings } from '../../tile-geometry.ts';
import { facadeKindOf, ringOrientedBox } from '../../../geometry/buildings/add-building-roof.ts';
import { encodeBuildingStyle } from '../../../geometry/building-style.ts';
import { hash01 } from '../../../../shared/city/grid.ts';
import { buildingSeed } from '../../../geometry/buildings/kit.ts';
import {
  wallColorOf,
  ringMetrics,
  describeCanopy,
  pickOutbuildingVariant,
  pickStyleVariant,
  pickEntranceEdges,
  VARIANT_PALETTES,
  pickMainFacadeEdge,
} from '../../../geometry/facades.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { isInSummerGarden } from '../../../landmarks/central-sights.ts';
import { pickAt } from '../../../../shared/people/crowd.ts';
import { makeNeighbourHeightProbe, splitEdgeByCover, findTurretCorner } from '../../../geometry/buildings.ts';
import { workerCityState } from '../../worker-city.ts';
import { roofColors } from '../../../geometry/wall-colors.ts';
import type { EdgeSpan } from '../../../geometry/buildings.ts';
import type { BuildingParts } from '../buildings.ts';
import type { RingMetrics } from '../../../geometry/facades.ts';

export type BuildingShape = ReturnType<typeof describeBuilding>;

/** всё, что нужно знать о доме до стен: стиль, цвета, навес, видимые части рёбер, угловая башня */
export function describeBuilding({ buildingIndex, buildings, tile, roadSegments, context, originX, originY }: Pick<BuildingParts, 'buildingIndex' | 'buildings' | 'tile' | 'roadSegments' | 'context' | 'originX' | 'originY'>) {
  const rings = buildingRings(buildingIndex);
  const style = buildings.style[buildingIndex];
  const baseStyle = style == 10 ? 6 : style;
  const facadeKind = facadeKindOf(buildingIndex);
  const roll = facadeKind == 7 ? encodeBuildingStyle(buildingIndex) : hash01(buildingSeed(buildingIndex), 1);
  const baseY = buildings.baseHeightQuarters[buildingIndex] / 4;
  const eaveY = buildings.heightQuarters[buildingIndex] / 4;
  const isNewBuild = buildings.flags[buildingIndex] & 1;
  const orientedBox = facadeKind && facadeKind < 6 ? ringOrientedBox(rings[0]) : 0;
  let wallStyle = style;
  let color = wallColorOf(buildingIndex, baseStyle, roll, isNewBuild);
  const hasVariants = baseStyle == 4 || baseStyle == 5 || baseStyle == 7 || baseStyle == 9;
  const metrics = hasVariants ? ringMetrics(rings[0]) : 0;
  const canopy = buildings.flags[buildingIndex] & 2 ? describeCanopy(buildingIndex, rings, tile, metrics as RingMetrics) : 0;
  let variant = canopy
    ? 6
    : baseStyle == 7 && !isNewBuild
      ? pickOutbuildingVariant(buildingIndex, rings[0], metrics as RingMetrics, eaveY - baseY, roadSegments, context, vectorLength(originX, originY))
      : hasVariants && baseStyle != 7
        ? pickStyleVariant(baseStyle, metrics as RingMetrics, eaveY - baseY, roll, vectorLength(originX, originY), isNewBuild)
        : 0;
  const wallFrom = canopy ? canopy.bottomY : baseY;
  const wallTo = canopy ? canopy.topY : eaveY;
  const doorEdges =
    variant && !canopy && !(buildings.noShops[buildingIndex] && isNewBuild)
      ? pickEntranceEdges(buildingIndex, baseStyle, variant, rings[0], metrics as RingMetrics, roadSegments, context)
      : 0;
  if (baseStyle == 7 && variant == 8) {
    variant = 2;
    wallStyle = 5;
  }
  if (baseStyle == 7 && isInSummerGarden(rings[0][0], rings[0][1])) {
    variant = 0;
    wallStyle = 1;
  }
  if (canopy) {
    wallStyle = 7;
  }
  if (hasVariants && !buildings.wallColorIndex[buildingIndex]) {
    color = canopy
      ? canopy.color
      : pickAt(
          VARIANT_PALETTES[(wallStyle == 5 ? 5 : baseStyle) * 10 + variant] || VARIANT_PALETTES[70],
          hash01(buildingSeed(buildingIndex), 2),
        );
  }
  const isGilded = color[0] > 240 && color[2] < 100;
  const arches = buildings.arch.get(buildingIndex);
  const hasCoverCheck = (baseStyle == 0 || baseStyle == 1 || baseStyle == 6) && !isNewBuild && !canopy && baseY < 3;
  const neighbourHeight = hasCoverCheck ? makeNeighbourHeightProbe(buildingIndex) : null;
  const shade = ((roll * 255) | 0) / 255;
  const firewallColor =
    buildings.noShops[buildingIndex] && buildings.wallColorIndex[buildingIndex] > workerCityState.workerCity.header.pal.length
      ? color
      : (shade * 7.9) % 1 < 0.45 && baseStyle == 0
        ? [166, 144, 126]
        : color.map((channel: number, channelIndex: number) =>
            Math.round(
              (channel * 0.25 +
                ([204, 173, 120][channelIndex] * (1 - ((shade * 6.1) % 1)) + [184, 168, 148][channelIndex] * ((shade * 6.1) % 1)) * 0.75) *
                0.86,
            ),
          );
  const roofColor = buildings.roofColorIndex[buildingIndex]
    ? workerCityState.workerCity.palette[buildings.roofColorIndex[buildingIndex] - 1]
    : pickAt(roofColors, hash01(buildingSeed(buildingIndex), 7));
  const edgeCover = hasCoverCheck
    ? rings.map((ring) => {
        const ringCover: EdgeSpan[][] = [];
        for (let i = 0; i < ring.length; i += 2) {
          ringCover.push(splitEdgeByCover(neighbourHeight!, ring, i));
        }
        return ringCover;
      })
    : null;
  const coveredEdges = hasCoverCheck
    ? edgeCover!.map((ringSpans) =>
        ringSpans.map((spans) => spans.reduce((coveredShare: number, span) => coveredShare + (span[2] ? span[1] - span[0] : 0), 0) > 0.5),
      )
    : null;
  const turretEdge = hasCoverCheck ? findTurretCorner(buildingIndex, rings[0], eaveY - baseY, roadSegments, neighbourHeight!) : -1;
  const mainEdge = baseStyle == 2 || baseStyle == 8 ? pickMainFacadeEdge(buildingIndex, rings[0], roadSegments) : -1;
  return {
    buildingIndex,
    rings,
    style,
    baseStyle,
    facadeKind,
    roll,
    baseY,
    eaveY,
    isNewBuild,
    orientedBox,
    wallStyle,
    color,
    metrics,
    canopy,
    variant,
    wallFrom,
    wallTo,
    doorEdges,
    isGilded,
    arches,
    hasCoverCheck,
    neighbourHeight,
    firewallColor,
    roofColor,
    edgeCover,
    coveredEdges,
    turretEdge,
    mainEdge,
  };
}
