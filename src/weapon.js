(() => {
  const MODES = new Set(['walk', 'roof', 'top', 'boat']);
  const RANGE = 350;
  const STEEL = [0.075, 0.08, 0.09];
  const STEEL_LIGHT = [0.17, 0.18, 0.2];
  const POLYMER = [0.035, 0.036, 0.04];
  const WOOD = [0.33, 0.13, 0.045];
  const SKIN = [0.62, 0.38, 0.27];
  const SLEEVE = [0.05, 0.075, 0.12];

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const spread = (amount) => (Math.random() - 0.5) * 2 * amount;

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
    return { frame: frame.data, slide: slide.data };
  };

  const buildRifle = () => {
    const frame = createMesh();
    const slide = createMesh();
    const { bar } = frame;
    bar({ at: [0, 0, -0.04], size: [0.036, 0.056, 0.27], bevel: 0.12, color: STEEL });
    bar({ at: [0, 0.034, -0.035], size: [0.032, 0.024, 0.25], bevel: 0.4, color: STEEL_LIGHT });
    bar({ at: [0, 0.002, -0.27], size: [0.044, 0.044, 0.19], bevel: 0.32, color: WOOD });
    bar({ at: [0, 0.036, -0.265], size: [0.03, 0.024, 0.17], bevel: 0.4, color: WOOD });
    bar({ at: [0, 0.008, -0.49], size: [0.016, 0.016, 0.32], bevel: 0.3, color: STEEL });
    bar({ at: [0, 0.034, -0.39], size: [0.017, 0.017, 0.09], bevel: 0.3, color: STEEL });
    bar({ at: [0, 0.03, -0.575], size: [0.012, 0.05, 0.022], color: STEEL });
    bar({ at: [0, 0.06, -0.575], size: [0.004, 0.018, 0.005], color: STEEL });
    bar({ at: [0, 0.008, -0.655], size: [0.023, 0.023, 0.045], bevel: 0.3, color: STEEL_LIGHT });
    bar({ at: [0, 0.052, -0.17], size: [0.022, 0.014, 0.05], color: STEEL });
    [[-0.06, -0.105, 0.12], [-0.115, -0.122, 0.3], [-0.165, -0.147, 0.5]].forEach(([y, z, pitch]) =>
      bar({ at: [0, y, z], size: [0.026, 0.064, 0.062], bevel: 0.12, pitch: -pitch, color: STEEL_LIGHT }));
    bar({ at: [0, -0.07, 0.055], size: [0.028, 0.04, 0.09], pitch: 1.25, color: WOOD });
    bar({ at: [0, -0.05, -0.02], size: [0.008, 0.004, 0.07], color: STEEL });
    bar({ at: [0, -0.012, 0.2], size: [0.034, 0.056, 0.23], pitch: 0.1, color: WOOD });
    slide.bar({ at: [0.026, 0.024, -0.06], size: [0.022, 0.009, 0.011], color: STEEL_LIGHT });
    bar({ at: [0.004, -0.07, 0.055], size: [0.05, 0.075, 0.06], bevel: 0.3, pitch: -0.3, color: SKIN });
    bar({ at: [0.02, -0.036, 0.0], size: [0.014, 0.016, 0.08], bevel: 0.35, color: SKIN });
    bar({ at: [-0.004, -0.032, -0.27], size: [0.064, 0.036, 0.085], bevel: 0.35, color: SKIN });
    for (let i = 0; i < 4; i++)
      bar({ at: [0.028, -0.006, -0.3 + i * 0.021], size: [0.015, 0.05, 0.018], bevel: 0.35, color: SKIN });
    arm(bar, { hand: [0.01, -0.08, 0.07], elbow: [0.12, -0.25, 0.38] });
    arm(bar, { hand: [-0.02, -0.045, -0.25], elbow: [-0.2, -0.3, 0.1] });
    return { frame: frame.data, slide: slide.data };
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
    slide.bar({ at: [-0.004, -0.044, -0.31], size: [0.066, 0.034, 0.085], bevel: 0.35, color: SKIN });
    arm(slide.bar, { hand: [-0.02, -0.055, -0.29], elbow: [-0.2, -0.3, 0.08] });
    return { frame: frame.data, slide: slide.data };
  };

  const WEAPONS = {
    pistol: {
      key: 'Digit1', title: 'Пистолет', build: buildPistol, automatic: false, interval: 0.14,
      at: [0.115, -0.115, -0.36], muzzle: [0, 0.016, -0.18], slideTravel: 0.035, kick: 0.05, climb: 0.011, spread: 0.002, flash: 0.075, punch: 5, force: 2, pitch: 1.25, volume: 0.5,
    },
    rifle: {
      key: 'Digit2', title: 'Автомат', build: buildRifle, automatic: true, interval: 0.1,
      at: [0.125, -0.14, -0.33], muzzle: [0, 0.008, -0.69], slideTravel: 0.06, kick: 0.028, climb: 0.007, spread: 0.007, flash: 0.12, punch: 8, force: 3, pitch: 0.85, volume: 0.6,
    },
    shotgun: {
      key: 'Digit3', title: 'Дробовик', build: buildShotgun, automatic: false, interval: 0.8, pellets: 9, range: 50, pump: 6,
      at: [0.13, -0.15, -0.34], muzzle: [0, 0.018, -0.68], slideTravel: 0.11, kick: 0.09, climb: 0.03, spread: 0.045, flash: 0.17, punch: 3, force: 2.6, pitch: 0.5, volume: 1,
    },
  };

  const ICONS = {
    pistol: '<svg viewBox="86 0 63 44"><path d="M88 9h52l4 3v9h-5l1 4 6 16h-17l-4-13h-10q-5 0-5-5v-3H88z M114 20v2q0 2 2 2h8l-1-4z"/></svg>',
    rifle: '<svg viewBox="0 0 150 44"><path d="M2 14h22v-4h4v4h14v-3h30v-2h26l4 3h6l38-1v18l-34-8h-4l5 13h-10l-6-12h-6q-1 11-10 19l-9-6q7-6 7-13h-7l-2 2H42v-6H2z"/></svg>',
    shotgun: '<svg viewBox="0 0 150 44"><path d="M2 11h84l4-1h18l8 4 32 4v15l-34-8-12 0-2 1h-12l-2-3H76v3H46v-3H12v-3h34v-4H2z"/></svg>',
  };

  const createRenderer = (canvas) => {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return null;
    const program = (vertex, fragment) => {
      const result = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(result, shader);
      }
      gl.linkProgram(result);
      if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(result));
      return result;
    };
    const solid = program(
      `layout(location=0) in vec3 position; layout(location=1) in vec3 normal; layout(location=2) in vec3 color;
       uniform vec3 offset, slide; uniform vec2 turn, lens; out vec3 n, c, p;
       vec3 rotate(vec3 v){ float s=sin(turn.x), k=cos(turn.x); v=vec3(v.x, v.y*k-v.z*s, v.y*s+v.z*k);
         s=sin(turn.y); k=cos(turn.y); return vec3(v.x*k+v.z*s, v.y, -v.x*s+v.z*k); }
       void main(){ p=rotate(position+slide)+offset; n=rotate(normal); c=color;
         gl_Position=vec4(p.xy*lens, -p.z*1.002-.02, -p.z); }`,
      `in vec3 n, c, p; uniform vec3 sun, sunColor, sky, earth; uniform float flash; out vec4 o;
       void main(){ vec3 m=normalize(n), v=normalize(-p), h=normalize(sun+v);
         vec3 light=mix(earth, sky, m.y*.5+.5)+sunColor*max(dot(m,sun),0.)+vec3(1.,.62,.25)*flash*(.35+max(-m.z,0.));
         vec3 shine=sunColor*pow(max(dot(m,h),0.),42.)*.22+sky*pow(1.-max(dot(m,v),0.),4.)*.25;
         vec3 x=c*light+shine; x=x/(1.+x); o=vec4(pow(x,vec3(1./2.2)),1.); }`,
    );
    const glow = program(
      `layout(location=0) in vec4 position; layout(location=1) in vec4 color; layout(location=2) in vec2 corner;
       out vec4 c; out vec2 q; void main(){ c=color; q=corner; gl_Position=position; }`,
      `in vec4 c; in vec2 q; out vec4 o; void main(){ float a=max(1.-length(q),0.); a*=a; o=vec4(c.rgb*c.a*a, c.a*a*.35); }`,
    );
    const buffer = (data, sizes) => {
      const vao = gl.createVertexArray();
      const vbo = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      if (data) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      const stride = sizes.reduce((sum, size) => sum + size, 0);
      let start = 0;
      sizes.forEach((size, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, start * 4);
        start += size;
      });
      return { vao, vbo, count: data ? data.length / stride : 0 };
    };
    const solidUniforms = Object.fromEntries(
      ['offset', 'slide', 'turn', 'lens', 'sun', 'sunColor', 'sky', 'earth', 'flash'].map((name) => [name, gl.getUniformLocation(solid, name)]),
    );
    const glowBuffer = buffer(null, [4, 4, 2]);
    return {
      upload: (data) => buffer(data, [3, 3, 3]),
      clear() {
        const ratio = Math.min(devicePixelRatio || 1, 2);
        const [w, h] = [Math.round(innerWidth * ratio), Math.round(innerHeight * ratio)];
        if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      },
      drawWeapon(model, { offset, turn, slide, lens, light, flash }) {
        gl.useProgram(solid);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        const u = solidUniforms;
        gl.uniform3fv(u.offset, offset);
        gl.uniform2fv(u.turn, turn);
        gl.uniform2fv(u.lens, lens);
        gl.uniform3fv(u.sun, light.sun);
        gl.uniform3fv(u.sunColor, light.sunColor);
        gl.uniform3fv(u.sky, light.sky);
        gl.uniform3fv(u.earth, light.earth);
        gl.uniform1f(u.flash, flash);
        for (const [part, shift] of [[model.frame, 0], [model.slide, slide]]) {
          gl.uniform3f(u.slide, 0, 0, shift);
          gl.bindVertexArray(part.vao);
          gl.drawArrays(gl.TRIANGLES, 0, part.count);
        }
      },
      drawGlow(data) {
        if (!data.length) return;
        gl.useProgram(glow);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(glowBuffer.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, glowBuffer.vbo);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, data.length / 10);
      },
    };
  };

  const quad = (corners, color) =>
    [[0, -1, -1], [1, 1, -1], [2, 1, 1], [0, -1, -1], [2, 1, 1], [3, -1, 1]].flatMap(([i, u, v]) => [...corners[i], ...color, u, v]);

  const STAIN_REACH = 4.5;

  const createWorld = (game, people) => {
    const solidAt = (x, y, height) => {
      const roof = game.RF.H(x, y, 1);
      if (roof > height) return 'stone';
      if (roof <= 0 && height < 14 && (game.inB(x, y) || game.inSol(x, y))) return 'stone';
      if (height < 1.45) {
        const pushed = game.cars_(x, y, x, y);
        if (pushed[0] !== x || pushed[1] !== y) return 'metal';
      }
      return null;
    };
    const surfaceAt = (x, y, height, cars) => {
      if (height <= (game.ground(x, y, height + 1) ?? game.wl)) return game.water(x, y) && height < 0 ? 'water' : 'ground';
      for (const car of cars) {
        const [dx, dy] = [x - car.x, y - car.y];
        const [s, c] = [Math.sin(car.yaw), Math.cos(car.yaw)];
        const [length, width, top] = car.bus ? [5.9, 1.3, 3] : [2.2, 0.9, 1.45];
        if (height < top && Math.abs(dx * s + dy * c) < length && Math.abs(dx * c - dy * s) < width) return 'metal';
      }
      return solidAt(x, y, height);
    };
    const bodyAlong = (from, dir, limit) => {
      let best = null;
      for (const body of game.TH.ph.B) {
        if (!body.on) continue;
        const offset = [body.x - from[0], body.y - from[1], body.z - from[2]];
        const along = offset[0] * dir[0] + offset[1] * dir[1] + offset[2] * dir[2];
        if (along < 0.3 || along > (best?.distance ?? limit)) continue;
        const missed = offset[0] ** 2 + offset[1] ** 2 + offset[2] ** 2 - along ** 2;
        const radius = Math.max(0.12, body.T.R * 0.7);
        if (missed < radius * radius) best = { body, distance: along };
      }
      return best;
    };
    const wallNormal = ([x, y, z]) => {
      const sum = [0, 0];
      for (let i = 0; i < 24; i++) {
        const [s, c] = [Math.sin((i * Math.PI) / 12), Math.cos((i * Math.PI) / 12)];
        if (solidAt(x + s * 0.4, -(z + c * 0.4), y)) continue;
        sum[0] += s;
        sum[1] += c;
      }
      const length = Math.hypot(...sum);
      return length > 1 ? sum.map((value) => value / length) : null;
    };
    const stainWalls = (point, dir, count) => {
      for (let i = 0; i < count; i++) {
        const ray = dir.map((value, axis) => value + (i ? spread(axis === 1 ? 0.3 : 0.4) : 0));
        for (let t = 0.3; t < STAIN_REACH; t += 0.06) {
          const at = point.map((value, axis) => value + ray[axis] * t);
          if (at[1] < 0.35) break;
          if (solidAt(at[0], -at[2], at[1]) !== 'stone') continue;
          const before = point.map((value, axis) => value + ray[axis] * (t - 0.06));
          const normal = wallNormal(before);
          if (normal) people.pools.add({ x: before[0], y: before[1], z: before[2], normal, size: (i ? 0.25 : 0.6) + Math.random() * 0.35, delay: t * 0.1, grow: 6 });
          break;
        }
      }
    };
    return {
      trace(from, dir, range = RANGE) {
        const point = (t) => [from[0] + dir[0] * t, from[1] + dir[1] * t, from[2] + dir[2] * t];
        const cars = game.cars.filter((car) => car.x !== undefined && Math.hypot(car.x - from[0], car.y + from[2]) < RANGE);
        const probe = (t) => {
          const [x, height, z] = point(t);
          return surfaceAt(x, -z, height, cars);
        };
        let distance = range;
        let surface = null;
        for (let t = 0.3, last = 0; t < range; last = t, t += t < 40 ? 0.2 : 0.5) {
          if (!(surface = probe(t))) continue;
          let [near, far] = [last, t];
          for (let i = 0; i < 7; i++) {
            const middle = (near + far) / 2;
            const found = probe(middle);
            if (found) [far, surface] = [middle, found];
            else near = middle;
          }
          distance = near;
          break;
        }
        const person = people.trace(from, dir, distance);
        const hit = bodyAlong(from, dir, person?.distance ?? distance);
        if (hit) return { surface: 'prop', body: hit.body, distance: hit.distance, point: point(Math.max(0, hit.distance - hit.body.T.R * 0.5)) };
        if (person) return { surface: 'person', target: person.target, distance: person.distance, point: point(person.distance) };
        return { surface, distance, point: point(distance) };
      },
      impact({ surface, body, target, point, distance }, dir, { punch, force, pellets = 1 }) {
        if (!surface) return;
        const [x, y, z] = point.map((value, i) => value - dir[i] * (surface === 'metal' ? 0.2 : 0.05));
        const zoom = Math.min(5, 1 + distance / 9);
        const burst = (count, [vx, vy, vz], scatter, size, life, gravity, color, alpha) =>
          game.DB?.emit(count, x, y, z, vx, vy, vz, scatter, size * zoom, life, gravity, ...color, alpha);
        const back = dir.map((value) => -value * 1.6);
        const loudness = 0.5 / (1 + (distance / 25) ** 2) / Math.sqrt(pellets);
        if (target) {
          const fresh = !target.body;
          people.hit(target, dir, force);
          stainWalls(point, dir, fresh ? 7 : 1);
          const amount = fresh ? 1 : 0.22;
          const gore = (count, push, lift, scatter, size, life, gravity, color, alpha) =>
            game.DB?.emit(Math.round(count * amount), x, y, z, dir[0] * push, dir[1] * push + lift, dir[2] * push, scatter, size * Math.min(2.5, zoom), life, gravity, ...color, alpha);
          gore(75, 4.5, 1.8, 3.4, 0.03, 0.9, 9.8, [0.26, 0.006, 0.006], 1);
          gore(40, -2.8, 1.6, 2.8, 0.026, 0.8, 9.8, [0.32, 0.008, 0.008], 1);
          gore(16, 1.5, 3, 3, 0.065, 1.2, 9.8, [0.13, 0.004, 0.004], 1);
          gore(12, 0.8, 0.4, 1.6, 0.2, 0.5, 1, [0.24, 0.01, 0.01], 0.4);
          game.SN.hit('melon', Math.min(1, loudness * (fresh ? 1.8 : 0.9)));
          if (fresh) game.SN.hit('box', loudness);
        } else if (body) {
          const speed = punch * Math.min(1, body.im * 4);
          Object.assign(body, { up: true, sl: 0 });
          body.vx += dir[0] * speed;
          body.vy += dir[1] * speed + speed * 0.25;
          body.vz += dir[2] * speed;
          body.wx += spread(6) * Math.min(1, body.im * 4);
          body.wz += spread(6) * Math.min(1, body.im * 4);
          burst(14, [back[0], back[1] + 0.8, back[2]], 2, 0.025, 0.6, 9.8, [0.7, 0.62, 0.48], 1);
          burst(4, back.map((value) => value * 0.3), 0.8, 0.1, 0.6, 0.3, [0.4, 0.37, 0.33], 0.2);
          game.SN.hit('box', loudness);
        } else if (surface === 'water') {
          game.DB?.splash(x, y, z, 0.35);
          game.SN.hit('splash', loudness);
        } else if (surface === 'metal') {
          burst(26, [back[0], back[1] + 0.8, back[2]], 4, 0.02, 0.6, 9.8, [6, 3.2, 0.9], 1);
          burst(2, [0, 0, 0], 0, 0.12, 0.07, 9.8, [6, 4, 1.8], 0.8);
          game.SN.hit('metal', loudness);
        } else {
          const ground = surface === 'ground';
          const lift = ground ? [back[0] * 0.4, 1.8, back[2] * 0.4] : back;
          burst(18, lift, 2, 0.028, 0.7, 9.8, [0.5, 0.46, 0.4], 1);
          burst(8, [lift[0] * 0.35, lift[1] * 0.35 + 0.25, lift[2] * 0.35], 1.1, 0.13, 1, 0.3, [0.36, 0.33, 0.3], 0.2);
          burst(5, back, 2.8, 0.012, 0.2, 6, [5, 2.8, 0.9], 1);
        }
      },
    };
  };

  const createSound = (game) => {
    let noise = null;
    return ({ pitch, volume }) => {
      const { ac: context, out, on } = game.SN;
      if (!context || !out || on === false || context.state !== 'running') return;
      if (!noise) {
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        noise.getChannelData(0).forEach((_, i, samples) => (samples[i] = Math.random() * 2 - 1));
      }
      const now = context.currentTime;
      const layer = (type, frequency, level, duration) => {
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        source.buffer = noise;
        filter.type = type;
        filter.frequency.value = frequency * pitch * (0.94 + Math.random() * 0.12);
        gain.gain.setValueAtTime(level * volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
        source.connect(filter).connect(gain).connect(out);
        source.start(now, Math.random() * 0.4, duration + 0.02);
      };
      layer('highpass', 1800, 0.5, 0.05);
      layer('lowpass', 1100, 1, 0.16);
      layer('lowpass', 380, 0.45, 0.7);
      const thump = context.createOscillator();
      const gain = context.createGain();
      thump.frequency.setValueAtTime(150 * pitch, now);
      thump.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      gain.gain.setValueAtTime(0.7 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.15);
      thump.connect(gain).connect(out);
      thump.start(now);
      thump.stop(now + 0.17);
    };
  };

  const createHud = () => {
    const style = document.createElement('style');
    style.textContent = `#gun{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
      #aim{position:fixed;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.45);pointer-events:none}
      #arms{position:fixed;z-index:1;right:24px;bottom:28px;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
      #arms button{display:flex;align-items:center;gap:10px;padding:0;color:#fff;opacity:.5;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7));transition:opacity .2s}
      #arms svg{display:block;height:28px;fill:currentColor;transition:height .16s ease-out}#arms kbd{width:10px;font:600 12px/1 system-ui,sans-serif;text-align:center}
      #arms button.on{opacity:1}#arms button.on svg{height:44px}#arms button.on kbd{color:#ffce54}#arms.idle button:not(.on){opacity:.28}.gpon #arms{display:none}
      #gun[hidden],#aim[hidden],#arms[hidden],:is(.bare,.pho,.tour,.cine,.mapon) :is(#gun,#aim,#arms){display:none}`;
    document.head.append(style);
    const add = (tag, id) => Object.assign(document.createElement(tag), { id, hidden: true });
    const [canvas, aim, label] = [add('canvas', 'gun'), add('div', 'aim'), add('div', 'arms')];
    label.innerHTML = Object.entries(WEAPONS).map(([name, { title }], i) => `<button data-weapon="${name}" aria-label="${title}">${ICONS[name]}<kbd>${i + 1}</kbd></button>`).join('');
    document.getElementById('snap').after(canvas, aim, label);
    return { canvas, aim, label };
  };

  const start = (game) => {
    const hud = createHud();
    const renderer = createRenderer(hud.canvas);
    if (!renderer) return;
    const people = window.__createPeople(game);
    const world = createWorld(game, people);
    const playShot = createSound(game);
    const models = Object.fromEntries(Object.entries(WEAPONS).map(([name, weapon]) => {
      const { frame, slide } = weapon.build();
      return [name, { frame: renderer.upload(frame), slide: renderer.upload(slide) }];
    }));
    const state = { name: 'pistol', trigger: false, cooldown: 0, recoil: 0, slide: 0, flash: 0, raise: 0, climb: 0, tracers: [], shots: 0, last: null, yaw: 0, pitch: 0, sway: [0, 0], stride: 0, position: [0, 0] };

    const usable = () => MODES.has(game.mode) && !document.body.matches('.tour,.pho,.cine,.mapon') && !document.querySelector('#map.on');
    const armed = () => state.name && usable();
    const lens = () => {
      const scale = 1 / Math.tan((52 * Math.PI) / 360);
      return [scale / (innerWidth / innerHeight), scale];
    };
    const toWorld = ([x, y, z], w = 1) => {
      const m = game.cam.matrixWorld.elements;
      return [0, 1, 2].map((i) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12] * w);
    };
    const toClip = (point) => {
      const m = game.cam.matrixWorld.elements;
      const d = point.map((value, i) => value - m[i + 12]);
      const view = [0, 4, 8].map((i) => d[0] * m[i] + d[1] * m[i + 1] + d[2] * m[i + 2]);
      const p = game.cam.projectionMatrix.elements;
      return [view[0] * p[0] + view[2] * p[8], view[1] * p[5] + view[2] * p[9], 0, -view[2]];
    };
    const muzzleView = (weapon) => weapon.at.map((value, i) => value + weapon.muzzle[i]);
    const muzzleWorld = (weapon) => {
      const [x, y, z] = muzzleView(weapon);
      const p = game.cam.projectionMatrix.elements;
      const [lx, ly] = lens();
      return toWorld([(x * lx) / p[0], (y * ly) / p[5], z]);
    };

    const fire = () => {
      const weapon = WEAPONS[state.name];
      const from = toWorld([0, 0, 0]);
      const muzzle = muzzleWorld(weapon);
      const hits = Array.from({ length: weapon.pellets ?? 1 }, () => {
        const direction = toWorld([spread(weapon.spread), spread(weapon.spread), -1], 0);
        const length = Math.hypot(...direction);
        const dir = direction.map((value) => value / length);
        const hit = world.trace(from, dir, weapon.range);
        world.impact(hit, dir, weapon);
        state.tracers.push({ from: muzzle, to: hit.point, age: 0 });
        return hit;
      });
      const side = toWorld([1, 0, 0], 0);
      const port = toWorld([weapon.at[0], weapon.at[1] + 0.03, weapon.at[2] - 0.12]);
      game.DB?.emit(1, ...port, side[0] * 2.4, 2.6, side[2] * 2.4, 0.3, 0.011, 0.7, 9.8, 0.9, 0.62, 0.2, 1);
      Object.assign(state, { cooldown: weapon.interval, slide: 1, flash: 1, flashTurn: Math.random() * 3, last: hits.find(({ target }) => target) ?? hits[0], shots: state.shots + 1 });
      state.recoil = Math.min(1.6, state.recoil + 1);
      const climb = weapon.climb * (0.8 + Math.random() * 0.4);
      game.pl.pitch = clamp(game.pl.pitch + climb, -1.5, 1.5);
      game.pl.yaw += spread(weapon.climb * 0.35);
      state.climb += climb * 0.6;
      playShot(weapon);
    };

    const select = (name) => {
      Object.assign(state, { name: state.name === name ? null : name, trigger: false, raise: 0, recoil: 0, flash: 0, cooldown: 0.2 });
    };

    const updateLight = () => {
      const m = game.cam.matrixWorld.elements;
      const { x, y, z } = game.G.uSun.value;
      const { sun, top, bot } = game.cur;
      return {
        sun: [0, 4, 8].map((i) => x * m[i] + y * m[i + 1] + z * m[i + 2]),
        sunColor: sun.map((value) => value * 0.2),
        sky: top.map((value) => value * 0.7 + 0.07),
        earth: bot.map((value) => value * 0.6 + 0.03),
      };
    };

    const flashQuads = (weapon, offset) => {
      const [lx, ly] = lens();
      const center = offset.map((value, i) => value + weapon.muzzle[i]);
      const size = weapon.flash * (0.75 + Math.random() * 0.5);
      return [[1, 0.35], [0.35, 1], [0.6, 0.6]].flatMap(([w, h], i) => {
        const angle = state.flashTurn + i * 0.5;
        const [s, c] = [Math.sin(angle), Math.cos(angle)];
        const corners = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [
          (center[0] + (x * c - y * s) * size) * lx, (center[1] + (x * s + y * c) * size) * ly, 0, -center[2],
        ]);
        return quad(corners, i === 2 ? [1, 0.95, 0.75, state.flash] : [1, 0.6, 0.2, state.flash]);
      });
    };

    const tracerQuads = ({ from, to, age }) => {
      const delta = to.map((value, i) => value - from[i]);
      const length = Math.hypot(...delta);
      const head = Math.min(1, (age * 420 + 6) / length);
      const tail = clamp(((age - 0.035) * 60) / length, 0, head * 0.98);
      const [a, b] = [tail, head].map((t) => toClip(from.map((value, i) => value + delta[i] * t)));
      if (a[3] < 0.05 || b[3] < 0.05) return [];
      const aspect = innerWidth / innerHeight;
      const line = [(b[0] / b[3] - a[0] / a[3]) * aspect, b[1] / b[3] - a[1] / a[3]];
      const size = Math.hypot(...line) || 1;
      const side = (p) => {
        const width = Math.max(0.004, 0.012 / p[3]) * p[3];
        return [(-line[1] / size / aspect) * width, (line[0] / size) * width];
      };
      const [sa, sb] = [side(a), side(b)];
      const move = (p, s, k) => [p[0] + s[0] * k, p[1] + s[1] * k, 0, p[3]];
      return quad([move(a, sa, -1), move(b, sb, -1), move(b, sb, 1), move(a, sa, 1)], [1, 0.8, 0.45, 1 - age / 0.12]);
    };

    let previous = performance.now();
    const frame = (now) => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      people.step();
      const active = Boolean(armed());
      hud.canvas.hidden = hud.aim.hidden = !active;
      hud.label.hidden = !usable() || matchMedia('(pointer:coarse)').matches;
      if (hud.selected !== state.name) {
        hud.selected = state.name;
        hud.changed = now;
        for (const button of hud.label.children) button.classList.toggle('on', button.dataset.weapon === state.name);
      }
      hud.label.classList.toggle('idle', now - hud.changed > 2500);
      if (!active) {
        state.trigger = false;
        state.tracers = [];
        return;
      }
      const weapon = WEAPONS[state.name];
      state.cooldown -= dt;
      if (state.trigger && state.cooldown <= 0) {
        fire();
        if (!weapon.automatic) state.trigger = false;
      }
      const fade = (speed) => Math.exp(-dt * speed);
      state.recoil *= fade(13);
      state.slide *= fade(weapon.pump ?? 24);
      state.flash = state.flash > 0.12 ? state.flash * fade(38) : 0;
      state.raise += (1 - state.raise) * (1 - fade(9));
      const settle = state.climb * (1 - fade(7));
      state.climb -= settle;
      game.pl.pitch -= settle;
      const { yaw, pitch, x, y } = game.pl;
      state.sway = [[yaw, state.yaw], [pitch, state.pitch]].map(([current, before], i) =>
        clamp(state.sway[i] * fade(9) + clamp(current - before, -0.2, 0.2) * 0.12, -0.03, 0.03));
      const walked = Math.min(0.5, Math.hypot(x - state.position[0], y - state.position[1]));
      state.stride += walked * 3.4;
      state.pace = (state.pace ?? 0) * fade(8) + Math.min(1, walked / dt / 3 || 0) * (1 - fade(8));
      Object.assign(state, { yaw, pitch, position: [x, y] });
      const bob = [Math.sin(state.stride) * 0.007 * state.pace, -Math.abs(Math.cos(state.stride)) * 0.008 * state.pace];
      const offset = [
        weapon.at[0] - state.sway[0] + bob[0],
        weapon.at[1] - state.sway[1] + bob[1] - (1 - state.raise) * 0.25,
        weapon.at[2] + state.recoil * weapon.kick,
      ];
      const turn = [state.recoil * weapon.kick * 1.5 - (1 - state.raise) * 0.7, state.sway[0] * 1.5];
      state.tracers = state.tracers.filter((tracer) => (tracer.age += dt) < 0.12);
      renderer.clear();
      renderer.drawGlow(state.tracers.flatMap(tracerQuads));
      renderer.drawWeapon(models[state.name], { offset, turn, slide: state.slide * weapon.slideTravel, lens: lens(), light: updateLight(), flash: state.flash * 3 });
      if (state.flash) renderer.drawGlow(flashQuads(weapon, offset));
    };
    requestAnimationFrame(frame);

    addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.pointerType !== 'mouse' || !document.pointerLockElement || !armed()) return;
      event.stopImmediatePropagation();
      state.trigger = true;
    }, true);
    addEventListener('pointerup', (event) => event.button === 0 && WEAPONS[state.name]?.automatic && (state.trigger = false), true);
    addEventListener('blur', () => (state.trigger = false));
    document.addEventListener('pointerlockchange', () => (state.trigger = false));
    addEventListener('keydown', (event) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.matches?.('input') || !usable()) return;
      const found = Object.entries(WEAPONS).find(([, weapon]) => weapon.key === event.code);
      if (found) select(found[0]);
    });
    let scrolled = 0;
    addEventListener('wheel', (event) => {
      if (!document.pointerLockElement || !usable() || Math.abs(event.deltaY) < 4 || event.timeStamp - scrolled < 160) return;
      scrolled = event.timeStamp;
      const names = Object.keys(WEAPONS);
      const next = names.indexOf(state.name) + Math.sign(event.deltaY);
      select(names[(next + names.length) % names.length]);
    }, { passive: true });
    hud.label.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      button.blur();
      if (button.dataset.weapon !== state.name) select(button.dataset.weapon);
    });
    window.__weapon = { state, select, fire, people };
  };

  const waiting = setInterval(() => {
    if (!window.__spb) return;
    clearInterval(waiting);
    start(window.__spb);
  }, 200);
})();
