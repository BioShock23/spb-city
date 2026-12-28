import { clamp } from '../shared/math.js';
import { prepareInstances, showInstances } from '../world/instances.js';

const COUNT = 3;
const NEAR = 14;
const FAR = 42;
const LOST = 95;
const REACH = 1.3;
const APART = 12;
const PLACE_PAUSE = 1.5;

const VERTEX = `
in vec3 position,normal,color;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN,vC;
void main(){float s=sin(iA.w),c=cos(iA.w);mat3 turn=mat3(c,0,-s,0,1,0,s,0,c);
 vP=iA.xyz+turn*position*iB.x;vN=turn*normal;vC=color;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}`;

const FRAGMENT = `
in vec3 vP,vN,vC;out vec4 O;
void main(){vec3 N=normalize(vN);float pulse=.5+.5*sin(uTime*3.);
 vec3 c=lit(vC,N,vP,1.,1.)+vC*(.05+.12*pulse);O=vec4(fog(c,vP),1.);}`;

const createLayer = (kit, mesh) => {
  const geometry = new kit.Geometry();
  ['position', 'normal', 'color'].forEach((name, part) =>
    geometry.setAttribute(name, new kit.Attribute(Float32Array.from({ length: mesh.length / 3 }, (_, i) => mesh[Math.floor(i / 3) * 9 + part * 3 + (i % 3)]), 3)));
  prepareInstances(geometry, COUNT, kit);
  return kit.add(geometry, VERTEX, FRAGMENT, {}, '', { side: 2, noShadow: true, refl: false });
};

/** Ящики с патронами вокруг пешехода: появляются в стороне, пропадают, когда он ушёл далеко. */
export const createAmmo = (game, { mesh, onPickup }) => {
  const crates = [];
  let layer = null;
  let nextPlacing = 0;
  const now = () => game.G.uTime.value;
  const distance = (crate) => Math.hypot(crate.x - game.pl.x, crate.y - game.pl.y);

  const place = () => {
    const angle = Math.random() * Math.PI * 2;
    const away = NEAR + Math.random() * (FAR - NEAR);
    const spot = game.freeAt(game.pl.x + Math.cos(angle) * away, game.pl.y + Math.sin(angle) * away, 0.8);
    if (!spot) return;
    const [x, y] = spot;
    const crate = { x, y, height: game.ground(x, y, 3) ?? 0, yaw: Math.random() * Math.PI, since: now() };
    const crowded = crates.some((other) => Math.hypot(other.x - x, other.y - y) < APART);
    if (!crowded && distance(crate) > NEAR * 0.6 && distance(crate) < LOST) crates.push(crate);
  };

  const removeUsed = (canPickUp) => {
    for (let i = crates.length - 1; i >= 0; i--) {
      const away = distance(crates[i]);
      if (away > LOST || (away < REACH && canPickUp() && onPickup())) crates.splice(i, 1);
    }
  };

  const toInstance = ({ x, y, height, yaw, since }) => [[x, height, -y, yaw], [clamp((now() - since) * 3, 0.05, 1), 0, 0, 0]];

  return {
    step(canPickUp) {
      if (game.mode !== 'walk') return;
      removeUsed(canPickUp);
      if (crates.length >= COUNT || now() < nextPlacing) return;
      nextPlacing = now() + PLACE_PAUSE;
      place();
    },
    nearest: () => crates.reduce((best, crate) => (!best || distance(crate) < distance(best) ? crate : best), null),
    distance,
    draw(kit) {
      layer ??= createLayer(kit, mesh);
      showInstances(layer, crates.map(toInstance));
    },
  };
};
