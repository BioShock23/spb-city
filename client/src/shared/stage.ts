// @ts-nocheck
const FAR = 250;
const BEYOND = 300;
/** Видимость сцены, при которой движок её не строит. */
export const NEVER = 0.001;
export const UNDERGROUND = -60;

/** Сцена движка с готовыми фигурами: строится рядом с игроком и перестраивается, когда он ушёл далеко. far: на сколько метров, moving: место на улице она не занимает. */
export const createStage = (game, place) => {
  const entry = { description: place, on: false, stage: null, elapsed: -1, away: 0, seen: 0 };
  const { far = FAR } = place;
  const see = far + BEYOND;
  let base = 0;
  place.moving = true;

  const scene = () => (entry.stage && !entry.stage.hasFailed ? entry.stage : null);
  const man = (slot: number) => scene()?.people[slot];

  const settle = (x, y) => {
    Object.assign(place, { x, y, see });
    entry.buildNext = null;
    base = Math.max(0, game.ground(x, y, 0) ?? 0);
  };

  return {
    scene,
    man,
    get base() {
      return base;
    },
    call({ x, y }) {
      const { sceneManager: SCN } = game;
      if (!SCN) return false;
      // Движок строит сцены по очереди: люди важнее уличных сценок.
      if (!SCN.entries.includes(entry)) SCN.entries.unshift(entry);
      const isAway = Math.hypot(x - place.x, y - place.y) > far;
      if (scene() && isAway) place.see = NEVER;
      else if (!scene() && (isAway || place.see === NEVER)) settle(x, y);
      return Boolean(scene()) && place.see === see;
    },
    dismiss: () => (place.see = NEVER),
    hide: (slot: number) => man(slot)?.at(slot, 0, 0, UNDERGROUND).pose({}),
    show(slot: number, { x, y, yaw, height }, pose) {
      const [sceneX, sceneZ] = scene().at(x, y);
      man(slot).at(sceneX, sceneZ, (yaw * 180) / Math.PI, height - base).pose(pose);
    },
  };
};
