(() => {
  const FALL = 0.45;
  const BODY_TIME = 40;
  const BODY_TIME_LIMIT = 90;
  const BODY_COUNT = 20;
  const BODY_FAR = 45;
  const PANIC_RADIUS = 30;
  const PANIC_TIME = 12;
  const RUN_SPEED = 4.2;
  const BODY_RADIUS = 0.27;
  const VOLLEY = 0.05;
  const CAR = { length: 2.45, width: 1.2 };
  const NOTICE_TIME = 1.7;
  const RUN_ACCELERATION = 13;

  const fallAmount = (age) => Math.min(1, age / FALL) ** 2;

  const hitCylinder = (from, dir, { x, z, bottom, height, radius }) => {
    const [dx, dz] = [from[0] - x, from[2] - z];
    const a = dir[0] ** 2 + dir[2] ** 2;
    const b = dx * dir[0] + dz * dir[2];
    const c = dx * dx + dz * dz - radius * radius;
    const root = b * b - a * c;
    if (a < 1e-6 || root < 0) return null;
    const near = Math.max(0, (-b - Math.sqrt(root)) / a);
    const far = (-b + Math.sqrt(root)) / a;
    if (far < 0) return null;
    const [enter, leave] = [near, far].map((t) => from[1] + dir[1] * t);
    const [low, high] = [Math.min(enter, leave), Math.max(enter, leave)];
    return high < bottom || low > bottom + height ? null : near;
  };

  const hitCapsule = (from, dir, foot, head, radius) => {
    const axis = head.map((value, i) => value - foot[i]);
    const gap = from.map((value, i) => value - foot[i]);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const [aa, ad, ag, dg] = [dot(axis, axis), dot(axis, dir), dot(axis, gap), dot(dir, gap)];
    const flat = aa - ad * ad;
    const s = Math.min(1, Math.max(0, flat > 1e-6 ? (ag - ad * dg) / flat : 0));
    const t = s * ad - dg;
    if (t < 0) return null;
    const miss = Math.hypot(...gap.map((value, i) => value + dir[i] * t - axis[i] * s));
    return miss < radius ? Math.max(0, t - Math.sqrt(radius * radius - miss * miss)) : null;
  };

  window.__createPeople = (game) => {
    const fallen = new Map();
    const pools = window.__createPools(game);
    const running = new Map();
    const dodging = new Map();
    let avoided = 0;
    const now = () => game.G.uTime.value;
    const fallSign = (man, forward, dir) => {
      const gait = running.get(man)?.walk ?? man.pk?.wk;
      if (gait === 'pram') return -1;
      if (gait === 'cart') return 1;
      return forward[0] * dir[0] + forward[1] * dir[2] > 0 ? 1 : -1;
    };
    const isChild = (man) => man.kid || man.h < 0.8 || (man.pk && man.pk.h < 0.8);

    const crowd = () => window.__crowd ?? game.men;

    const crowdTargets = () =>
      crowd()
        .filter((man) => man.x !== undefined && !man.hid && !isChild(man) && !fallen.has(man))
        .map((man) => ({
          kind: 'crowd', man, x: man.x, z: -man.y, bottom: (man.z || 0) + 0.17,
          height: (man.pk?.h ?? man.h ?? 1) * (man.sit ? 1.3 : 1.8), radius: BODY_RADIUS,
        }));

    const sceneTargets = (from) =>
      game.SCN.L.filter(({ d, S }) => S?.men?.length && !S.bad && Math.hypot(d.x - from[0], d.y + from[2]) < 200).flatMap(({ S }) =>
        S.men
          .filter((man) => man.h >= 0.8 && !fallen.has(man) && Math.abs(man.p?.tilt ?? 0) < 45)
          .map((man) => {
            const [x, y] = S.world(man.x, man.z);
            const base = (game.ground(x, y, S.d.z ?? 0) ?? 0) - S.ground(man.x, man.z);
            return { kind: 'scene', man, scene: S, x, z: -y, bottom: base + man.y, height: 1.84 * man.h + Math.min(0, man.p?.dy ?? 0), radius: BODY_RADIUS };
          }));

    const facing = ({ kind, man, scene }) => {
      if (kind === 'crowd') return [Math.sin(man.yaw || 0), -Math.cos(man.yaw || 0)];
      const m = man.m[0].elements;
      const [a, b] = [scene.world(man.x, man.z), scene.world(man.x + m[8], man.z + m[10])];
      return [b[0] - a[0], a[1] - b[1]];
    };

    const overridePose = (state) => {
      const { man } = state;
      const original = Object.getPrototypeOf(man).pose;
      state.script = man.p;
      const { y, a } = man;
      state.apply = () => {
        const [x, z] = state.scene.at(state.x + state.push[0] * 0.2 * state.amount, -state.z - state.push[1] * 0.2 * state.amount);
        Object.assign(man, { x, y, z, a });
        original.call(man, state.script);
        const pose = man.p;
        const k = state.amount;
        original.call(man, {
          ...pose, iL: undefined, iR: undefined, free: true, tilt: state.sign * 90 * k + (pose.tilt || 0) * (1 - k),
          dy: state.buried ? -5 : (pose.dy || 0) * (1 - k) + 0.13 * k, aL: [20, 35, 0], aR: [10, 50, 0], eL: 35, eR: 25,
          lL: [4, 9], lR: [-2, 7], kL: 8, kR: 14, tor: [0, 0, 0], head: [0, 12, 0],
        });
      };
      man.pose = () => {
        state.apply();
        return man;
      };
    };

    const calm = (man) => {
      const before = running.get(man);
      if (!before) return;
      man.v0 = before.speed;
      if (man.pk && before.walk) man.pk.wk = before.walk;
      running.delete(man);
    };

    const canStand = (x, y) => !game.inB(x, y) && game.ground(x, y, 1) !== null;

    const shift = (man, dx, dy) => {
      if (canStand(man.x + dx, man.y + dy)) Object.assign(man, { x: man.x + dx, y: man.y + dy });
      else if (canStand(man.x + dx, man.y)) man.x += dx;
      else if (canStand(man.x, man.y + dy)) man.y += dy;
    };

    const stopDodge = (man) => {
      const dodge = dodging.get(man);
      if (!dodge) return;
      if (man.pk && dodge.walk && !running.has(man)) man.pk.wk = dodge.walk;
      dodging.delete(man);
    };

    const walkAround = (man, along, across, [s, c], dt) => {
      const depth = CAR.width - Math.abs(across);
      if (depth <= 0 || Math.abs(along) >= CAR.length) return;
      const out = Math.sign(across || 1) * Math.min(depth, 2.6 * dt);
      const pass = Math.sign(along || 1) * 1.4 * dt;
      shift(man, c * out + s * pass, -s * out + c * pass);
    };

    const startDodge = (man, across, [s, c]) => {
      const side = Math.sign(across || Math.random() - 0.5);
      const free = (way) => canStand(man.x + c * way * 1.5, man.y - s * way * 1.5);
      dodging.set(man, {
        side: free(side) || !free(-side) ? side : -side,
        since: now() + (isChild(man) ? 0 : 0.08 + Math.random() * 0.34),
        speed: 0,
        limit: 3.7 + Math.random() * 1.5,
        walk: man.pk?.wk,
      });
    };

    const flee = (man, dodge, { danger, passing }, [s, c], pace, dt) => {
      const time = now();
      if (time < dodge.since) return;
      const limit = danger ? Math.min(dodge.limit, 1.7 + pace * 0.45) : 0;
      const change = RUN_ACCELERATION * dt;
      dodge.speed += Math.min(change, Math.max(-change, limit - dodge.speed));
      if (!danger && dodge.speed < 0.2) {
        if (passing) man.act = { c: 'fear', e: time + 0.35, yaw: man.yaw };
        else stopDodge(man);
        return;
      }
      const [dx, dy] = [c * dodge.side, -s * dodge.side];
      const yaw = Math.atan2(dx, dy);
      const turn = Math.atan2(Math.sin(yaw - (man.yaw || 0)), Math.cos(yaw - (man.yaw || 0)));
      man.yaw = (man.yaw || 0) + turn * Math.min(1, dt * 11);
      man.act = { c: 'fear', e: time + 0.35, yaw };
      man.lv = time + 1.5;
      if (man.pk && !man.pk.busy && dodge.speed > 2) man.pk.wk = 'run';
      shift(man, dx * dodge.speed * dt, dy * dodge.speed * dt);
    };

    const avoidCar = () => {
      const dt = Math.min(0.05, Math.max(0, now() - avoided));
      avoided = now();
      const car = window.__car?.car;
      if (!dt) return;
      if (game.mode !== 'car' || !car) {
        for (const man of dodging.keys()) stopDodge(man);
        return;
      }
      const pace = Math.hypot(car.v, car.vl);
      const nose = [Math.sin(car.a), Math.cos(car.a)];
      const course = pace > 0.5 ? [(nose[0] * car.v + nose[1] * car.vl) / pace, (nose[1] * car.v - nose[0] * car.vl) / pace] : nose;
      const men = crowd().filter((man) => man.x !== undefined && !man.hid && !man.sit && !fallen.has(man));
      const leaders = new Set(men.filter((man) => man.ld).map((man) => man.ld));
      const present = new Set(men);
      for (const man of dodging.keys()) if (!present.has(man)) stopDodge(man);
      for (const man of men) {
        if (man.ld) continue;
        const [dx, dy] = [man.x - car.x, man.y - car.y];
        if (dx * dx + dy * dy > 3600 && !dodging.has(man)) continue;
        const [along, across] = [dx * course[0] + dy * course[1], dx * course[1] - dy * course[0]];
        if (pace <= 0.5 && !dodging.has(man)) {
          walkAround(man, along, across, nose, dt);
          continue;
        }
        const room = leaders.has(man) ? 0.7 : 0;
        const width = (dodging.has(man) ? 2.5 : 1.6) + room;
        const approaching = pace > 0.5 && along > -CAR.length && along < CAR.length + 1 + pace * NOTICE_TIME;
        const danger = approaching && Math.abs(across) < width;
        const passing = approaching && Math.abs(across) < width + 2.5;
        if (danger && !dodging.has(man)) startDodge(man, across, course);
        const dodge = dodging.get(man);
        if (dodge) flee(man, dodge, { danger, passing }, course, pace, dt);
      }
    };

    const holdStill = (state, age) => {
      const { man } = state;
      man.hop = state.toss * 4 * Math.min(1, age / FALL) * (1 - Math.min(1, age / FALL));
      man.jv = 0;
      if (man.act?.e !== Infinity) man.act = { c: 'fear', e: Infinity };
      if (age < FALL) return;
      state.place ??= { x: man.x, y: man.y, yaw: man.yaw };
      Object.assign(man, state.place);
    };

    const run = (man, from) => {
      const strolls = man.tx !== undefined;
      if (man.sit || !(man.r || strolls) || man.ld || fallen.has(man)) return;
      const away = [man.x - from[0], man.y + from[2]];
      if (!running.has(man)) running.set(man, { speed: man.v0, walk: dodging.get(man)?.walk ?? man.pk?.wk });
      running.get(man).until = now() + PANIC_TIME * (0.7 + Math.random() * 0.6);
      if (strolls) {
        const far = 25 / (Math.hypot(...away) || 1);
        Object.assign(man, { tx: man.x + away[0] * far, ty_: man.y + away[1] * far, no: 0 });
      } else if (Math.sin(man.yaw || 0) * away[0] + Math.cos(man.yaw || 0) * away[1] < 0) man.dir *= -1;
      man.act = { c: 'fear', e: now() + 0.3 + Math.random() * 0.6 };
      man.wt = 0;
      if (man.pk && !man.pk.busy) man.pk.wk = 'run';
      man.v0 = RUN_SPEED * (0.8 + Math.random() * 0.4);
    };

    const panic = (point) => {
      for (const man of crowd())
        if (man.x !== undefined && Math.hypot(man.x - point[0], man.y + point[2]) < PANIC_RADIUS) run(man, point);
    };

    const breakGroup = (man) => {
      const leader = man.ld || man;
      const { r, i, s, sd, dir, tx, ty_ } = leader;
      const members = crowd().filter((other) => other === leader || other.ld === leader);
      for (const member of members) {
        if (member !== leader) Object.assign(member, { r, i, s, sd, dir, v0: leader.v0 || 1 });
        if (tx !== undefined) Object.assign(member, { tx, ty_ });
        Object.assign(member, { ld: null, mate: null, hn_: null, hnd: 0, hand: 0 });
      }
    };

    const splatter = ({ x, z, bottom, height }, dir, count) => {
      const length = Math.hypot(dir[0], dir[2]) || 1;
      const [ax, az] = [dir[0] / length, dir[2] / length];
      for (let i = 0; i < count; i++) {
        const far = i < count * 0.75 ? 0.5 + Math.random() ** 1.5 * 3.2 : -0.3 - Math.random() * 1.2;
        const side = (Math.random() - 0.5) * (0.5 + Math.abs(far) * 0.7);
        const size = (0.07 + Math.random() ** 2 * 0.28) * height * 0.6;
        pools.add({ x: x + ax * far - az * side, y: bottom, z: z + az * far + ax * side, size, delay: 0.15 + Math.abs(far) * 0.12, grow: 0.12 });
      }
    };

    const spot = ({ kind, man, x, z, push, amount }) =>
      kind === 'crowd' ? [man.x, -man.y] : [x + push[0] * 0.2 * amount, z + push[1] * 0.2 * amount];

    const bodyTargets = () =>
      [...fallen.values()].filter((state) => !state.buried).map((state) => {
        const [x, z] = spot(state);
        const reach = (state.sign * state.height * Math.sin((state.amount * Math.PI) / 2)) / (Math.hypot(...state.forward) || 1);
        const foot = [x, state.bottom + 0.13, z];
        const head = [x + state.forward[0] * reach, foot[1] + state.height * Math.cos((state.amount * Math.PI) / 2), z + state.forward[1] * reach];
        return { state, foot, head };
      });

    const shove = (state, dir, force) => {
      const { man, kind, place } = state;
      state.push = [state.push[0] + dir[0] * force, state.push[1] + dir[2] * force];
      state.toss = Math.min(0.6, state.toss + Math.max(0, force - 2) * 0.1);
      if (kind === 'scene') return;
      if (!place) {
        man.jx = state.push[0];
        man.jy = -state.push[1];
        return;
      }
      const [x, y] = [place.x + dir[0] * force * 0.02, place.y - dir[2] * force * 0.02];
      if (!game.inB(x, y)) Object.assign(place, { x, y });
    };

    const spurt = (state, age) => {
      const { bottom, height, forward, sign, amount } = state;
      if (age > 1.3) return;
      const [px, pz] = spot(state);
      const lean = (sign * 0.6 * height * amount) / (Math.hypot(...forward) || 1);
      const power = 1 - age / 1.3;
      game.DB?.emit(3, px + forward[0] * lean, bottom + height * 0.7 * (1 - amount) + 0.2, pz + forward[1] * lean,
        0, 1 + 2.6 * power * (0.6 + 0.4 * Math.sin(age * 22)), 0, 1.1, 0.03, 0.6, 9.8, 0.28, 0.006, 0.006, 1);
    };

    const inView = ({ x, z }) => {
      const { x: px, y: py, yaw } = game.pl;
      const [dx, dy] = [x - px, -z - py];
      const distance = Math.hypot(dx, dy);
      return distance < BODY_FAR && dx * Math.sin(yaw) + dy * Math.cos(yaw) > distance * 0.4;
    };

    const isGone = ({ kind, man, scene }, present) =>
      kind === 'crowd' ? !present.has(man) : !game.SCN.L.some(({ S }) => S === scene);

    const vanish = (state) => {
      const { man, kind } = state;
      if (kind === 'scene') {
        state.buried = true;
        state.apply();
      } else {
        man.hid = true;
        if (man.r || man.tx !== undefined) man.ld = { dead_: true };
      }
    };

    return {
      trace(from, dir, limit) {
        let best = null;
        for (const target of [...crowdTargets(), ...sceneTargets(from)]) {
          const distance = hitCylinder(from, dir, target);
          if (distance !== null && distance < (best?.distance ?? limit)) best = { target, distance };
        }
        for (const { state, foot, head } of bodyTargets()) {
          const distance = hitCapsule(from, dir, foot, head, BODY_RADIUS);
          if (distance !== null && distance < (best?.distance ?? limit)) best = { target: { ...state, body: state }, distance };
        }
        return best;
      },
      hit(target, dir, force = 2) {
        if (target.body) {
          shove(target.body, dir, force);
          if (now() - target.body.since > VOLLEY) splatter(target, dir, 3);
          return;
        }
        const { man, kind } = target;
        const forward = facing(target);
        const state = { ...target, forward, since: now(), amount: 0, push: [0, 0], toss: 0, sign: fallSign(man, forward, dir) };
        if (kind === 'crowd') {
          stopDodge(man);
          calm(man);
          breakGroup(man);
          man.act = { c: 'fear', e: Infinity };
        } else overridePose(state);
        shove(state, dir, force);
        fallen.set(man, state);
        game.SN.ouch(man.c ?? Math.random());
        splatter(target, dir, 16);
        panic([target.x, 0, target.z]);
      },
      step() {
        avoidCar();
        const time = now();
        const present = new Set(crowd());
        const bodies = [...fallen.values()].filter((state) => !state.buried);
        bodies.slice(0, Math.max(0, bodies.length - BODY_COUNT)).forEach((state) => (state.expired = true));
        for (const [man, state] of fallen) {
          if (state.buried) continue;
          const age = Math.max(0, time - state.since);
          const settled = state.amount === 1;
          state.amount = fallAmount(age);
          if (state.kind === 'crowd') {
            holdStill(state, age);
            man.fall = state.sign * 90 * state.amount;
          } else if (!settled) state.apply();
          if (!man.st) spurt(state, age);
          if (!state.bled && age > FALL && !man.st) {
            state.bled = true;
            const [x, z] = spot(state);
            const reach = (state.sign * 0.62 * state.height) / (Math.hypot(...state.forward) || 1);
            const size = 0.95 + Math.random() * 0.35;
            pools.add({ x: x + state.forward[0] * reach, y: state.bottom, z: z + state.forward[1] * reach, size, delay: 0, grow: 5 });
          }
          const expired = state.expired || age > BODY_TIME_LIMIT || (age > BODY_TIME && !inView(state));
          if (expired) vanish(state);
          if (isGone(state, present) || (expired && state.kind === 'crowd')) fallen.delete(man);
        }
        for (const [man, { until }] of running)
          if (time >= until || until - time > PANIC_TIME * 2) calm(man);
      },
      panic,
      fallen,
      dodging,
      pools,
      running,
    };
  };
})();
