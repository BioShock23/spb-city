import { testScenes } from './scene-kit.ts';
import { cityLegendScenes } from './city-legends.ts';
import { policeScenesWithWordList } from './police-scenes.ts';
import { STREET_SCENES } from './flood-hare.ts';
import { LANDMARK_SCENES } from './landmark-scenes.ts';
import { winterSceneList } from './winter-scenes.ts';
import { streetGagList } from './street-gags.ts';
import { centralGags } from './legend-gags.ts';
import { yardGagList } from './yard-gags.ts';
import { courtyardScenes } from './courtyard-scenes.ts';
import { wonderScenes } from './giant-scenes.ts';
import { palaceToiletScenes } from './palace-toilet.ts';
import { peopleScenes } from './passerby-scenes.ts';
import { dumskayaPeopleScenes } from './students.ts';
import { yardPlaces } from './yard-raccoon.ts';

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
