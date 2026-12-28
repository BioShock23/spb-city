(() => {
  const PAINT = [0.27, 0.007, 0.009];
  const DARK = [0.012, 0.012, 0.014];
  const TIRE = [0.016, 0.016, 0.018];
  const RIM = [0.2, 0.205, 0.215];
  const GLASS = [0.012, 0.016, 0.02];
  const LAMP = [0.3, 0.32, 0.35];
  const REAR_LAMP = [0.1, 0.002, 0.004];
  const MATTE = 0;
  const LACQUER = 1;
  const MIRROR = 2;
  const METAL = 3;
  const HEADLIGHT = 4;
  const TAILLIGHT = 5;
  const AXLES = { front: 1.25, rear: -1.2 };
  const TRACK = 0.79;
  const WHEEL_RADIUS = 0.34;
  const ARCH = 0.385;
  const SKIDS = 900;
  const INSTRUMENT = 6;
  const TRIM = [0.02, 0.02, 0.022];
  const LEATHER = [0.045, 0.026, 0.016];
  const GLOVE = [0.03, 0.022, 0.018];
  const MARKING = [0.75, 0.75, 0.7];
  const NEEDLE = [0.9, 0.09, 0.02];
  const EYE = [-0.36, 1.115, -0.34];
  const STEERING = { center: [-0.36, 0.775, 0.17], tilt: 0.38, radius: 0.185, ratio: 2.6 };
  const DIAL = { y: 0.922, f: 0.34, sweep: 2.2 };
  const TACHOMETER = { x: -0.36, radius: 0.066 };
  const SPEEDOMETER = { x: -0.232, radius: 0.052 };
  const VIEWS = [
    { inside: true, distance: 5.9, height: 1.15 },
    { distance: 5.9, height: 1.15 },
    { distance: 8.6, height: 1.5 },
    { hood: true, distance: 1, height: 1.02 },
  ];

  const { abs, cos, exp, hypot, max, min, PI, sin, sign } = Math;
  const clamp = (value, low, high) => min(high, max(low, value));
  const approach = (dt, rate) => 1 - exp(-dt * rate);
  const minus = (a, b) => a.map((value, i) => value - b[i]);
  const along = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (v) => {
    const length = hypot(...v) || 1;
    return v.map((value) => value / length);
  };

  const createShape = () => {
    const data = { position: [], normal: [], color: [], part: [] };
    let part = 0;
    const triangle = (a, b, c, color, material) => {
      const normal = cross(minus(b, a), minus(c, a));
      if (hypot(...normal) < 1e-7) return;
      const n = unit(normal);
      for (const [x, y, f] of [a, b, c]) {
        data.position.push(x, y, -f);
        data.normal.push(n[0], n[1], -n[2]);
        data.color.push(...color, material);
        data.part.push(part);
      }
    };
    const quad = (a, b, c, d, color, material = MATTE) => {
      triangle(a, b, c, color, material);
      triangle(a, c, d, color, material);
    };
    const fan = (points, color, material = MATTE) => {
      for (let i = 1; i < points.length - 1; i++) triangle(points[0], points[i], points[i + 1], color, material);
    };
    const both = (draw) => [1, -1].forEach((side) => draw(side, ([x, y, f]) => [x * side, y, f]));
    const inset = (corners, [u0, u1, v0, v1], lift, color, material) => {
      const [a, b, c, d] = corners;
      const at = (u, v) => along(along(a, b, u), along(d, c, u), v);
      const middle = at(0.5, 0.5);
      let normal = unit(cross(minus(c, a), minus(d, b)));
      if (normal[0] * middle[0] + normal[1] * (middle[1] - 0.6) + normal[2] * middle[2] * 0.2 < 0) normal = normal.map((value) => -value);
      const place = (u, v) => at(u, v).map((value, i) => value + normal[i] * lift);
      quad(place(u0, v0), place(u1, v0), place(u1, v1), place(u0, v1), color, material);
    };
    const frame = ([a, b, c, d], [u0, u1, v0, v1], color) => {
      const at = (u, v) => along(along(a, b, u), along(d, c, u), v);
      const patch = (l, r, b0, t0) => quad(at(l, b0), at(r, b0), at(r, t0), at(l, t0), color);
      patch(0, u0, 0, 1);
      patch(u1, 1, 0, 1);
      patch(u0, u1, 0, v0);
      patch(u0, u1, v1, 1);
    };
    const box = ([x, y, f], [w, h, l], color, material = MATTE) => {
      const at = (sx, sy, sf) => [x + (sx * w) / 2, y + (sy * h) / 2, f + (sf * l) / 2];
      for (const s of [-1, 1]) {
        quad(at(s, -1, -1), at(s, 1, -1), at(s, 1, 1), at(s, -1, 1), color, material);
        quad(at(-1, s, -1), at(1, s, -1), at(1, s, 1), at(-1, s, 1), color, material);
        quad(at(-1, -1, s), at(1, -1, s), at(1, 1, s), at(-1, 1, s), color, material);
      }
    };
    return { data, quad, fan, both, inset, frame, box, use: (index) => (part = index) };
  };

  const bodyStations = () => {
    const arch = (center) => [-ARCH, -ARCH, -0.27, 0, 0.27, ARCH, ARCH].map((offset, i) => ({
      f: center - offset,
      bottom: i === 0 || i === 6 ? 0.2 : WHEEL_RADIUS + Math.sqrt(max(0, ARCH ** 2 - offset ** 2)),
    }));
    const outline = [
      [2.27, 0.3, 0.5, 0.57, 0.52, 0.5, 0.36, 0.525, 0.535],
      [2.14, 0.24, 0.68, 0.77, 0.71, 0.595, 0.5, 0.595, 0.605],
      [1.93, 0.21, 0.76, 0.86, 0.8, 0.7, 0.53, 0.655, 0.67],
      [1.64, 0.2, 0.8, 0.895, 0.83, 0.79, 0.53, 0.72, 0.735],
      [1.25, 0.2, 0.8, 0.905, 0.84, 0.86, 0.54, 0.795, 0.815],
      [0.85, 0.2, 0.8, 0.9, 0.83, 0.89, 0.6, 0.86, 0.88],
      [0.1, 0.2, 0.8, 0.895, 0.8, 0.905, 0.72, 0.905, 0.905],
      [-0.55, 0.2, 0.82, 0.915, 0.82, 0.915, 0.72, 0.915, 0.915],
      [-0.9, 0.2, 0.84, 0.95, 0.88, 0.915, 0.7, 0.91, 0.91],
      [-1.2, 0.2, 0.84, 0.965, 0.9, 0.9, 0.66, 0.88, 0.89],
      [-1.6, 0.2, 0.84, 0.95, 0.89, 0.85, 0.62, 0.815, 0.83],
      [-1.92, 0.24, 0.8, 0.915, 0.85, 0.775, 0.6, 0.75, 0.76],
      [-2.12, 0.28, 0.76, 0.86, 0.8, 0.7, 0.56, 0.69, 0.7],
      [-2.22, 0.32, 0.7, 0.79, 0.74, 0.56, 0.5, 0.56, 0.56],
    ];
    const at = (f) => {
      const i = max(1, outline.findIndex((row) => row[0] <= f));
      const [a, b] = [outline[i - 1], outline[i]];
      return along(a, b, (a[0] - f) / (a[0] - b[0]));
    };
    const arches = [...arch(AXLES.front), ...arch(AXLES.rear)];
    const plain = outline.filter(([f]) => abs(f - AXLES.front) > ARCH && abs(f - AXLES.rear) > ARCH).map(([f, bottom]) => ({ f, bottom }));
    return [...plain, ...arches]
      .map((station, order) => ({ ...station, order }))
      .sort((a, b) => b.f - a.f || a.order - b.order)
      .map(({ f, bottom }) => {
        const [, , w0, w1, w2, y2, w3, y3, y4] = at(f);
        const arched = bottom > 0.33;
        return [[arched ? w1 - 0.02 : w0, bottom, f], [w1, max(0.55, bottom + 0.04), f], [w2, y2, f], [w3, y3, f], [0, y4, f]];
      });
  };

  const buildInterior = (shape, [cowl, brow, roof, rear, tail, end]) => {
    const { quad, fan, both, frame, box, use } = shape;
    const low = (station) => along(station.base, station.top, 0.1);
    const high = (station) => along(station.base, station.top, 0.9);
    both((side, flip) => {
      const face = (points, color) => quad(...points.map(flip), color);
      frame([cowl.top, cowl.crown, brow.crown, brow.top].map(flip), [0.07, 1, 0.02, 0.96], TRIM);
      frame([rear.top, rear.crown, tail.crown, tail.top].map(flip), [0.12, 1, 0.1, 0.95], TRIM);
      face([brow.top, brow.crown, roof.crown, roof.top], TRIM);
      face([roof.top, roof.crown, rear.crown, rear.top], TRIM);
      face([[0, 0.9, -0.82], [0.77, 0.9, -0.82], [0.7, 0.9, -1.4], [0, 1.08, -1.4]], TRIM);
      face([[0, 0.9, -0.82], [0.8, 0.9, -0.82], [0.8, 0.4, -0.82], [0, 0.4, -0.82]], LEATHER);
      for (const [front, back] of [[cowl, brow], [brow, roof], [roof, rear]]) {
        face([front.base, back.base, low(back), low(front)], TRIM);
        face([high(front), high(back), back.top, front.top], TRIM);
      }
      for (const [front, back] of [[cowl, brow], [brow, roof], [roof, rear], [rear, tail]]) {
        const [f0, f1] = [front.base[2], back.base[2]];
        face([[0.84, 0.89, f0], [0.84, 0.89, f1], back.base, front.base], TRIM);
        face([front.base, back.base, [0.74, 0.45, f1], [0.74, 0.45, f0]], LEATHER);
      }
      const pillar = [0.42, 0.52].map((t) => along2(roof, rear, t));
      face([pillar[0].base, pillar[1].base, pillar[1].top, pillar[0].top], TRIM);
      const corner = along2(rear, tail, 0.6);
      face([corner.base, tail.base, tail.top, corner.top], TRIM);
      face([rear.base, corner.base, low(corner), low(rear)], TRIM);
      face([high(rear), high(corner), corner.top, rear.top], TRIM);

      box([side * 0.36, 0.52, -0.42], [0.46, 0.14, 0.5], LEATHER);
      box([side * 0.36, 0.78, -0.72], [0.44, 0.52, 0.12], LEATHER);
      box([side * 0.36, 1.06, -0.74], [0.22, 0.14, 0.08], LEATHER);
      face([[0, 0.915, 0.84], [0.72, 0.9, 0.84], [0.75, 0.925, 0.4], [0, 0.925, 0.4]], TRIM);
      face([[0, 0.925, 0.4], [0.75, 0.925, 0.4], [0.75, 0.78, 0.33], [0, 0.78, 0.33]], TRIM);
      face([[0, 0.78, 0.33], [0.75, 0.78, 0.33], [0.75, 0.58, 0.44], [0, 0.58, 0.44]], LEATHER);
      face([[0, 0.8, 0.338], [0.72, 0.8, 0.338], [0.72, 0.785, 0.331], [0, 0.785, 0.331]], RIM);
    });
    box([0, 0.6, 0.05], [0.2, 0.18, 0.7], TRIM);
    box([0, 0.72, 0.02], [0.025, 0.1, 0.025], RIM);
    box([0, 0.78, 0.02], [0.045, 0.05, 0.05], DARK);
    box([0, 0.86, 0.345], [0.17, 0.05, 0.02], DARK);
    box([0, 1.185, 0.13], [0.2, 0.05, 0.02], TRIM);
    box([0, 1.225, 0.14], [0.015, 0.06, 0.015], TRIM);

    const hood = Array.from({ length: 9 }, (_, i) => {
      const turn = (i / 8) * PI;
      return [-0.36 - cos(turn) * 0.29, 0.905 + sin(turn) ** 0.6 * 0.1];
    });
    hood.slice(1).forEach(([x1, y1], i) => {
      const [x0, y0] = hood[i];
      quad([x0, y0, 0.29], [x1, y1, 0.29], [x1, y1 - 0.02, 0.6], [x0, y0 - 0.02, 0.6], TRIM);
      quad([x0, y0, 0.352], [x1, y1, 0.352], [x1, 0.84, 0.352], [x0, 0.84, 0.352], DARK);
    });
    const dial = (x, radius, marks, size) => {
      const point = (angle, r, lift) => [x + sin(angle) * r, DIAL.y + cos(angle) * r, DIAL.f - lift];
      const circle = (r, lift) => Array.from({ length: 20 }, (_, i) => point((i / 20) * 2 * PI, r, lift));
      const [outer, inner] = [circle(radius, 0.004), circle(radius * 0.93, 0.004)];
      outer.forEach((corner, i) => quad(corner, outer[(i + 1) % 20], inner[(i + 1) % 20], inner[i], RIM, METAL));
      fan(circle(radius * 0.93, 0.001), DARK);
      for (let i = 0; i <= marks; i++) {
        const angle = DIAL.sweep * ((2 * i) / marks - 1);
        const red = size && i >= marks * 0.9;
        const half = 0.028;
        quad(point(angle - half, radius * 0.72, 0.003), point(angle + half, radius * 0.72, 0.003), point(angle + half, radius * 0.88, 0.003), point(angle - half, radius * 0.88, 0.003), red ? NEEDLE : MARKING, INSTRUMENT);
      }
    };
    dial(TACHOMETER.x, TACHOMETER.radius, 16, 1);
    dial(SPEEDOMETER.x, SPEEDOMETER.radius, 10, 0);
    dial(-0.488, 0.052, 4, 0);
    dial(-0.584, 0.038, 4, 0);
    dial(-0.136, 0.038, 4, 0);

    use(1);
    const segments = 20;
    const tube = (index, turn) => {
      const angle = (index / segments) * 2 * PI;
      const reach = STEERING.radius + cos(turn) * 0.015;
      return [sin(angle) * reach, cos(angle) * reach, sin(turn) * 0.015];
    };
    for (let i = 0; i < segments; i++) for (let k = 0; k < 6; k++) {
      const [a, b] = [k, k + 1].map((step) => (step / 6) * 2 * PI);
      quad(tube(i, a), tube(i + 1, a), tube(i + 1, b), tube(i, b), DARK);
    }
    for (const angle of [PI / 2, -PI / 2, PI]) {
      const spoke = (reach, half, lift) => [sin(angle) * reach + cos(angle) * half, cos(angle) * reach - sin(angle) * half, lift];
      quad(spoke(0.03, 0.022, 0.03), spoke(0.03, -0.022, 0.03), spoke(0.18, -0.014, 0), spoke(0.18, 0.014, 0), RIM, METAL);
    }
    fan(Array.from({ length: 12 }, (_, i) => [sin((i / 6) * PI) * 0.052, cos((i / 6) * PI) * 0.052, -0.012 + 0.03]), TRIM);
    both((side) => {
      const angle = side * 1.05;
      const place = (reach, lift) => [sin(angle) * reach, cos(angle) * reach, lift];
      box(place(STEERING.radius + 0.004, -0.004), [0.062, 0.085, 0.062], GLOVE);
      box(place(STEERING.radius - 0.03, -0.03), [0.03, 0.06, 0.026], GLOVE);
      const wrist = place(STEERING.radius + 0.004, -0.03);
      const elbow = [side * 0.27, -0.13, -0.34];
      const ring = (center, size) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [center[0] + x * size, center[1] + y * size, center[2]]);
      const [near, far] = [ring(wrist, 0.03), ring(elbow, 0.05)];
      near.forEach((corner, i) => quad(corner, near[(i + 1) % 4], far[(i + 1) % 4], far[i], TRIM));
    });
    for (const [index, { radius }] of [[2, TACHOMETER], [3, SPEEDOMETER]]) {
      use(index);
      quad([-0.0028, -radius * 0.2, 0], [0.0028, -radius * 0.2, 0], [0.0012, radius * 0.85, 0], [-0.0012, radius * 0.85, 0], NEEDLE, INSTRUMENT);
    }
  };

  const buildCar = (inside = false) => {
    const shape = createShape();
    const { quad, fan, both, inset, box, use } = shape;
    const stations = bodyStations();
    both((side, flip) => {
      stations.slice(1).forEach((back, i) => {
        const front = stations[i];
        const covered = inside && front[0][2] < 0.86 && back[0][2] > -1.33;
        for (let k = 0; k < (covered ? 2 : 4); k++) quad(flip(front[k]), flip(front[k + 1]), flip(back[k + 1]), flip(back[k]), PAINT, LACQUER);
      });
      for (const end of [stations[0], stations.at(-1)]) fan([[0, end[0][1], end[0][2]], ...end].map(flip), PAINT, LACQUER);
    });
    box([0, 0.42, -0.05], [1.36, 0.34, 3.5], DARK);

    const cabin = [
      { f: 0.86, base: [0.72, 0.885], top: [0.7, 0.89], crown: 0.89 },
      { f: 0.12, base: [0.77, 0.9], top: [0.54, 1.235], crown: 1.265 },
      { f: -0.32, base: [0.785, 0.91], top: [0.545, 1.28], crown: 1.31 },
      { f: -0.8, base: [0.775, 0.91], top: [0.52, 1.23], crown: 1.26 },
      { f: -1.32, base: [0.7, 0.88], top: [0.465, 1.06], crown: 1.085 },
      { f: -1.86, base: [0.58, 0.765], top: [0.44, 0.835], crown: 0.85 },
    ].map(({ f, base, top, crown }) => ({ base: [...base, f], top: [...top, f], crown: [0, crown, f] }));
    if (inside) buildInterior(shape, cabin);
    use(0);
    if (!inside) both((side, flip) => {
      cabin.slice(1).forEach((back, i) => {
        const front = cabin[i];
        quad(flip(front.base), flip(front.top), flip(back.top), flip(back.base), PAINT, LACQUER);
        quad(flip(front.top), flip(front.crown), flip(back.crown), flip(back.top), PAINT, LACQUER);
      });
      const [cowl, brow, roof, rear, tail, end] = cabin;
      inset([cowl.top, cowl.crown, brow.crown, brow.top].map(flip), [0.09, 1, 0.05, 0.95], 0.006, GLASS, MIRROR);
      inset([rear.top, rear.crown, tail.crown, tail.top].map(flip), [0.12, 1, 0.1, 0.97], 0.006, GLASS, MIRROR);
      const low = (station) => along(station.base, station.top, 0.1);
      const high = (station) => along(station.base, station.top, 0.88);
      inset([low(along2(cowl, brow, 0.42)), low(brow), high(brow), high(along2(cowl, brow, 0.86))].map(flip), [0, 1, 0, 1], 0.007, GLASS, MIRROR);
      inset([low(brow), low(roof), high(roof), high(brow)].map(flip), [0, 1, 0, 1], 0.007, GLASS, MIRROR);
      inset([low(roof), low(rear), high(rear), high(roof)].map(flip), [0, 0.42, 0, 1], 0.007, GLASS, MIRROR);
      inset([low(roof), low(rear), high(rear), high(roof)].map(flip), [0.5, 1, 0, 1], 0.007, GLASS, MIRROR);
      inset([low(rear), low(tail), high(tail), high(rear)].map(flip), [0, 0.62, 0.02, 0.95], 0.007, GLASS, MIRROR);
      for (let i = 0; i < 6; i++) inset([tail.top, tail.crown, end.crown, end.top].map(flip), [0.2, 1, 0.12 + i * 0.12, 0.18 + i * 0.12], 0.006, DARK, MATTE);
    });
    both((side, flip) => {

      const lamp = (radius, forward, color, material) => {
        const points = Array.from({ length: 12 }, (_, i) => {
          const angle = (i / 12) * 2 * PI;
          const [x, y] = [cos(angle) * radius, sin(angle) * radius * 1.12];
          return flip([0.655 + x, 0.655 + y, 2.075 + forward - y * 0.62 - x * 0.3]);
        });
        fan(points, color, material);
        return points;
      };
      const rim = lamp(0.135, -0.09, PAINT, LACQUER);
      const glass = lamp(0.128, 0.0, [0.12, 0.12, 0.125], METAL);
      rim.forEach((point, i) => quad(point, rim[(i + 1) % 12], glass[(i + 1) % 12], glass[i], PAINT, LACQUER));
      lamp(0.108, 0.006, LAMP, HEADLIGHT);

      box([side * 0.5, 0.36, 2.2], [0.3, 0.12, 0.08], DARK);
      box([side * 0.6, 0.5, 2.175], [0.17, 0.025, 0.06], LAMP, HEADLIGHT);
      box([side * 0.34, 0.33, -2.23], [0.16, 0.09, 0.12], RIM, METAL);
      box([side * 0.34, 0.33, -2.292], [0.12, 0.055, 0.004], DARK);
      box([side * 0.87, 0.23, 0.02], [0.05, 0.07, 1.55], DARK);
      box([side * 0.94, 0.98, 0.5], [0.17, 0.1, 0.09], PAINT, LACQUER);
      box([side * 0.94, 0.98, 0.452], [0.14, 0.075, 0.004], GLASS, MIRROR);
      box([side * 0.84, 0.94, 0.52], [0.1, 0.025, 0.05], DARK);
      box([side * 0.875, 0.76, -0.33], [0.03, 0.022, 0.16], PAINT, LACQUER);
      for (const f of [0.66, -0.52]) {
        const seam = [[0.815, 0.24], [0.921, 0.55], [0.833, 0.9]];
        for (const [low, high] of [[seam[0], seam[1]], [seam[1], seam[2]]]) quad(flip([...low, f - 0.007]), flip([...low, f + 0.007]), flip([...high, f + 0.007]), flip([...high, f - 0.007]), DARK);
      }
      const strip = [[0, 0.68, -2.165], [0.7, 0.68, -2.165], [0.8, 0.665, -2.125], [0.82, 0.6, -2.16], [0.7, 0.595, -2.225], [0, 0.595, -2.225]].map(flip);
      const frame = [[0, 0.7, -2.15], [0.74, 0.7, -2.15], [0.84, 0.68, -2.09], [0.85, 0.58, -2.13], [0.74, 0.575, -2.222], [0, 0.575, -2.222]].map(flip);
      quad(frame[0], frame[1], frame[4], frame[5], DARK);
      quad(frame[1], frame[2], frame[3], frame[4], DARK);
      quad(strip[0], strip[1], strip[4], strip[5], REAR_LAMP, TAILLIGHT);
      quad(strip[1], strip[2], strip[3], strip[4], REAR_LAMP, TAILLIGHT);
      quad(flip([0.16, 1.268, 0.07]), flip([0.2, 1.268, 0.07]), flip([0.2, 1.268, 0.06]), flip([0.16, 1.268, 0.06]), DARK);
      quad(flip([0, 0.79, -1.78]), flip([0.6, 0.77, -1.78]), flip([0.62, 0.885, -2.1]), flip([0, 0.905, -2.12]), PAINT, LACQUER);
      quad(flip([0, 0.72, -2.02]), flip([0.6, 0.71, -2.02]), flip([0.62, 0.885, -2.1]), flip([0, 0.905, -2.12]), PAINT, LACQUER);
      quad(flip([0.6, 0.77, -1.78]), flip([0.62, 0.885, -2.1]), flip([0.6, 0.71, -2.02]), flip([0.6, 0.71, -1.8]), PAINT, LACQUER);
    });
    box([0, 0.36, 2.255], [0.6, 0.1, 0.05], DARK);
    box([0, 0.3, -2.17], [1.2, 0.14, 0.12], DARK);
    box([0, 0.5, -2.225], [0.52, 0.11, 0.012], [0.7, 0.7, 0.7]);

    if (inside) return shape.data;
    [[1, 1], [2, -1], [3, 1], [4, -1]].forEach(([index, side]) => {
      use(index);
      const sides = 16;
      const ring = (radius, x) => Array.from({ length: sides }, (_, i) => [side * x, sin((i / sides) * 2 * PI) * radius, cos((i / sides) * 2 * PI) * radius]);
      const rings = [ring(0.25, -0.12), ring(WHEEL_RADIUS - 0.015, -0.12), ring(WHEEL_RADIUS, -0.09), ring(WHEEL_RADIUS, 0.09), ring(WHEEL_RADIUS - 0.015, 0.115), ring(0.255, 0.12)];
      rings.slice(1).forEach((outer, k) => outer.forEach((point, i) => quad(rings[k][i], rings[k][(i + 1) % sides], outer[(i + 1) % sides], point, TIRE)));
      const [lip, well] = [ring(0.235, 0.112), ring(0.225, 0.03)];
      rings[5].forEach((point, i) => {
        const next = (i + 1) % sides;
        quad(point, rings[5][next], lip[next], lip[i], RIM, METAL);
        quad(lip[i], lip[next], well[next], well[i], RIM, METAL);
      });
      fan(well, DARK);
      fan(ring(0.15, 0.045), [0.16, 0.16, 0.17], METAL);
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * 2 * PI;
        const spoke = (radius, half, x) => [side * x, sin(angle) * radius + cos(angle) * half, cos(angle) * radius - sin(angle) * half];
        quad(spoke(0.03, 0.036, 0.1), spoke(0.03, -0.036, 0.1), spoke(0.235, -0.05, 0.112), spoke(0.235, 0.05, 0.112), RIM, METAL);
        for (const s of [1, -1]) quad(spoke(0.03, 0.036 * s, 0.1), spoke(0.235, 0.05 * s, 0.112), spoke(0.23, 0.05 * s, 0.05), spoke(0.03, 0.036 * s, 0.05), RIM, METAL);
      }
      fan(ring(0.045, 0.114), [0.1, 0.1, 0.11], METAL);
    });
    return shape.data;
  };

  const along2 = (a, b, t) => ({ base: along(a.base, b.base, t), top: along(a.top, b.top, t) });

  const vertex = `
in vec3 position,normal;in vec4 color;in float aP;uniform mat4 uVP,uK[5];out vec3 vP,vN,vL;out vec4 vK;
void main(){mat4 m=uK[int(aP+.5)];vP=(m*vec4(position,1)).xyz;vN=mat3(m)*normal;vL=position;vK=color;
 gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}`;

  const fragment = `
in vec3 vP,vN,vL;in vec4 vK;uniform vec4 uCarLamp;out vec4 O;
void main(){
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;
 int m=int(vK.a+.5);vec3 c=vK.rgb,R=reflect(-V,N);float f=pow(1.-max(dot(N,V),0.),5.);
 float under=mix(.45,1.,smoothstep(.15,.6,vP.y-uCarLamp.w));vec3 o=lit(c,N,vP,under,1.);
 if(m==1)o+=env(R)*(.045+.5*f)*under;
 if(m==2)o=o*.6+env(R)*(.16+.7*f);
 if(m==3)o=o*.55+env(R)*c*.7;
 if(m==4)o=o*.5+env(R)*(.1+.5*f)+vec3(1.,.93,.8)*uCarLamp.x*2.6;
 if(m==5)o=o+env(R)*(.05+.4*f)+vec3(1.,.02,.015)*uCarLamp.y*(.2+uCarLamp.z*2.2);
 if(m==6)o+=c*mix(.12,.7,uNight);
 O=vec4(fog(o,vP),1);
#endif
}`;

  const skidVertex = `
in vec3 position;in vec2 aT;uniform mat4 uVP;out vec3 vP;out vec2 vT;
void main(){vP=position;vT=aT;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);gl_Position.z-=.00002*gl_Position.w+.0004;}`;

  const skidFragment = `
in vec3 vP;in vec2 vT;out vec4 O;
void main(){float a=vT.x*(1.-smoothstep(45.,60.,uTime-vT.y));if(a<.01)discard;O=vec4(fog(lit(vec3(.012),vec3(0,1,0),vP,1.,1.),vP),a);}`;

  const multiply = (m, n) => {
    const out = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += m[k * 4 + r] * n[c * 4 + k];
    return out;
  };
  const wheelMatrix = ([x, y, f], steer, roll) => {
    const [cs, ss, cr, sr] = [cos(-steer), sin(-steer), cos(-roll), sin(-roll)];
    return [cs, 0, -ss, 0, ss * sr, cr, cs * sr, 0, ss * cr, -sr, cs * cr, 0, x, y, -f, 1];
  };

  const turnMatrix = ([x, y, f], tilt, turn) => {
    const [ct, st, cz, sz] = [cos(tilt), sin(tilt), cos(turn), sin(turn)];
    return [cz, ct * sz, st * sz, 0, -sz, ct * cz, st * cz, 0, 0, -st, ct, 0, x, y, -f, 1];
  };

  const createView = ({ add, Geometry, Attribute }) => {
    const createMesh = ({ position, normal, color, part }) => {
      const geometry = new Geometry();
      const attributes = { position: [position, 3], normal: [normal, 3], color: [color, 4], aP: [part, 1] };
      for (const [name, [values, size]] of Object.entries(attributes)) geometry.setAttribute(name, new Attribute(new Float32Array(values), size));
      geometry.instanceCount = 1;
      geometry.computeBoundingSphere();
      const packed = new Float32Array(80);
      const uniforms = { uK: { value: packed }, uCarLamp: { value: { x: 0, y: 0, z: 0, w: 0, isVector4: true } } };
      const mesh = add(geometry, vertex, fragment, uniforms, '', { refl: false });
      mesh.userData.on = false;
      return { mesh, triangles: position.length / 9, place(matrices, { night, running, brake }) {
        matrices.forEach((matrix, i) => packed.set(matrix, i * 16));
        const body = matrices[0];
        Object.assign(uniforms.uCarLamp.value, { x: running * max(0.35, night), y: running * max(0.3, night) + brake * 0.4, z: brake, w: body[13] });
        geometry.boundingSphere.center.set(body[12], body[13] + 0.7, body[14]);
        mesh.userData.on = true;
      } };
    };
    const outside = createMesh(buildCar());
    const cockpit = createMesh(buildCar(true));
    const nowhere = Array.from({ length: 5 }, () => new Array(16).fill(0));

    const marks = new Geometry();
    marks.instanceCount = 1;
    marks.setAttribute('position', new Attribute(new Float32Array(SKIDS * 12), 3));
    marks.setAttribute('aT', new Attribute(new Float32Array(SKIDS * 8), 2));
    marks.setIndex(Array.from({ length: SKIDS }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
    const skids = add(marks, skidVertex, skidFragment, {}, '', { transparent: true, depthWrite: false, noShadow: true, refl: false, ro: 3 });

    let next = 0;
    const warmup = new Map([[outside, 600], [cockpit, 600]]);
    const rest = (model, body) => {
      const left = warmup.get(model);
      if (left > 0) model.place([[...nowhere[0].slice(0, 12), body[12], body[13], body[14], 1], ...nowhere.slice(1)], { night: 0, running: 0, brake: 0 });
      else model.mesh.userData.on = false;
      warmup.set(model, left - 1);
    };
    const tails = [null, null, null, null];
    return {
      mesh: outside.mesh,
      cockpit: cockpit.mesh,
      marks,
      triangles: outside.triangles,
      place(body, { steer = 0, rolls = [0, 0, 0, 0], travel = [0, 0, 0, 0], night = 0, running = 0, brake = 0 } = {}) {
        const hubs = [[TRACK, AXLES.front], [-TRACK, AXLES.front], [TRACK + 0.02, AXLES.rear], [-TRACK - 0.02, AXLES.rear]];
        const wheels = hubs.map(([x, f], i) => multiply(body, wheelMatrix([x, WHEEL_RADIUS + travel[i], f], i < 2 ? steer : 0, rolls[i])));
        outside.place([body, ...wheels], { night, running, brake });
        rest(cockpit, body);
      },
      placeInside(body, { steer, rpm, speed, night }) {
        const needle = ({ x }, share) => turnMatrix([x, DIAL.y, DIAL.f - 0.008], 0, DIAL.sweep * (1 - 2 * clamp(share, 0, 1)));
        const parts = [turnMatrix(STEERING.center, -STEERING.tilt, -steer * STEERING.ratio), needle(TACHOMETER, rpm / 8000), needle(SPEEDOMETER, speed / 70)];
        cockpit.place([body, ...parts.map((part) => multiply(body, part))], { night, running: 1, brake: 0 });
        rest(outside, body);
      },
      hide() {
        outside.mesh.userData.on = cockpit.mesh.userData.on = false;
      },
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
          bang(420 + rpm * 0.12, 0.12 + 0.5 * load * clamp(rpm / 7000, 0.2, 1), 0.13, 0.07);
          bang(150, 0.5 * load + 0.08, 0.1, 0.075);
        } else {
          level.setTargetAtTime(0.6, start, 0.012);
          level.setTargetAtTime(1.3, start + 0.05, 0.02);
          level.setTargetAtTime(1, start + 0.16, 0.07);
          bang(300, 0.12, 0.09, 0.03);
        }
      },
      update({ rpm, load, speed, slip, spin, wet, honk }) {
        if (throttle > 0.6 && load < 0.35 && rpm > 4300) for (let i = 0; i < 4; i++) bang(500 + Math.random() * 900, 0.1 + Math.random() * 0.16, 0.05, 0.05 + Math.random() * 0.55);
        throttle = load;
        const pitch = rpm / 120;
        const high = clamp(rpm / 7500, 0, 1);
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
#dash.on{display:flex}#dash b{font-size:44px;line-height:.85;min-width:28px;text-align:center;color:#ffce54}#dash .r{width:170px}#dash .v{font-size:26px;margin-bottom:8px;font-variant-numeric:tabular-nums}#dash .v small{font-size:12px;opacity:.7;margin-left:5px}
#dash .t{height:8px;border-radius:4px;background:rgba(255,255,255,.16);overflow:hidden}#dash .t i{display:block;height:100%;width:100%;transform-origin:0 50%;background:#fff}#dash.hot .t i{background:#ff3b30}#dash.hot b{color:#ff6257}
body:is(.pho,.cine,.mapon,.bare,.hid) #dash{display:none}@media(max-width:820px){#dash{right:12px;bottom:auto;top:120px;padding:8px 10px}#dash .r{width:96px}#dash b{font-size:32px}}`;
    const root = Object.assign(document.createElement('div'), { id: 'dash' });
    root.innerHTML = '<b></b><div class="r"><div class="v"><span></span><small>км/ч</small></div><div class="t"><i></i></div></div>';
    document.body.append(style, root);
    const [gear, speed, bar] = ['b', '.v span', '.t i'].map((query) => root.querySelector(query));
    return {
      show(car) {
        root.classList.add('on');
        root.classList.toggle('hot', car.rpm > 6700);
        gear.textContent = car.ge < 0 ? 'R' : car.ge;
        speed.textContent = Math.round(hypot(car.v, car.vl) * 3.6);
        bar.style.transform = `scaleX(${clamp(car.rpm / 8000, 0, 1).toFixed(3)})`;
      },
      hide: () => root.classList.remove('on'),
    };
  };

  const drive = window.__drive.createDrive();
  const rolls = [0, 0, 0, 0];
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

  window.__porsche = {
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
      const spinRear = drive.state.wheel * dt;
      const spinFront = (car.v / WHEEL_RADIUS) * dt;
      [spinFront, spinFront, spinRear, spinRear].forEach((turn, i) => (rolls[i] = (rolls[i] + turn) % (2 * PI)));
      return car.a - before;
    },
    heading: (car) => clamp(drive.state.angle * (VIEWS[camera.view].inside ? 0.45 : 0.72), -0.6, 0.6) * (abs(car.v) > 3 ? 1 : 0),
    frame(kit, vehicle) {
      view ??= createView(kit);
      const parked = !vehicle.on && vehicle.pk;
      if (parked) {
        const [s, c] = [sin(parked.yaw), cos(parked.yaw)];
        view.place([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, parked.x, parked.z + 0.15, -parked.y, 1]);
      } else if (!vehicle.on) view.hide();
      if (!vehicle.on) dash?.hide();
    },
    draw(car, dt, body) {
      if (!view) return;
      const lean = car.r * TRACK;
      const dive = car.p * 1.2;
      const travel = [-lean - dive, lean - dive, -lean + dive, lean + dive].map((value) => clamp(value - car.h, -0.07, 0.07));
      const game = window.__spb;
      const night = game?.G.uNight.value ?? 0;
      (dash ??= createDash()).show(car);
      if (this.inside) {
        view.placeInside(body, { steer: car.st, rpm: car.rpm, speed: abs(car.v), night });
        return;
      }
      view.place(body, { steer: car.st, rolls, travel, night, running: 1, brake: car.brk });
      if (VIEWS[camera.view].hood) view.hide();
    },
    get inside() {
      return Boolean(VIEWS[camera.view].inside);
    },
    get follow() {
      return this.inside ? 1 : 0.5;
    },
    get pitch() {
      return this.inside ? -0.1 : -0.13;
    },
    camera(car, place, player, body, dt = 1 / 60) {
      const target = VIEWS[camera.view];
      if (target.inside) {
        const [x, y, f] = [EYE[0] - clamp((car.lat ?? 0) * 0.004, -0.035, 0.035), EYE[1], EYE[2] - clamp(car.ax * 0.004, -0.04, 0.03)];
        [place.x, place.y, place.z] = [0, 1, 2].map((i) => body[i] * x + body[4 + i] * y - body[8 + i] * f + body[12 + i]);
        const turn = player.yaw - car.a;
        const [pitch, roll] = [car.sp + car.p, car.r];
        return [pitch * cos(turn) + roll * sin(turn), roll * cos(turn) - pitch * sin(turn)];
      }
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
      if (target.hood) {
        place.x = car.x + sin(car.a) * 0.75;
        place.z = -(car.y + cos(car.a) * 0.75);
      }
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
