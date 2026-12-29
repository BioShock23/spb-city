import { taksaScene } from './street-sketches/taksa.js';
import { korushkaScene } from './street-sketches/korushka.js';
import { snowScene } from './street-sketches/snow.js';
import { lampScene } from './street-sketches/lamp.js';
import { konScene } from './street-sketches/kon.js';
import { roofersScene } from './street-sketches/roofers.js';
import { tourScene } from './street-sketches/tour.js';
import { leavesScene } from './street-sketches/leaves.js';
import { paradScene } from './street-sketches/parad.js';
import { prepareScenes } from './scene-props.js';
import { pyshkiScene } from './street-sketches/pyshki.js';
import { pigeonsScene } from './street-sketches/pigeons.js';
import { sosuliScene } from './street-sketches/sosuli.js';
import { chizhikScene } from './street-sketches/chizhik.js';
import { rubinScene } from './street-sketches/rubin.js';
import { evgenyScene } from './street-sketches/evgeny.js';
import { walrusScene } from './street-sketches/walrus.js';

const streetSketches = [];

streetSketches.push(taksaScene);

streetSketches.push(korushkaScene);

streetSketches.push(snowScene);

streetSketches.push(lampScene);

streetSketches.push(konScene);

streetSketches.push(roofersScene);

streetSketches.push(tourScene);

streetSketches.push(leavesScene);

streetSketches.push(paradScene);

export const wrappedStreetSketches = prepareScenes(streetSketches);

export const moreStreetSketches = [];

moreStreetSketches.push(pyshkiScene);

moreStreetSketches.push(pigeonsScene);

moreStreetSketches.push(sosuliScene);

moreStreetSketches.push(chizhikScene);

moreStreetSketches.push(rubinScene);

moreStreetSketches.push(evgenyScene);

moreStreetSketches.push(walrusScene);
