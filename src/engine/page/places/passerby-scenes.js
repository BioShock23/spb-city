import { korgi2Scene } from './passerby-scenes/korgi2.js';
import { fotografScene } from './passerby-scenes/fotograf.js';
import { kolesaScene } from './passerby-scenes/kolesa.js';
import { bar1703Scene } from './passerby-scenes/bar1703.js';
import { bardScene } from './passerby-scenes/bard.js';
import { prepareScenes } from './scene-props.js';

const streetScenes = [];

streetScenes.push(korgi2Scene);

streetScenes.push(fotografScene);

streetScenes.push(kolesaScene);

streetScenes.push(bar1703Scene);

streetScenes.push(bardScene);

export const peopleScenes = prepareScenes(streetScenes);
