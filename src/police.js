(() => {
  const STARS = [1, 3, 6, 10, 15];
  const CRIMES = { scared: 0.5, person: 1, police: 2 };
  const COPS = [0, 2, 3, 4, 5, 6];
  const ARRIVAL = 3;
  const REPLACEMENT = 5;
  const NOTICED = 1.5;
  const TRAIL = 8;
  const SLOW = 5;
  const hiding = (level) => 12 + level * 4;

  const VIEW = 60;
  const RANGE = 26;
  const NEAR = { from: 26, to: 58, apart: 5 };
  const RUN = 5.6;
  const ADVANCE = 2.1;
  const PATROL = 1.7;
  const REACTION = 0.8;
  const WOUND = 8;
  const interval = (level) => 1.35 - level * 0.07;
  const accuracy = (level, distance, speed) => clamp(0.6 + level * 0.02 - distance * 0.013 - speed * 0.045, 0.05, 0.65);

  const EYES = 1.62;
  const ON_FOOT = new Set(['walk', 'roof', 'top']);
  const SCREENS = '.menu,.tour,.pho,.cine,.mapon';
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.300l2.950 6.250 6.750.9-4.950 4.700 1.250 6.750L12 17.600l-6 3.300 1.250-6.750L2.300 9.450l6.750-.9z"/></svg>';

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const between = (low, high) => low + Math.random() * (high - low);
  const angle = (value) => Math.atan2(Math.sin(value), Math.cos(value));

  const drawCar = (canvas, x, y, turn) => {
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    [[0, -15], [10, 11], [-10, 11]].forEach(([right, down], i) => canvas[i ? 'lineTo' : 'moveTo'](x + right * c - down * s, y + right * s + down * c));
    canvas.closePath();
  };

  const createWanted = () => {
    const state = { points: 0, level: 0, unseen: 0, spot: null };
    const clear = () => Object.assign(state, { points: 0, level: 0, unseen: 0, spot: null });
    return {
      state,
      clear,
      crime(kind, spot) {
        state.points = Math.max(state.points + CRIMES[kind], kind === 'police' ? STARS[1] : STARS[0]);
        Object.assign(state, { level: STARS.filter((points) => state.points >= points).length, unseen: 0, spot });
      },
      seen: (spot) => Object.assign(state, { unseen: 0, spot }),
      step(dt) {
        if (!state.level) return;
        state.unseen += dt;
        if (state.unseen > hiding(state.level)) clear();
      },
    };
  };

  const createHud = () => {
    const style = document.createElement('style');
    style.textContent = `#wanted{position:fixed;z-index:1;top:24px;right:24px;display:flex;flex-direction:column;align-items:flex-end;gap:6px;color:#fff;font:600 14px/1.2 system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none;opacity:0;transition:opacity .35s}
#wanted.on{opacity:1}
#wanted div{display:flex;gap:4px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.65))}
#wanted svg{width:28px;height:28px;fill:rgba(10,12,15,.5);transition:fill .2s}
#wanted svg.on{fill:#ffce54}
#wanted svg.new{animation:star .5s ease-out}
#wanted.lost svg.on{animation:lost 1s steps(2,jump-none) infinite}
#wanted span{opacity:0;transition:opacity .3s}#wanted.lost span{opacity:1}
@keyframes star{0%{transform:scale(2);fill:#fff}}
@keyframes lost{0%{fill:#ffce54}100%{fill:rgba(255,206,84,.25)}}
@media(prefers-reduced-motion:reduce){#wanted svg.new{animation:none}}
#shotby{position:fixed;left:50%;top:50%;width:220px;height:220px;margin:-110px;pointer-events:none;opacity:0}
#shotby svg{display:block;width:100%;height:100%;fill:none;stroke:#ff4a32;stroke-width:7;stroke-linecap:round;filter:drop-shadow(0 0 3px rgba(0,0,0,.5))}
@media(pointer:coarse){body:has(#wanted.on) #toast{top:calc(var(--below,164px) + 66px)}#wanted{top:calc(var(--below,164px) + 10px);left:50%;right:auto;transform:translateX(-50%);align-items:center;gap:2px}#wanted svg{width:26px;height:26px}}
@media(pointer:coarse) and (max-height:500px) and (max-width:820px){#wanted{top:calc(18px + env(safe-area-inset-top));left:auto;right:calc(114px + env(safe-area-inset-right));transform:none}}
@media(pointer:coarse) and (max-height:500px){#shotby{width:130px;height:130px;margin:-65px}}
@media(max-width:1180px) and (pointer:fine){#wanted{top:72px}}
body:not(.play) :is(#wanted,#shotby),body:is(${SCREENS},.bare,.dead) :is(#wanted,#shotby),body:has(#top.m) #wanted{display:none}`;
    const wanted = Object.assign(document.createElement('div'), { id: 'wanted', innerHTML: `<div>${STAR.repeat(STARS.length)}</div><span>Полиция вас не видит</span>` });
    const arrow = Object.assign(document.createElement('div'), { id: 'shotby', innerHTML: '<svg viewBox="0 0 220 220"><path d="M82 14a100 100 0 0 1 56 0"/></svg>' });
    wanted.setAttribute('role', 'status');
    document.head.append(style);
    document.body.append(wanted, arrow);
    const stars = wanted.querySelectorAll('svg');
    const modes = document.getElementById('mm');
    const touch = matchMedia('(pointer:coarse)');
    let shown = 0;
    let placed = 0;
    const place = (dt) => {
      placed -= dt;
      if (placed > 0 || !touch.matches) return;
      const { bottom } = modes.getBoundingClientRect();
      if (bottom) document.body.style.setProperty('--below', `${Math.round(bottom)}px`);
      placed = 0.3;
    };
    let pain = 0;
    let source = null;
    return {
      struck: (from) => ([source, pain] = [from, 1]),
      show({ level, unseen }, player, dt) {
        if (level) place(dt);
        wanted.classList.toggle('on', level > 0);
        wanted.classList.toggle('lost', level > 0 && unseen > NOTICED * 2);
        if (level !== shown) {
          stars.forEach((star, i) => {
            star.classList.toggle('on', i < level);
            star.classList.toggle('new', i >= shown && i < level);
          });
          wanted.setAttribute('aria-label', level ? `Розыск: ${level} из ${STARS.length}` : '');
          shown = level;
        }
        pain = Math.max(0, pain - dt);
        arrow.style.opacity = Math.min(1, pain * 2).toFixed(2);
        if (pain) arrow.style.transform = `rotate(${angle(Math.atan2(source.x - player.x, source.y - player.y) - player.yaw).toFixed(3)}rad)`;
      },
    };
  };

  const start = (game, weapon) => {
    const wanted = createWanted();
    const hud = createHud();
    const field = window.__createPoliceField(game);
    const squad = window.__createSquad(game);
    const cops = Array.from({ length: squad.SLOTS }, () => null);
    const { state } = wanted;
    const player = { x: 0, y: 0, speed: 0 };
    let reinforcement = 0;
    let figures = null;

    const health = () => window.__health;
    const present = () => (ON_FOOT.has(game.mode) || game.mode === 'car') && !health().state.dead;
    const spotNow = () => ({ x: game.pl.x, y: game.pl.y, height: game.pl.g || 0 });
    const alive = () => cops.filter((cop) => cop && !cop.down);

    const sees = (from, height, reach = VIEW) => {
      const { x, y, y3 } = game.pl;
      const [dx, dy, dz] = [x - from.x, y3 - 0.1 - height, -(y - from.y)];
      const length = Math.hypot(dx, dy, dz);
      if (length > reach) return false;
      if (length < 1.5) return true;
      return !weapon.world.trace([from.x, height, -from.y], [dx / length, dy / length, dz / length], length - 0.6, { people: false }).surface;
    };

    const onScreen = ({ x, y }, height) => {
      const { yaw } = game.pl;
      const [dx, dy] = [x - game.pl.x, y - game.pl.y];
      const length = Math.hypot(dx, dy);
      return length < 14 || ((dx * Math.sin(yaw) + dy * Math.cos(yaw)) / length > 0.45 && sees({ x, y }, height + EYES, 220));
    };
    const chase = window.__createChase({ game, crash: window.__crash, sees, onScreen, wanted });

    const enlist = (slot, x, y, height) => {
      squad.revive(slot);
      cops[slot] = {
        slot, x, y, height, yaw: Math.atan2(game.pl.x - x, game.pl.y - y), phase: Math.random() * 6, pace: 0, pitch: 0, kick: 0, aiming: false,
        prefer: between(8, 17), watch: Math.random() * 0.3, sight: false, lost: Infinity, ready: 0, cooldown: 0, goal: null, stuck: 0, down: false, side: Math.random() < 0.5 ? -1 : 1, age: 0,
      };
    };

    const freeSlot = () => {
      const empty = cops.indexOf(null);
      if (empty >= 0) return empty;
      const bodies = cops.filter((cop) => cop.down && !onScreen(cop, cop.height)).sort((a, b) => b.age - a.age);
      return bodies[0]?.slot ?? -1;
    };

    const spawn = () => {
      const slot = freeSlot();
      if (slot < 0) return false;
      for (let i = 0; i < 6; i++) {
        const place = field.sample(NEAR.from, NEAR.to);
        if (!place) return false;
        const [x, y] = place;
        const height = game.ground(x, y, (state.spot.height || 0) + 1);
        const crowded = alive().some((cop) => Math.hypot(cop.x - x, cop.y - y) < NEAR.apart);
        if (height === null || crowded || Math.hypot(x - game.pl.x, y - game.pl.y) < NEAR.from * 0.8 || onScreen({ x, y }, height)) continue;
        enlist(slot, x, y, height);
        return true;
      }
      return false;
    };

    const dismissAll = () => {
      cops.forEach((cop, slot) => cop && squad.hide(slot));
      cops.fill(null);
      chase.dismiss();
    };

    const walk = (cop, target, pace, dt) => {
      const [dx, dy] = [target[0] - cop.x, target[1] - cop.y];
      const heading = Math.atan2(dx, dy);
      const step = Math.min(pace * dt, Math.hypot(dx, dy));
      for (const turn of [0, 0.6, 1.2, -0.6, -1.2, 1.9]) {
        const way = heading + turn * cop.side;
        const [ahead, reach] = [[Math.sin(way), Math.cos(way)], step + 0.35];
        if (!field.standable(cop.x + ahead[0] * reach, cop.y + ahead[1] * reach, cop.height)) continue;
        const [x, y] = game.cars_(cop.x, cop.y, cop.x + ahead[0] * step, cop.y + ahead[1] * step);
        const height = game.ground(x, y, cop.height + 1);
        if (height === null || !field.standable(x, y, cop.height)) continue;
        const moved = Math.hypot(x - cop.x, y - cop.y);
        cop.stuck = moved < step * 0.4 ? cop.stuck + dt : Math.max(0, cop.stuck - dt);
        Object.assign(cop, { x, y, height: cop.height + (height - cop.height) * Math.min(1, dt * 12) });
        return way;
      }
      cop.stuck += dt;
      return heading;
    };

    const keepApart = (cop, dt) => {
      for (const other of alive()) {
        const [dx, dy] = [cop.x - other.x, cop.y - other.y];
        const gap = Math.hypot(dx, dy);
        if (other === cop || gap > 1.6 || gap < 0.01) continue;
        const [x, y] = [cop.x + (dx / gap) * dt, cop.y + (dy / gap) * dt];
        if (field.standable(x, y, cop.height)) Object.assign(cop, { x, y });
      }
    };

    const look = (cop, dt) => {
      cop.watch -= dt;
      if (cop.watch <= 0) Object.assign(cop, { watch: between(0.22, 0.34), sight: present() && sees(cop, cop.height + EYES) });
      cop.lost = cop.sight ? 0 : cop.lost + dt;
      if (cop.sight) wanted.seen(spotNow());
    };

    const shoot = (cop, distance) => {
      const from = squad.muzzle(cop.slot, cop);
      const { x, y, y3 } = game.pl;
      const chest = [x, y3 - 0.35, -y];
      const lucky = Math.random() < accuracy(state.level, distance, player.speed);
      const [side, up] = lucky ? [0, 0] : [between(0.45, 1.5) * (Math.random() < 0.5 ? -1 : 1), between(-0.4, 0.7)];
      const aim = [chest[0] + Math.cos(cop.yaw) * side, chest[1] + up, chest[2] + Math.sin(cop.yaw) * side];
      const length = Math.hypot(...aim.map((value, i) => value - from[i]));
      const dir = aim.map((value, i) => (value - from[i]) / length);
      let to = aim;
      if (!lucky) {
        const hit = weapon.world.trace(from, dir, 90, { people: false });
        to = hit.point;
        weapon.world.impact(hit, dir, { punch: 4, force: 1 });
      }
      weapon.state.tracers.push({ from, to, age: 0 });
      game.DB?.emit(3, ...from, 0, 0, 0, 0.3, 0.13, 0.06, 0, 6, 4, 1.8, 0.9);
      game.DB?.emit(5, ...from, ...dir.map((value) => value * 3), 1.2, 0.03, 0.12, 0, 6, 3.4, 1, 1);
      const loudness = 1 / (1 + (distance / 14) ** 2);
      weapon.sound.play('shot', 'pistol', Math.max(0.08, loudness), clamp(Math.sin(Math.atan2(cop.x - x, cop.y - y) - game.pl.yaw), -0.8, 0.8));
      Object.assign(cop, { kick: 1, cooldown: interval(state.level) * between(0.75, 1.35) });
      if (lucky && health().hurt(WOUND, 'Застрелила полиция')) hud.struck({ x: cop.x, y: cop.y });
    };

    const fight = (cop, distance, dt) => {
      const { x, y, y3 } = game.pl;
      const pace = distance > cop.prefer ? ADVANCE : 0;
      const target = field.toward(cop.x, cop.y) ?? [x, y];
      if (pace) walk(cop, distance < 14 ? [x, y] : target, pace, dt);
      const wish = Math.atan2(x - cop.x, y - cop.y);
      const turn = angle(wish - cop.yaw);
      cop.yaw += turn * Math.min(1, dt * 9);
      Object.assign(cop, { aiming: true, pace, pitch: clamp((Math.atan2(y3 - 0.35 - cop.height - 1.42, distance) * 180) / Math.PI, -40, 55) });
      cop.ready += dt;
      cop.cooldown -= dt;
      if (cop.ready > REACTION && cop.cooldown <= 0 && Math.abs(turn) < 0.2) shoot(cop, distance);
    };

    const search = (cop, dt) => {
      const left = field.distance(cop.x, cop.y);
      const arrived = left < 5;
      if (arrived && (!cop.goal || Math.hypot(cop.goal[0] - cop.x, cop.goal[1] - cop.y) < 1.5 || cop.stuck > 1)) Object.assign(cop, { goal: field.sample(6, 22), stuck: 0 });
      if (!arrived && state.unseen < TRAIL) cop.goal = null;
      const target = cop.goal ?? field.toward(cop.x, cop.y);
      const pace = !target ? 0 : cop.goal ? PATROL : RUN;
      if (cop.goal && cop.stuck > 1.5) cop.goal = null;
      stride(cop, target, pace, dt);
      cop.ready = Math.max(0, cop.ready - dt);
    };

    const stride = (cop, target, pace, dt) => {
      if (pace) cop.yaw += angle(walk(cop, target, pace, dt) - cop.yaw) * Math.min(1, dt * 8);
      Object.assign(cop, { aiming: false, pace });
    };

    const leave = (cop, dt) => {
      const [dx, dy] = [cop.x - game.pl.x, cop.y - game.pl.y];
      const length = Math.hypot(dx, dy) || 1;
      if (cop.stuck > 1) Object.assign(cop, { side: -cop.side, stuck: 0 });
      stride(cop, [cop.x + (dx / length) * 5, cop.y + (dy / length) * 5], PATROL, dt);
      return length > VIEW || !onScreen(cop, cop.height);
    };

    const act = (cop, dt) => {
      if (cop.down) return;
      if (squad.isDown(cop.slot)) {
        Object.assign(cop, { down: true, age: 0 });
        reinforcement = Math.max(reinforcement, REPLACEMENT - state.level * 0.6);
        return;
      }
      const distance = Math.hypot(game.pl.x - cop.x, game.pl.y - cop.y);
      cop.kick *= Math.exp(-dt * 12);
      let gone = false;
      if (!state.level) gone = leave(cop, dt);
      else {
        look(cop, dt);
        if (present() && cop.lost < 0.5 && distance < RANGE) fight(cop, distance, dt);
        else search(cop, dt);
        gone = distance > NEAR.to * 2 || (cop.stuck > 3 && !onScreen(cop, cop.height));
      }
      keepApart(cop, dt);
      cop.phase += (cop.pace * dt * Math.PI * 2) / (cop.pace > 3 ? 2.7 : 1.45);
      if (!gone) return squad.show(cop.slot, cop);
      squad.hide(cop.slot);
      cops[cop.slot] = null;
    };

    const bury = (dt) => {
      for (const cop of cops) {
        if (!cop?.down) continue;
        cop.age += dt;
        const body = weapon.people.fallen.get(squad.man(cop.slot));
        if (body && !body.buried) continue;
        squad.hide(cop.slot);
        cops[cop.slot] = null;
      }
    };

    const reinforce = (dt) => {
      reinforcement -= dt;
      if (reinforcement > 0 || (game.mode === 'car' && player.speed > SLOW) || state.unseen > TRAIL || !field.ready || alive().length >= COPS[state.level]) return;
      reinforcement = spawn() ? between(0.5, 1.4) : 0.25;
    };

    const measure = (dt) => {
      const { x, y } = game.pl;
      const speed = Math.min(30, Math.hypot(x - player.x, y - player.y) / dt);
      Object.assign(player, { x, y, yaw: game.pl.yaw, speed: player.speed + (speed - player.speed) * Math.min(1, dt * 5) });
    };

    let previous = performance.now();
    const frame = (now) => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      if (document.body.matches(SCREENS)) chase.hold();
      if (dt <= 0 || !health() || document.body.matches(SCREENS)) return;
      measure(dt);
      if (health().state.dead && health().state.dead < 1.6 && (state.level || chase.active || cops.some(Boolean))) {
        wanted.clear();
        dismissAll();
      }
      wanted.step(dt);
      hud.show(state, player, dt);
      chase.step(dt);
      const busy = state.level > 0 || cops.some(Boolean);
      if (!busy) {
        field.reset();
        squad.dismiss();
        return;
      }
      const ready = squad.call(game.pl);
      if (figures !== squad.figures) {
        figures = squad.figures;
        cops.fill(null);
      }
      if (state.level) field.step(state.spot, dt);
      if (!ready) return;
      bury(dt);
      if (state.level) reinforce(dt);
      for (const cop of cops) if (cop) act(cop, dt);
    };
    requestAnimationFrame(frame);

    window.__police = {
      state,
      cops,
      field,
      squad,
      chase,
      lights: chase.lights,
      witness(men, scared) {
        if (!present()) return;
        if (!state.level) reinforcement = ARRIVAL;
        for (const man of men) {
          const police = cops.some((cop) => cop && squad.man(cop.slot) === man);
          wanted.crime(scared.has(man) ? 'scared' : police ? 'police' : 'person', spotNow());
        }
      },
      drawMap(canvas, scale, edge) {
        const [s, c] = [Math.sin(game.pl.yaw), Math.cos(game.pl.yaw)];
        for (const { x, y, yaw } of [...alive().map((cop) => ({ x: cop.x, y: cop.y })), ...chase.units.map(({ body }) => body)]) {
          const [dx, dy] = [(x - game.pl.x) * scale, (game.pl.y - y) * scale];
          const at = [dx * c + dy * s, dy * c - dx * s];
          const length = Math.hypot(...at) || 1;
          const pull = clamp(length, 26, edge) / length;
          canvas.beginPath();
          if (yaw === undefined) canvas.arc(at[0] * pull, at[1] * pull, 9, 0, 7);
          else drawCar(canvas, at[0] * pull, at[1] * pull, yaw - game.pl.yaw);
          Object.assign(canvas, { fillStyle: '#2f6bff', strokeStyle: '#fff', lineWidth: 3 });
          canvas.fill();
          canvas.stroke();
        }
      },
    };
  };

  const waiting = setInterval(() => {
    if (!window.__spb || !window.__weapon || !window.__health) return;
    clearInterval(waiting);
    start(window.__spb, window.__weapon);
  }, 200);
})();
