import { poetScene } from './center-gags/poet.ts';
import { svadbyScene } from './center-gags/svadby.ts';
import { flagiScene } from './center-gags/flagi.ts';
import { zontScene } from './center-gags/zont.ts';
import { vedroScene } from './center-gags/vedro.ts';
import { belnochScene } from './center-gags/belnoch.ts';
import type { Scene } from './scene-engine.ts';

const centerGagList: Scene[] = [];

centerGagList.push(poetScene);

centerGagList.push(svadbyScene);

centerGagList.push(flagiScene);

centerGagList.push(zontScene);

centerGagList.push(vedroScene);

centerGagList.push(belnochScene);

export const centerGags = centerGagList;
