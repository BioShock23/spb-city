// @ts-nocheck
import { taksaScene } from './street-sketches/taksa.ts';
import { korushkaScene } from './street-sketches/korushka.ts';
import { snowScene } from './street-sketches/snow.ts';
import { lampScene } from './street-sketches/lamp.ts';
import { konScene } from './street-sketches/kon.ts';
import { roofersScene } from './street-sketches/roofers.ts';
import { tourScene } from './street-sketches/tour.ts';
import { leavesScene } from './street-sketches/leaves.ts';
import { paradScene } from './street-sketches/parad.ts';
import { prepareScenes } from './scene-props.ts';
import { pyshkiScene } from './street-sketches/pyshki.ts';
import { pigeonsScene } from './street-sketches/pigeons.ts';
import { sosuliScene } from './street-sketches/sosuli.ts';
import { chizhikScene } from './street-sketches/chizhik.ts';
import { rubinScene } from './street-sketches/rubin.ts';
import { evgenyScene } from './street-sketches/evgeny.ts';
import { walrusScene } from './street-sketches/walrus.ts';
import type { Scene } from './scene-engine.ts';

const streetSketches: Scene[] = [];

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

export const moreStreetSketches: Scene[] = [];

moreStreetSketches.push(pyshkiScene);

moreStreetSketches.push(pigeonsScene);

moreStreetSketches.push(sosuliScene);

moreStreetSketches.push(chizhikScene);

moreStreetSketches.push(rubinScene);

moreStreetSketches.push(evgenyScene);

moreStreetSketches.push(walrusScene);
