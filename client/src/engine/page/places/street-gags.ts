// @ts-nocheck
import { cityScenes } from './city-scenes.ts';
import { repkaScene } from './street-gags/repka.ts';
import { polivkaScene } from './street-gags/polivka.ts';
import { kvasScene } from './street-gags/kvas.ts';
import { greblyaScene } from './street-gags/greblya.ts';
import { prepareScenes } from './scene-props.ts';

cityScenes.push(repkaScene);

cityScenes.push(polivkaScene);

cityScenes.push(kvasScene);

cityScenes.push(greblyaScene);

export const streetGagList = prepareScenes(cityScenes);
