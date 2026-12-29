/** Бег движка, м/с: от него считаются доли. */
export const ENGINE_RUN = 11;

/** Доли от бега движка: run обычный бег, dash рывок. В бою бегают медленнее, иначе машины не нужны. */
export const RUN = {
  city: { run: 1, dash: 1.2 },
  battle: { run: 7 / ENGINE_RUN, dash: 8.5 / ENGINE_RUN },
};
