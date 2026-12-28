(() => {
  const AXLES = { front: 1.21, rear: -1.21 };
  const TRACK = 0.66;
  const SKIDS = 900;
  const VIEWS = [
    { inside: true, distance: 5.6, height: 1.2 },
    { distance: 5.6, height: 1.2 },
    { distance: 8.4, height: 1.5 },
  ];

  const { abs, cos, exp, hypot, max, min, PI, sin } = Math;
  const clamp = (value, low, high) => min(high, max(low, value));
  const approach = (dt, rate) => 1 - exp(-dt * rate);
  const minus = (a, b) => a.map((value, i) => value - b[i]);
  const skidVertex = `
in vec3 position;in vec2 aT;uniform mat4 uVP;out vec3 vP;out vec2 vT;
void main(){vP=position;vT=aT;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);gl_Position.z-=.00002*gl_Position.w+.0004;}`;

  const skidFragment = `
in vec3 vP;in vec2 vT;out vec4 O;
void main(){float a=vT.x*(1.-smoothstep(45.,60.,uTime-vT.y));if(a<.01)discard;O=vec4(fog(lit(vec3(.012),vec3(0,1,0),vP,1.,1.),vP),a);}`;

  const createView = ({ add, Geometry, Attribute }) => {
    const marks = new Geometry();
    marks.instanceCount = 1;
    marks.setAttribute('position', new Attribute(new Float32Array(SKIDS * 12), 3));
    marks.setAttribute('aT', new Attribute(new Float32Array(SKIDS * 8), 2));
    marks.setIndex(Array.from({ length: SKIDS }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
    const skids = add(marks, skidVertex, skidFragment, {}, '', { transparent: true, depthWrite: false, noShadow: true, refl: false, ro: 3 });

    let next = 0;
    const tails = [null, null, null, null];
    return {
      marks,
      skid(wheel, point, side, strength, time) {
        const edges = [point.map((value, i) => value + side[i] * 0.12), point.map((value, i) => value - side[i] * 0.12)];
        const tail = tails[wheel];
        if (!strength) {
          tails[wheel] = null;
          return;
        }
        if (tail && hypot(...minus(point, tail.point)) < 0.22) return;
        if (tail && hypot(...minus(point, tail.point)) < 4) {
          const { position: places, aT } = marks.attributes;
          places.array.set([...tail.edges[0], ...tail.edges[1], ...edges[1], ...edges[0]], next * 12);
          aT.array.set([tail.strength, time, tail.strength, time, strength, time, strength, time], next * 8);
          places.needsUpdate = aT.needsUpdate = true;
          next = (next + 1) % SKIDS;
        }
        tails[wheel] = { point, edges, strength };
      },
    };
  };

  const createEngine = (context, output) => {
    const now = () => context.currentTime;
    const gain = (value, target) => {
      const node = context.createGain();
      node.gain.value = value;
      node.connect(target);
      return node;
    };
    const filter = (type, frequency, q, target) => {
      const node = context.createBiquadFilter();
      Object.assign(node, { type });
      node.frequency.value = frequency;
      node.Q.value = q;
      node.connect(target);
      return node;
    };
    const master = gain(0, output);
    const exhaust = gain(1, master);
    const tone = filter('lowpass', 900, 0.8, exhaust);
    const howl = filter('peaking', 1150, 1.1, tone);
    howl.gain.value = 5;
    const shaper = context.createWaveShaper();
    shaper.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i - 512) / 512) * 3.2) * 0.8);
    shaper.connect(howl);
    const drive = gain(0.3, shaper);

    const wave = (phase) => {
      const loud = { 1: 0.05, 2: 0.07, 3: 0.4, 4: 0.09, 5: 0.12, 6: 1, 7: 0.16, 8: 0.08, 9: 0.42, 10: 0.08, 11: 0.1, 12: 0.6, 15: 0.24, 18: 0.36, 21: 0.12, 24: 0.2, 30: 0.12, 36: 0.08 };
      const [real, imag] = [new Float32Array(40), new Float32Array(40)];
      for (const [order, level] of Object.entries(loud)) {
        real[order] = level * cos(order * order * phase);
        imag[order] = level * sin(order * order * phase);
      }
      return context.createPeriodicWave(real, imag);
    };
    const cylinders = [0.7, 1.9].map((phase, i) => {
      const node = context.createOscillator();
      node.setPeriodicWave(wave(phase));
      node.detune.value = i ? 7 : 0;
      node.connect(drive);
      node.start();
      return node;
    });

    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const hiss = (type, frequency, q) => {
      const level = gain(0, master);
      const band = filter(type, frequency, q, level);
      const source = context.createBufferSource();
      Object.assign(source, { buffer: noise, loop: true });
      source.connect(band);
      source.start(0, Math.random() * 2);
      return { level: level.gain, frequency: band.frequency };
    };
    const intake = hiss('bandpass', 700, 0.8);
    const road = hiss('lowpass', 260, 0.6);
    const wind = hiss('bandpass', 900, 0.5);
    const scrub = hiss('bandpass', 1000, 5);
    const squealLevel = gain(0, master);
    const squealBand = filter('bandpass', 1050, 2.4, squealLevel);
    const squeal = [780, 1013, 1190].map((frequency) => {
      const node = context.createOscillator();
      Object.assign(node, { type: 'sawtooth' });
      node.frequency.value = frequency;
      node.connect(squealBand);
      node.start();
      return { node, frequency };
    });
    const horn = gain(0, master);
    const hornTone = filter('lowpass', 2200, 0.7, horn);
    for (const frequency of [415, 523]) {
      const node = context.createOscillator();
      Object.assign(node, { type: 'sawtooth' });
      node.frequency.value = frequency;
      node.connect(hornTone);
      node.start();
    }

    const bang = (frequency, level, duration, delay = 0) => {
      const start = now() + delay;
      const loudness = gain(0, master);
      const band = filter('lowpass', frequency, 1.4, loudness);
      const source = context.createBufferSource();
      source.buffer = noise;
      loudness.gain.setValueAtTime(level, start);
      loudness.gain.exponentialRampToValueAtTime(0.0008, start + duration);
      source.connect(band);
      source.start(start, Math.random() * 1.5, duration + 0.05);
    };

    let throttle = 0;
    const set = (param, value, time = 0.03) => param.setTargetAtTime(value, now(), time);
    return {
      shift({ kind, rpm, throttle: load }) {
        const start = now();
        const level = exhaust.gain;
        level.cancelScheduledValues(start);
        if (kind === 'up') {
          level.setTargetAtTime(0.22, start, 0.008);
          level.setTargetAtTime(1.35, start + 0.085, 0.012);
          level.setTargetAtTime(1, start + 0.15, 0.07);
          bang(420 + rpm * 0.12, 0.12 + 0.5 * load * clamp(rpm / 6000, 0.2, 1), 0.13, 0.07);
          bang(150, 0.5 * load + 0.08, 0.1, 0.075);
        } else {
          level.setTargetAtTime(0.6, start, 0.012);
          level.setTargetAtTime(1.3, start + 0.05, 0.02);
          level.setTargetAtTime(1, start + 0.16, 0.07);
          bang(300, 0.12, 0.09, 0.03);
        }
      },
      update({ rpm, load, speed, slip, spin, wet, honk }) {
        if (throttle > 0.6 && load < 0.35 && rpm > 3800) for (let i = 0; i < 4; i++) bang(500 + Math.random() * 900, 0.1 + Math.random() * 0.16, 0.05, 0.05 + Math.random() * 0.55);
        throttle = load;
        const pitch = rpm / 120;
        const high = clamp(rpm / 6800, 0, 1);
        for (const node of cylinders) set(node.frequency, pitch, 0.015);
        set(master.gain, 0.38, 0.08);
        set(drive.gain, 0.16 + 0.34 * load + 0.12 * high);
        set(tone.frequency, 420 + high * 1900 + load * (700 + high * 2600));
        set(howl.frequency, 800 + high * 700);
        set(intake.frequency, 350 + rpm * 0.14);
        set(intake.level, 0.02 + 0.1 * load * high);
        set(road.level, min(0.16, speed * 0.006));
        set(wind.frequency, 500 + speed * 22);
        set(wind.level, min(0.09, speed * speed * 0.00006));
        const cry = clamp((max(slip, spin * 0.8) - 0.2) / 0.35, 0, 1) * clamp((speed + spin * 6) / 6, 0, 1);
        set(squealLevel.gain, cry * 0.1 * (1 - wet * 0.8), 0.05);
        set(scrub.level, cry * (0.35 + wet * 0.3), 0.05);
        for (const { node, frequency } of squeal) set(node.frequency, frequency * (0.86 + speed * 0.006 + Math.random() * 0.03), 0.04);
        set(horn.gain, honk ? 0.16 : 0, 0.012);
      },
      mute: () => set(master.gain, 0, 0.08),
    };
  };

  const createDash = () => {
    const style = document.createElement('style');
    style.textContent = `#dash{position:fixed;right:186px;bottom:18px;z-index:5;display:none;align-items:flex-end;gap:14px;padding:10px 16px 12px;border-radius:12px;background:rgba(18,21,25,.62);color:#fff;font:600 13px/1 system-ui,sans-serif;pointer-events:none}
#dash.on{display:flex}#dash.in{padding:9px 9px 11px}#dash.in .r{display:none}#dash b{font-size:44px;line-height:.85;min-width:28px;text-align:center;color:#ffce54}#dash .r{width:170px}#dash .v{font-size:26px;margin-bottom:8px;font-variant-numeric:tabular-nums}#dash .v small{font-size:12px;opacity:.7;margin-left:5px}
#dash .t{height:8px;border-radius:4px;background:rgba(255,255,255,.16);overflow:hidden}#dash .t i{display:block;height:100%;width:100%;transform-origin:0 50%;background:#fff}#dash.hot .t i{background:#ff3b30}#dash.hot b{color:#ff6257}
body:is(.pho,.cine,.mapon,.bare,.hid) #dash{display:none}@media(max-width:820px){#dash{right:12px;bottom:auto;top:120px;padding:8px 10px}#dash .r{width:96px}#dash b{font-size:32px}}`;
    const root = Object.assign(document.createElement('div'), { id: 'dash' });
    root.innerHTML = '<b></b><div class="r"><div class="v"><span></span><small>км/ч</small></div><div class="t"><i></i></div></div>';
    document.body.append(style, root);
    const [gear, speed, bar] = ['b', '.v span', '.t i'].map((query) => root.querySelector(query));
    return {
      show(car, inside) {
        root.classList.add('on');
        root.classList.toggle('in', inside);
        root.classList.toggle('hot', car.rpm > 5400);
        gear.textContent = car.ge < 0 ? 'R' : car.ge;
        speed.textContent = Math.round(hypot(car.v, car.vl) * 3.6);
        bar.style.transform = `scaleX(${clamp(car.rpm / 6800, 0, 1).toFixed(3)})`;
      },
      hide: () => root.classList.remove('on'),
    };
  };

  const drive = window.__drive.createDrive();
  const camera = { view: 0, distance: VIEWS[0].distance, height: VIEWS[0].height, shake: 0 };
  let view = null;
  let engine = null;
  let dash = null;
  let smoke = 0;

  const wheelPoints = (car) => {
    const [s, c] = [sin(car.a), cos(car.a)];
    return [[TRACK, AXLES.front], [-TRACK, AXLES.front], [TRACK, AXLES.rear], [-TRACK, AXLES.rear]].map(([x, f]) => [car.x + s * f + c * x, car.g + 0.015, -(car.y + c * f - s * x)]);
  };

  const leaveTraces = (car, dt) => {
    const game = window.__spb;
    if (!view || !game) return;
    const { slipRear, slipFront, spin } = drive.state;
    const speed = hypot(car.v, car.vl);
    const time = game.G.uTime.value;
    const wet = game.G.uWet.value;
    const side = [cos(car.a), 0, sin(car.a)];
    const points = wheelPoints(car);
    points.forEach((point, i) => {
      const slip = i < 2 ? slipFront * 0.7 : slipRear;
      const strength = speed > 1.5 || spin > 0.5 ? clamp((slip - 0.24) * 2, 0, 0.72) * (1 - wet * 0.7) : 0;
      view.skid(i, point, side, strength, time);
    });
    const burn = clamp((slipRear - 0.3) * 2.2, 0, 1) * clamp((speed + spin * 5) / 6, 0, 1) * (1 - wet * 0.6);
    smoke += burn * dt * 170;
    for (; smoke > 1; smoke--) {
      const point = points[2 + (Math.random() < 0.5 ? 0 : 1)];
      const shade = 0.42 + Math.random() * 0.16;
      game.DB?.emit(1, point[0], point[1] + 0.12, point[2], sin(car.a) * car.v * 0.12, 0.7, -cos(car.a) * car.v * 0.12, 0.7, 0.35 + Math.random() * 0.5, 0.7 + Math.random() * 0.9, -0.7, shade, shade, shade, 0.018 + burn * 0.026);
    }
  };

  const runOver = (car, dt) => {
    const people = window.__weapon?.people;
    const speed = hypot(car.v, car.vl);
    if (!people || speed < 4) return;
    const [s, c] = [sin(car.a), cos(car.a)];
    const heading = [(s * car.v + c * car.vl) / speed, 0, -(c * car.v - s * car.vl) / speed];
    for (const offset of [-0.7, 0, 0.7]) {
      const from = [car.x - heading[2] * offset, car.g + 0.7, -car.y + heading[0] * offset];
      const found = people.trace(from, heading, 2.1 + speed * dt);
      if (!found || found.target.body) continue;
      people.hit(found.target, [heading[0], 0.25, heading[2]], clamp(speed / 5, 1.5, 4));
      window.__spb.SN.hit('melon', 0.8);
      car.v *= 0.96;
    }
  };

  window.__car = {
    car: null,
    state: drive.state,
    createEngine,
    get view() {
      return view;
    },
    drive(car, dt, { cap, ...input }) {
      this.car = car;
      if (!car.v && !car.vl && !car.w && !car.thr) drive.reset();
      const room = cap - abs(car.v);
      const before = car.a;
      drive.step(car, dt, { ...input, throttle: input.throttle * clamp(room, 0, 1), brake: max(input.brake, room < -0.5 ? 0.5 : 0) });
      runOver(car, dt);
      leaveTraces(car, dt);
      return car.a - before;
    },
    heading: (car) => clamp(drive.state.angle * (VIEWS[camera.view].inside ? 0.45 : 0.72), -0.6, 0.6) * (abs(car.v) > 3 ? 1 : 0),
    frame(kit, vehicle) {
      view ??= createView(kit);
      window.__crash.step();
      if (!vehicle.on) dash?.hide();
    },
    draw(car) {
      (dash ??= createDash()).show(car, this.inside);
    },
    get inside() {
      return Boolean(VIEWS[camera.view].inside);
    },
    get follow() {
      return this.inside ? 1 : 0.5;
    },
    get pitch() {
      return this.inside ? -0.09 : -0.13;
    },
    camera(car, place, player, dt = 1 / 60) {
      const target = VIEWS[camera.view];
      const speed = hypot(car.v, car.vl);
      camera.distance += (target.distance * (1 + min(0.16, speed * 0.004)) - camera.distance) * approach(dt, 6);
      camera.height += (target.height - camera.height) * approach(dt, 6);
      const [s, c] = [sin(player.yaw), cos(player.yaw)];
      const game = window.__spb;
      const level = cos(player.pitch);
      let reach = camera.distance;
      for (let step = 1; game && step < camera.distance + 0.5; step += 0.5) {
        if (!game.inB(car.x - s * step * level, car.y - c * step * level)) continue;
        reach = max(1.2, step - 0.9);
        break;
      }
      place.x = car.x - s * reach * level;
      place.z = -(car.y - c * reach * level);
      place.y = max(car.g + 0.35, car.g + camera.height + car.h * 0.4 - sin(player.pitch) * reach);
      return [0, 0];
    },
    sound(vehicle, dt, honk, { ac, out, on }) {
      if (!dt || !on || !ac || !vehicle.on) {
        engine?.mute();
        drive.state.events.length = 0;
        return;
      }
      engine ??= createEngine(ac, out || ac.destination);
      const car = vehicle.D;
      for (const event of drive.state.events.splice(0)) engine.shift(event);
      const { slipRear, slipFront, spin } = drive.state;
      engine.update({ rpm: car.rpm, load: car.thr, speed: hypot(car.v, car.vl), slip: max(slipRear, slipFront * 0.6), spin, wet: window.__spb?.G.uWet.value ?? 0, honk });
    },
  };

  addEventListener('keydown', (event) => {
    if (event.code !== 'KeyL' || event.repeat || event.target.matches?.('input') || window.__spb?.mode !== 'car') return;
    camera.view = (camera.view + 1) % VIEWS.length;
  });
})();
