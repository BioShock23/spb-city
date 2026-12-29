// @ts-nocheck
/** закрепляет за общими текстурами постоянные места начиная с 16; -1, если места кончились */
export function createTextureUnits(gl) {
  const textureUnits = new Map();
  let nextUnit = 16;
  const maxUnits = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
  return (uniform) => {
    let unit = textureUnits.get(uniform);
    if (unit === undefined) {
      textureUnits.set(uniform, (unit = nextUnit < maxUnits ? nextUnit++ : -1));
    }
    return unit;
  };
}
