// @ts-nocheck
import { metroStationStyles, paintStationArt } from '../metro-art.ts';
import { stationPalette } from '../metro-data.ts';
import { threeClasses } from '../metro-station.ts';
import { addStationDecor } from '../metro-station/add-station-decor.ts';
import { stationLiftByLayout } from '../metro-station/build-metro-station.ts';
import { StationMeshBuilder } from '../metro-station/station-mesh-builder.ts';
import { createCanvas } from './signs.ts';

/** цвета и узоры станции */
const applyColors = (uniforms, style, palette) => {
  const setColor = (uniformName: string, rgb) => uniforms[uniformName].value.set(...rgb);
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
};

/** облик станции: цвета, панно и медальоны, памятники и прочее убранство */
export const createStationStyle = ({ stage, materials }) => {
  const { uniforms } = stage;
  const artTextures = {};
  let decorMesh = null;

  const paintArt = (stationName: number, style) => {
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
        paintStationArt(stationName, artTextures[artKind].image, artKind);
        artTextures[artKind].needsUpdate = true;
      }
    }
  };

  return function applyStationStyle(stationName: number, layout: number) {
    const style = metroStationStyles[stationName] || {};
    applyColors(uniforms, style, stationPalette(stationName));
    if (decorMesh) {
      materials.removeMesh(decorMesh);
      decorMesh = null;
    }
    if (!metroStationStyles[stationName]) {
      return;
    }
    paintArt(stationName, style);
    const decorModel = addStationDecor(new StationMeshBuilder(), stationName, layout, stationLiftByLayout[layout] || 0);
    if (decorModel.vertexCount) {
      decorMesh = materials.addMesh(decorModel, stage.placementUniforms(1));
    }
  };
};
