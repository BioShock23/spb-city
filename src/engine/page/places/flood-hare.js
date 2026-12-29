import { moreStreetSketches, wrappedStreetSketches } from './street-sketches.js';
import { hareScene } from './flood-hare/hare.js';
import { catsScene } from './flood-hare/cats.js';
import { tsoiScene } from './flood-hare/tsoi.js';
import { prepareScenes } from './scene-props.js';

moreStreetSketches.push(hareScene);

moreStreetSketches.push(catsScene);

moreStreetSketches.push(tsoiScene);

export const STREET_SCENES = [...prepareScenes(moreStreetSketches), ...wrappedStreetSketches];
