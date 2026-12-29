import { porebrikScene } from './legend-gags/porebrik.js';
import { klodtScene } from './legend-gags/klodt.js';
import { grifonScene } from './legend-gags/grifon.js';
import { atlantScene } from './legend-gags/atlant.js';
import { zazyvScene } from './legend-gags/zazyv.js';
import { barhopScene } from './legend-gags/barhop.js';
import { kuraScene } from './legend-gags/kura.js';
import { prepareScenes } from './scene-props.js';
import { centerGags } from './center-gags.js';
import { cityLifeGags } from './city-life-gags.js';
import { runawayGags } from './runaway-gags.js';

const legendGagList = [];

legendGagList.push(porebrikScene);

legendGagList.push(klodtScene);

legendGagList.push(grifonScene);

legendGagList.push(atlantScene);

legendGagList.push(zazyvScene);

legendGagList.push(barhopScene);

legendGagList.push(kuraScene);

export const centralGags = prepareScenes([...legendGagList, ...centerGags, ...cityLifeGags, ...runawayGags]);
