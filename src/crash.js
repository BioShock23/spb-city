(() => {
  const GRAVITY = 9.81;
  const SPIN_RESISTANCE = 1.3;
  const RESTITUTION = 0.3;
  const SCRAPE = 0.35;
  const HALF = { length: 2.2, width: 0.95 };
  const CIRCLES = [1.38, 0.46, -0.46, -1.38];
  const RADIUS = 0.84;
  const DRIVER_NOTICES = 1.2;
  const LIMIT = 40;
  const FORGET_DISTANCE = 220;
  const HIDDEN = 1e9;

  const { abs, cos, hypot, max, min, sign, sin } = Math;
  const clamp = (value, low, high) => min(high, max(low, value));
  const toward = (value, amount) => value - sign(value) * min(abs(value), amount);

  const bodies = [];
  const wall = { x: 0, y: 0, vx: 0, vy: 0, w: 0, mass: Infinity };
  let world = null;
  let last = 0;
  let sound = null;
  let lastCrunch = { time: 0, power: 0 };

  const turningArm = (body, px, py, nx, ny) => (body.mass === Infinity ? 0 : (py - body.y) * nx - (px - body.x) * ny);
  const pointVelocity = (body, px, py) => [body.vx + body.w * (py - body.y), body.vy - body.w * (px - body.x)];
  const push = (body, jx, jy, px, py) => {
    if (body.mass === Infinity) return;
    body.vx += jx / body.mass;
    body.vy += jy / body.mass;
    body.w += turningArm(body, px, py, jx, jy) / (body.mass * SPIN_RESISTANCE);
  };
  const response = (body, arm) => (1 + (arm * arm) / SPIN_RESISTANCE) / body.mass;

  const collide = (a, b, nx, ny, px, py) => {
    const [va, vb] = [pointVelocity(a, px, py), pointVelocity(b, px, py)];
    const [dx, dy] = [va[0] - vb[0], va[1] - vb[1]];
    const closing = -(dx * nx + dy * ny);
    if (closing <= 0) return 0;
    const along = (x, y) => response(a, turningArm(a, px, py, x, y)) + response(b, turningArm(b, px, py, x, y));
    const [tx, ty] = [-ny, nx];
    const impulse = ((1 + (closing > 1 ? RESTITUTION : 0)) * closing) / along(nx, ny);
    const drag = clamp(-(dx * tx + dy * ty) / along(tx, ty), -SCRAPE * impulse, SCRAPE * impulse);
    const [jx, jy] = [nx * impulse + tx * drag, ny * impulse + ty * drag];
    push(a, jx, jy, px, py);
    push(b, -jx, -jy, px, py);
    return closing;
  };

  const hearing = (x, y) => {
    const player = window.__spb.pl;
    const [dx, dy] = [x - player.x, y - player.y];
    const distance = hypot(dx, dy);
    return { nearness: 1 / (1 + (max(0, distance - 4) / 16) ** 1.5), side: distance < 2 ? 0 : (dx * cos(player.yaw) - dy * sin(player.yaw)) / distance };
  };

  const speaker = () => {
    const { game } = world;
    if (!game.snd() || !game.ac()) return null;
    return (sound ??= window.__crashSound.createCrashSound(game.ac(), game.out() || game.ac().destination));
  };

  const crunch = (x, y, strength) => {
    const now = performance.now();
    const power = clamp((strength - 1) / 14, 0.04, 1);
    if (now - lastCrunch.time < 110 && power < lastCrunch.power * 1.4) return;
    const place = hearing(x, y);
    if (place.nearness < 0.03) return;
    lastCrunch = { time: now, power };
    speaker()?.hit(power, place);
  };

  const squeal = () => {
    const loudest = max(0, ...bodies.map((body) => {
      if (!body.awake) return 0;
      const sideways = abs(body.vx * cos(body.yaw) - body.vy * sin(body.yaw)) + abs(body.w) * 1.2;
      return clamp((sideways - 1) / 7, 0, 1) * hearing(body.x, body.y).nearness;
    }));
    if (loudest || sound) speaker()?.skid(loudest * 0.5 * (1 - 0.7 * window.__spb.G.uWinter.value));
  };

  const rock = (body, jx, jy) => {
    const [s, c] = [sin(body.yaw), cos(body.yaw)];
    const [forward, right] = [jx * s + jy * c, jx * c - jy * s];
    body.sw[1] = clamp(body.sw[1] - forward * 0.09, -0.7, 0.7);
    body.sw[3] = clamp(body.sw[3] + right * 0.13, -0.9, 0.9);
    body.sw[5] += min(0.5, hypot(forward, right) * 0.05);
  };

  const wreckage = (px, py, height, vx, vy, strength) => {
    const fx = window.__spb?.DB;
    if (!fx || strength < 2) return;
    const power = min(1, strength / 14);
    const [x, y, z] = [px, height + 0.55, -py];
    fx.emit(Math.round(14 + 60 * power), x, y, z, vx * 0.35, 1.6 + 2 * power, -vy * 0.35, 1.5 + 3 * power, 0.032, 1.1, 9.8, 0.72, 0.82, 0.88, 0.9);
    if (strength > 4) fx.emit(Math.round(45 * power), x, y - 0.1, z, vx * 0.5, 1.2, -vy * 0.5, 2.5 + 3 * power, 0.02, 0.45, 6, 4, 1.9, 0.5, 1);
    fx.emit(Math.round(3 + 6 * power), x, y - 0.3, z, vx * 0.15, 0.5, -vy * 0.15, 0.7, 0.35, 0.9, -0.3, 0.42, 0.4, 0.38, 0.1);
  };

  const loosen = (source, extra) => {
    const body = Object.assign(source, { on: 1, vx: 0, vy: 0, w: 0, mass: 0.8, sw: [0, 0, 0, 0, 0, 0], damage: 0, smoke: 0, awake: true, body: true }, extra);
    bodies.push(body);
    if (!world.game.still.includes(body)) world.game.still.push(body);
    return body;
  };

  const hideParked = ({ tile, index }) => {
    const cell = world.game.det.get(tile);
    if (!cell?.park || cell.park[index] === HIDDEN || !(index < cell.park.length)) return;
    cell.park[index] = HIDDEN;
    if (cell.pk) cell.pk[index] = HIDDEN;
    api.version++;
  };

  const loosenParked = (ref) => {
    const { cell, index } = ref;
    const [x, y, turn, color] = cell.park.slice(index, index + 4);
    const home = { tile: world.game.tileOf(cell.o[0] + 250, cell.o[1] + 250), index };
    const body = loosen({ x: cell.o[0] + x, y: cell.o[1] - y, yaw: Math.PI - turn, c: color % 1, z: (color >= 1 ? 0.17 : 0.03) - 0.05, lit: 0 }, { home, grip: 1 });
    hideParked(home);
    return body;
  };

  const loosenTraffic = (car) => {
    const { x, y, z = 0, yaw, v = 0, c, k, big, wide, long } = car;
    const index = world.game.cars.indexOf(car);
    if (index < 0) return null;
    window.__spb.TF.kill(index);
    return loosen({ x, y, z, yaw, c, k, big, wide, long, lit: 1 }, { vx: sin(yaw) * v, vy: cos(yaw) * v, grip: 0.75, driver: true });
  };

  const bodyOf = (ref, closing) => {
    if (ref.body) return ref;
    if (ref.loose) return ref.loose;
    if (ref.cell) return (ref.loose = loosenParked(ref));
    if (world.game.still.includes(ref)) return loosen(ref, { grip: 1 });
    if (ref.bus || ref.cv !== undefined || closing < DRIVER_NOTICES) return null;
    return (ref.loose = loosenTraffic(ref));
  };

  const closingSpeed = (ref, vx, vy, nx, ny) => {
    const speed = ref.body || ref.cell ? 0 : ref.v ?? 0;
    const yaw = ref.yaw ?? 0;
    return -((vx - (ref.vx ?? sin(yaw) * speed)) * nx + (vy - (ref.vy ?? cos(yaw) * speed)) * ny);
  };

  const strikeBody = (a, b, nx, ny, px, py) => {
    const before = [b.vx, b.vy];
    const hit = collide(a, b, nx, ny, px, py);
    if (!hit) return 0;
    b.awake = true;
    b.damage = max(b.damage, hit);
    rock(b, b.vx - before[0], b.vy - before[1]);
    wreckage(px, py, b.z, a.vx, a.vy, hit);
    return hit;
  };

  const blocked = (body) => {
    let touched = false;
    const [s, c] = [sin(body.yaw), cos(body.yaw)];
    for (const offset of CIRCLES) {
      const [cx, cy] = [body.x + s * offset, body.y + c * offset];
      const [kind, dx, dy, ref] = world.press(cx, cy, RADIUS);
      const depth = hypot(dx, dy);
      if (!kind || depth < 1e-5) continue;
      touched = true;
      const [nx, ny] = [dx / depth, dy / depth];
      const step = min(depth, 0.4);
      body.x += nx * step;
      body.y += ny * step;
      const [px, py] = [cx - nx * RADIUS, cy - ny * RADIUS];
      const other = kind === 2 && ref ? bodyOf(ref, closingSpeed(ref, body.vx, body.vy, nx, ny)) : null;
      const before = [body.vx, body.vy];
      const hit = other ? strikeBody(body, other, nx, ny, px, py) : collide(body, wall, nx, ny, px, py);
      if (hit > 1.5) {
        rock(body, body.vx - before[0], body.vy - before[1]);
        if (!other) wreckage(px, py, body.z, body.vx, body.vy, hit);
        crunch(px, py, hit);
      }
    }
    return touched;
  };

  const slide = (body, dt) => {
    const [s, c] = [sin(body.yaw), cos(body.yaw)];
    const game = window.__spb.G;
    const grip = 1 - 0.25 * game.uWet.value - 0.55 * game.uWinter.value;
    const spin = abs(body.w) * 1.2;
    const total = hypot(body.vx, body.vy) + spin + 0.001;
    const forward = toward(body.vx * s + body.vy * c, body.grip * 0.36 * GRAVITY * grip * dt);
    const right = toward(body.vx * c - body.vy * s, (0.5 * GRAVITY * grip * dt * max(0.35, abs(body.vx * c - body.vy * s))) / max(0.35, total));
    body.vx = s * forward + c * right;
    body.vy = c * forward - s * right;
    body.w = toward(body.w, ((2.4 * grip * spin) / total + 0.35) * dt);
  };

  const mowDown = (body, dt) => {
    const people = window.__weapon?.people;
    const speed = hypot(body.vx, body.vy);
    if (!people || speed < 3) return;
    const heading = [body.vx / speed, 0, -body.vy / speed];
    for (const offset of [-0.9, 0, 0.9]) {
      const found = people.trace([body.x - heading[2] * offset, body.z + 0.85, -body.y + heading[0] * offset], heading, 2.1 + speed * dt);
      if (found && !found.target.body) people.hit(found.target, [heading[0], 0.25, heading[2]], clamp(speed / 5, 1.2, 4));
    }
  };

  const move = (body, dt) => {
    const steps = clamp(Math.ceil((hypot(body.vx, body.vy) * dt) / 0.3), 1, 6);
    let touched = false;
    api.self = body;
    world.gather(body.x, body.y, body.z + 0.15, 4);
    for (let i = 0; i < steps; i++) {
      const [x, y] = [body.x, body.y];
      body.x += (body.vx * dt) / steps;
      body.y += (body.vy * dt) / steps;
      body.yaw += (body.w * dt) / steps;
      touched = blocked(body) || touched;
      const ground = world.game.ground(body.x, body.y, body.z + 0.75);
      if (ground === null || abs(ground - 0.15 - body.z) > 0.8) {
        Object.assign(body, { x, y, vx: -body.vx * 0.2, vy: -body.vy * 0.2 });
        break;
      }
      body.z += (ground - 0.15 - body.z) * min(1, (dt / steps) * 12);
    }
    api.self = null;
    mowDown(body, dt);
    slide(body, dt);
    body.awake = touched || hypot(body.vx, body.vy) > 0.04 || abs(body.w) > 0.02;
    if (!body.awake) body.vx = body.vy = body.w = 0;
  };

  const settle = (body, dt) => {
    const steps = Math.ceil(dt / 0.02);
    for (let i = 0; i < steps; i++) for (const [at, stiffness, damping] of [[0, 85, 5], [2, 85, 5], [4, 150, 8]]) {
      body.sw[at + 1] -= (body.sw[at] * stiffness + body.sw[at + 1] * damping) * (dt / steps);
      body.sw[at] = clamp(body.sw[at] + body.sw[at + 1] * (dt / steps), -0.11, 0.11);
    }
    if (body.driver) body.lit = 1 + (performance.now() % 760 < 380 ? 6 : 0);
    if (body.damage < 9) return;
    body.smoke += dt * 9;
    for (; body.smoke > 1; body.smoke--) {
      const [x, z] = [body.x + sin(body.yaw) * 1.6, -(body.y + cos(body.yaw) * 1.6)];
      window.__spb.DB?.emit(1, x, body.z + 1.05, z, 0.15, 0.9, 0.1, 0.35, 0.3 + Math.random() * 0.3, 1.6, -0.5, 0.5, 0.5, 0.5, 0.06);
    }
  };

  const forget = () => {
    const player = window.__spb.pl;
    const distance = (body) => hypot(body.x - player.x, body.y - player.y);
    const farthest = bodies.length > LIMIT ? max(...bodies.map(distance)) : Infinity;
    for (let i = bodies.length - 1; i >= 0; i--) {
      const body = bodies[i];
      const present = world.game.still.indexOf(body);
      if (present >= 0 && distance(body) < min(FORGET_DISTANCE, farthest)) continue;
      if (present >= 0 && body !== world.parked()) world.game.still.splice(present, 1);
      bodies.splice(i, 1);
      body.body = false;
    }
  };

  const api = {
    self: null,
    version: 0,
    bodies,
    connect(links) {
      world = links;
    },
    get world() {
      return world;
    },
    crunch,
    parked: (cell, index) => ({ cell, index }),
    strike(car, ref, vx, vy, nx, ny, px, py) {
      const other = bodyOf(ref, closingSpeed(ref, vx, vy, nx, ny));
      if (!other) return null;
      const player = { x: car.x, y: car.y, vx, vy, w: car.w, mass: 1 };
      const hit = strikeBody(player, other, nx, ny, px, py);
      car.w = clamp(player.w, -5, 5);
      const right = (player.vx - vx) * cos(car.a) - (player.vy - vy) * sin(car.a);
      car.rv += clamp(right * 0.09, -0.6, 0.6);
      return [player.vx, player.vy, hit];
    },
    block(x, y) {
      for (const body of bodies) {
        const [dx, dy] = [x - body.x, y - body.y];
        if (dx * dx + dy * dy > 9) continue;
        const [s, c] = [sin(body.yaw), cos(body.yaw)];
        const [forward, right] = [dx * s + dy * c, dx * c - dy * s];
        const [length, width] = [HALF.length + 0.3 - abs(forward), HALF.width + 0.3 - abs(right)];
        if (length <= 0 || width <= 0) continue;
        const [f, r] = length < width ? [forward + sign(forward || 1) * length, right] : [forward, right + sign(right || 1) * width];
        return [body.x + s * f + c * r, body.y + c * f - s * r];
      }
      return null;
    },
    step() {
      const now = performance.now();
      const dt = min(0.05, (now - last) / 1000);
      if (dt < 0.004) return;
      last = now;
      if (!world || !window.__spb) return;
      squeal();
      if (!bodies.length) return;
      forget();
      for (const body of [...bodies]) {
        if (body.home) hideParked(body.home);
        if (body.awake) move(body, dt);
        settle(body, dt);
      }
    },
  };
  window.__crash = api;
})();
