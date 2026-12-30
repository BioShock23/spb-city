import { kommunScene } from './city-life-gags/kommun.ts';
import { studio9Scene } from './city-life-gags/studio9.ts';
import { kofeScene } from './city-life-gags/kofe.ts';
import { gdeermScene } from './city-life-gags/gdeerm.ts';
import type { Scene } from './scene-engine.ts';

const cityLifeGagList: Scene[] = [];

cityLifeGagList.push(kommunScene);

cityLifeGagList.push(studio9Scene);

cityLifeGagList.push(kofeScene);

cityLifeGagList.push(gdeermScene);

export const cityLifeGags = cityLifeGagList;
