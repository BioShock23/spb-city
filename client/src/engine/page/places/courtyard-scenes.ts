// @ts-nocheck
import { streetGagList } from './roadside-gags.ts';
import { chemodanScene } from './courtyard-scenes/chemodan.ts';
import { podvalScene } from './courtyard-scenes/podval.ts';
import { kodScene } from './courtyard-scenes/kod.ts';
import { belyeScene } from './courtyard-scenes/belye.ts';
import { pianinoScene } from './courtyard-scenes/pianino.ts';
import { divanScene } from './courtyard-scenes/divan.ts';
import { tramspeedScene } from './courtyard-scenes/tramspeed.ts';
import { raskopScene } from './courtyard-scenes/raskop.ts';
import { zayacScene } from './courtyard-scenes/zayac.ts';
import { shortyScene } from './courtyard-scenes/shorty.ts';
import { velostolbScene } from './courtyard-scenes/velostolb.ts';
import { furaScene } from './courtyard-scenes/fura.ts';
import { kabinkaScene } from './courtyard-scenes/kabinka.ts';
import { fontanScene } from './courtyard-scenes/fontan.ts';
import { pochtaScene } from './courtyard-scenes/pochta.ts';
import { ehoScene } from './courtyard-scenes/eho.ts';
import { prepareScenes } from './scene-props.ts';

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
