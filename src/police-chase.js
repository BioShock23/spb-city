(() => {
  const CARS = [0, 2, 2, 3, 4, 5];
  const MODELS = [{ k: 5, c: 0.9 }, { k: 7, c: 0.8 }];
  const MASS = 1.15;
  const WRECK = 17;

  const FIRST = 1.5;
  const REPLACEMENT = 7;
  const HOT = 4;
  const CALLED = 9;
  const SPAWN = { near: 75, far: 190, hidden: 55, apart: 14, speed: 15 };
  const GONE = 270;
  const EYES = 1.9;
  const LOOK = 110;
  const CLOSE = 14;

  const REROUTE = 0.35;
  const ENGAGE = 38;
  const STAND = 13;
  const PAUSE = 1.3;
  const CONTACT = 5.2;
  const BLOCK = 36;
  const STUCK = 0.9;
  const OFF_ROAD = 1.5;
  const REVERSE = 1.4;
  const SEARCH = { after: 5, every: 7, from: 30, to: 110 };
  const SIREN = 300;

  const topSpeed = (level) => 23 + level * 2.5;
  const { abs, atan2, cos, hypot, max, min, sin } = Math;
  const between = (low, high) => low + Math.random() * (high - low);
  const clamp = (value, low, high) => min(high, max(low, value));

  window.__createChase = ({ game, crash, sees, onScreen, wanted }) => {
    const { speeds, dodge, follow, drive, keepOnRoad } = window.__policeDriver;
    const units = [];
    const { state } = wanted;
    let roads = null;
    let source = null;
    let route = null;
    let rerouted = 0;
    let led = null;
    let waiting = FIRST;
    let front = false;
    let search = { spot: null, left: 0 };
    let noise = 0;

    const player = () => {
      const { drv, pl } = game;
      if (game.mode !== 'car') return { x: pl.x, y: pl.y, vx: 0, vy: 0, driving: false };
      const [s, c] = [sin(drv.a), cos(drv.a)];
      return { x: drv.x, y: drv.y, vx: s * drv.v + c * drv.vl, vy: c * drv.v - s * drv.vl, yaw: drv.a, driving: true };
    };

    const learnRoads = () => {
      const list = game.roads();
      if (list === source) return;
      source = list;
      roads = window.__createPoliceRoads(list.filter((road) => !game.shut(road) && road.w >= 4));
      route = null;
    };

    const target = (dt) => {
      if (state.level && state.unseen < SEARCH.after) {
        search.spot = null;
        return state.unseen < 1.5 ? player() : state.spot;
      }
      search.left -= dt;
      if (!search.spot || search.left <= 0) {
        const around = route && roads.sample(route, SEARCH.from, SEARCH.to);
        search = { spot: around ? { x: around[0], y: around[1] } : search.spot ?? state.spot ?? player(), left: SEARCH.every };
      }
      return search.spot;
    };

    const plan = (dt) => {
      rerouted -= dt;
      const goal = target(dt);
      if (route && (rerouted > 0 || hypot(goal.x - led.x, goal.y - led.y) < 3)) return;
      route = roads.lead(goal.x, goal.y);
      led = { x: goal.x, y: goal.y };
      rerouted = REROUTE;
    };

    const others = (body) => {
      const list = [];
      const add = (x, y, size) => abs(x - body.x) < 60 && abs(y - body.y) < 60 && list.push({ x, y, size });
      for (const car of game.cars) add(car.x, car.y, car.bus ? 1.4 : 1);
      for (const car of game.still) if (car !== body && car.on !== 0) add(car.x, car.y, 1);
      for (const tram of game.TR) for (const [x, y] of tram.sec ?? []) for (const step of [-5, 0, 5]) add(x + sin(tram.sec[0][2]) * step, y + cos(tram.sec[0][2]) * step, 1.4);
      return list;
    };

    const free = (x, y) => [...game.cars, ...game.still].every((car) => car.on === 0 || hypot(car.x - x, car.y - y) > (car.bus ? 11 : 8));

    const enlist = (x, y, yaw, role) => {
      const height = game.ground(x, y, (game.mode === 'car' ? game.drv.g : 0) + 1.5);
      if (height === null || game.inB(x, y)) return false;
      const [s, c] = [sin(yaw), cos(yaw)];
      const body = {
        on: 1, x, y, yaw, z: height - 0.15, ...MODELS[Math.floor(Math.random() * MODELS.length)], big: 1.03, lit: 1,
        vx: s * SPAWN.speed, vy: c * SPAWN.speed, w: 0, mass: MASS, sw: [0, 0, 0, 0, 0, 0], damage: 0, smoke: 0, awake: true, body: true, grip: 0,
      };
      crash.bodies.push(body);
      game.still.push(body);
      units.push({ body, role, offset: 0, obstacles: [], watch: Math.random() * 0.3, scan: 0, sight: false, stuck: 0, back: 0, rest: 0, idle: 0, anchor: [x, y] });
      return true;
    };

    const spawn = () => {
      const me = player();
      const speed = hypot(me.vx, me.vy);
      for (let i = 0; i < 10; i++) {
        const place = roads.sample(route, SPAWN.near, SPAWN.far);
        if (!place) return false;
        const from = roads.nearest(...place);
        const points = roads.path(route, from, null, 30);
        const next = points.find(({ place: [x, y] }) => hypot(x - from.place[0], y - from.place[1]) > 1);
        if (!next) continue;
        const yaw = atan2(next.place[0] - from.place[0], next.place[1] - from.place[1]);
        const side = min(from.part.clean, from.part.width / 4);
        const [x, y] = [from.place[0] + cos(yaw) * side, from.place[1] - sin(yaw) * side];
        const [dx, dy] = [x - me.x, y - me.y];
        const away = hypot(dx, dy);
        const inFront = speed > 3 && dx * me.vx + dy * me.vy > 0;
        if (away < SPAWN.hidden || (speed > 3 && i < 7 && inFront !== front) || !free(x, y)) continue;
        if (away < 170 && onScreen({ x, y }, 0)) continue;
        if (!enlist(x, y, yaw, inFront && Math.random() < 0.55 ? 'block' : 'ram')) continue;
        front = !front;
        return true;
      }
      return false;
    };

    const retire = (unit, wreck) => {
      units.splice(units.indexOf(unit), 1);
      if (wreck) {
        Object.assign(unit.body, { lit: 0, grip: 1 });
        return;
      }
      crash.bodies.splice(crash.bodies.indexOf(unit.body), 1);
      const at = game.still.indexOf(unit.body);
      if (at >= 0) game.still.splice(at, 1);
      unit.body.body = false;
    };

    const look = (unit, dt) => {
      unit.watch -= dt;
      if (unit.watch > 0) return;
      unit.watch = between(0.25, 0.35);
      unit.sight = state.level > 0 && game.mode !== 'sub' && (hypot(game.pl.x - unit.body.x, game.pl.y - unit.body.y) < CLOSE || sees(unit.body, unit.body.z + EYES, LOOK));
      if (unit.sight) wanted.seen({ x: game.pl.x, y: game.pl.y, height: game.pl.g || 0 });
    };

    const ram = (unit, me, away) => {
      const { body } = unit;
      const chase = hypot(me.vx, me.vy);
      const { along } = speeds(body);
      const lead = clamp(away / max(8, abs(along)), 0, 0.9);
      const flank = unit.rest > 0 ? -7 : 0.6;
      const aim = [me.x + me.vx * lead + sin(me.yaw) * flank, me.y + me.vy * lead + cos(me.yaw) * flank];
      if (!roads.straight([body.x, body.y], aim)) return null;
      const coming = along * (sin(body.yaw) * me.vx + cos(body.yaw) * me.vy) < 0;
      const speed = unit.rest > 0 ? max(0, chase - 3) : coming ? 16 : chase + 7 + away * 0.25;
      return { aim, speed };
    };

    const block = (unit, me, away) => {
      const { body } = unit;
      const chase = hypot(me.vx, me.vy);
      const ahead = (body.x - me.x) * me.vx + (body.y - me.y) * me.vy > 0;
      if (!ahead || chase < 4) {
        if (away < BLOCK) unit.role = 'ram';
        return null;
      }
      if (away > BLOCK + chase * 1.3) return null;
      const { along: way } = roads.nearest(body.x, body.y, 1).part;
      const across = atan2(way[1], -way[0]);
      const turn = Math.cos(across - body.yaw) < 0 ? across + Math.PI : across;
      const turned = abs(Math.sin(turn - body.yaw)) < 0.2;
      return { aim: [me.x, me.y], speed: turned ? 0 : 5, yaw: turn };
    };

    const decide = (unit, dt) => {
      const { body } = unit;
      const me = player();
      const away = hypot(me.x - body.x, me.y - body.y);
      const chasing = state.level > 0 && state.unseen < 1.5;
      unit.rest -= dt;
      if (chasing && me.driving) {
        if (away < CONTACT && unit.rest < -0.6) unit.rest = PAUSE * between(0.7, 1.4);
        const order = unit.role === 'block' ? block(unit, me, away) : away < ENGAGE ? ram(unit, me, away) : null;
        if (order) return order;
      }
      const from = roads.nearest(body.x, body.y, 2);
      if (!from) return null;
      const points = roads.path(route, from, [sin(body.yaw), cos(body.yaw)]);
      unit.scan -= dt;
      if (unit.scan <= 0) {
        unit.scan = 0.15;
        const reach = 14 + abs(speeds(body).along) * 1.3;
        unit.lane = dodge(points, others(body), reach, from.part.clean, min(from.part.clean, from.part.width / 4), unit.offset);
      }
      unit.offset += clamp((unit.lane ?? 0) - unit.offset, -dt * 4, dt * 4);
      const calm = state.level ? topSpeed(state.level) : 9;
      const pace = chasing && me.driving ? max(calm, min(44, hypot(me.vx, me.vy) * 1.12 + 2)) : state.unseen > SEARCH.after ? min(calm, 13) : calm;
      const left = roads.distance(route, from);
      const offRoad = roads.outside(me.x, me.y, 1) > OFF_ROAD;
      const queue = units.filter((other) => other !== unit && roads.distance(route, roads.nearest(other.body.x, other.body.y, 2) ?? from) < left).length;
      const stop = !chasing ? Infinity : !me.driving ? max(0, min(left, away) - STAND) : offRoad ? max(0, left - 2 - queue * 7) : Infinity;
      return follow(body, points, unit.offset, min(pace, Math.sqrt(2 * 6 * stop)));
    };

    const escape = (unit, order, dt) => {
      const speed = abs(speeds(unit.body).along);
      if (unit.back > 0) {
        unit.back -= dt;
        return { ...order, back: true };
      }
      unit.stuck = speed < 0.8 && order.speed > 2 ? unit.stuck + dt : max(0, unit.stuck - dt * 2);
      if (unit.stuck > STUCK) Object.assign(unit, { stuck: 0, back: REVERSE * between(0.8, 1.3) });
      return order;
    };

    const act = (unit, dt) => {
      const { body } = unit;
      if (!body.body) return units.splice(units.indexOf(unit), 1);
      if (body.damage > WRECK) {
        waiting = max(waiting, REPLACEMENT - state.level * 0.8);
        return retire(unit, true);
      }
      unit.idle += dt;
      if (hypot(body.x - unit.anchor[0], body.y - unit.anchor[1]) > 9) Object.assign(unit, { idle: 0, anchor: [body.x, body.y] });
      const away = hypot(game.pl.x - body.x, game.pl.y - body.y);
      const seen = away < 200 && onScreen(body, body.z);
      if (away > GONE || (!seen && ((!state.level && away > 60) || (unit.idle > 5 && away > 45) || (away > 170 && state.unseen > HOT)))) return retire(unit, false);
      look(unit, dt);
      const order = route && decide(unit, dt);
      if (!order) return;
      const { push, lean, ...motion } = drive(body, escape(unit, order, dt), dt);
      Object.assign(body, motion, { awake: true });
      Object.assign(body, keepOnRoad(body, (x, y) => roads.nearest(x, y), dt));
      body.sw[1] -= clamp(push, -9, 6) * 0.011 * dt * 60 * 0.12;
      body.sw[3] += clamp(lean, -9, 9) * 0.012 * dt * 60 * 0.12;
    };

    const reinforce = (dt) => {
      if (!state.level || game.mode !== 'car') {
        waiting = max(waiting, FIRST);
        return;
      }
      waiting -= dt;
      if (waiting > 0 || !route || state.unseen > (units.length ? HOT : CALLED) || units.length >= CARS[state.level]) return;
      waiting = spawn() ? between(1, 2.2) : 0.3;
    };

    const wail = (dt) => {
      noise -= dt;
      if (noise > 0) return;
      noise = 0.12;
      const near = units.map(({ body }) => ({ body, away: hypot(body.x - game.pl.x, body.y - game.pl.y) })).sort((a, b) => a.away - b.away)[0];
      if (!near || !state.level || near.away > SIREN) return;
      const [dx, dy] = [near.body.x - game.pl.x, near.body.y - game.pl.y];
      game.SN.siren(18 + near.away, clamp((dx * cos(game.pl.yaw) - dy * sin(game.pl.yaw)) / max(4, near.away), -0.8, 0.8));
    };

    return {
      units,
      get active() {
        return units.length > 0;
      },
      get roads() {
        return roads;
      },
      dismiss() {
        for (const unit of [...units]) retire(unit, false);
        waiting = FIRST;
      },
      hold() {
        for (const unit of units) {
          const { vx, vy, w } = unit.body;
          unit.held ??= { vx, vy, w };
          Object.assign(unit.body, { vx: 0, vy: 0, w: 0 });
        }
      },
      step(dt) {
        for (const unit of units) {
          if (!unit.held) continue;
          Object.assign(unit.body, unit.held);
          unit.held = null;
        }
        if (!units.length && (!state.level || game.mode !== 'car')) {
          route = null;
          waiting = FIRST;
          return;
        }
        learnRoads();
        plan(dt);
        reinforce(dt);
        for (const unit of [...units]) act(unit, dt);
        wail(dt);
      },
      lights(uniform) {
        if (!units.length || !state.level) return;
        const near = [...units].sort((a, b) => hypot(a.body.x - game.pl.x, a.body.y - game.pl.y) - hypot(b.body.x - game.pl.x, b.body.y - game.pl.y));
        const [one, two] = [near[0].body, (near[1] ?? near[0]).body];
        uniform.set(one.x, -one.y, two.x, -two.y);
      },
    };
  };
})();
