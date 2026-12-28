(() => {
  const REPEAT = 0.12;
  const HANDS = '<svg viewBox="0 0 24 24"><path d="M7 11V6.500a1.500 1.500 0 0 1 3 0V10V4.500a1.500 1.500 0 0 1 3 0V10V5.500a1.500 1.500 0 0 1 3 0V11V8a1.500 1.500 0 0 1 3 0v6.500a6.500 6.500 0 0 1-6.500 6.500c-2.500 0-4-1-5.200-3L4 13.500a1.500 1.500 0 0 1 2.500-1.500z"/></svg>';
  const stroke = (path) => `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  const BUTTONS = {
    fire: ['Огонь', '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2c2.200 1.800 3.500 4.200 3.500 7v1h-7V9c0-2.800 1.300-5.200 3.500-7zM8.500 11.500h7V19h-7zM7.500 20.500h9V22h-9z"/></svg>'],
    sight: ['Целиться', stroke('<circle cx="12" cy="12" r="6.500"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>')],
    load: ['Перезарядить', stroke('<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3v4.500H15"/>')],
    swap: ['Сменить оружие', ''],
    hbr: ['Ручник', 'Ручник'],
    view: ['Сменить вид', stroke('<path d="M3 8.500h3.500L8 6h8l1.500 2.500H21V19H3z"/><circle cx="12" cy="13.500" r="3.200"/>')],
  };
  const STYLE = `*,button{touch-action:pan-x pan-y}
@media(pointer:coarse){input{font-size:16px!important}}
#fire,#sight,#load,#swap,#view{--low:152px;background:rgba(18,21,25,.36);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
:is(#fire,#sight,#load,#swap,#view) svg{pointer-events:none}
#fire{right:22px;bottom:calc(var(--low) + 14px);width:96px;height:96px;border-radius:50%;background:rgba(190,48,32,.5)}#fire svg{width:40px;height:40px}
#fire:active{background:rgba(230,70,48,.75)}
#sight{right:38px;bottom:calc(var(--low) + 122px);width:64px;height:64px;border-radius:50%}#sight svg{width:32px;height:32px}
#sight.held{background:#ffce54;box-shadow:none}#sight.held svg{stroke:#14171a}
#load{left:50%;bottom:var(--low);width:64px;height:64px;margin-left:-32px!important;border-radius:50%;box-shadow:none}#load svg{width:28px;height:28px}
#swap{right:22px;bottom:calc(var(--low) + 198px);height:48px;padding:0 14px;gap:10px;border-radius:24px;color:#fff;box-shadow:none;font-variant-numeric:tabular-nums}
#swap svg{height:24px;max-width:76px;fill:currentColor}#swap b{font-size:18px}#swap span{opacity:.7}#swap.low b{color:#ff6a4d}
#view{right:16px;bottom:308px;width:72px;height:44px}#view svg{width:26px;height:26px}
.armed :is(#eye,#thr){display:none!important}
body:has(#top.m) :is(#gun,#aim,#crate){visibility:hidden}
@media(pointer:coarse){#gas{height:92px!important}#hbr{right:16px;bottom:254px;width:72px;height:44px}
.play:not(.tour) #dash{top:auto;bottom:366px;right:18px}}
@media(pointer:coarse) and (max-height:500px){#fire,#sight,#load,#swap{--low:24px}#fire{right:26px}#sight{right:42px}#swap{right:122px;bottom:172px}#load{left:auto;right:154px;margin-left:0!important}
#hbr{right:20px;bottom:126px}#view{right:20px;bottom:178px;height:36px}.play:not(.tour) #dash{bottom:182px;right:108px}}
@media(pointer:coarse) and (max-height:500px) and (min-width:821px) and (max-width:900px){#top:not(.m) #s{flex:none!important;width:100px!important}}
@media(pointer:coarse) and (min-height:501px) and (max-height:700px){.play:not(.tour) #dash{bottom:306px;right:104px}}`;

  const create = (id) => {
    const [title, html] = BUTTONS[id];
    const button = Object.assign(document.createElement('button'), { id, className: 'p ped', innerHTML: html });
    button.setAttribute('aria-label', title);
    button.addEventListener('contextmenu', (event) => event.preventDefault());
    return button;
  };
  const buttons = Object.fromEntries(Object.keys(BUTTONS).map((id) => [id, create(id)]));
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  document.getElementById('hrn').after(...Object.values(buttons));

  const start = (weapon) => {
    const { state, ammo, weapons, icons } = weapon;
    const names = Object.keys(weapons);
    const stick = document.getElementById('joy');
    let finger = null;
    let shown = '';

    const press = (button, action) => button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      action(event);
    });
    const release = () => {
      if (!finger) return;
      finger = null;
      weapon.release();
    };

    press(buttons.fire, ({ pointerId, clientX, clientY }) => {
      finger = { id: pointerId, x: clientX, y: clientY };
      buttons.fire.setPointerCapture(pointerId);
      weapon.pull();
    });
    buttons.fire.addEventListener('pointermove', ({ pointerId, clientX, clientY }) => {
      if (finger?.id !== pointerId) return;
      window.__look(clientX - finger.x, clientY - finger.y);
      Object.assign(finger, { x: clientX, y: clientY });
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      buttons.fire.addEventListener(type, ({ pointerId }) => finger?.id === pointerId && release());
    addEventListener('blur', release);
    press(buttons.sight, () => (state.aiming = !state.aiming));
    press(buttons.load, weapon.reload);
    press(buttons.swap, () => {
      const next = names[names.indexOf(state.name) + 1];
      weapon.select(next ?? state.name);
    });
    press(buttons.view, () => window.__car.nextView());

    const describe = () => {
      const { loaded, reserve } = ammo[state.name] ?? {};
      const text = `${state.name}/${loaded}/${reserve}`;
      if (text === shown) return;
      shown = text;
      buttons.swap.innerHTML = state.name ? `${icons[state.name]}<b>${loaded}</b><span>${reserve}</span>` : HANDS;
      buttons.swap.classList.toggle('low', Boolean(state.name) && loaded <= weapons[state.name].capacity * 0.25);
    };

    const frame = () => {
      requestAnimationFrame(frame);
      const usable = stick.classList.contains('on') && weapon.usable();
      const armed = Boolean(usable && state.name);
      const { loaded, reserve } = ammo[state.name] ?? {};
      document.body.classList.toggle('armed', armed);
      buttons.swap.classList.toggle('on', usable);
      buttons.fire.classList.toggle('on', armed);
      buttons.sight.classList.toggle('on', armed);
      buttons.sight.classList.toggle('held', armed && state.aiming);
      buttons.load.classList.toggle('on', armed && !state.reload && reserve > 0 && loaded < weapons[state.name].capacity);
      if (usable) describe();
      if (!armed) return release();
      if (finger && !state.trigger && !state.reload && loaded > 0 && state.cooldown < -REPEAT) weapon.pull();
    };
    requestAnimationFrame(frame);
  };

  if (!matchMedia('(pointer:coarse)').matches) return;
  const keepScale = (event) => event.cancelable && event.preventDefault();
  for (const type of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(type, keepScale, { passive: false });
  const waiting = setInterval(() => {
    if (!window.__weapon) return;
    clearInterval(waiting);
    start(window.__weapon);
  }, 100);
})();
