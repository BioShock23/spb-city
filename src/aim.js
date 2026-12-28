(() => {
  const VIEWS = {
    pistol: { sight: [0, 0.0475, 0.028], window: [0.0062, 0.0042], distance: 0.14, time: 0.16, zoom: 0.18, spread: 0.2, kick: 0.24, reticle: { size: 0.0022, dot: 0.3, ring: 0 } },
    rifle: { sight: [0, 0.079, 0.02], window: [0.0105, 0.0095], distance: 0.15, time: 0.2, zoom: 0.32, spread: 0.2, kick: 0.4, reticle: { size: 0.0044, dot: 0.12, ring: 1 } },
    shotgun: { sight: [0, 0.0635, 0.082], window: [0.0062, 0.0042], distance: 0.14, time: 0.22, zoom: 0.18, spread: 0.7, kick: 0.4, reticle: { size: 0.0022, dot: 0.3, ring: 0 } },
  };
  const WALK = 0.6;

  const SHADER = `in vec4 c; in vec2 q; out vec4 o;
    void main(){ float r=length(q), soft=fwidth(r);
      float mark=max(smoothstep(c.x+soft, c.x-soft, r), c.y*smoothstep(.05+soft, .05-soft, abs(r-.85)));
      float halo=exp(-r*r*7.)*.3*smoothstep(1., .6, r);
      o=vec4(vec3(1., .1, .05)*(mark+halo), mark)*c.a; }`;

  const mix = (from, to, part) => from.map((value, i) => value + (to[i] - value) * part);
  const smooth = (value) => value * value * (3 - 2 * value);

  const createAim = () => {
    let progress = 0;
    return {
      step: (view, wanted, dt) => (progress = Math.min(1, Math.max(0, progress + (wanted ? dt : -dt) / view.time))),
      reset: () => (progress = 0),
      get value() {
        return smooth(progress);
      },
    };
  };

  const eyePlace = ({ sight: [x, y, z], distance }) => [-x, -y, -distance - z];

  const reticleAt = ({ window: [width, height] }, center, forward, aim) => {
    if (forward[2] > -0.5) return null;
    const far = center[2] / forward[2];
    const drift = [0, 1].map((i) => (forward[i] * far - center[i]) * aim);
    const limited = [width, height].map((limit, i) => Math.min(limit, Math.max(-limit, drift[i])));
    return [center[0] + limited[0], center[1] + limited[1], center[2]];
  };

  window.__aim = { VIEWS, WALK, SHADER, createAim, eyePlace, reticleAt, mix };
})();
