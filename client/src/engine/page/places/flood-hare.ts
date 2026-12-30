import { moreStreetSketches, wrappedStreetSketches } from './street-sketches.ts';
import { hareScene } from './flood-hare/hare.ts';
import { tsoiScene } from './flood-hare/tsoi.ts';
import { prepareScenes } from './scene-props.ts';

moreStreetSketches.push(hareScene);

moreStreetSketches.push(tsoiScene);

export const STREET_SCENES = [...prepareScenes(moreStreetSketches), ...wrappedStreetSketches];
