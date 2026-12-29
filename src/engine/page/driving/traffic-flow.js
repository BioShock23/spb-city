// Instantiated once inside PN. Coordinates are metres, yaw is measured
// clockwise from north. Body dimensions (h, w) are half-length and half-width.
export function trafficFlow({lane, at, connect, roadNet}) {
  const {min, max, abs, sin, cos, floor, sqrt} = Math;
  const cells = new Map(), buckets = [], candidates = [];
  const key = (x, y) => x * 65536 + y;
  const cell = x => floor(x / 48);
  let cursor = 0, rearRange = 85;

  function target(cap, demand, cars) {
    let queued = 0;
    for (const car of cars) if (car.ws > 4 && car.v < .4 && !car.rd) queued++;
    // Keep weather / device / user scaling, including zero. Pause spawning
    // if a persistent queue covers a third of the fleet.
    if (queued >= 8 && queued * 3 >= cars.length) return floor(min(cap,demand,cars.length));
    return floor(min(cap, demand) * 115 / 100);
  }

  function index(bodies) {
    for (const bucket of cells.values()) bucket.length = 0;
    cells.clear();
    rearRange = 85;
    for (const body of bodies) {
      if (body.o.player) rearRange = max(85, min(200, 8 + 3.75 * body.v));
      const k = key(cell(body.x), cell(body.y));
      let bucket = cells.get(k);
      if (!bucket) {
        bucket = buckets[cells.size] ??= [];
        cells.set(k, bucket);
      }
      bucket.push(body);
    }
  }

  // Scratch result, consumed before the next query. PN still performs
  // the exact height, distance, route and capsule tests.
  function near(car, radius) {
    candidates.length = 0;
    const right = cell(car.x + radius), top = cell(car.y + radius);
    for (let x = cell(car.x - radius); x <= right; x++) {
      for (let y = cell(car.y - radius); y <= top; y++) {
        const bucket = cells.get(key(x, y));
        if (bucket) for (const body of bucket) candidates.push(body);
      }
    }
    return candidates;
  }

  function speed(body, dx, dy) {
    const player = body.o.player;
    const along = sin(body.yaw) * dx + cos(body.yaw) * dy;
    if (!player) return max(0, (body.v || 0) * along);
    const side = cos(body.yaw) * dx - sin(body.yaw) * dy;
    return max(0, player.v * along + (player.vl || 0) * side);
  }

  // IDM interaction term. The free acceleration already contains PN's
  // road speed, driver style and weather. Keep signal braking independent.
  function follow(car, free, accel, gap, leader, merging) {
    const v = car.v;
    const headway = (car.bus ? 1.65 : 1.35) / car.vk;
    const desired = 2.3 + max(0, v * headway + v * (v - leader) / (2 * sqrt(accel * 2.25)));
    // PN inflates the side clearance while lanes converge. If the leader
    // is pulling clear, account for the opening gap over the next 0.8 s.
    if (merging && gap > 0) gap += .8 * max(0, leader-v);
    const factor = 1 - (desired / max(.35, gap)) ** 2;
    return factor < 0 ? min(free, accel * factor) : min(free, free * factor);
  }

  // Two lanes tapering into one may have no intersection cluster at all.
  // Anticipate PN's merge order (distance to the common exit, then stable
  // vehicle id within 2 m) before the side-by-side capsules overlap.
  function merge(car, link, bodies, free) {
    if (!link || link.cl || car.cp.con || !link.con) return free;
    const remaining = car.cp.len - car.at + link.len;
    if (remaining > 18 + car.v * 3) return free;
    for (const body of bodies) {
      const other = body.o;
      if (!other.cp || other.cp === car.cp) continue;
      const next = other.cp.con ? other.cp : other.rt[other.rt.indexOf(other.cp)+1];
      if (!next || next === link || next.a !== link.a || next.ln !== link.ln) continue;
      const ahead = remaining - (other.cp.len - other.at + (other.cp.con ? 0 : next.len));
      if (ahead < (other.id < car.id ? -2 : 2)) continue;
      const deficit = car.hl + body.h + 2.3 + car.v * 1.3 - ahead;
      if (deficit <= 0) continue;
      const time = max(1.5, remaining / max(1, car.v));
      free = min(free, max(-3, (max(0, body.v - deficit / time) - car.v) * .8));
    }
    return free;
  }

  // A lane change is an offset on the new lane, decaying with distance.
  // Sampling the same curve for lookahead prevents blind acceleration into
  // an obstacle. A stopped car cannot slide sideways.
  function shift(change, s) {
    const u = min(1, max(0, (s - change.start) / change.length));
    return change.offset * (1 - u*u*(3 - 2*u));
  }

  function moving(car, dt) {
    if (!car.change) return false;
    if (car.yl) { // hand over the existing shift to convoy avoidance
      car.change = null;
      return false;
    }
    const offset = shift(car.change, car.s);
    car.shv = (offset - car.sh) / dt;
    car.sh = offset;
    if (!offset) car.change = null;
    return true;
  }

  // Reserve both lanes during the manoeuvre. Look in both directions and
  // leave the rear driver time to close without having to brake hard.
  function clear(car, point, length) {
    const dx = point[3], dy = point[4];
    for (const body of near(car, rearRange)) {
      if (body.o === car || abs(body.z - car.z) > 2.4) continue;
      const x = body.x - point[0], y = body.y - point[1];
      const side = x * dy - y * dx;
      const other = body.o;
      const cross = sin(body.yaw) * dy - cos(body.yaw) * dx;
      const along = cos(body.yaw) * dy + sin(body.yaw) * dx;
      const player = other.player;
      const target = side + (player ? (cross*player.v + along*(player.vl || 0))*2 : other.change ? -other.sh : 0);
      const source = other.change ? target + other.change.offset : side;
      const margin = car.wd + body.w + .45 + abs(cross)*(body.h-body.w);
      if (min(source,target) > margin || max(source,target) < -margin) continue;
      const ahead = x * dx + y * dy, gap = abs(ahead) - car.hl - body.h;
      const v = speed(body, dx, dy);
      if (ahead < 0) {
        if (gap < 3 + v*1.25 + max(0,v-car.v)*2.5) return false;
      } else if (gap < max(length, 3 + car.v*1.45 + max(0,car.v-v)*2.5)) return false;
    }
    return true;
  }

  function straight(path, s, p, length) {
    const end = at(path,s+length);
    return Math.hypot(end[0]-p[0]-length*p[3], end[1]-p[1]-length*p[4]) < .15;
  }

  function consider(car, time) {
    const path = car.cp, arc = path.a;
    if (car.cv !== undefined || car.bus || car.bs || car.yl || car.ob || car.change || car.cooldown > time ||
        car.gr.length || car.sh || car.shT || car.v < 5 || path.con || path.cl || car.rt[0] !== path ||
        path.ln < 0 || arc.n < 2 || arc.r.rules?.forward == null || car.at < 8) return;
    const length = max(20, car.v*2.7);
    const room = length + 18;
    if (path.len-car.at < room || path.sg.some(([s]) => s > car.at && s-car.at < room)) return;
    const link = car.rt[1], out = car.rt[2];
    // Never rewire an internal shortcut, a signal-carrying connector or
    // a reserved crossing. Preserve the planned legal turn.
    if (link && (link.sg.length || !out || out.a.from !== arc.to || !roadNet.turn(arc,out.a))) return;
    const turn = link?.turn || 0;
    const wrongLane = link && roadNet.preference(path,turn) < 1;
    const drop = link && abs(turn) < .45 && path.ln >= out.a.n;
    const leader = car.bb;
    const pass = !link && leader && leader.o === car.bk && !leader.o.rd && !leader.o.q?.red &&
      leader.v < car.v - 2 && cos(leader.yaw-car.yaw) > .85 &&
      Math.hypot(leader.x-car.x,leader.y-car.y) > length + car.hl + leader.h;
    if (!wrongLane && !drop && !pass) return;
    const here = at(path,car.at);
    if (!straight(path,car.at,here,length)) return;
    for (const delta of drop ? [-1] : [1,-1]) {
      const n = path.ln + delta;
      if (n < 0 || n >= arc.n || roadNet.lane(arc,n,false) !== n) continue;
      const lines = arc.r.rules.lines;
      const boundaries = arc.d > 0 ? lines?.f : lines?.b;
      if (boundaries?.[min(n,path.ln)] & (delta > 0 ? 1 : 2)) continue;
      if (roadNet.preference({a:arc,ln:n},turn) < 1) continue;
      const next = lane(arc,n);
      const sample = at(next,car.at);
      const s = car.at + (here[0]-sample[0])*sample[3] + (here[1]-sample[1])*sample[4];
      if (s < 8 || next.len-s < room || next.sg.some(([pos]) => pos > s && pos-s < room)) continue;
      const p = at(next,s);
      const offset = (here[0]-p[0])*p[4] - (here[1]-p[1])*p[3];
      if (offset*delta < 2.75 || abs(offset) > 4.8 || abs(here[3]-p[3])+abs(here[4]-p[4]) > .01 ||
          abs((here[0]-p[0])*p[3]+(here[1]-p[1])*p[4]) > .05 ||
          !straight(next,s,p,length) || !clear(car,p,length)) continue;
      car.rt[0] = car.cp = next;
      if (link) car.rt[1] = connect(next,out);
      car.s = car.at = s;
      car.ln = n;
      car.sh = offset;
      car.change = {start:s,length,offset};
      car.cooldown = time + 8;
      car.a0 = NaN;
      return;
    }
  }

  function plan(cars, time) {
    for (let i=0; i<min(4,cars.length); i++) {
      if (cursor >= cars.length) cursor = 0;
      consider(cars[cursor++],time);
    }
  }

  // A player or a stopped vehicle is not necessarily a member of PN's
  // outgoing lane queue. Check the actual swept path and the space needed
  // for this car beyond it, before granting the intersection.
  function blocked(car, request) {
    const exit = request.out, width = car.wd + .15;
    const clearance = 2 * car.hl + 2.3;
    for (const path of request.Z) if (occupied(path, path.len)) return true;
    return exit && occupied(exit, clearance);

    function occupied(path, distance) {
      const samples = path.sm;
      const end = min(samples.length - 1, Math.ceil(distance / path.len * (samples.length - 1)));
      const start = samples[0];
      for (const body of near({x:start[0], y:start[1]}, min(distance,path.len) + 10)) {
        if (body.o === car || body.v > 1 || body.gh || body.o.tram) continue;
        // PN already arbitrates other drivers on the crossing itself.
        if (body.o.cp && path !== exit) continue;
        const limit = (width + body.w) ** 2;
        for (let i=0; i<=end; i++) {
          const point = samples[i];
          if (abs(body.z - point[2]) > 2.4) continue;
          for (let j=0; j<body.L.length; j+=2) {
            if ((body.L[j]-point[0])**2 + (body.L[j+1]-point[1])**2 < limit) return true;
          }
        }
      }
      return false;
    }
  }

  return {target, index, near, speed, follow, blocked, merge, plan, shift, moving};
}
