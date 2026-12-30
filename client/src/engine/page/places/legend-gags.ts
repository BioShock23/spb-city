import { porebrikScene } from './legend-gags/porebrik.ts';
import { klodtScene } from './legend-gags/klodt.ts';
import { grifonScene } from './legend-gags/grifon.ts';
import { atlantScene } from './legend-gags/atlant.ts';
import { zazyvScene } from './legend-gags/zazyv.ts';
import { barhopScene } from './legend-gags/barhop.ts';
import { kuraScene } from './legend-gags/kura.ts';
import { prepareScenes } from './scene-props.ts';
import { centerGags } from './center-gags.ts';
import { cityLifeGags } from './city-life-gags.ts';
import { runawayGags } from './runaway-gags.ts';
import type { Scene } from './scene-engine.ts';

const legendGagList: Scene[] = [];

legendGagList.push(porebrikScene);

legendGagList.push(klodtScene);

legendGagList.push(grifonScene);

legendGagList.push(atlantScene);

legendGagList.push(zazyvScene);

legendGagList.push(barhopScene);

legendGagList.push(kuraScene);

export const centralGags = prepareScenes([...legendGagList, ...centerGags, ...cityLifeGags, ...runawayGags]);
