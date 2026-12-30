import { ploshadScene } from './winter-scenes/ploshad.ts';
import { basistScene } from './winter-scenes/basist.ts';
import { elka24Scene } from './winter-scenes/elka24.ts';
import { yarmarkaScene } from './winter-scenes/yarmarka.ts';
import { postovoyScene } from './winter-scenes/postovoy.ts';
import { tuchaScene } from './winter-scenes/tucha.ts';
import { kashaScene } from './winter-scenes/kasha.ts';
import type { Scene } from './scene-engine.ts';

const winterScenes: Scene[] = [];

winterScenes.push(ploshadScene);

winterScenes.push(basistScene);

winterScenes.push(elka24Scene);

winterScenes.push(yarmarkaScene);

winterScenes.push(postovoyScene);

winterScenes.push(tuchaScene);

winterScenes.push(kashaScene);

export const winterSceneList = winterScenes;
