import { korgi2Scene } from './passerby-scenes/korgi2.ts';
import { fotografScene } from './passerby-scenes/fotograf.ts';
import { kolesaScene } from './passerby-scenes/kolesa.ts';
import { bar1703Scene } from './passerby-scenes/bar1703.ts';
import { bardScene } from './passerby-scenes/bard.ts';
import { prepareScenes } from './scene-props.ts';
import type { Scene } from './scene-engine.ts';

const streetScenes: Scene[] = [];

streetScenes.push(korgi2Scene);

streetScenes.push(fotografScene);

streetScenes.push(kolesaScene);

streetScenes.push(bar1703Scene);

streetScenes.push(bardScene);

export const peopleScenes = prepareScenes(streetScenes);
