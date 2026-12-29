import { liniiScene } from './city-scenes/linii.js';
import { luzhaScene } from './city-scenes/luzha.js';
import { vannaScene } from './city-scenes/vanna.js';
import { driftScene } from './city-scenes/drift.js';
import { fenyScene } from './city-scenes/feny.js';
import { kotkapScene } from './city-scenes/kotkap.js';
import { ulovScene } from './city-scenes/ulov.js';
import { namyvScene } from './city-scenes/namyv.js';
import { korgiScene } from './city-scenes/korgi.js';
import { mishkaScene } from './city-scenes/mishka.js';
import { sfinksScene } from './city-scenes/sfinks.js';
import { vlezlaScene } from './city-scenes/vlezla.js';
import { kinoScene } from './city-scenes/kino.js';
import { cvetokScene } from './city-scenes/cvetok.js';
import { solnceScene } from './city-scenes/solnce.js';
import { pritolokaScene } from './city-scenes/pritoloka.js';
import { nalegkeScene } from './city-scenes/nalegke.js';
import { chaikiScene } from './city-scenes/chaiki.js';

export const cityScenes = [];

export const pointOnBone = (man, boneIndex, x, y, z) => {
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
