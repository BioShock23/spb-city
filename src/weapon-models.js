(() => {
  const STEEL = [0.075, 0.08, 0.09];
  const STEEL_LIGHT = [0.17, 0.18, 0.2];
  const POLYMER = [0.035, 0.036, 0.04];
  const WOOD = [0.33, 0.13, 0.045];
  const SKIN = [0.62, 0.38, 0.27];
  const SLEEVE = [0.05, 0.075, 0.12];
  const ANODIZED = [0.8, 0.13, 0.02];
  const BRASS = [0.72, 0.42, 0.1];
  const RED_DOT = [14, 0.5, 0.25];

  const createMesh = () => {
    const data = [];
    const bar = ({ at, size, bevel = 0.2, pitch = 0, yaw = 0, color }) => {
      const [w, h, length] = size;
      const c = Math.min(w, h) * bevel;
      const [x, y] = [w / 2, h / 2];
      const profile = [[x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c], [-x + c, -y], [x - c, -y]];
      const [sp, cp, sy, cy] = [Math.sin(pitch), Math.cos(pitch), Math.sin(yaw), Math.cos(yaw)];
      const turn = ([px, py, pz]) => {
        const [ry, rz] = [py * cp - pz * sp, py * sp + pz * cp];
        return [px * cy + rz * sy, ry, -px * sy + rz * cy];
      };
      const triangle = (points, normal) => {
        const n = turn(normal);
        for (const point of points) {
          const p = turn(point);
          data.push(p[0] + at[0], p[1] + at[1], p[2] + at[2], ...n, ...color);
        }
      };
      const [front, back] = [-length / 2, length / 2];
      profile.forEach((a, i) => {
        const b = profile[(i + 1) % profile.length];
        const edge = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const normal = [(b[1] - a[1]) / edge, (a[0] - b[0]) / edge, 0];
        triangle([[...a, front], [...b, front], [...b, back]], normal);
        triangle([[...a, front], [...b, back], [...a, back]], normal);
        if (i > 0 && i < profile.length - 1) {
          triangle([[...profile[0], front], [...a, front], [...b, front]], [0, 0, -1]);
          triangle([[...profile[0], back], [...a, back], [...b, back]], [0, 0, 1]);
        }
      });
    };
    return { bar, data };
  };

  const arm = (bar, { hand, elbow }) => {
    const delta = elbow.map((value, i) => value - hand[i]);
    const length = Math.hypot(...delta);
    const yaw = Math.atan2(delta[0], delta[2]);
    const pitch = -Math.asin(delta[1] / length);
    const along = (t) => hand.map((value, i) => value + delta[i] * t);
    bar({ at: along(0.2), size: [0.05, 0.055, length * 0.4], bevel: 0.3, pitch, yaw, color: SKIN });
    bar({ at: along(0.68), size: [0.085, 0.09, length * 0.72], bevel: 0.3, pitch, yaw, color: SLEEVE });
  };

  const supportHand = (bar, [x, y, z], width) => {
    bar({ at: [x, y - 0.012, z], size: [width, 0.034, 0.085], bevel: 0.35, color: SKIN });
    for (let i = 0; i < 4; i++)
      bar({ at: [x + width * 0.52, y + 0.014, z - 0.031 + i * 0.021], size: [0.015, 0.05, 0.018], bevel: 0.35, color: SKIN });
    bar({ at: [x - width * 0.5, y + 0.016, z + 0.012], size: [0.017, 0.05, 0.022], bevel: 0.35, color: SKIN });
  };

  const buildPistol = () => {
    const frame = createMesh();
    const slide = createMesh();
    slide.bar({ at: [0, 0.018, -0.07], size: [0.029, 0.032, 0.19], bevel: 0.18, color: STEEL_LIGHT });
    for (let i = 0; i < 5; i++)
      slide.bar({ at: [0, 0.018, 0.012 - i * 0.007], size: [0.031, 0.026, 0.003], color: STEEL });
    slide.bar({ at: [0, 0.037, -0.155], size: [0.004, 0.008, 0.008], color: STEEL });
    for (const side of [-1, 1])
      slide.bar({ at: [side * 0.0065, 0.037, 0.016], size: [0.006, 0.008, 0.008], color: STEEL });
    frame.bar({ at: [0, 0.016, -0.168], size: [0.014, 0.014, 0.012], bevel: 0.3, color: STEEL });
    frame.bar({ at: [0, -0.006, -0.065], size: [0.026, 0.018, 0.17], color: POLYMER });
    frame.bar({ at: [0, -0.06, 0.012], size: [0.028, 0.05, 0.11], pitch: 1.32, color: POLYMER });
    frame.bar({ at: [0, -0.041, -0.053], size: [0.008, 0.004, 0.05], color: POLYMER });
    frame.bar({ at: [0, -0.028, -0.078], size: [0.008, 0.028, 0.004], color: POLYMER });
    frame.bar({ at: [0, -0.024, -0.045], size: [0.006, 0.022, 0.005], pitch: 0.25, color: STEEL_LIGHT });
    frame.bar({ at: [0.004, -0.062, 0.012], size: [0.048, 0.07, 0.062], bevel: 0.3, pitch: -0.25, color: SKIN });
    for (let i = 0; i < 3; i++)
      frame.bar({ at: [-0.012, -0.044 - i * 0.02, -0.024 + i * 0.005], size: [0.05, 0.018, 0.022], bevel: 0.35, color: SKIN });
    frame.bar({ at: [0.02, -0.018, -0.04], size: [0.014, 0.016, 0.075], bevel: 0.35, color: SKIN });
    arm(frame.bar, { hand: [0.008, -0.075, 0.03], elbow: [0.09, -0.24, 0.36] });
    const magazine = createMesh();
    magazine.bar({ at: [0, -0.066, 0.013], size: [0.021, 0.036, 0.104], pitch: 1.32, color: STEEL_LIGHT });
    magazine.bar({ at: [0, -0.012, -0.001], size: [0.012, 0.012, 0.026], bevel: 0.3, color: BRASS });
    magazine.bar({ at: [0, -0.12, 0.026], size: [0.03, 0.012, 0.056], pitch: -0.25, color: ANODIZED });
    const hand = createMesh();
    supportHand(hand.bar, [-0.004, -0.128, 0.03], 0.05);
    arm(hand.bar, { hand: [-0.012, -0.145, 0.045], elbow: [-0.16, -0.38, 0.3] });
    return { frame: frame.data, slide: slide.data, magazine: magazine.data, hand: hand.data };
  };

  const unpack = ({ scale, palette, parts }) => Object.fromEntries(Object.entries(parts).map(([name, packed]) => {
    const values = new Int16Array(Uint8Array.from(atob(packed), (char) => char.charCodeAt(0)).buffer);
    const data = [];
    for (let i = 0; i < values.length; i += 10) {
      const [a, b, c] = [1, 4, 7].map((start) => [0, 1, 2].map((axis) => values[i + start + axis] / scale));
      const [u, v] = [b, c].map((point) => point.map((value, axis) => value - a[axis]));
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const length = Math.hypot(...normal) || 1;
      for (const point of [a, b, c]) data.push(...point, ...normal.map((value) => value / length), ...palette[values[i]]);
    }
    return [name, data];
  }));

  const buildRifle = () => {
    const { frame, slide, magazine } = unpack(window.__rifleModel);
    const [body, hand] = [createMesh(), createMesh()];
    body.bar({ at: [0, 0.079, 0.012], size: [0.0024, 0.0024, 0.001], color: RED_DOT });
    body.bar({ at: [0.004, -0.075, 0.105], size: [0.05, 0.075, 0.06], bevel: 0.3, pitch: -0.3, color: SKIN });
    body.bar({ at: [0.024, -0.036, 0.055], size: [0.014, 0.016, 0.08], bevel: 0.35, color: SKIN });
    arm(body.bar, { hand: [0.01, -0.085, 0.12], elbow: [0.12, -0.25, 0.42] });
    for (let i = 0; i < 3; i++) hand.bar({ at: [0.001, -0.02 - i * 0.019, -0.172], size: [0.044, 0.017, 0.05], bevel: 0.35, color: SKIN });
    hand.bar({ at: [-0.021, -0.014, -0.155], size: [0.018, 0.045, 0.03], bevel: 0.35, pitch: 0.3, color: SKIN });
    arm(hand.bar, { hand: [-0.012, -0.045, -0.145], elbow: [-0.19, -0.3, 0.2] });
    return { frame: [...frame, ...body.data], slide, magazine, hand: hand.data };
  };

  const buildShotgun = () => {
    const frame = createMesh();
    const slide = createMesh();
    const { bar } = frame;
    bar({ at: [0, 0, -0.02], size: [0.038, 0.062, 0.24], bevel: 0.2, color: STEEL });
    bar({ at: [0, 0.018, -0.39], size: [0.027, 0.027, 0.54], bevel: 0.3, color: STEEL_LIGHT });
    bar({ at: [0, -0.014, -0.34], size: [0.025, 0.025, 0.42], bevel: 0.3, color: STEEL });
    bar({ at: [0, 0.002, -0.55], size: [0.034, 0.056, 0.016], color: STEEL });
    bar({ at: [0, 0.036, -0.645], size: [0.006, 0.01, 0.01], color: SKIN });
    bar({ at: [0, -0.042, 0.02], size: [0.008, 0.004, 0.07], color: STEEL });
    bar({ at: [0, -0.045, 0.13], size: [0.032, 0.046, 0.12], pitch: 0.45, bevel: 0.25, color: WOOD });
    bar({ at: [0, -0.06, 0.26], size: [0.036, 0.075, 0.2], pitch: 0.12, bevel: 0.2, color: WOOD });
    bar({ at: [0.004, -0.055, 0.11], size: [0.052, 0.07, 0.066], bevel: 0.3, pitch: -0.2, color: SKIN });
    bar({ at: [0.02, -0.032, 0.04], size: [0.014, 0.016, 0.08], bevel: 0.35, color: SKIN });
    arm(bar, { hand: [0.01, -0.065, 0.12], elbow: [0.12, -0.24, 0.4] });
    slide.bar({ at: [0, -0.014, -0.31], size: [0.046, 0.046, 0.17], bevel: 0.35, color: WOOD });
    for (let i = 0; i < 6; i++) slide.bar({ at: [0, -0.014, -0.375 + i * 0.026], size: [0.05, 0.05, 0.007], bevel: 0.35, color: POLYMER });
    const hand = createMesh();
    hand.bar({ at: [-0.004, -0.044, -0.31], size: [0.066, 0.034, 0.085], bevel: 0.35, color: SKIN });
    arm(hand.bar, { hand: [-0.02, -0.055, -0.29], elbow: [-0.2, -0.3, 0.08] });
    const magazine = createMesh();
    magazine.bar({ at: [0, -0.012, -0.325], size: [0.021, 0.021, 0.05], bevel: 0.3, color: ANODIZED });
    magazine.bar({ at: [0, -0.012, -0.293], size: [0.023, 0.023, 0.014], bevel: 0.3, color: BRASS });
    return { frame: frame.data, slide: slide.data, magazine: magazine.data, hand: hand.data };
  };

  const buildCrate = () => {
    const { bar, data } = createMesh();
    const [olive, lid, yellow] = [[0.1, 0.13, 0.045], [0.13, 0.165, 0.06], [0.85, 0.52, 0.04]];
    bar({ at: [0, 0.14, 0], size: [0.36, 0.28, 0.62], bevel: 0.06, color: olive });
    bar({ at: [0, 0.3, 0], size: [0.4, 0.07, 0.66], bevel: 0.2, color: lid });
    for (const z of [-0.2, 0.2]) bar({ at: [0, 0.17, z], size: [0.41, 0.345, 0.035], bevel: 0.05, color: yellow });
    for (const z of [-0.33, 0.33]) bar({ at: [0, 0.2, z], size: [0.18, 0.03, 0.03], bevel: 0.3, color: POLYMER });
    for (let i = 0; i < 3; i++) for (const side of [-1, 1]) {
      bar({ at: [side * 0.184, 0.13, (i - 1) * 0.075], size: [0.006, 0.13, 0.035], color: BRASS });
      bar({ at: [side * 0.184, 0.21, (i - 1) * 0.075], size: [0.006, 0.035, 0.02], color: ANODIZED });
    }
    return data;
  };

  window.__weaponModels = { pistol: buildPistol, rifle: buildRifle, shotgun: buildShotgun, crate: buildCrate };
})();
