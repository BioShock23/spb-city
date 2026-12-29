// @ts-nocheck
import { createGame } from './game.ts';
import { loadWeapon, MESHES } from './subjects/weapon.ts';
import { createGl } from './weapon-gl.ts';
import { createKit, instancesOf } from './weapon-kit.ts';
import { createWorld } from './world.ts';

const PAGE = '<div id="snap"></div><div id="map"></div><input id="field">';
const DRY_RATE = 1.3;
/** Столько движок отвечает на вопрос о высоте крыши там, где крыши нет. */
const NO_ROOF = -1;
/** Всё оружие сразу: большинству тестов неважно, откуда оно взялось. */
const EVERYTHING = {
  slots: ['rifle', 'pistol', 'shotgun'],
  ammo: { rifle: { loaded: 30, reserve: 120 }, pistol: { loaded: 15, reserve: 60 }, shotgun: { loaded: 7, reserve: 28 } },
};

const isCrate = ({ geometry }) => 'color' in geometry.attributes;

const createSpeaker = () => {
  const played = [];
  const context = {
    state: 'running',
    decodeAudioData: async (file) => ({ file, sampleRate: 48000, getChannelData: () => [1] }),
    createGain: () => ({
      gain: { value: 1 },
      connect(next) {
        this.pan = next.pan ?? 0;
        return next;
      },
    }),
    createBufferSource: () => ({
      playbackRate: { value: 1 },
      connect(next) {
        this.gain = next;
        return next;
      },
      start() {
        const { buffer: { file }, playbackRate: { value: rate }, gain } = this;
        played.push({ name: file === 'pistol-magazineOut' && rate > DRY_RATE ? 'dry' : file.replace(/-\d$/, ''), level: gain.gain.value, pan: gain.pan });
      },
    }),
  };
  globalThis.StereoPannerNode = class {
    constructor(_, { pan }) {
      this.pan = pan;
    }
    connect(next) {
      return next;
    }
  };
  globalThis.fetch = async (path) => ({ ok: true, arrayBuffer: async () => path.match(/([^/]+)\.m4a$/)[1] });
  return { played, context };
};

/** Поворачивает камеру поддельной игры: yaw вправо, pitch вверх, радианы. */
export const turnCamera = (game, { yaw = 0, pitch = 0 }) => {
  const [s, c, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  const place = game.camera.matrixWorld.elements.slice(12);
  game.camera.matrixWorld.elements = [c, 0, s, 0, s * sp, cp, -c * sp, 0, -s * cp, -sp, c * cp, 0, ...place];
};

/** Человек толпы в y метрах прямо перед стрелком. */
export const createMan = (y, extra = {}) => ({ x: 0, y, heightScale: 1, yaw: 0, ...extra });

/** Пули и дробь летят точно в центр прицела. */
export const removeScatter = () => {
  Math.random = () => 0;
};

/** Запускает оружие в поддельной игре и даёт руки игрока (мышь, клавиши), кадры и всё, что видно и слышно. */
export const startRig = async ({ world, overrides, webgl = true, brokenShaders = false, guests, askCrate, battle = false, outfit = battle ? undefined : EVERYTHING } = {}) => {
  const { dom, clock, document } = createWorld({ html: PAGE, ...world });
  const gl = createGl({ brokenShaders });
  dom.HTMLCanvasElement.prototype.getContext = (kind) => (webgl && kind === 'webgl2' ? gl.context : null);
  const speaker = createSpeaker();
  const game = createGame({ freeAt: () => null, sceneManager: { entries: [] }, roofWalker: { surfaceHeight: () => NO_ROOF }, ...overrides });
  Object.assign(game.citySound, { audioContext: speaker.context, out: {}, ouch: (...args) => game.log.push(['SN.ouch', ...args]) });
  const lockPointer = (element: HTMLBodyElement) => Object.defineProperty(document, 'pointerLockElement', { value: element, configurable: true });
  lockPointer(document.body);
  const witnessed = [];
  const shots = [];

  const { startWeapon } = await loadWeapon();
  const weapon = startWeapon(game, { witness: (men, scared) => witnessed.push({ people: [...men], scared: [...scared] }), onShot: (name, hits, quiet) => shots.push({ name, hits, quiet }), guests, askCrate, outfit, battle });

  const frames = (count: number, each = () => {}) => {
    for (let i = 0; i < count; i++) {
      each(i);
      game.sharedUniforms.uTime.value += 1 / 60;
      clock.frame();
    }
  };
  const seconds = (time: number, each?) => frames(Math.round(time * 60), each);
  const send = (event, target = document.body) => {
    target.dispatchEvent(event);
    return event;
  };
  const press = (button = 0) => send(new MouseEvent('mousedown', { button, bubbles: true }));
  const lift = (button = 0) => send(new MouseEvent('mouseup', { button, bubbles: true }));
  const kit = createKit();
  const taken = () => gl.take().map((draw) => Object.assign(draw, { mesh: draw.layer === 'solid' ? MESHES[draw.count] : null }));
  const sounds = () => speaker.played.splice(0);

  if (weapon) {
    frames(1);
    await new Promise(setImmediate);
    gl.take();
  }

  return {
    game, weapon, gl, clock, document, witnessed, shots, lockPointer, frames, seconds, send, press, lift, sounds,
    speaker: speaker.context,
    find: (selector) => document.querySelector(selector),
    key: (code, options?, target?) => send(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...options }), target),
    click() {
      press();
      frames(1);
      lift();
    },
    wheel(deltaY, timeStamp: number) {
      const event = new WheelEvent('wheel', { deltaY, bubbles: true });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      send(event);
    },
    /** Рисует ещё один кадр и отдаёт его вызовы рисования. */
    drawFrame() {
      gl.take();
      frames(1);
      return taken();
    },
    soundNames: () => sounds().map(({ name }) => name),
    calls: (name) => game.log.filter(([called]) => called === name).map(([, ...args]) => args),
    /** Экземпляры в мире: пятна на земле и на стенах, ящики, гильзы. */
    scattered() {
      weapon.draw(kit);
      const [floor, walls, ...others] = kit.meshes;
      const [crates, shells] = [isCrate, (mesh) => !isCrate(mesh)].map((suits) => others.filter(suits).flatMap(instancesOf));
      return { floor: instancesOf(floor), walls: instancesOf(walls), crates, shells };
    },
    /** Берёт оружие заново, ждёт, пока оно поднимется, и начинает журналы с чистого листа. */
    arm(name: string) {
      if (weapon.state.name === name) weapon.select(name);
      weapon.select(name);
      seconds(1);
      gl.take();
      sounds();
      game.log.length = 0;
    },
  };
};
