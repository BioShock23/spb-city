// @ts-nocheck
const PAUSE = 0.3;

/** На телефоне держит звёзды под выбором режима: его низ зависит от вёрстки. */
export const createStarsPlace = () => {
  const modes = document.getElementById('mm');
  const touch = matchMedia('(pointer:coarse)');
  let wait = 0;
  return {
    step(dt: number) {
      wait -= dt;
      if (wait > 0 || !touch.matches) return;
      const { bottom } = modes.getBoundingClientRect();
      if (bottom) document.body.style.setProperty('--below', `${Math.round(bottom)}px`);
      wait = PAUSE;
    },
  };
};
