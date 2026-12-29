import { cityScenes } from './city-scenes.js';
import { repkaScene } from './street-gags/repka.js';
import { polivkaScene } from './street-gags/polivka.js';
import { kvasScene } from './street-gags/kvas.js';
import { greblyaScene } from './street-gags/greblya.js';
import { prepareScenes } from './scene-props.js';

cityScenes.push(repkaScene);

cityScenes.push(polivkaScene);

cityScenes.push(kvasScene);

cityScenes.push(greblyaScene);

export const streetGagList = prepareScenes(cityScenes);
