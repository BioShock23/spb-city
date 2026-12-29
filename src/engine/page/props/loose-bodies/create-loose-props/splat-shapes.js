export const SNOW_SPLAT_COUNT = 14;

export const MELON_SPLAT_COUNT = 5;

/** форма пятна от снежка или арбуза: клякса, капли вокруг, у арбуза ещё потёки и косточки */
export const buildSplatShape = (builder, i) => {
  const isMelon = i >= SNOW_SPLAT_COUNT;
  const color = isMelon ? [0.62, 0.035, 0.03, 0.12] : [0.86, 0.88, 0.93, 0];
  const edgeColor = isMelon ? [0.5, 0.02, 0.022, 0.12] : [0.84, 0.86, 0.91, 0];
  const thickness = isMelon ? 0.25 : 1;
  const addBlob = (x, y, radius, segments, seed) => {
    const center = builder.addVertex([x, y, (0.012 + radius * 0.16) * thickness], [0, 0, 1], color);
    let previousRing = [];
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * 2 * Math.PI;
      const wobbleRadius =
        radius *
        (1 + 0.13 * Math.sin(angle * 3 + seed) + 0.08 * Math.sin(angle * 5 + seed * 2.1) + 0.06 * Math.sin(angle * 7 + seed * 3.7));
      const ringVertex = (scale, z, normalScale) =>
        builder.addVertex(
          [x + Math.cos(angle) * wobbleRadius * scale, y + Math.sin(angle) * wobbleRadius * scale, z * thickness],
          [Math.cos(angle) * normalScale, Math.sin(angle) * normalScale, 1],
          edgeColor,
        );
      const inner = ringVertex(0.62, 0.01 + radius * 0.13, 0.35);
      const outer = ringVertex(1, 0.001, 1.1);
      if (previousRing.length) {
        builder.indices.push(center, previousRing[0], inner, previousRing[0], previousRing[1], outer, previousRing[0], outer, inner);
      }
      previousRing = [inner, outer];
    }
  };
  addBlob(0, 0, 0.115, 20, i * 1.7);
  for (let i2 = 0; i2 < 6; i2++) {
    const angle = i2 * 1.05 + i * 0.7;
    const distance = 0.15 + 0.05 * ((i2 * 3 + i) % 4);
    addBlob(Math.cos(angle) * distance, Math.sin(angle) * distance - 0.02, 0.012 + 0.011 * ((i2 + i) % 3), 6, i2);
  }
  addBlob(0.02, -0.13, 0.03, 8, i);
  if (isMelon) {
    for (let k = 0; k < 5; k++) {
      const x = (k - 2) * 0.055 + 0.01 * Math.sin(k * 9 + i);
      for (let j = 0; j < 4 + (k % 3); j++) {
        addBlob(x, -0.1 - j * 0.035, 0.013 - j * 0.0016, 5, k + j);
      }
    }
    for (let i2 = 0; i2 < 9; i2++) {
      const angle = i2 * 2.4 + i;
      const distance = 0.03 + 0.012 * i2;
      if (builder.box) {
        builder.box(Math.cos(angle) * distance, Math.sin(angle) * distance, 0.012, 0.009, 0.014, 0.008, [0.015, 0.012, 0.01, 0.1]);
      }
    }
  }
};
