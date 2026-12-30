import { metroLines } from '../metro-data.ts';
import { threeClasses } from '../metro-station.ts';
import type { MetroPlace } from '../metro-ride.ts';
import type { MetroStage } from './stage.ts';

const lineColors = ['#d6243b', '#0072bc', '#009a49', '#ea7125', '#702785', '#7d4b2a'];

export const createCanvas = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const paintStationSign = (signCanvas: HTMLCanvasElement, stationName: string) => {
  const signContext = signCanvas.getContext('2d')!;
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
};

const paintExitSign = (exitCanvas: HTMLCanvasElement) => {
  const exitContext = exitCanvas.getContext('2d')!;
  exitContext.fillStyle = '#0b2f6b';
  exitContext.fillRect(0, 0, 512, 80);
  exitContext.fillStyle = '#fff';
  exitContext.font = '700 44px "Segoe UI",system-ui,sans-serif';
  exitContext.textAlign = 'center';
  exitContext.textBaseline = 'middle';
  exitContext.fillText('Выход в город', 256, 42);
};

const paintLineMap = (lineMapCanvas: HTMLCanvasElement, lineIndex: number, currentStation: number) => {
  const mapContext = lineMapCanvas.getContext('2d')!;
  const stations = metroLines[lineIndex];
  const mapWidth = lineMapCanvas.width;
  const stationCount = stations.length;
  const stationGap = (mapWidth - 170) / (stationCount - 1);
  mapContext.fillStyle = '#f4f2ec';
  mapContext.fillRect(0, 0, mapWidth, 248);
  mapContext.strokeStyle = lineColors[lineIndex];
  mapContext.lineWidth = 12;
  mapContext.beginPath();
  mapContext.moveTo(50, 206);
  mapContext.lineTo(50 + stationGap * (stationCount - 1), 206);
  mapContext.stroke();
  stations.forEach((station, stationNumber) => {
    const dotX = 50 + stationGap * stationNumber;
    const isCurrent = stationNumber == currentStation;
    mapContext.fillStyle = isCurrent ? '#111' : '#fff';
    mapContext.strokeStyle = isCurrent ? '#111' : lineColors[lineIndex];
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
};

export type MetroSigns = ReturnType<typeof createMetroSigns>;

/** вывеска станции, указатель выхода и схема линии, нарисованные на холстах */
export const createMetroSigns = (uniforms: MetroStage['uniforms']) => {
  const signCanvas = createCanvas(1024, 128);
  const signTexture = new threeClasses.CanvasTexture(signCanvas);
  const exitCanvas = createCanvas(512, 80);
  paintExitSign(exitCanvas);
  const exitTexture = new threeClasses.CanvasTexture(exitCanvas);
  const lineMapCanvas = createCanvas(1536, 248);
  const lineMapTexture = new threeClasses.CanvasTexture(lineMapCanvas);
  lineMapTexture.anisotropy = 8;
  uniforms.uLn.value = lineMapTexture;
  uniforms.uSg.value = signTexture;
  uniforms.uEx.value = exitTexture;
  return {
    show({ name, lineIndex, stationIndex }: MetroPlace) {
      paintStationSign(signCanvas, name);
      signTexture.needsUpdate = true;
      paintLineMap(lineMapCanvas, lineIndex, stationIndex);
      lineMapTexture.needsUpdate = true;
    },
  };
};
