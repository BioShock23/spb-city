(() => {
  if (!matchMedia('(pointer:fine)').matches) return;

  const HINT_KEYS = 5;
  const MENU_ONLY_KEYS = new Set(['H', 'Q']);
  const AIM_KEY = { names: ['ПКМ'], label: 'целиться' };
  const CAR_KEY = { names: ['Z'], label: 'машина' };
  const MENU_KEYS = new Set(['F', 'K', 'B', 'G', 'M', 'O']);
  const KEY_NAMES = { Space: 'Пробел', Backspace: '⌫' };
  const COMMON_KEYS = [
    { names: ['T'], label: 'сменить время' },
    { names: ['V'], label: 'звук' },
    { names: ['O'], label: 'графика' },
    { names: ['/'], label: 'поиск' },
  ];
  const ARMED = new Set(['walk', 'roof', 'top', 'boat']);
  const OVERLAYS = '.gpon,.mapon,.pho,.tour,.cine,.bare';

  const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>';
  const CLOUD = '<path d="M7.500 15.500a4 4 0 0 1 .3-8 5 5 0 0 1 9.500 1.300 3.400 3.400 0 0 1-.3 6.700z"/>';
  const FLAKE = '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>';
  const MOON = '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>';
  const ICONS = {
    '[data-m=walk]': '<circle cx="13" cy="4.500" r="1.800"/><path d="M8 11.500l3-3 2.500.5 1.500 3 3 1M12 9l-1 5.500 3 2.500 1 4.500M10.500 15.500L9 18l-3 3"/>',
    '[data-m=boat]': '<path d="M3 13h18l-3 5H6zM6 13l2-5h6l3 5M3 21c1.500 0 1.500-1 3-1s1.500 1 3 1 1.500-1 3-1 1.500 1 3 1 1.500-1 3-1 1.500 1 3 1"/>',
    '[data-m=car]': '<path d="M3 16v-4l2.500-1L8 6.500h8l2.500 4.500 2.500 1v4zM5.500 11h13"/><circle cx="7.500" cy="16.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/>',
    '[data-m=skate]': '<path d="M3 19c3 1.500 15 1.500 18 0M17 3l-5 14M17 3l1.500-.5M8 8.500l3 1.500 3-1M9 10l-1 4 2 4"/><circle cx="8.500" cy="5.500" r="1.700"/>',
    '[data-m=fly]': '<path d="M2.500 10c3-3 6.500-2.500 9.500 2 3-4.500 6.500-5 9.500-2M12 12v3M7 19l5-3 5 3"/>',
    '[data-m=roof]': '<path d="M3 12l9-7 9 7M6 10v10h12V10M10 20v-5h4v5"/>',
    '[data-m=wing]': '<path d="M3 9c3-6 15-6 18 0-3-1.500-15-1.500-18 0zM3.500 9.500L11 17M20.500 9.500L13 17M9 8l2.500 9M15 8l-2.500 9"/><circle cx="12" cy="19" r="1.800"/>',
    '[data-t=dawn]': '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 3v6M9.500 5.500L12 3l2.500 2.500M4 12l1.500 1M20 12l-1.500 1"/>',
    '[data-t=day]': SUN,
    '[data-t=dusk]': '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 3v6M9.500 6.500L12 9l2.500-2.500M4 12l1.500 1M20 12l-1.500 1"/>',
    '[data-t=white]': '<path d="M3 15h18M6 19h12M7.500 15a4.500 4.500 0 0 1 9 0M18 3.500a3 3 0 1 0 3 4 3.500 3.500 0 0 1-3-4z"/>',
    '[data-t=night]': MOON,
    '[data-t=autumn]': '<path d="M5 19L16 8M6 18C3 10 9 4 20 4c0 11-6 17-14 14zM11 13V8.500M11 13h4.500"/>',
    '[data-t=winter]': '<path d="M9 8v13M3.400 11.300l11.200 6.500M14.600 11.300L3.400 17.800M18 3a3.500 3.500 0 1 0 3.500 4.800A4 4 0 0 1 18 3z"/>',
    '[data-t=frost]': FLAKE,
    '[data-w=clear]': SUN,
    '[data-w=cloud]': `<g transform="translate(0 1)">${CLOUD}</g>`,
    '#brain': `<g transform="translate(0 -2)">${CLOUD}</g><path d="M8.500 17l-1 3M12.500 17l-1 3M16.500 17l-1 3"/>`,
    '[data-w=storm]': `<g transform="translate(0 -2)">${CLOUD}</g><path d="M13 14.500L10.500 18h3L11 21.500"/>`,
    '[data-w=fog]': '<path d="M4 7h12M8 11h12M3 15h14M8 19h10"/>',
    '[data-w=snow]': `<g transform="translate(0 -2)">${CLOUD}</g><path d="M8 17.500v.1M12 19.500v.1M16 17.500v.1M10 21.500v.1M14.500 21.500v.1" stroke-width="2.400"/>`,
    '[data-w=aurora]': '<path d="M4 17c0-6 3-4 4-10M9 18c0-7 3-5 4-13M14 18c0-7 3-5 5-12M3 21h18"/>',
    '#bfl': '<path d="M6 12V7l6-4 6 4v5M3 16c1.500 0 1.500-1.500 3-1.500S7.500 16 9 16s1.500-1.500 3-1.500 1.500 1.500 3 1.500 1.500-1.500 3-1.500 1.500 1.500 3 1.500M3 20.500c1.500 0 1.500-1.500 3-1.500s1.500 1.500 3 1.500 1.500-1.500 3-1.500 1.500 1.500 3 1.500 1.500-1.500 3-1.500 1.500 1.500 3 1.500"/>',
    '#bfind': '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',
    '#bbr': '<path d="M2 18h20M5 18v-4M19 18v-4M5 14l5-7M19 14l-5-7M7 11.200V14M17 11.200V14"/>',
    '#bsail': '<path d="M12 3v14M12 4c5 2 7 6 7 10h-7zM12 6c-4 2-6 5-6.500 8H12M3.500 17h17L18 21H6z"/>',
    '#bfw': '<path d="M12 12v9M12 9V3M9.500 10L5 6.500M14.500 10L19 6.500M9 13l-5 1M15 13l5 1"/>',
    '#bconv': '<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>',
    '#btour': '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/>',
    '#bkino': '<path d="M3 10h18v10H3zM3 10l1-4.500L20.500 3l.5 3.500L3 10zM8.500 5l2 3.500M14 4l2 3.500"/>',
    '#bph': '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/>',
    '#bmap': '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  };
  const icon = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`)}")`;
  const iconRules = Object.entries(ICONS).map(([target, body]) => `#menu ${target}::before{--icon:${icon(body)}}`).join('');

  const style = `
#top,#hint{display:none!important}.tour #hint{display:block!important}
#toast{top:24px;font-size:14px;padding:9px 16px;z-index:3}

.play:not(.tour) #bot{left:24px;right:24px;bottom:24px;flex-direction:row-reverse;justify-content:flex-end;gap:16px}
.play:not(.tour) #mini{width:132px;height:132px;flex:none;box-shadow:0 0 0 2px rgba(255,255,255,.22),0 4px 18px rgba(0,0,0,.35)}
.play:not(.tour) #pl{padding-bottom:4px;text-shadow:0 1px 3px rgba(0,0,0,.75)}
.play:not(.tour) #pl::before{content:none}
.play:not(.tour) #street{font-size:17px;font-weight:650;letter-spacing:0}
.play:not(.tour) #house{margin-top:1px;font-size:13px;opacity:.8}
.play:not(.tour) #note{max-width:300px;font-size:13px;line-height:1.4}
.play:not(.tour) #note:not(:has(b)){display:none}
.play:not(.tour) #note b{font-weight:600}
#osm{opacity:.6}
#gp{top:16px!important}

:is(#metro,#tram,#edge,#road).p{bottom:150px;padding:10px 16px;font-size:14px;font-weight:600;background:rgba(14,16,19,.78)!important}
:is(#metro,#tram,#edge,#road).p:hover{background:rgba(14,16,19,.95)!important}

#menu{position:fixed;z-index:4;left:50%;top:50%;width:min(760px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;scrollbar-width:none;transform:translate(-50%,-48%);opacity:0;visibility:hidden;transition:opacity .14s,transform .14s,visibility .14s;padding:14px;border-radius:18px;background:rgba(14,16,19,.88);box-shadow:0 20px 60px rgba(0,0,0,.4)}
.menu #menu{opacity:1;visibility:visible;transition:opacity .14s,transform .14s;transform:translate(-50%,-50%)}
#menu .p{background:none;border-radius:0}
#menu .bar{display:flex;gap:8px;align-items:flex-start}
#menu #s{flex:1!important;width:auto!important}
#menu #q{height:44px;border-radius:12px;background:rgba(255,255,255,.08)}
#menu #res{border-radius:12px;background:rgba(255,255,255,.06);max-height:40vh}
#menu .g{display:block;width:auto;margin:0}
#menu .b,#menu .mp{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;padding:0}
#menu .mn{display:block}
#menu .mp{position:static;min-width:0}
#menu .g :is(.mb,.mp p){display:none!important}
#menu .g>*{margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.09)}
#menu .g .last{display:grid;grid-template-columns:5fr 4fr;gap:4px}
#menu .last .b{border:0;margin:0;padding:0}
#menu .g button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;width:auto;height:auto;min-height:64px;padding:11px 3px 8px!important;border-radius:12px;font-size:12px;line-height:1.2;text-align:center;white-space:normal;color:#dfe3e7}
#menu .g button[hidden]{display:none}
#menu .g button::before{content:'';width:24px;height:24px;flex:none;background:currentColor;-webkit-mask:var(--icon) center/contain no-repeat;mask:var(--icon) center/contain no-repeat}
#menu .g button:hover{background:rgba(255,255,255,.1);color:#fff}
#menu .g button.on{background:#fff;color:#14171a}
#menu #mm button{min-height:78px;padding-top:15px!important;font-size:13px}
#menu #mm button::before{width:30px;height:30px}
#menu:has(#res.on) :is(.g,.keys){display:none}
#menu .g kbd{display:block;position:absolute;right:7px;top:6px;margin:0;padding:0;font-size:10px;font-weight:600;opacity:.45}
#menu #mi{display:flex;gap:8px}
#menu #mi button{width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:rgba(255,255,255,.08);color:#fff}
#menu #mi button:hover{background:rgba(255,255,255,.18)}
#menu .keys{margin-top:10px;padding-top:12px;border-top:1px solid rgba(255,255,255,.09);justify-content:flex-start}

.keys{display:flex;flex-wrap:wrap;gap:7px 16px;font-size:12px;color:#dfe3e7}
.keys span{display:flex;align-items:center;gap:5px;white-space:nowrap}
.keys kbd{min-width:20px;height:20px;padding:0 5px;display:inline-flex;align-items:center;justify-content:center;border-radius:5px;background:rgba(255,255,255,.16);color:#fff;font:600 11px/1 inherit;font-family:inherit}
#tips{position:fixed;z-index:1;left:50%;bottom:24px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:9px;width:max-content;max-width:min(640px,calc(100vw - 770px));padding:7px 14px 11px;border-radius:14px;background:rgba(14,16,19,.6);pointer-events:none}
#tips .keys{justify-content:center}
#more{display:flex;align-items:center;gap:9px;padding:5px 9px;border-radius:9px;color:#fff;font-size:13px;line-height:1.3;white-space:nowrap;pointer-events:auto}
#more:hover{background:rgba(255,255,255,.12)}
#more kbd{height:22px;padding:0 8px;display:inline-flex;align-items:center;border-radius:6px;background:#ffce54;color:#14171a;font:700 12px/1 system-ui,sans-serif}
#more b{font-weight:650}
#more small{font-size:12px;opacity:.75}
#more.new kbd{animation:call 1.8s ease-out infinite}
@keyframes call{0%{box-shadow:0 0 0 0 rgba(255,206,84,.7)}70%,100%{box-shadow:0 0 0 9px rgba(255,206,84,0)}}
@media(prefers-reduced-motion:reduce){#more.new kbd{animation:none}}
body:not(.play) #tips,body:is(.menu,${OVERLAYS}) #tips,body:not(.play) #menu,body:is(${OVERLAYS}) #menu{display:none}
@media(max-width:1560px){.play:not(.tour) #pl{max-width:200px}}
@media(max-width:1180px){#tips{left:auto;right:24px;top:20px;bottom:auto;transform:none;max-width:none;padding:3px}#tips .keys{display:none}}
@media(max-width:700px){#menu :is(.b:not(#mi),.mp){grid-auto-flow:row;grid-template-columns:repeat(4,1fr)}#menu .g .last{display:block}}
${iconRules}`;

  const find = (query) => document.querySelector(query);
  const create = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  const parseHint = (text) => text.split(/,\s+(?=[^,]*—)/).flatMap((part) => {
    const [keys, label] = part.split(/\s+—\s+/);
    if (!label) return [];
    const names = keys.split(/\s+(?:и|или|\+)\s+/).map((name) => KEY_NAMES[name] ?? name);
    return [{ names, label: label.split(/\.\s/)[0] }];
  });

  const renderKeys = (root, items) => root.replaceChildren(...items.map(({ names, label }) =>
    create('span', {}, ...names.map((name) => create('kbd', { textContent: name })), label)));

  const start = (game) => {
    const body = document.body;
    const canvas = find('#c');
    const search = find('#q');
    const groups = find('#top .g');
    const legend = create('div', { className: 'keys' });
    const controls = create('div', { className: 'keys' });
    const more = create('button', { id: 'more', className: 'new' },
      create('kbd', { textContent: 'Tab' }),
      create('b', { textContent: 'Город в твоих руках' }),
      create('small', { textContent: 'катер, полёт, шторм, ночь' }));
    const tips = create('div', { id: 'tips' }, more, controls);
    groups.append(create('div', { className: 'last' }, find('#mv'), find('#ma')));
    const menu = create('div', { id: 'menu' }, create('div', { className: 'bar' }, find('#s'), find('#mi')), groups, legend);
    body.append(create('style', { textContent: style }), menu, tips);

    let openedAt = 0;

    const isOpen = () => body.classList.contains('menu');
    const available = () => body.classList.contains('play') && !body.matches(OVERLAYS);
    const lock = () => canvas.requestPointerLock?.()?.catch?.(() => {});
    const open = () => {
      if (isOpen() || !available()) return;
      openedAt = performance.now();
      body.classList.add('menu');
      more.classList.remove('new');
      if (document.pointerLockElement) document.exitPointerLock();
    };
    const close = ({ resume = false } = {}) => {
      if (!isOpen()) return;
      body.classList.remove('menu');
      search.blur();
      if (resume) lock();
    };

    const update = () => {
      const items = parseHint(find('#hint').textContent);
      const own = items.filter(({ names }) => names.length > 1 || !MENU_KEYS.has(names[0]));
      const weapons = ARMED.has(game.mode) ? [{ names: ['ЛКМ'], label: 'стрелять' }, AIM_KEY, { names: ['R'], label: 'перезарядить' }, { names: ['1', '2', '3'], label: 'оружие' }] : [];
      const dash = game.mode === 'walk' ? [{ names: ['Shift', 'Shift'], label: 'рывок' }] : [];
      renderKeys(legend, [...own, ...dash, ...weapons, ...COMMON_KEYS]);
      const main = own.filter(({ names }) => !MENU_ONLY_KEYS.has(names[0])).slice(0, HINT_KEYS);
      renderKeys(controls, game.mode === 'walk' ? [...main, AIM_KEY, CAR_KEY] : main);
    };
    new MutationObserver(update).observe(find('#hint'), { childList: true, characterData: true, subtree: true });
    update();

    find('#go').addEventListener('click', lock);
    more.addEventListener('click', open);
    find('#mm').addEventListener('click', (event) => event.target.closest('button') && close({ resume: true }));
    find('#mv').addEventListener('click', (event) => event.target.closest('.mp button') && close({ resume: true }));
    find('#ma').addEventListener('click', (event) => event.target.closest('button') && close());
    find('#bq').addEventListener('click', () => close());
    find('#res').addEventListener('pointerdown', (event) => event.target.closest('button') && setTimeout(() => close({ resume: true }), 160));

    document.addEventListener('pointerlockchange', () => (document.pointerLockElement ? close() : setTimeout(open, 60)));
    addEventListener('pointerdown', (event) => !event.target.closest?.('#menu') && close(), true);
    addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || !(isOpen() || available())) return;
      const typing = event.target === search;
      const take = () => {
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      if (typing && event.code === 'Enter' && find('#res button')) setTimeout(() => close({ resume: true }));
      if (event.code === 'Tab') {
        take();
        if (event.repeat) return;
        if (isOpen()) close({ resume: true });
        else open();
      } else if (event.code === 'Escape' && !typing) {
        take();
        if (!isOpen()) open();
        else if (performance.now() - openedAt > 300) close();
      } else if ((event.code === 'Slash' || event.code === 'Enter') && !typing && !event.target.closest?.('button')) {
        take();
        open();
        search.focus();
      }
    }, true);
    window.__ui = { open, close, isOpen };
  };

  const waiting = setInterval(() => {
    if (!window.__spb) return;
    clearInterval(waiting);
    start(window.__spb);
  }, 100);
})();
