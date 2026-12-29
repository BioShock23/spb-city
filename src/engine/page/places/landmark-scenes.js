import { gazelScene } from './landmark-scenes/gazel.js';
import { baklanScene } from './landmark-scenes/baklan.js';
import { ufoScene } from './landmark-scenes/ufo.js';
import { supScene } from './landmark-scenes/sup.js';
import { sealScene } from './landmark-scenes/seal.js';
import { bridgeScene } from './landmark-scenes/bridge.js';
import { okkervScene } from './landmark-scenes/okkerv.js';
import { sunScene } from './landmark-scenes/sun.js';
import { crowsScene } from './landmark-scenes/crows.js';
import { raveScene } from './landmark-scenes/rave.js';
import { wizardScene } from './landmark-scenes/wizard.js';
import { cutletScene } from './landmark-scenes/cutlet.js';
import { tvgraveScene } from './landmark-scenes/tvgrave.js';
import { lakhtaScene } from './landmark-scenes/lakhta.js';
import { floeScene } from './landmark-scenes/floe.js';
import { shashScene } from './landmark-scenes/shash.js';
import { larekScene } from './landmark-scenes/larek.js';
import { morzhScene } from './landmark-scenes/morzh.js';
import { tram3Scene } from './landmark-scenes/tram3.js';

/** анимированные сценки и пасхалки у мест города, по всей карте */
export const LANDMARK_SCENES = [
  gazelScene,
  baklanScene,
  ufoScene,
  supScene,
  sealScene,
  bridgeScene,
  okkervScene,
  sunScene,
  crowsScene,
  raveScene,
  wizardScene,
  cutletScene,
  tvgraveScene,
  lakhtaScene,
  floeScene,
  shashScene,
  larekScene,
  morzhScene,
  tram3Scene,
].map((scene) => ({
  ...scene,
  words: scene.words.split(' '),
}));
