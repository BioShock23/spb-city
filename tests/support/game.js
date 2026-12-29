/** Поддельная игра: ровная земля без домов и машин. Лишнее переопределяется через overrides, вызовы звука и частиц пишутся в журнал. */
export const createGame = (overrides = {}) => {
  const log = [];
  const record = (name) => (...args) => void log.push([name, ...args]);
  const uniform = (value) => ({ value });
  const [near, far, fov, aspect] = [0.1, 1000, (60 * Math.PI) / 180, 16 / 9];
  const zoom = 1 / Math.tan(fov / 2);
  const game = {
    log,
    mode: 'walk',
    pl: { x: 0, y: 0, y3: 1.72, g: 0, yaw: 0, pitch: 0, bob: 0, air: false },
    cam: {
      fov: 60,
      matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1.72, 0, 1] },
      projectionMatrix: { elements: [zoom / aspect, 0, 0, 0, 0, zoom, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0] },
    },
    G: { uTime: uniform(100), uWet: uniform(0), uWinter: uniform(0), uSun: uniform({ x: 0.4, y: 0.8, z: 0.45 }) },
    cur: { sun: [3, 2.8, 2.4], top: [0.3, 0.45, 0.7], bot: [0.25, 0.22, 0.2] },
    wl: -1.5,
    cars: [],
    still: [],
    men: [],
    keys: {},
    TH: { ph: { B: [] } },
    TF: { kill: record('TF.kill') },
    RF: { H: () => -1 },
    SN: { on: true, ac: null, out: null, hit: record('SN.hit') },
    DB: { emit: record('DB.emit'), splash: record('DB.splash') },
    ground: () => 0,
    water: () => false,
    inB: () => false,
    inSol: () => false,
    cars_: (fromX, fromY, x, y) => [x, y],
    freeAt: (x, y) => [x, y],
    streetAt: () => 'Невский проспект',
    tp: record('tp'),
    setMode(mode) {
      log.push(['setMode', mode]);
      game.mode = mode;
    },
    ...overrides,
  };
  return game;
};
