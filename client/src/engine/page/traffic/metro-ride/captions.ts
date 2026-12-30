import { nearestTransfer, nextStationName, terminusName } from './route.ts';
import type { MetroPlace } from '../metro-ride.ts';
import type { LinePlace, Transfer } from './route.ts';
import type { MetroTrain } from './trains.ts';

interface CaptionPlace extends LinePlace, Pick<MetroPlace, 'name' | 'transfers' | 'in' | 'x' | 'z' | 'trackShift'> {
  trains: Pick<MetroTrain, 'phase'>[];
}

const transferTarget = (metro: Pick<MetroPlace, 'name' | 'transfers'>, transfer: Transfer) => (transfer[0] == metro.name ? 'линию ' + (transfer[1] + 1) : '«' + transfer[0] + '»');

const transferPhrase = (metro: Pick<MetroPlace, 'name' | 'transfers'>, transfer: Transfer) => (transfer[0] == metro.name ? '' : 'станцию ') + transferTarget(metro, transfer);

const allTransfersPhrase = (metro: Pick<MetroPlace, 'name' | 'transfers'>) =>
  metro.transfers.length > 1
    ? 'станции ' + metro.transfers.map((transfer: Transfer) => transferTarget(metro, transfer)).join(' и ')
    : transferPhrase(metro, metro.transfers[0]);

export const arrivalMessage = (metro: Pick<MetroPlace, 'name' | 'transfers'>) =>
  'Станция «' + metro.name + '»' + (metro.transfers.length ? '. Переход на ' + allTransfersPhrase(metro) : '');

/** подпись кнопки действия: перейти, выйти или ничего */
export const actionLabel = (metro: CaptionPlace) =>
  metro.in
    ? ''
    : metro.z < -46 && metro.transfers.length
      ? 'Перейти на ' + transferPhrase(metro, nearestTransfer(metro))
      : metro.z > 66 && metro.x < -1
        ? ''
        : 'Выйти на улицу';

/** две строки о том, где игрок: место и подробности */
export const hudText = (metro: CaptionPlace) => {
  const currentTrain = metro.in && metro.trains[metro.in > 0 ? 0 : 1];
  return [
    currentTrain && currentTrain.phase != 'open' && currentTrain.phase != 'in'
      ? 'Следующая «' + nextStationName(metro, metro.in) + '»'
      : 'Метро «' + metro.name + '»',
    metro.in || Math.abs(metro.x) > 5.7 - metro.trackShift * 0.7
      ? 'Поезд до станции «' + terminusName(metro, metro.in || Math.sign(metro.x)) + '»'
      : metro.z > 66
        ? metro.x < -1
          ? 'Спускаемся в метро'
          : 'Поднимаемся в город'
        : 'Линия ' +
          (metro.lineIndex + 1) +
          (metro.transfers.length ? '. В дальнем конце зала переход на ' + allTransfersPhrase(metro) : ''),
  ];
};
