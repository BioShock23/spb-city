// @ts-nocheck
import { metroLines, metroTransfers } from '../metro-data.ts';

const validStep = (metro, delta: number) => (metroLines[metro.lineIndex][metro.stationIndex + delta] ? delta : -delta);

/** на сколько станций по списку линии сдвинется поезд с этой стороны платформы */
export const stepForTrain = (metro, side: number) => validStep(metro, side * metro.lineDirection);

export const nextStationName = (metro, side: number) => metroLines[metro.lineIndex][metro.stationIndex + stepForTrain(metro, side)];

export const terminusName = (metro, side: number) => {
  const lineStations = metroLines[metro.lineIndex];
  return stepForTrain(metro, side) > 0 ? lineStations[lineStations.length - 1] : lineStations[0];
};

/** пересадки со станции: пары из имени и номера линии */
export const transfersFrom = (stationName: string, lineIndex: number) => {
  const transfers = [];
  for (const transferGroup of metroTransfers) {
    const entries = transferGroup.map((entry) => entry.split('@'));
    if (entries.some(([entryName, entryLine]) => entryName == stationName && (entryLine === undefined || +entryLine == lineIndex))) {
      for (const [otherName, otherLine] of entries) {
        if (otherName != stationName || (otherLine !== undefined && +otherLine != lineIndex)) {
          transfers.push([otherName, otherLine === undefined ? metroLines.findIndex((list) => list.includes(otherName)) : +otherLine]);
        }
      }
    }
  }
  return transfers;
};

/** пересадка, к которой стоит ближе игрок в дальнем конце зала */
export const nearestTransfer = (metro) => metro.transfers[metro.x > 0 && metro.transfers[1] ? 1 : 0];
