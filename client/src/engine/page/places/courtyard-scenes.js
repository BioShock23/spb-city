import { streetGagList } from './roadside-gags.js';
import { chemodanScene } from './courtyard-scenes/chemodan.js';
import { podvalScene } from './courtyard-scenes/podval.js';
import { kodScene } from './courtyard-scenes/kod.js';
import { belyeScene } from './courtyard-scenes/belye.js';
import { pianinoScene } from './courtyard-scenes/pianino.js';
import { divanScene } from './courtyard-scenes/divan.js';
import { tramspeedScene } from './courtyard-scenes/tramspeed.js';
import { raskopScene } from './courtyard-scenes/raskop.js';
import { zayacScene } from './courtyard-scenes/zayac.js';
import { shortyScene } from './courtyard-scenes/shorty.js';
import { velostolbScene } from './courtyard-scenes/velostolb.js';
import { furaScene } from './courtyard-scenes/fura.js';
import { kabinkaScene } from './courtyard-scenes/kabinka.js';
import { fontanScene } from './courtyard-scenes/fontan.js';
import { pochtaScene } from './courtyard-scenes/pochta.js';
import { ehoScene } from './courtyard-scenes/eho.js';
import { prepareScenes } from './scene-props.js';

streetGagList.push(chemodanScene);

streetGagList.push(podvalScene);

streetGagList.push(kodScene);

streetGagList.push(belyeScene);

streetGagList.push(pianinoScene);

streetGagList.push(divanScene);

streetGagList.push(tramspeedScene);

streetGagList.push(raskopScene);

streetGagList.push(zayacScene);

streetGagList.push(shortyScene);

streetGagList.push(velostolbScene);

streetGagList.push(furaScene);

streetGagList.push(kabinkaScene);

streetGagList.push(fontanScene);

streetGagList.push(pochtaScene);

streetGagList.push(ehoScene);

export const courtyardScenes = prepareScenes(streetGagList);
