(() => {
  const WISP_LIFE = 2;
  const WISP_STEP = 1 / 50;
  const COOLING = 0.4;
  const MAX_PUFFS = 60;
  const SMOOTHING = 5;

  const swirl = ([x, y, z], time) => [
    Math.sin(y * 9 + time * 1.7) + 0.6 * Math.sin(y * 21 - time * 2.3 + z * 5),
    0,
    Math.cos(y * 8 - time * 1.3) + 0.6 * Math.sin(y * 19 + time * 1.9 + x * 5),
  ];

  const createSmoke = () => {
    const state = { heat: 0, wisps: [], puffs: [], time: 0, wait: 0, trail: 0 };

    const drift = (item, dt, drag, rise, sway) => {
      const turn = swirl(item.at, state.time);
      const keep = Math.exp(-dt * drag);
      item.speed = item.speed.map((value, i) => value * keep + ((i === 1 ? rise : 0) + turn[i] * sway) * (1 - keep));
      item.at = item.at.map((value, i) => value + item.speed[i] * dt);
      item.age += dt;
    };

    return {
      state,
      shot(muzzle, forward, { heat, puffs }) {
        state.heat = Math.min(1, state.heat + heat);
        for (let i = 0; i < puffs; i++) {
          const push = 0.6 + Math.random() * 2.2;
          state.puffs.push({
            at: muzzle, age: 0, life: 0.45 + Math.random() * 0.5, size: 0.03 + Math.random() * 0.03, seed: Math.random() * 40,
            speed: forward.map((value) => value * push + (Math.random() - 0.5) * 0.7),
          });
        }
        state.puffs.splice(0, state.puffs.length - MAX_PUFFS);
      },
      step(dt, muzzle, forward) {
        state.time += dt;
        state.heat = Math.max(0, state.heat - dt * COOLING);
        for (const wisp of state.wisps) drift(wisp, dt, 3.5, 0.24, 0.05 + wisp.age * 0.05);
        for (const puff of state.puffs) drift(puff, dt, 6, 0.2, 0.08);
        state.wisps = state.wisps.filter(({ age }) => age < WISP_LIFE);
        state.puffs = state.puffs.filter(({ age, life }) => age < life);
        state.wait += dt;
        if (state.wait < WISP_STEP) return;
        state.wait = 0;
        if (state.heat < 0.03) {
          state.trail++;
          return;
        }
        state.wisps.push({ at: muzzle, age: 0, strength: Math.min(1, state.heat * 1.6), trail: state.trail, mark: state.time, speed: forward.map((value) => value * 0.25) });
      },
      cool: () => Object.assign(state, { heat: 0, trail: state.trail + 1 }),
      clear: () => Object.assign(state, { heat: 0, wisps: [], puffs: [], trail: state.trail + 1 }),
    };
  };

  const wispShape = ({ age, strength }) => ({
    width: 0.006 + age * 0.03,
    alpha: 0.95 * strength * Math.min(1, age / 0.08) * (1 - age / WISP_LIFE) ** 1.4,
  });

  const smoothed = (wisps, i) => {
    const reach = Math.min(SMOOTHING, i, wisps.length - 1 - i);
    const near = wisps.slice(i - reach, i + reach + 1).filter(({ trail }) => trail === wisps[i].trail);
    return wisps[i].at.map((_, axis) => near.reduce((sum, { at }) => sum + at[axis], 0) / near.length);
  };

  const wispQuads = (wisps, { toClip, zoom, aspect }, color) => {
    const spots = wisps.map((wisp, i) => ({ ...wisp, ...wispShape(wisp), clip: toClip(smoothed(wisps, i)) }));
    const visible = (a, b) => a && b && a.trail === b.trail && a.clip[3] > 0.05 && b.clip[3] > 0.05;
    const flat = ({ clip }) => [(clip[0] / clip[3]) * aspect, clip[1] / clip[3]];
    const edges = spots.map((spot, i) => {
      const [before, after] = [spots[i - 1], spots[i + 1]].map((near) => (visible(spot, near) ? flat(near) : flat(spot)));
      const [x, y] = [after[0] - before[0], after[1] - before[1]];
      const length = Math.hypot(x, y);
      const side = length > 1e-5 ? [-y / length, x / length] : [1, 0];
      const reach = spot.width * zoom;
      return [-1, 1].map((across) => [
        spot.clip[0] + (side[0] / aspect) * reach * across, spot.clip[1] + side[1] * reach * across, 0, spot.clip[3],
        ...color, spot.alpha, across, spot.mark * 7,
      ]);
    });
    return edges.slice(1).flatMap((next, i) => {
      if (!visible(spots[i], spots[i + 1])) return [];
      const [[a, b], [c, d]] = [edges[i], next];
      return [a, b, d, a, d, c].flat();
    });
  };

  const puffQuads = (puffs, { toClip, zoom, aspect }, color) =>
    puffs.flatMap(({ at, age, life, size, seed }) => {
      const clip = toClip(at);
      if (clip[3] < 0.05) return [];
      const part = age / life;
      const reach = (size + Math.sqrt(age) * 0.13) * zoom;
      const alpha = 0.3 * Math.min(1, age / 0.03) * (1 - part) ** 1.5;
      const [s, c] = [Math.sin(seed + age), Math.cos(seed + age)];
      return [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) => [
        clip[0] + ((u * c - v * s) * reach) / aspect, clip[1] + (u * s + v * c) * reach, 0, clip[3], ...color, alpha, u, v,
      ]);
    });

  const SHADER = `in vec4 c; in vec2 q; uniform float soft; out vec4 o;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ float a;
      if(soft>.5){ float d=max(1.-length(q),0.); a=d*d*(.45+1.1*noise(q*2.5+c.a*9.)); }
      else { float e=max(1.-q.x*q.x,0.); float line=q.x-.45*sin(q.y*1.3);
        a=e*e*(.35+.85*exp(-line*line*9.))*(.45+.8*noise(vec2(q.x*1.5,q.y))); }
      a*=c.a; o=vec4(c.rgb*a, a); }`;

  window.__smoke = { createSmoke, wispQuads, puffQuads, SHADER };
})();
