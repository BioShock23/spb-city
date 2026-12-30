import { karkonScene } from './runaway-gags/karkon.ts';
import { zmeykorScene } from './runaway-gags/zmeykor.ts';
import { bashkorScene } from './runaway-gags/bashkor.ts';
import { arbuzScene } from './runaway-gags/arbuz.ts';
import { gorohScene } from './runaway-gags/goroh.ts';
import type { Scene } from './scene-engine.ts';

const runawayGagList: Scene[] = [];

runawayGagList.push(karkonScene);

runawayGagList.push(zmeykorScene);

runawayGagList.push(bashkorScene);

runawayGagList.push(arbuzScene);

runawayGagList.push(gorohScene);

export const runawayGags = runawayGagList;
