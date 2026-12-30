// @ts-nocheck
import { liniiScene } from './city-scenes/linii.ts';
import { luzhaScene } from './city-scenes/luzha.ts';
import { vannaScene } from './city-scenes/vanna.ts';
import { driftScene } from './city-scenes/drift.ts';
import { fenyScene } from './city-scenes/feny.ts';
import { kotkapScene } from './city-scenes/kotkap.ts';
import { ulovScene } from './city-scenes/ulov.ts';
import { namyvScene } from './city-scenes/namyv.ts';
import { korgiScene } from './city-scenes/korgi.ts';
import { mishkaScene } from './city-scenes/mishka.ts';
import { sfinksScene } from './city-scenes/sfinks.ts';
import { vlezlaScene } from './city-scenes/vlezla.ts';
import { kinoScene } from './city-scenes/kino.ts';
import { cvetokScene } from './city-scenes/cvetok.ts';
import { solnceScene } from './city-scenes/solnce.ts';
import { pritolokaScene } from './city-scenes/pritoloka.ts';
import { nalegkeScene } from './city-scenes/nalegke.ts';
import { chaikiScene } from './city-scenes/chaiki.ts';
import type { Scene } from './scene-engine.ts';
import type { PosedPerson } from '../people/figure.ts';

export const cityScenes: Scene[] = [];

export const pointOnBone = (man: PosedPerson, boneIndex: number, x: number, y: number, z: number) => {
  const matrix = man.boneMatrices[boneIndex].elements;
  return [0, 1, 2].map((axis) => matrix[axis] * x + matrix[axis + 4] * y + matrix[axis + 8] * z + matrix[axis + 12]);
};

cityScenes.push(liniiScene);

cityScenes.push(luzhaScene);

cityScenes.push(vannaScene);

cityScenes.push(driftScene);

cityScenes.push(fenyScene);

cityScenes.push(kotkapScene);

cityScenes.push(ulovScene);

cityScenes.push(namyvScene);

cityScenes.push(korgiScene);

cityScenes.push(mishkaScene);

cityScenes.push(sfinksScene);

cityScenes.push(vlezlaScene);

cityScenes.push(kinoScene);

cityScenes.push(cvetokScene);

cityScenes.push(solnceScene);

cityScenes.push(pritolokaScene);

cityScenes.push(nalegkeScene);

cityScenes.push(chaikiScene);
