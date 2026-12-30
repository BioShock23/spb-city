import { gazelScene } from './landmark-scenes/gazel.ts';
import { baklanScene } from './landmark-scenes/baklan.ts';
import { ufoScene } from './landmark-scenes/ufo.ts';
import { supScene } from './landmark-scenes/sup.ts';
import { sealScene } from './landmark-scenes/seal.ts';
import { bridgeScene } from './landmark-scenes/bridge.ts';
import { okkervScene } from './landmark-scenes/okkerv.ts';
import { sunScene } from './landmark-scenes/sun.ts';
import { crowsScene } from './landmark-scenes/crows.ts';
import { raveScene } from './landmark-scenes/rave.ts';
import { wizardScene } from './landmark-scenes/wizard.ts';
import { cutletScene } from './landmark-scenes/cutlet.ts';
import { tvgraveScene } from './landmark-scenes/tvgrave.ts';
import { lakhtaScene } from './landmark-scenes/lakhta.ts';
import { floeScene } from './landmark-scenes/floe.ts';
import { shashScene } from './landmark-scenes/shash.ts';
import { larekScene } from './landmark-scenes/larek.ts';
import { morzhScene } from './landmark-scenes/morzh.ts';
import { tram3Scene } from './landmark-scenes/tram3.ts';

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
  words: (scene.words as string).split(' '),
}));
