const SEE = 400;
const FAR = 250;
/** Видимость сцены, при которой движок её не строит. */
export const NEVER = 0.001;
export const UNDERGROUND = -60;

/** Сцена движка с готовыми фигурами: строится рядом с игроком и перестраивается, когда он ушёл далеко. moving: место на улице она не занимает. */
export const createStage = (game, place) => {
  const entry = { description: place, on: false, stage: null, elapsed: -1, away: 0, seen: 0 };
  let base = 0;
  place.moving = true;

  const scene = () => (entry.stage && !entry.stage.hasFailed ? entry.stage : null);
  const man = (slot) => scene()?.people[slot];

  const settle = (x, y) => {
    Object.assign(place, { x, y, see: SEE });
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
      const far = Math.hypot(x - place.x, y - place.y) > FAR;
      if (scene() && far) place.see = NEVER;
      else if (!scene() && (far || place.see === NEVER)) settle(x, y);
      return Boolean(scene()) && place.see === SEE;
    },
    dismiss: () => (place.see = NEVER),
    hide: (slot) => man(slot)?.at(slot, 0, 0, UNDERGROUND).pose({}),
    show(slot, { x, y, yaw, height }, pose) {
      const [sceneX, sceneZ] = scene().at(x, y);
      man(slot).at(sceneX, sceneZ, (yaw * 180) / Math.PI, height - base).pose(pose);
    },
  };
};
