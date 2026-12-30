const NAMES = ['document', 'location', 'window', 'localStorage', 'matchMedia', 'devicePixelRatio', 'innerWidth', 'innerHeight', 'addEventListener', 'screen', 'requestAnimationFrame'];

/** Отвечает на любое обращение самим собой: модулям движка при загрузке нужен браузер, а нам от них только расчёты. */
const createDummy = () => {
  const dummy: unknown = new Proxy(function () {} as unknown as new () => object, {
    get: (_, name) => (name === Symbol.toPrimitive ? () => 0 : name === Symbol.iterator ? [][Symbol.iterator] : dummy),
    set: () => true,
    apply: () => dummy,
    construct: () => dummy as object,
  });
  return dummy;
};

const missing = NAMES.filter((name) => !(name in globalThis));
for (const name of missing) Object.defineProperty(globalThis, name, { value: createDummy(), configurable: true });

/** Этот модуль загружается раньше движка. Когда движок загружен, поддельный браузер больше не нужен. */
export const forgetBrowser = () => {
  for (const name of missing) delete (globalThis as Record<string, unknown>)[name];
};
