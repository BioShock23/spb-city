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

  const createDash = () => {
    const style = document.createElement('style');
    style.textContent = `#dash{position:fixed;right:28px;bottom:28px;z-index:1;display:none;align-items:flex-end;gap:16px;color:#fff;font:600 13px/1 system-ui,sans-serif;text-shadow:0 1px 4px rgba(0,0,0,.7);pointer-events:none}
#dash.on{display:flex}#dash.in .r{display:none}#dash b{order:1;min-width:34px;font-size:46px;line-height:.8;text-align:center;color:#ffce54}#dash .r{width:150px}#dash .v{margin-bottom:9px;font-size:46px;line-height:.8;text-align:right;font-variant-numeric:tabular-nums}#dash .v small{font-size:12px;opacity:.75;margin-left:6px}
#dash .t{height:4px;border-radius:2px;background:rgba(255,255,255,.28);overflow:hidden}#dash .t i{display:block;height:100%;width:100%;transform-origin:0 50%;background:#fff}#dash.hot .t i{background:#ff3b30}#dash.hot b{color:#ff6257}
body:is(.pho,.cine,.mapon,.bare,.hid,.gpon) #dash{display:none}@media(pointer:coarse){#dash{right:12px;bottom:auto;top:120px}#dash .r{width:96px}#dash b,#dash .v{font-size:30px}}`;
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
  let handbrake = false;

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
    get view() {
      return view;
    },
    drive(car, dt, { cap, ...input }) {
      this.car = car;
      if (input.handbrake && !handbrake) engine?.handbrake();
      handbrake = Boolean(input.handbrake);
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
    nextView: () => (camera.view = (camera.view + 1) % VIEWS.length),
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
      if (on && ac) engine ??= window.__carSound.createCarSound(ac, out || ac.destination);
      if (!vehicle.on) engine?.stop();
      if (!dt || !on || !ac || !vehicle.on) {
        engine?.mute();
        drive.state.events.length = 0;
        return;
      }
      engine.start();
      const car = vehicle.D;
      for (const event of drive.state.events.splice(0)) engine.shift(event);
      const { slipRear, slipFront, spin } = drive.state;
      const slide = max(slipFront, handbrake ? slipRear / 0.6 : clamp((abs(car.vl) - 2.2) / 3, 0, 1));
      engine.update({ rpm: car.rpm, load: car.thr, speed: hypot(car.v, car.vl), slide, spin, braking: car.brk > 0, wet: window.__spb?.G.uWet.value ?? 0, honk, inside: this.inside });
    },
  };

  addEventListener('keydown', (event) => {
    if (event.code !== 'KeyL' || event.repeat || event.target.matches?.('input') || window.__spb?.mode !== 'car') return;
    window.__car.nextView();
  });
})();
