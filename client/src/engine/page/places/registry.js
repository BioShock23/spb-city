import { testScenes } from './scene-kit.js';
import { cityLegendScenes } from './city-legends.js';
import { policeScenesWithWordList } from './police-scenes.js';
import { STREET_SCENES } from './flood-hare.js';
import { LANDMARK_SCENES } from './landmark-scenes.js';
import { winterSceneList } from './winter-scenes.js';
import { streetGagList } from './street-gags.js';
import { centralGags } from './legend-gags.js';
import { yardGagList } from './yard-gags.js';
import { courtyardScenes } from './courtyard-scenes.js';
import { wonderScenes } from './giant-scenes.js';
import { palaceToiletScenes } from './palace-toilet.js';
import { peopleScenes } from './passerby-scenes.js';
import { dumskayaPeopleScenes } from './students.js';
import { yardPlaces } from './yard-raccoon.js';

export const allPlaces = [
  ...testScenes,
  ...cityLegendScenes,
  ...policeScenesWithWordList,
  ...STREET_SCENES,
  ...LANDMARK_SCENES,
  ...winterSceneList,
  ...centralGags,
  ...streetGagList,
  ...yardGagList,
  ...courtyardScenes,
  ...wonderScenes,
  ...palaceToiletScenes,
  ...peopleScenes,
  ...dumskayaPeopleScenes,
  ...yardPlaces,
].filter((place) => place.id != 'test');
