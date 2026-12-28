(() => {
  const POWER = 7.5;
  const BRAKES = 11;
  const GRIP = 11;
  const RADIUS = 4.4;
  const HOLD = 7;
  const CORNER = { mild: 0.3, sharp: 1.5, fast: 21, slow: 7.5 };
  const AXLES = [1.4, -1.4];

  const { abs, atan2, cos, exp, hypot, max, min, sign, sin, sqrt } = Math;
  const clamp = (value, low, high) => min(high, max(low, value));
  const angle = (value) => atan2(sin(value), cos(value));

  const speeds = ({ vx, vy, yaw }) => {
    const [s, c] = [sin(yaw), cos(yaw)];
    return { along: vx * s + vy * c, across: vx * c - vy * s };
  };

  const walkPath = (points, reach) => {
    let left = reach;
    for (let i = 1; i < points.length; i++) {
      const [from, to] = [points[i - 1].place, points[i].place];
      const length = hypot(to[0] - from[0], to[1] - from[1]);
      if (length < 1e-6) continue;
      const way = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
      if (left <= length || i === points.length - 1) return { place: [from[0] + way[0] * min(left, length), from[1] + way[1] * min(left, length)], way };
      left -= length;
    }
    return { place: points[0].place, way: [0, 1] };
  };

  const cornerSpeed = (points) => {
    let [passed, allowed, before] = [0, Infinity, null];
    for (let i = 1; i < points.length; i++) {
      const [from, to] = [points[i - 1].place, points[i].place];
      const heading = atan2(to[0] - from[0], to[1] - from[1]);
      const turn = before === null ? 0 : abs(angle(heading - before));
      if (turn > CORNER.mild) {
        const share = clamp((turn - CORNER.mild) / (CORNER.sharp - CORNER.mild), 0, 1);
        const speed = CORNER.fast + (CORNER.slow - CORNER.fast) * sqrt(share);
        allowed = min(allowed, sqrt(speed * speed + 2 * 6 * max(0, passed - 5)));
      }
      passed += hypot(to[0] - from[0], to[1] - from[1]);
      before = heading;
    }
    return allowed;
  };

  const dodge = (points, obstacles, reach, room, wish, current) => {
    const marks = [];
    for (const { x, y, size } of obstacles) {
      let [passed, best] = [0, null];
      for (let i = 1; i < points.length && passed < reach; i++) {
        const [from, to] = [points[i - 1].place, points[i].place];
        const length = hypot(to[0] - from[0], to[1] - from[1]) || 1e-6;
        const way = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
        const along = (x - from[0]) * way[0] + (y - from[1]) * way[1];
        const side = (x - from[0]) * way[1] - (y - from[1]) * way[0];
        if (along > -2 && along < length + 2 && abs(side) < 12 && (!best || abs(side) < abs(best.side))) best = { side, along: passed + along };
        passed += length;
      }
      if (best && best.along > 1 && best.along < reach) marks.push({ ...best, size });
    }
    let choice = { offset: clamp(wish, -room, room), cost: Infinity };
    for (let offset = -room; offset <= room + 0.01; offset += max(0.5, room / 5)) {
      let cost = abs(offset - wish) * 0.12 + abs(offset - current) * 0.1;
      for (const { side, along, size } of marks) cost += clamp((size + 1.3 - abs(side - offset)) / 0.8, 0, 1) * (2.5 - (along / reach) * 1.5);
      if (cost < choice.cost) choice = { offset, cost };
    }
    return choice.offset;
  };

  const follow = (body, points, offset, ceiling) => {
    const { along } = speeds(body);
    const reach = clamp(4.5 + abs(along) * 0.45, 6, 22);
    const { place, way } = walkPath(points, reach);
    const aim = [place[0] + way[1] * offset, place[1] - way[0] * offset];
    return { aim, speed: min(ceiling, cornerSpeed(points)) };
  };

  const drive = (body, { aim, speed, back = false, yaw = null }, dt) => {
    const { along, across } = speeds(body);
    const [dx, dy] = [aim[0] - body.x, aim[1] - body.y];
    const turn = angle((yaw ?? atan2(dx, dy)) - body.yaw);
    const wanted = back ? -4.5 : abs(turn) > 1.3 ? min(speed, 5.5) : speed;
    const limit = wanted * along < 0 || abs(wanted) < abs(along) ? BRAKES : POWER * clamp(1.25 - abs(along) / 60, 0.4, 1);
    const next = along + clamp(wanted - along, -limit * dt, limit * dt);
    const reach = max(5, hypot(dx, dy));
    const bend = abs(turn) > 1.4 || back || yaw !== null ? sign(turn) / RADIUS : (2 * sin(turn)) / reach;
    const rate = min(abs(next) / RADIUS, GRIP / max(3, abs(next)));
    const spin = clamp(abs(next) * clamp(bend, -1 / RADIUS, 1 / RADIUS), -rate, rate);
    const w = body.w + (spin - body.w) * (1 - exp(-dt * HOLD));
    const slide = across * exp(-dt * 4.5);
    const heading = body.yaw + w * dt * 0.5;
    const [s, c] = [sin(heading), cos(heading)];
    return { vx: s * next + c * slide, vy: c * next - s * slide, w, push: (next - along) / max(dt, 0.004), lean: spin * next };
  };

  const keepOnRoad = (body, nearest, dt) => {
    let worst = null;
    for (const offset of AXLES) {
      const [x, y] = [body.x + sin(body.yaw) * offset + body.vx * dt, body.y + cos(body.yaw) * offset + body.vy * dt];
      const found = nearest(x, y);
      if (found && found.outside > 0 && (!worst || found.outside > worst.outside)) worst = { ...found, offset, inward: [(found.place[0] - x) / found.away, (found.place[1] - y) / found.away] };
    }
    if (!worst) return null;
    const { inward, outside, offset } = worst;
    const moving = body.vx * inward[0] + body.vy * inward[1];
    const pull = max(0, min(5, outside * 6) - moving);
    const right = [cos(body.yaw), -sin(body.yaw)];
    return {
      vx: body.vx + inward[0] * pull,
      vy: body.vy + inward[1] * pull,
      w: body.w + clamp((inward[0] * right[0] + inward[1] * right[1]) * sign(offset) * min(1, outside + 0.3) * 6 * dt, -0.3, 0.3),
    };
  };

  window.__policeDriver = { speeds, walkPath, cornerSpeed, dodge, follow, drive, keepOnRoad };
})();
