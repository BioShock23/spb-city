import { vectorLength } from '../../shared/math/vector-length.js';
import { createAddressLocator } from '../city/addresses.js';
import { VIEWPOINTS } from '../city/viewpoints.js';
import { tileStreamingState } from '../tiles/tile-streaming.js';
import { startMotorcade } from '../traffic/street-traffic.js';
import { goToNearestFind, goToPlace, player } from '../player/placement.js';
import { isInsideBuilding, isInsideLandmark } from '../player/collision.js';
import { groundHeightAt, isWaterAt, roadsNear } from '../city/ground-height.js';
import { climbColonnade, climbRoof } from '../player/roof-mode.js';
import { hudState } from './hud.js';
import { rideNearestTram } from '../player/tram-mode.js';
import { enterMetro, metroModeState } from '../player/metro-mode.js';
import { startScarletSails, toggleFireworks } from '../places/river-festival.js';

const normalizeAddress = (address) =>
  address
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[.,]/g, ' ')
    .replace(/(^|\s)(улица|ул|проспект|просп|пр-т|пр|набережная|наб|переулок|пер|площадь|пл|линия|дом|д|шоссе|ш|бульвар|бул)(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

let buildingsByStreet;

let addressLocator;

export const getAddressLocator = () =>
  (addressLocator ||= createAddressLocator({
    C: tileStreamingState.city,
    roadsNear,
    inB: isInsideBuilding,
    inSol: isInsideLandmark,
    ground: groundHeightAt,
    water: isWaterAt,
  }));

/** подбирает улицы, дома, станции, места и действия по запросу */
export function searchPlaces(queryText) {
  const query = normalizeAddress(
    queryText
      .replace(/(\d)\s*,?\s*(?:корпус|корп|к)\.?\s*(\d+)\s*$/i, '$1 к$2')
      .replace(/(\d+)(?:-?[яй])?\s+(?=лини|советск|красноарм)/gi, '$1-я '),
  );
  if (!buildingsByStreet) {
    buildingsByStreet = new Map();
    const buildings = tileStreamingState.city.B;
    for (let buildingIndex = 0; buildingIndex < buildings.n; buildingIndex++) {
      if (buildings.num[buildingIndex] >= 0) {
        let streetBuildings = buildingsByStreet.get(buildings.street[buildingIndex]);
        if (!streetBuildings) {
          buildingsByStreet.set(buildings.street[buildingIndex], (streetBuildings = []));
        }
        streetBuildings.push(buildingIndex);
      }
    }
  }
  let closestHouses = [];
  let insertAt = 0;
  const results = [];
  const sailsOption = {
    t: 'Алые паруса',
    f: startScarletSails,
  };
  const tramOption = {
    t: 'Прокатиться на трамвае',
    f: rideNearestTram,
  };
  if ('прокатиться на трамвае'.startsWith(query) || /^трамва/.test(query)) {
    results.push(tramOption);
  }
  const colonnadeOption = {
    t: 'Подняться на колоннаду Исаакия',
    f: () => climbColonnade(),
  };
  if (/^(колонна|исаак|подня|смотров)/.test(query)) {
    results.push(colonnadeOption);
  }
  const motorcadeOption = {
    t: 'Кортеж',
    f: startMotorcade,
  };
  if (/^(корт|сирен|мигал|полиц|депут)/.test(query)) {
    results.push(motorcadeOption);
  }
  const roofOption = {
    t: 'Подняться на крышу',
    f: () => climbRoof(),
  };
  if (/^(крыш|на крыш|подня)/.test(query)) {
    results.push(roofOption);
  }
  const metroOption = {
    t: 'Спуститься в метро',
    f: () =>
      enterMetro(
        metroModeState.metroStations
          .slice()
          .sort(
            (stationA, stationB) =>
              vectorLength(stationA[1] - player.x, stationA[2] - player.y) - vectorLength(stationB[1] - player.x, stationB[2] - player.y),
          )[0][0],
      ),
  };
  if (/^(метро?$|спуст|эскал)/.test(query)) {
    results.push(metroOption);
  }
  for (const scene of hudState.placeScenes.L) {
    if (
      !scene.d.hidden &&
      query.length > 1 &&
      [scene.d.t]
        .concat(scene.d.words || [])
        .some(
          (sceneWord) =>
            (' ' + normalizeAddress(sceneWord)).includes(' ' + query) ||
            (query.length > 6 && !/\d/.test(query) && (' ' + normalizeAddress(sceneWord)).includes(' ' + query.slice(0, -2))),
        ) &&
      results.length < 6
    ) {
      results.push({
        t: scene.d.t,
        f: () => goToPlace(scene.d),
      });
    }
  }
  const fireworksOption = {
    t: 'Салют',
    f: toggleFireworks,
  };
  if (/^(салют|фейерв|новый год|праздн)/.test(query)) {
    results.push(fireworksOption);
  }
  const nearestFindOption = {
    t: 'Находка рядом',
    f: goToNearestFind,
  };
  if (/^наход/.test(query)) {
    results.push(nearestFindOption);
  }
  if (query.length < 2) {
    return [
      nearestFindOption,
      sailsOption,
      fireworksOption,
      tramOption,
      motorcadeOption,
      colonnadeOption,
      metroOption,
      roofOption,
      ...VIEWPOINTS.map((viewpoint, unusedIndex) => ({
        t: viewpoint[0],
        p: viewpoint,
      })),
    ];
  }
  if ('алые паруса'.startsWith(query) || /^парус|^бриг/.test(query)) {
    results.push(sailsOption);
  }
  const matchesQuery = (title) => (' ' + normalizeAddress(title).replace(/[«»"-]/g, ' ')).includes(' ' + query);
  for (const viewpoint of VIEWPOINTS) {
    if (matchesQuery(viewpoint[0]) || (viewpoint[5] && matchesQuery(viewpoint[5]))) {
      if (normalizeAddress(viewpoint[0]).startsWith(query)) {
        results.splice(insertAt++, 0, {
          t: viewpoint[0],
          p: viewpoint,
        });
      } else {
        results.push({
          t: viewpoint[0],
          p: viewpoint,
        });
      }
    }
  }
  if (/^метро$|^м$/.test(query)) {
    return [
      metroOption,
      ...metroModeState.metroStations.map((station) => ({
        t: 'Метро «' + station[0] + '»',
        m: station,
      })),
    ];
  }
  {
    const stationQuery = query.replace(/^метро |^м /, '');
    for (const station of metroModeState.metroStations) {
      if (normalizeAddress(station[0]).startsWith(stationQuery) && results.length < 4) {
        results.push({
          t: 'Метро «' + station[0] + '»',
          m: station,
        });
      }
    }
  }
  const numberMatch = query.match(/^(.*?)\s*((?!\d+-[яй])\d+[^\s]*(?:\s*(?:к|корп|лит|с)?\s*[\dа-я]*)?)$/);
  const streetQuery = numberMatch && numberMatch[1] ? numberMatch[1] : query;
  const houseQuery = numberMatch && numberMatch[1] ? numberMatch[2].replace(/\s+/g, '') : '';
  const streetMatches = [];
  const streetKind = queryText.toLowerCase().match(/улица|проспект|набережная|переулок|площадь|шоссе|бульвар/);
  for (const [nameIndex, streetBuildings] of buildingsByStreet) {
    const normalizedName = normalizeAddress(tileStreamingState.city.names[nameIndex - 1]);
    const matchPosition = normalizedName.indexOf(streetQuery);
    if (matchPosition >= 0) {
      const firstPoint = tileStreamingState.city.B.ring[tileStreamingState.city.B.r0[streetBuildings[0]]];
      streetMatches.push([
        (normalizedName == streetQuery ? -9 : matchPosition + normalizedName.length * 0.01) -
          Math.min(5, streetBuildings.length / 60) +
          (normalizedName == streetQuery
            ? vectorLength(tileStreamingState.city.B.px[firstPoint], tileStreamingState.city.B.py[firstPoint]) / 4000
            : 0) -
          (streetKind && tileStreamingState.city.names[nameIndex - 1].toLowerCase().includes(streetKind[0]) ? 4 : 0),
        nameIndex,
        streetBuildings,
      ]);
    }
  }
  streetMatches.sort((matchA, matchB) => matchA[0] - matchB[0]);
  for (const [, nameIndex, streetBuildings] of streetMatches.slice(0, houseQuery ? 4 : 7)) {
    if (houseQuery) {
      const matchingHouses = streetBuildings
        .map((buildingIndex) => [buildingIndex, tileStreamingState.city.nums[tileStreamingState.city.B.num[buildingIndex]]])
        .map(([buildingIndex, houseNumber]) => [buildingIndex, houseNumber, houseNumber.toLowerCase().replace(/[\s,]/g, '')])
        .filter((house) => house[2].startsWith(houseQuery));
      for (const { b: buildingIndex, n: houseNumber } of getAddressLocator().pick(matchingHouses, houseQuery)) {
        results.splice(insertAt++, 0, {
          t: tileStreamingState.city.names[nameIndex - 1] + ', ' + houseNumber,
          b: buildingIndex,
        });
      }
      if (!matchingHouses.length && !results.length) {
        const wantedNumber = parseInt(houseQuery);
        closestHouses = closestHouses.concat(
          streetBuildings
            .map((buildingIndex) => [tileStreamingState.city.nums[tileStreamingState.city.B.num[buildingIndex]], buildingIndex])
            .sort((houseA, houseB) => Math.abs(parseInt(houseA[0]) - wantedNumber) - Math.abs(parseInt(houseB[0]) - wantedNumber))
            .slice(0, 3)
            .map(([houseNumber, buildingIndex]) => ({
              t: tileStreamingState.city.names[nameIndex - 1] + ', ' + houseNumber + ' (рядом)',
              b: buildingIndex,
            })),
        );
      }
    } else {
      results.push({
        t: tileStreamingState.city.names[nameIndex - 1],
        b: streetBuildings[streetBuildings.length >> 1],
      });
    }
  }
  if (results.length < 4) {
    for (const [buildingIndex, nameIndex] of tileStreamingState.city.B.name) {
      const buildingName = tileStreamingState.city.names[nameIndex - 1];
      if (
        normalizeAddress(buildingName).includes(query) &&
        (results.push({
          t: buildingName,
          b: buildingIndex,
        }),
        results.length > 7)
      ) {
        break;
      }
    }
  }
  return (results.length ? results : closestHouses).slice(0, 9);
}
