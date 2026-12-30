import { metroLines, metroTransfers } from '../metro-data.ts';
import type { MetroPlace } from '../metro-ride.ts';

/** где поезд на линии и куда он едет */
export type LinePlace = Pick<MetroPlace, 'lineIndex' | 'stationIndex' | 'lineDirection'>;

/** пересадка: станция и номер линии */
export type Transfer = [name: string, lineIndex: number];

const validStep = (metro: LinePlace, delta: number) => (metroLines[metro.lineIndex][metro.stationIndex + delta] ? delta : -delta);

/** на сколько станций по списку линии сдвинется поезд с этой стороны платформы */
export const stepForTrain = (metro: LinePlace, side: number) => validStep(metro, side * metro.lineDirection);

export const nextStationName = (metro: LinePlace, side: number) => metroLines[metro.lineIndex][metro.stationIndex + stepForTrain(metro, side)];

export const terminusName = (metro: LinePlace, side: number) => {
  const lineStations = metroLines[metro.lineIndex];
  return stepForTrain(metro, side) > 0 ? lineStations[lineStations.length - 1] : lineStations[0];
};

/** пересадки со станции: пары из имени и номера линии */
export const transfersFrom = (stationName: string, lineIndex: number) => {
  const transfers: Transfer[] = [];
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
export const nearestTransfer = (metro: Pick<MetroPlace, 'transfers' | 'x'>) => metro.transfers[metro.x > 0 && metro.transfers[1] ? 1 : 0];
