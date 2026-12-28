(() => {
  const FULL = 100;
  const REST = 5;
  const HEALING = 22;
  const LINGER = 1.2;
  const DEATH_TIME = 3;
  const SHIELD = 3;
  const CRASH_PAUSE = 0.5;
  const CAR_FORGET = 1;
  const EYES = 1.72;
  const LYING = 0.35;

  const FALL = { safe: 10.5, deadly: 20 };
  const CRASH = { safe: 9, deadly: 32 };
  const RUN_OVER = { safe: 2, deadly: 16 };
  const CAR = { length: 2.2, width: 0.95, height: 1.4 };
  const BUS = { length: 5.9, width: 1.3, height: 3 };
  const BODY = 0.3;
  const ON_FOOT = new Set(['walk', 'roof']);
  const SCREENS = '.tour,.pho,.cine,.mapon';

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const damage = (speed, { safe, deadly }) => (Math.max(0, speed - safe) / (deadly - safe)) * FULL;

  const createHealth = () => {
    const state = { value: FULL, calm: Infinity, dead: 0, shield: 0, cause: '' };
    return {
      state,
      hurt(amount, cause) {
        if (amount <= 0 || state.dead || state.shield > 0) return false;
        Object.assign(state, { value: Math.max(0, state.value - amount), calm: 0, cause });
        if (!state.value) state.dead = DEATH_TIME;
        return true;
      },
      step(dt) {
        state.calm += dt;
        state.shield = Math.max(0, state.shield - dt);
        if (state.dead) {
          state.dead = Math.max(0, state.dead - dt);
          if (state.dead) return false;
          Object.assign(state, { value: FULL, calm: Infinity, shield: SHIELD });
          return true;
        }
        if (state.calm > REST) state.value = Math.min(FULL, state.value + HEALING * dt);
        return false;
      },
    };
  };

  const createHud = () => {
    const style = document.createElement('style');
    style.textContent = `#hp{display:flex;align-items:center;gap:8px;height:16px;margin-bottom:8px;opacity:0;transition:opacity .5s;color:#fff;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
#hp.on{opacity:1;transition-duration:.1s}
#hp svg{width:16px;height:16px;flex:none;fill:currentColor}
#hp div{position:relative;width:148px;height:6px;border-radius:3px;background:rgba(10,12,15,.55);overflow:hidden}
#hp i{position:absolute;inset:0;border-radius:3px;background:#ff6a4d;transform-origin:0 50%;transition:transform .7s .25s ease-out}
#hp i+i{background:#fff;transition:none}
#hp.low{color:#ff6a4d}#hp.low i+i{background:#ff6a4d}
#wound,#death{position:fixed;inset:0;pointer-events:none;opacity:0}
#wound{background:radial-gradient(ellipse at center,transparent 52%,rgba(150,12,8,.45) 82%,rgba(110,4,4,.8))}
#death{z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#0b0c0e;color:#fff;font-family:system-ui,sans-serif;text-align:center;transition:opacity .7s}
#death b{font-size:40px;font-weight:700;line-height:1.1;letter-spacing:-.01em}#death span{font-size:16px;opacity:.7}
.dead #death{opacity:.94;transition:opacity 1.1s .5s ease-in}
body:not(.play) :is(#wound,#death),body:is(${SCREENS},.bare) :is(#wound,#death,#hp){display:none}`;
    const add = (id, html) => Object.assign(document.createElement('div'), { id, innerHTML: html });
    const bar = add('hp', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S3 15 3 8.700A4.900 4.900 0 0 1 12 6a4.900 4.900 0 0 1 9 2.700C21 15 12 21 12 21z"/></svg><div><i></i><i></i></div>');
    bar.setAttribute('role', 'meter');
    bar.setAttribute('aria-label', 'Здоровье');
    const wound = add('wound', '');
    const death = add('death', '<b>Вы погибли</b><span></span>');
    document.head.append(style);
    document.getElementById('pl').prepend(bar);
    document.getElementById('snap').after(wound);
    document.body.append(death);
    const levels = bar.querySelectorAll('i');
    let shock = 0;
    return {
      jolt: (amount) => (shock = clamp(shock + amount / 40, 0.35, 1)),
      show({ value, calm, dead, cause }, dt) {
        shock *= Math.exp(-dt * 3.5);
        const part = value / FULL;
        bar.classList.toggle('on', value < FULL || calm < LINGER);
        bar.classList.toggle('low', part <= 0.35);
        bar.setAttribute('aria-valuenow', Math.round(value));
        for (const level of levels) level.style.transform = `scaleX(${part.toFixed(3)})`;
        wound.style.opacity = clamp((1 - part) * 0.9 + shock * 0.6, 0, 1).toFixed(3);
        document.body.classList.toggle('dead', dead > 0);
        if (dead) death.lastChild.textContent = cause;
      },
    };
  };

  const velocityOf = ({ vx, vy, v = 0, yaw = 0 }) => (vx === undefined ? [Math.sin(yaw) * v, Math.cos(yaw) * v] : [vx, vy]);

  const touches = (car, { x, y, y3 }) => {
    const { length, width, height } = car.bus ? BUS : CAR;
    const [dx, dy] = [x - car.x, y - car.y];
    if (Math.abs(dx) + Math.abs(dy) > 12 || Math.abs(y3 - EYES - (car.z || 0)) > height) return false;
    const [s, c] = [Math.sin(car.yaw || 0), Math.cos(car.yaw || 0)];
    return Math.abs(dx * s + dy * c) < length + BODY && Math.abs(dx * c - dy * s) < width + BODY;
  };

  const start = (game) => {
    const health = createHealth();
    const hud = createHud();
    const { state } = health;
    let pushed = [0, 0];
    let crashed = 0;
    const met = new Map();
    let fallen = 0;

    const vulnerable = () => (ON_FOOT.has(game.mode) || game.mode === 'car') && !document.body.matches(SCREENS);
    const hurt = (amount, cause) => {
      if (!vulnerable() || !health.hurt(amount, cause)) return false;
      hud.jolt(amount);
      game.pl.shake = Math.max(game.pl.shake || 0, Math.min(0.6, amount / 90));
      game.SN.hit('box', clamp(amount / 60, 0.3, 1));
      return true;
    };

    const meetCars = (dt) => {
      for (const [car, left] of met) left > dt ? met.set(car, left - dt) : met.delete(car);
      if (game.mode !== 'walk') return;
      for (const car of [...game.cars, ...game.still]) {
        if (!touches(car, game.pl)) continue;
        const velocity = velocityOf(car);
        const fresh = !met.has(car);
        if (!fresh || hurt(damage(Math.hypot(...velocity), RUN_OVER), 'Под колёсами')) met.set(car, CAR_FORGET);
        if (fresh && met.has(car)) pushed = velocity.map((value) => value * 0.8);
      }
    };

    const slide = (dt) => {
      if (Math.hypot(...pushed) < 0.3) return;
      const { x, y } = game.pl;
      const next = [x + pushed[0] * dt, y + pushed[1] * dt];
      if (game.mode === 'walk' && !game.inB(...next) && game.ground(...next, 1) !== null) Object.assign(game.pl, { x: next[0], y: next[1] });
      else pushed = [0, 0];
      pushed = pushed.map((value) => value * Math.exp(-dt * 4));
    };

    const revive = () => {
      if (!vulnerable()) return;
      if (game.mode !== 'walk') game.setMode('walk');
      const { x, y, yaw } = game.pl;
      game.tp(...(game.freeAt(x, y, 0.8) ?? [x, y]), (yaw * 180) / Math.PI);
    };

    let previous = performance.now();
    const frame = (now) => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      crashed -= dt;
      meetCars(dt);
      slide(dt);
      if (state.dead && !fallen) dispatchEvent(new Event('blur'));
      if (state.dead) for (const key of Object.keys(game.keys)) game.keys[key] = false;
      if (health.step(dt)) revive();
      fallen = state.dead ? fallen + (1 - fallen) * (1 - Math.exp(-dt * 6)) : 0;
      hud.show(state, dt);
    };
    requestAnimationFrame(frame);

    window.__health = {
      state,
      hurt,
      land: (speed) => hurt(damage(speed, FALL), 'Падение с высоты'),
      crash(speed) {
        if (crashed <= 0 && hurt(damage(speed, CRASH), 'Авария')) crashed = CRASH_PAUSE;
      },
      camera(view) {
        if (!fallen || !ON_FOOT.has(game.mode)) return;
        view.position.y += (game.pl.g + LYING - view.position.y) * fallen;
        view.rotation.z += fallen * 1.2;
      },
    };
  };

  const hold = (event) => {
    if (!document.body.classList.contains('dead') || event.code === 'Escape' || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  for (const type of ['keydown', 'mousedown', 'wheel']) addEventListener(type, hold, { capture: true, passive: false });

  addEventListener('pointerdown', (event) => event.pointerType !== 'mouse' && hold(event), true);

  const waiting = setInterval(() => {
    if (!window.__spb) return;
    clearInterval(waiting);
    start(window.__spb);
  }, 100);
})();
