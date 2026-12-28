(() => {
  const MODES = new Set(['walk', 'roof', 'top', 'boat']);
  const RANGE = 350;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const spread = (amount) => (Math.random() - 0.5) * 2 * amount;

  const smooth = (value) => value * value * (3 - 2 * value);
  const track = (keys, time) => {
    const next = keys.findIndex(([at]) => at > time);
    if (next === 0) return keys[0][1];
    if (next < 0) return keys[keys.length - 1][1];
    const [[start, from], [end, to]] = [keys[next - 1], keys[next]];
    const part = smooth((time - start) / (end - start));
    return from.map((value, i) => value + (to[i] - value) * part);
  };

  const REST = [0, 0, 0];
  const RELOAD_LOOK = [-0.03, 0.03, 0.035];
  const HIDDEN = [-0.08, -0.5, 0.1];
  const { PUMP_TIME } = window.__reloads;
  const { VIEWS, WALK, createAim, eyePlace, reticleAt, mix } = window.__aim;

  const models = window.__weaponModels;
  const WEAPONS = {
    pistol: {
      key: 'Digit1', title: 'Пистолет', build: models.pistol, automatic: false, interval: 0.14, capacity: 15, reserve: 60, boltLocks: true,
      at: [0.1, -0.105, -0.36], turn: [0, 0.03, 0], muzzle: [0, 0.024, -0.12], slideTravel: 0.03, climb: 0.011, spread: 0.002, flash: 0.075, port: [0.014, 0.03, -0.01], toss: 0.85, smoke: { heat: 0.4, puffs: 3 }, punch: 5, force: 2,
      hand: HIDDEN, grip: [-0.004, -0.1, 0.06], grab: REST, reload: window.__reloads.pistol,
    },
    rifle: {
      key: 'Digit2', title: 'AR-15', build: models.rifle, automatic: true, interval: 0.08, capacity: 30, reserve: 120, boltLocks: true,
      at: [0.105, -0.125, -0.4], turn: [0.015, 0.05, 0], muzzle: [0, 0.017, -0.35], slideTravel: 0.04, climb: 0.0065, spread: 0.006, flash: 0.12, port: [0.02, 0.03, -0.02], toss: 1.1, smoke: { heat: 0.16, puffs: 2 }, punch: 8, force: 3,
      hand: REST, grip: [0, -0.04, -0.17], grab: window.__reloads.RIFLE_GRAB, reload: window.__reloads.rifle,
    },
    shotgun: {
      key: 'Digit3', title: 'Дробовик', build: models.shotgun, automatic: false, interval: 0.8, capacity: 7, reserve: 28, pellets: 9, range: 50, falloff: [8, 22], pump: true,
      at: [0.125, -0.135, -0.46], turn: [0, 0.03, 0], muzzle: [0, 0.04, -0.28], slideTravel: 0.07, climb: 0.03, spread: 0.045, flash: 0.17, port: [0.02, 0.025, 0.06], toss: 0.75, smoke: { heat: 0.9, puffs: 9 }, punch: 3, force: 2.6,
      hand: REST, grip: [0, -0.022, -0.17], grab: [0, -0.005, 0.18], reload: window.__reloads.shotgun,
    },
  };
  const CRATE_MAGAZINES = 2;

  const ICONS = {
    pistol: '<svg viewBox="0 0.0 150 115.3"><path fill-rule="evenodd" d="M103.7 0L123.4 0.8L123.4 10L133.8 10L138.4 31.6L147.3 38.9L147.3 44.3L136.1 47L134.2 58.2L144.2 84.1L149.6 108.7L141.1 108.7L141.1 115.3L104.1 115.3L97.2 69.4L86.4 69.4L86.4 65.2L95.2 61.3L92.9 47.4L86.4 47L84.4 51.7L84.4 53.6L80.2 53.6L78.3 47L63.2 47L59.8 49.7L59.8 53.6L61.3 53.6L61.3 65.6L76.3 67.1L76.3 71.3L53.2 69.8L53.2 68.3L47.4 68.3L45.9 66.3L19.3 66.3L16.6 69L8.5 69L6.6 67.9L7.7 30.1L0 30.1L0 18.1L11.2 18.5L13.9 10L19.7 10L21.2 14.3L96.4 14.3L96.4 10.8L98.3 8.9L103.3 8.9L103.3 0z"/></svg>',
    rifle: '<svg viewBox="0 0.0 150 58.6"><path fill-rule="evenodd" d="M73.7 0L80.6 0L80.7 3.4L82.1 4.9L82.1 9.9L82.7 9.9L82.7 10.3L92.6 10.3L92.6 9.4L96.2 9.4L96.2 10.3L101.1 10.3L101.1 10.8L103.6 10.8L103.9 13.1L150 12.7L150 39.1L144.1 39.1L144.1 34.7L137 28.8L135.3 29.1L127.9 22.2L127.3 22.2L127.3 22.8L124.9 22.8L124.9 22.2L123.3 22.2L123.3 21.6L122 21.6L122 16.6L103.9 16.4L103.9 23.9L101.2 25.5L99.9 27.4L99.9 32.5L103.9 42.8L104.9 46.9L104.4 50.6L94.1 50.5L93.9 48.4L94.4 46.5L92.4 35.2L90.3 35.7L82 35.7L79.6 35.3L78.2 48.8L76.3 57.5L75.7 58.5L62.4 55.3L64.1 46.4L65.4 34.7L65.4 32.7L63.9 32.5L63.9 30.5L64.8 30.1L64.8 23.4L62.8 22.7L62.5 20.7L57.7 20.7L57.7 22.4L40.2 22.4L39 23.7L39.6 31.5L39.2 34.8L38.9 35.3L34.1 35.3L33.5 33L34 23.8L32.8 22.4L16.5 22.4L16.5 19.1L0 19.3L0 14.6L16.5 14.8L16.5 10.3L18.1 10.3L18.1 9.2L19 9.2L19.1 4L20.6 4L20.6 8.6L20.8 9.2L21.7 9.2L21.7 10.3L27.1 10.3L27.1 7L30.1 6.5L34.3 6.5L35.6 6.9L35.6 7.6L37.1 7.7L37.1 9.1L35.6 9.2L35.6 10.3L68.4 10.3L68.4 9.6L66.4 8.9L65.9 7.8L66.2 6.1L66.5 5.5L67.8 4.9L71 4.9L72.8 3.6L73.6 2.3L73.6 0zM133.2 18.3L133.2 19.1L141.9 24.6L141.9 18.3L133.3 18.3zM80.3 28.1L80.3 32.9L80.6 33.6L83.1 34.5L88.9 34.5L91.2 32.4L91.2 30.6L91.2 29.6L90.1 28.1L87.8 28.1L88 31.7L86.8 31.7L86.8 30.1L85.5 28.1L80.4 28.1z"/></svg>',
    shotgun: '<svg viewBox="0 -3.7 150 44.0"><path fill-rule="evenodd" d="M87.4 0L93.8 0.3L93.8 5.4L112.4 5.4L121.3 6.9L131 11.3L141.2 19.4L149.5 32.1L149.6 33.8L148.5 34.8L140.4 36.4L137.5 35.9L133 28.9L125.6 22.9L118.2 22.2L116.6 25.8L115.2 25.8L114.2 23.3L113.1 23.2L112.8 25.7L111.4 25.7L109.7 22.5L107.8 22.5L105.7 23.4L104.9 25.8L103.5 25.8L100.9 22L80.8 22L75.5 22L75.5 21.5L55.2 21.5L53.2 22L53.2 20.9L50.1 20.9L50.1 23.5L45.5 23.9L26.4 24.4L25.7 23.9L20.9 24.3L18.2 24.2L17.5 23.7L8.8 23.5L8.8 22.3L5.3 22.3L5.3 14.1L0 14.1L0 6.8L75.5 6.8L75.5 5.4L85 5.4L85.3 3.1L87.3 2.9L87.3 0z"/></svg>',
  };

  const CRATE_ICON = '<svg viewBox="0 0 28 24"><path d="M2 3h24v5H2zM3 10h22v12H3zM8 12v8h2v-8zm5 0v8h2v-8zm5 0v8h2v-8z" fill-rule="evenodd"/></svg>';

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
       uniform vec3 offset, turn, shift, twist, pivot; uniform vec2 lens; out vec3 n, c, p;
       vec3 rotate(vec3 v, vec3 by){ float s=sin(by.z), k=cos(by.z); v=vec3(v.x*k-v.y*s, v.x*s+v.y*k, v.z);
         s=sin(by.x); k=cos(by.x); v=vec3(v.x, v.y*k-v.z*s, v.y*s+v.z*k);
         s=sin(by.y); k=cos(by.y); return vec3(v.x*k+v.z*s, v.y, -v.x*s+v.z*k); }
       void main(){ p=rotate(rotate(position-pivot, twist)+pivot+shift, turn)+offset; n=rotate(rotate(normal, twist), turn); c=color;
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
    const smoke = program(
      `layout(location=0) in vec4 position; layout(location=1) in vec4 color; layout(location=2) in vec2 corner;
       out vec4 c; out vec2 q; void main(){ c=color; q=corner; gl_Position=position; }`,
      window.__smoke.SHADER,
    );
    const reticle = program(
      `layout(location=0) in vec4 position; layout(location=1) in vec4 color; layout(location=2) in vec2 corner;
       out vec4 c; out vec2 q; void main(){ c=color; q=corner; gl_Position=position; }`,
      window.__aim.SHADER,
    );
    const softness = gl.getUniformLocation(smoke, 'soft');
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
      ['offset', 'turn', 'shift', 'twist', 'pivot', 'lens', 'sun', 'sunColor', 'sky', 'earth', 'flash'].map((name) => [name, gl.getUniformLocation(solid, name)]),
    );
    const glowBuffer = buffer(null, [4, 4, 2]);
    const drawBlended = (data, hidden = false) => {
      if (!data.length) return;
      gl[hidden ? 'enable' : 'disable'](gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(glowBuffer.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, glowBuffer.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 10);
    };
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
      drawWeapon(model, { offset, turn, parts, lens, light, flash }) {
        gl.useProgram(solid);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        const u = solidUniforms;
        gl.uniform3fv(u.offset, offset);
        gl.uniform3fv(u.turn, turn);
        gl.uniform2fv(u.lens, lens);
        gl.uniform3fv(u.sun, light.sun);
        gl.uniform3fv(u.sunColor, light.sunColor);
        gl.uniform3fv(u.sky, light.sky);
        gl.uniform3fv(u.earth, light.earth);
        gl.uniform1f(u.flash, flash);
        for (const [name, part] of Object.entries(parts)) {
          if (!part) continue;
          const { shift = REST, turn: twist = REST, pivot = REST } = part;
          gl.uniform3fv(u.shift, shift);
          gl.uniform3fv(u.twist, twist);
          gl.uniform3fv(u.pivot, pivot);
          gl.bindVertexArray(model[name].vao);
          gl.drawArrays(gl.TRIANGLES, 0, model[name].count);
        }
      },
      drawSmoke(data, soft) {
        gl.useProgram(smoke);
        gl.uniform1f(softness, soft ? 1 : 0);
        drawBlended(data);
      },
      drawReticle(data) {
        gl.useProgram(reticle);
        drawBlended(data, true);
      },
      drawGlow(data, hidden) {
        gl.useProgram(glow);
        drawBlended(data, hidden);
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
      trace(from, dir, range = RANGE, { people: living = true } = {}) {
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
        const person = living ? people.trace(from, dir, distance) : null;
        const hit = living ? bodyAlong(from, dir, person?.distance ?? distance) : null;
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
    let sound = null;
    const prepare = () => {
      const { ac: context, out } = game.SN;
      if (context && out) sound ??= window.__gunSound.createGunSound(context, out);
    };
    const play = (step, weapon, loudness, pan) => {
      prepare();
      if (sound && game.SN.on !== false && game.SN.ac.state === 'running') sound.play(step, weapon, loudness, pan);
    };
    return { prepare, play };
  };

  const createHud = () => {
    const style = document.createElement('style');
    style.textContent = `#gun{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
      ${window.__hipfire.STYLE}
      #arms{position:fixed;z-index:1;right:24px;bottom:28px;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
      #arms button{display:flex;align-items:center;gap:10px;padding:0;color:#fff;opacity:.5;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7));transition:opacity .2s}
      #arms svg{display:block;height:28px;fill:currentColor;transition:height .16s ease-out}#arms kbd{width:10px;font:600 12px/1 system-ui,sans-serif;text-align:center}
      #arms button.on{opacity:1}#arms button.on svg{height:44px}#arms button.on kbd{color:#ffce54}#arms.idle button:not(.on){opacity:.28}.gpon #arms{display:none}
      #ammo{display:flex;align-items:baseline;gap:7px;margin-right:20px;color:#fff;font:600 17px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px rgba(0,0,0,.75)}
      #ammo b{font-size:38px;font-weight:700;letter-spacing:-.02em}#ammo span{opacity:.7}#ammo.low b,#ammo.none span{color:#ff6a4d;opacity:1}#ammo.fill b{opacity:.45}#ammo[hidden]{display:none}
      #crate{position:fixed;z-index:1;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:4px;color:#ffce54;font:600 13px/1 system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none}
      #crate svg{height:22px;fill:currentColor;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}
      #gun[hidden],#aim[hidden],#arms[hidden],#crate[hidden],:is(.bare,.pho,.tour,.cine,.mapon,.menu) #crate,:is(.bare,.pho,.tour,.cine,.mapon) :is(#gun,#aim,#arms){display:none}`;
    document.head.append(style);
    const add = (tag, id) => Object.assign(document.createElement(tag), { id, hidden: true });
    const [canvas, aim, label, ammo, crate] = [add('canvas', 'gun'), add('div', 'aim'), add('div', 'arms'), add('div', 'ammo'), add('div', 'crate')];
    label.innerHTML = Object.entries(WEAPONS).map(([name, { title }], i) => `<button data-weapon="${name}" aria-label="${title}">${ICONS[name]}<kbd>${i + 1}</kbd></button>`).join('');
    label.prepend(ammo);
    aim.innerHTML = window.__hipfire.MARKS;
    ammo.innerHTML = '<b></b><span></span>';
    crate.innerHTML = `${CRATE_ICON}<span></span>`;
    document.getElementById('snap').after(canvas, aim, label, crate);
    return { canvas, aim, label, ammo, crate, buttons: label.querySelectorAll('button') };
  };

  const start = (game) => {
    const hud = createHud();
    const renderer = createRenderer(hud.canvas);
    if (!renderer) return;
    const people = window.__createPeople(game);
    const world = createWorld(game, people);
    const sound = createSound(game);
    const smoke = window.__smoke.createSmoke();
    const sprint = window.__sprint.createSprint();
    const hipfire = window.__hipfire.createHipfire();
    const shells = window.__createShells(game, { onLand: (name, loudness) => sound.play('casing', name, loudness) });
    const meshes = Object.fromEntries(Object.entries(WEAPONS).map(([name, weapon]) => {
      return [name, Object.fromEntries(Object.entries(weapon.build()).map(([part, data]) => [part, renderer.upload(data)]))];
    }));
    const ammo = Object.fromEntries(Object.entries(WEAPONS).map(([name, { capacity, reserve }]) => [name, { loaded: capacity, reserve }]));
    const state = { name: 'pistol', trigger: false, cooldown: 0, recoil: window.__createRecoil('pistol'), slide: 0, flash: 0, raise: 0, climb: 0, rise: 0, tracers: [], dropped: [], held: null, handTurn: REST, shots: 0, last: null, yaw: 0, pitch: 0, sway: [0, 0], tapped: false, position: [0, 0], reload: null, tilt: REST, lift: REST, hand: REST, pumped: Infinity, locked: false, waiting: null, aiming: false, aim: createAim() };

    const usable = () => MODES.has(game.mode) && !document.body.matches('.tour,.pho,.cine,.mapon,.dead') && !document.querySelector('#map.on');
    const armed = () => state.name && usable();
    const breadth = () => clamp((innerWidth / innerHeight - 0.45) / 0.75, 0, 1);
    const lens = () => {
      const scale = (0.75 + 0.25 * breadth()) / Math.tan((52 * Math.PI) / 360);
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
    const rotate = ([x, y, z], [pitch, yaw, roll]) => {
      const [rx, ry] = [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll)];
      const [py, pz] = [ry * Math.cos(pitch) - z * Math.sin(pitch), ry * Math.sin(pitch) + z * Math.cos(pitch)];
      return [rx * Math.cos(yaw) + pz * Math.sin(yaw), py, -rx * Math.sin(yaw) + pz * Math.cos(yaw)];
    };
    const applyRecoil = (recoil, offset, steady) => {
      const { sight, kick } = VIEWS[state.name];
      const strength = 1 + (kick - 1) * state.aim.value;
      const pivot = mix(recoil.pivot, sight, state.aim.value);
      const turn = recoil.turn().map((value, i) => value * strength + steady[i]);
      const [before, after] = [steady, turn].map((angles) => rotate(pivot, angles));
      return { turn, offset: recoil.shift().map((value, i) => offset[i] + value * strength + before[i] - after[i]) };
    };
    const muzzleView = (weapon, offset = weapon.at, turn = weapon.turn) => rotate(weapon.muzzle, turn).map((value, i) => value + offset[i]);
    const seenAt = ([x, y, z]) => {
      const p = game.cam.projectionMatrix.elements;
      const [lx, ly] = lens();
      return toWorld([(x * lx) / p[0], (y * ly) / p[5], z]);
    };
    const muzzleWorld = (weapon, offset, turn) => seenAt(muzzleView(weapon, offset, turn));

    const barrel = (turn) => toWorld(rotate([0, 0, -1], turn), 0);
    const drawSmoke = ({ sky, sunColor }) => {
      const color = sky.map((value, i) => {
        const light = value * 2.2 + sunColor[i] * 2;
        return (light / (1 + light)) ** (1 / 2.2);
      });
      const view = { toClip, zoom: game.cam.projectionMatrix.elements[5], aspect: innerWidth / innerHeight };
      renderer.drawSmoke(window.__smoke.puffQuads(smoke.state.puffs, view, color), true);
      renderer.drawSmoke(window.__smoke.wispQuads(smoke.state.wisps, view, color), false);
    };

    const eject = (weapon) => {
      const { offset, turn } = state.held ?? { offset: weapon.at, turn: weapon.turn };
      const at = seenAt(rotate(weapon.port, turn).map((value, i) => value + offset[i]));
      const [right, up, back] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((axis) => toWorld(rotate(axis, turn), 0));
      const [aside, above, behind] = [2.3, 1.7, 0.35].map((speed) => speed * weapon.toss * (0.8 + Math.random() * 0.4));
      shells.add(state.name, { at, speed: right.map((value, i) => value * aside + up[i] * above + back[i] * behind), yaw: game.pl.yaw });
    };

    const canReload = () => {
      const { loaded, reserve } = ammo[state.name];
      return !state.reload && reserve > 0 && loaded < WEAPONS[state.name].capacity;
    };

    const reload = () => {
      if (!armed() || !canReload()) return;
      const weapon = WEAPONS[state.name];
      const store = ammo[state.name];
      const move = (count) => {
        const moved = Math.min(count, store.reserve, weapon.capacity - store.loaded);
        store.loaded += moved;
        store.reserve -= moved;
      };
      const plan = { dry: store.loaded === 0, count: Math.min(weapon.capacity - store.loaded, store.reserve), load: () => move(weapon.pump ? 1 : weapon.capacity) };
      Object.assign(state, { trigger: false, reload: { ...weapon.reload(plan), plan, time: 0 } });
    };

    const pull = () => {
      const { loaded, reserve } = ammo[state.name];
      if (state.reload && WEAPONS[state.name].pump && loaded > 0) {
        const chambering = state.reload.plan.dry;
        Object.assign(state, { reload: null, cooldown: chambering ? PUMP_TIME : 0.12 });
        if (chambering) {
          state.pumped = 0;
          sound.play('pump', state.name);
        }
      }
      if (state.reload) return;
      Object.assign(state, { trigger: true, tapped: false });
      if (loaded > 0) return;
      state.trigger = false;
      sound.play('dry');
      if (reserve > 0) reload();
    };

    const takeStep = ({ sound: name, nudge, load, unlock, pump, drop }, plan) => {
      if (name) sound.play(name, state.name);
      if (nudge) state.recoil.nudge(nudge);
      if (load) plan.load();
      if (unlock) state.locked = false;
      if (pump) state.pumped = 0;
      if (drop && state.held) state.dropped.push({ ...drop, ...state.held, name: state.name, age: 0 });
    };

    const stepReload = (dt) => {
      const { reload: current } = state;
      if (!current) return;
      current.time += dt;
      while (current.steps.length && current.steps[0].at <= current.time) takeStep(current.steps.shift(), current.plan);
      if (current.time >= current.duration) state.reload = null;
    };

    const stepPump = (dt) => {
      const before = state.pumped;
      state.pumped += dt;
      if (before === 0) state.recoil.pump('pull');
      if (state.waiting !== null && (state.waiting -= dt) <= 0) {
        Object.assign(state, { waiting: null, pumped: 0 });
        sound.play('pump', state.name);
      } else if (before < PUMP_TIME * 0.3 && state.pumped >= PUMP_TIME * 0.3 && !state.reload) eject(WEAPONS[state.name]);
      if (before < PUMP_TIME * 0.5 && state.pumped >= PUMP_TIME * 0.5) state.recoil.pump('push');
    };

    const slideShift = (weapon) => {
      if (weapon.pump) return track([[0, [0]], [PUMP_TIME * 0.35, [1]], [PUMP_TIME * 0.5, [1]], [PUMP_TIME, [0]]], state.pumped)[0];
      return state.locked ? 1 : state.slide;
    };

    const placeParts = (weapon) => {
      const slide = { shift: [0, 0, slideShift(weapon) * weapon.slideTravel] };
      const place = state.reload ? state.reload.pose(state.reload.time).magazine : weapon.pump ? 'none' : 'fitted';
      const free = weapon.pump && place === 'none' && Math.hypot(...state.hand) < 0.02;
      const hand = { shift: free ? state.hand.map((value, i) => value + slide.shift[i]) : state.hand, turn: state.handTurn, pivot: weapon.grip };
      const magazine = {
        none: null,
        fitted: {},
        held: { shift: state.hand.map((value, i) => value - weapon.grab[i]), turn: state.handTurn, pivot: weapon.grip.map((value, i) => value + weapon.grab[i]) },
      }[place];
      return { frame: {}, slide, magazine, hand: state.hand[1] < -0.45 ? null : hand };
    };

    const freeHand = ({ grip }, offset, turn, phase) => {
      const free = sprint.hand(phase);
      const gripped = rotate(grip.map((value, i) => value + state.hand[i]), turn).map((value, i) => value + offset[i]);
      return {
        offset: mix(gripped, free.at, sprint.raise),
        turn: mix(turn.map((value, i) => value + state.handTurn[i]), free.turn, sprint.raise),
        parts: { hand: { shift: grip.map((value) => -value) } },
      };
    };

    const dropped = ({ name, offset, turn, velocity, spin, age }) => ({
      model: meshes[name],
      offset: offset.map((value, i) => value + velocity[i] * age - (i === 1 ? 4.9 * age * age : 0)),
      turn,
      parts: { magazine: { turn: spin.map((value) => value * age), pivot: WEAPONS[name].grip.map((value, i) => value + WEAPONS[name].grab[i]) } },
    });

    const refill = () => {
      const wanting = Object.entries(WEAPONS).filter(([name, { reserve }]) => ammo[name].reserve < reserve);
      for (const [name, { capacity, reserve }] of wanting) ammo[name].reserve = Math.min(reserve, ammo[name].reserve + capacity * CRATE_MAGAZINES);
      if (wanting.length) sound.play('pickup');
      return wanting.length > 0;
    };
    const supplies = window.__createAmmo(game, { mesh: window.__weaponModels.crate(), onPickup: refill });

    const drawAmmo = (weapon) => {
      hud.ammo.hidden = !weapon;
      if (!weapon) return;
      const { loaded, reserve } = ammo[state.name];
      const text = `${loaded}/${reserve}/${Boolean(state.reload)}/${state.name}`;
      if (hud.text === text) return;
      hud.text = text;
      hud.ammo.children[0].textContent = loaded;
      hud.ammo.children[1].textContent = `/ ${reserve}`;
      hud.ammo.classList.toggle('low', loaded <= weapon.capacity * 0.25);
      hud.ammo.classList.toggle('none', reserve === 0);
      hud.ammo.classList.toggle('fill', Boolean(state.reload));
    };

    const drawCrateMark = (weapon) => {
      const store = ammo[state.name];
      const crate = weapon && game.mode === 'walk' && store.reserve < weapon.capacity ? supplies.nearest() : null;
      const [x, y, , depth] = crate ? toClip([crate.x, crate.height + 0.75, -crate.y]) : [0, 0, 0, 0];
      hud.crate.hidden = !crate;
      if (!crate) return;
      const behind = depth < 0.1;
      const across = behind ? Math.sign(x || 1) * 0.8 : clamp(x / depth, -0.8, 0.8);
      const up = behind ? -0.2 : clamp(y / depth, -0.75, 0.75);
      hud.crate.style.transform = `translate(${((across + 1) / 2) * innerWidth}px,${((1 - up) / 2) * innerHeight}px) translate(-50%,-100%)`;
      hud.crate.children[1].textContent = `${Math.round(supplies.distance(crate))} м`;
    };

    const unharmed = (hits, [full, none]) => {
      const force = new Map();
      for (const { target, distance } of hits)
        if (target && !target.body) force.set(target.man, (force.get(target.man) ?? 0) + clamp((none - distance) / (none - full), 0, 1));
      return new Set([...force].filter(([, sum]) => sum < 1).map(([man]) => man));
    };

    const coneNow = () => {
      const [hip, aimed] = [hipfire.cone(state.name), WEAPONS[state.name].spread * VIEWS[state.name].spread];
      return hip + (aimed - hip) * state.aim.value;
    };

    const drawCrosshair = () => {
      hud.aim.style.opacity = clamp(1 - state.aim.value * 2, 0, 1) * clamp(1 - sprint.carry, 0, 1);
      hud.aim.style.setProperty('--gap', `${(coneNow() * game.cam.projectionMatrix.elements[5] * innerHeight / 2).toFixed(1)}px`);
    };

    const fire = () => {
      const weapon = WEAPONS[state.name];
      const store = ammo[state.name];
      if (store.loaded <= 0) return;
      store.loaded--;
      const from = toWorld([0, 0, 0]);
      const { offset, turn } = state.held ?? { offset: weapon.at, turn: weapon.turn };
      const muzzle = muzzleWorld(weapon, offset, turn);
      const cone = coneNow();
      const hits = Array.from({ length: weapon.pellets ?? 1 }, () => {
        const direction = toWorld([...window.__hipfire.scatter(cone), -1], 0);
        const length = Math.hypot(...direction);
        const dir = direction.map((value) => value / length);
        const hit = world.trace(from, dir, weapon.range);
        state.tracers.push({ from: muzzle, to: hit.point, age: 0 });
        return { ...hit, dir };
      });
      const survivors = weapon.falloff ? unharmed(hits, weapon.falloff) : new Set();
      const shot = new Set(hits.filter(({ target }) => target && !target.body).map(({ target }) => target.man));
      if (shot.size) window.__police?.witness(shot, survivors);
      for (const { dir, ...hit } of hits) {
        const { target } = hit;
        if (survivors.has(target?.man)) people.panic([target.x, 0, target.z]);
        else world.impact(target ? { ...hit, target: { ...target, body: target.body ?? people.fallen.get(target.man) } } : hit, dir, weapon);
      }
      if (weapon.pump) state.waiting = store.loaded > 0 ? 0.24 : null;
      else eject(weapon);
      state.locked = Boolean(weapon.boltLocks) && store.loaded === 0;
      Object.assign(state, { cooldown: weapon.interval, slide: 1, flash: 1, flashTurn: Math.random() * 3, last: hits.find(({ target }) => target) ?? hits[0], shots: state.shots + 1 });
      state.recoil.shot();
      sprint.interrupt();
      hipfire.shot(state.name);
      smoke.shot(muzzle, barrel(turn), weapon.smoke);
      const climb = weapon.climb * (0.8 + Math.random() * 0.4);
      state.rise += climb;
      game.pl.yaw += spread(weapon.climb * 0.35);
      sound.play('shot', state.name);
    };

    const select = (name) => {
      Object.assign(state, { name: state.name === name ? null : name, trigger: false, raise: 0, recoil: window.__createRecoil(name), flash: 0, climb: 0, rise: 0, cooldown: 0.2, reload: null, waiting: null, pumped: Infinity, tilt: REST, lift: REST });
      state.locked = Boolean(WEAPONS[state.name]?.boltLocks) && ammo[state.name].loaded === 0;
      Object.assign(state, { hand: WEAPONS[state.name]?.hand ?? REST, handTurn: REST, dropped: [] });
      state.aim.reset();
      hipfire.reset();
      smoke.cool();
      if (state.name) sound.play('raise', state.name);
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

    const flashQuads = (weapon, offset, turn) => {
      const [lx, ly] = lens();
      const center = muzzleView(weapon, offset, turn);
      const size = weapon.flash * (1 - 0.45 * state.aim.value) * (0.75 + Math.random() * 0.5);
      return [[1, 0.35], [0.35, 1], [0.6, 0.6]].flatMap(([w, h], i) => {
        const angle = state.flashTurn + i * 0.5;
        const [s, c] = [Math.sin(angle), Math.cos(angle)];
        const corners = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [
          (center[0] + (x * c - y * s) * size) * lx, (center[1] + (x * s + y * c) * size) * ly, -center[2] * 1.002 - 0.02, -center[2],
        ]);
        return quad(corners, i === 2 ? [1, 0.95, 0.75, state.flash] : [1, 0.6, 0.2, state.flash]);
      });
    };

    const reticleQuad = (offset, turn) => {
      const view = VIEWS[state.name];
      const center = rotate(view.sight, turn).map((value, i) => value + offset[i]);
      const at = reticleAt(view, center, rotate([0, 0, -1], turn), state.aim.value);
      if (!at) return [];
      const [lx, ly] = lens();
      const { size, dot, ring } = view.reticle;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [(at[0] + x * size) * lx, (at[1] + y * size) * ly, -at[2] * 1.002 - 0.02, -at[2]]);
      return quad(corners, [dot, ring, 0, 1]);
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
      sound.prepare();
      shells.step(dt);
      const active = Boolean(armed());
      hud.canvas.hidden = hud.aim.hidden = !active;
      hud.label.hidden = !usable() || matchMedia('(pointer:coarse)').matches;
      if (hud.selected !== state.name) {
        hud.selected = state.name;
        hud.changed = now;
        for (const button of hud.buttons) button.classList.toggle('on', button.dataset.weapon === state.name);
      }
      hud.label.classList.toggle('idle', now - hud.changed > 2500);
      const weapon = active ? WEAPONS[state.name] : null;
      supplies.step(usable);
      drawAmmo(weapon);
      drawCrateMark(weapon);
      if (!active) {
        Object.assign(state, { trigger: false, aiming: false, tracers: [], reload: null });
        state.aim.reset();
        smoke.clear();
        return;
      }
      state.cooldown -= dt;
      stepReload(dt);
      stepPump(dt);
      if (ammo[state.name].loaded === 0 && state.cooldown < -0.15 && canReload()) reload();
      if (state.trigger && state.cooldown <= 0 && !state.reload && sprint.ready) {
        fire();
        if (!weapon.automatic || !ammo[state.name].loaded || state.tapped) state.trigger = false;
      }
      const fade = (speed) => Math.exp(-dt * speed);
      state.recoil.step(dt);
      state.aim.step(VIEWS[state.name], state.aiming && !state.reload && state.raise > 0.6, dt);
      const aim = state.aim.value;
      const loose = 1 - aim * 0.8;
      state.slide *= fade(24);
      const pose = state.reload ? state.reload.pose(state.reload.time) : { gun: { shift: REST, turn: REST }, hand: { shift: weapon.hand, turn: REST } };
      const approach = (current, target, speed) => current.map((value, i) => value + (target[i] - value) * (1 - fade(speed)));
      state.tilt = approach(state.tilt, pose.gun.turn, 24);
      state.lift = approach(state.lift, pose.gun.shift, 24);
      state.hand = approach(state.hand, pose.hand.shift, 45);
      state.handTurn = approach(state.handTurn, pose.hand.turn, 45);
      state.flash = state.flash > 0.12 ? state.flash * fade(38) : 0;
      state.raise += (1 - state.raise) * (1 - fade(9));
      const rise = state.rise * (1 - fade(45));
      const settle = state.climb * (1 - fade(7));
      state.rise -= rise;
      state.climb += rise * 0.6 - settle;
      game.pl.pitch = clamp(game.pl.pitch + rise - settle, -1.5, 1.5);
      const { yaw, pitch, x, y } = game.pl;
      state.sway = [[yaw, state.yaw], [pitch, state.pitch]].map(([current, before], i) =>
        clamp(state.sway[i] * fade(9) + clamp(current - before, -0.2, 0.2) * 0.12, -0.03, 0.03));
      const walked = Math.min(1, Math.hypot(x - state.position[0], y - state.position[1]));
      const speed = walked / dt || 0;
      sprint.step(dt, { speed, reloading: Boolean(state.reload) });
      hipfire.step(state.name, dt, { speed, air: game.mode === 'walk' && game.pl.air });
      drawCrosshair();
      const phase = game.pl.bob || 0;
      const calm = state.pace * clamp(1 - sprint.carry, 0, 1);
      state.pace = (state.pace ?? 0) * fade(8) + Math.min(1, walked / dt / 3 || 0) * (1 - fade(8));
      Object.assign(state, { yaw, pitch, position: [x, y] });
      const bob = [Math.sin(phase * 2) * 0.007 * calm, -Math.abs(Math.cos(phase * 2)) * 0.008 * calm];
      const carried = sprint.place(state.name, weapon, phase);
      const beside = carried.at[0] * (0.25 + 0.75 * breadth());
      const place = mix([beside, carried.at[1], carried.at[2]], eyePlace(VIEWS[state.name]), aim);
      const held = [
        place[0] + (bob[0] - state.sway[0]) * loose,
        place[1] + (bob[1] - state.sway[1]) * loose - (1 - state.raise) * 0.25,
        place[2],
      ].map((value, i) => value + state.lift[i]);
      const steady = [(state.raise - 1) * 0.7, state.sway[0] * 1.5 * loose, 0].map((value, i) => value + carried.turn[i] * (1 - aim) + state.tilt[i]);
      const { offset, turn } = applyRecoil(state.recoil, held, steady);
      state.held = { offset, turn };
      smoke.step(dt, muzzleWorld(weapon, offset, turn), barrel(turn));
      state.dropped = state.dropped.filter((item) => (item.age += dt) < 0.8);
      state.tracers = state.tracers.filter((tracer) => (tracer.age += dt) < 0.12);
      renderer.clear();
      renderer.drawGlow(state.tracers.flatMap(tracerQuads));
      const view = { lens: lens(), light: updateLight(), flash: state.flash * 3 };
      drawSmoke(view.light);
      const { hand, ...parts } = placeParts(weapon);
      renderer.drawWeapon(meshes[state.name], { offset, turn, parts, ...view });
      const support = sprint.raise > 0.01 ? freeHand(weapon, offset, turn, phase) : hand && { offset, turn, parts: { hand } };
      if (support) renderer.drawWeapon(meshes[state.name], { ...support, ...view });
      renderer.drawReticle(reticleQuad(offset, turn));
      for (const { model, ...placed } of state.dropped.map(dropped)) renderer.drawWeapon(model, { ...placed, ...view });
      if (state.flash) renderer.drawGlow(flashQuads(weapon, offset, turn), aim > 0.5);
    };
    requestAnimationFrame(frame);

    const letGo = () => {
      if (WEAPONS[state.name]?.automatic) Object.assign(state, sprint.ready ? { trigger: false } : { tapped: true });
    };
    addEventListener('pointerdown', (event) => {
      if ((event.button === 0 || event.button === 2) && event.pointerType === 'mouse' && document.pointerLockElement && armed()) event.stopImmediatePropagation();
    }, true);
    addEventListener('mousedown', (event) => {
      if (!document.pointerLockElement || !armed()) return;
      if (event.button === 0) pull();
      if (event.button === 2) state.aiming = true;
    }, true);
    addEventListener('mouseup', (event) => {
      if (event.button === 0) letGo();
      if (event.button === 2) state.aiming = false;
    }, true);
    addEventListener('contextmenu', (event) => document.pointerLockElement && event.preventDefault(), true);
    const release = () => Object.assign(state, { trigger: false, aiming: false });
    addEventListener('blur', release);
    document.addEventListener('pointerlockchange', release);
    addEventListener('keydown', (event) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.matches?.('input') || !usable()) return;
      const found = Object.entries(WEAPONS).find(([, weapon]) => weapon.key === event.code);
      if (found) select(found[0]);
    });
    addEventListener('keydown', (event) => {
      if (event.code !== 'KeyR' || event.ctrlKey || event.metaKey || event.altKey || event.target.matches?.('input') || document.body.matches('.menu') || !armed()) return;
      event.stopImmediatePropagation();
      if (!event.repeat) reload();
    }, true);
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
    const lookSpeed = () => (armed() ? 1 - VIEWS[state.name].zoom * state.aim.value : 1);
    const walkSpeed = () => (armed() ? 1 - (1 - WALK) * state.aim.value : 1);
    const running = (wanted, forward) => sprint.ask(wanted, forward, Boolean(armed()) && (state.aiming || state.trigger));
    window.__gunView = (pitch, yaw, roll, camera) => {
      if (!armed()) return [pitch, yaw, roll];
      const { turn, zoom } = state.recoil.view();
      camera.fov *= (1 + zoom) * lookSpeed();
      const jolt = sprint.look(game.pl.bob || 0);
      return [pitch, yaw, roll].map((value, i) => value + jolt[i] + turn[i] * (1 - 0.35 * state.aim.value) + state.tilt[i] * RELOAD_LOOK[i]);
    };
    window.__weapon = { weapons: WEAPONS, icons: ICONS, usable, release: letGo, lookSpeed, walkSpeed, running, sprint, hipfire, coneNow, state, smoke, shells, ammo, supplies, world, sound, select, fire, pull, reload, people };
  };

  const waiting = setInterval(() => {
    if (!window.__spb) return;
    clearInterval(waiting);
    start(window.__spb);
  }, 200);
})();
