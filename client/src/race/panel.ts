import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { RaceState, Pilot } from './messages.ts';
import { vehicles } from '../engine/shared/driving/vehicles.ts';
import { profile, selectVehicle } from '../engine/page/driving/garage.ts';
import { race, raceUrl } from '../engine/page/race/mode.ts';
import { createBriefing } from './briefing.ts';
import { createRaceMap } from './map.ts';

function element<K extends keyof HTMLElementTagNameMap>(tag:K, text:string, cls?:string) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (cls) item.className = cls;
  return item;
}

const button = (text:string, click:()=>void) => {
  const b = element('button', text, 'race-action');
  b.onclick = () => { b.blur(); click(); };
  return b;
};

export function addRaceButton(code:string|null) {
  const go = () => location.assign(raceUrl(location.href, code ? null : 'NEVA'));
  const b = button(code ? 'Выйти из гонки' : 'Гонки по памяти', go);
  b.style.cssText = 'background:#baf583;color:#122519;padding:11px 15px;border:0;border-radius:12px;font:inherit;font-weight:650;cursor:pointer;flex:none';
  b.classList.add('race-entry');
  document.head.append(element('style', '#menu .g .race-entry{width:100%;min-height:44px;justify-content:center;font-size:15px}#menu .g .race-entry::before{display:none}'));
  document.querySelector('#top .g')?.prepend(b);
  // The landing screen and the in-game menu have separate button groups.
  if (!code && !document.getElementById('go-race')) {
    const start = button('Гонки по памяти',go);
    start.id = 'go-race';
    start.append(element('small','один или с друзьями'));
    document.getElementById('gbr')?.after(start);
  }
  if (code) {
    document.body.classList.add('memory-race');
    for (const action of document.querySelectorAll<HTMLButtonElement>('#mm button,#ma button,#mv button,#mw button,#mt button,#road,#edge,#metro,#tram,#q')) {
      action.disabled = true;
    }
  }
}

const stamp = (ms:number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + '.' + Math.floor(ms % 1000 / 100);
};
const reasons = { timeout: 'время вышло', invalid: 'сход', left: 'вышел' };

export function racePanel(code:string, ready:(ready:boolean)=>void, game:Pick<Game,"playerCar"|"paintRaceMap">) {
  const solo = code === 'SOLO';
  const map = race.map = createRaceMap(game);
  const briefing = createBriefing(game.paintRaceMap!);
  const switchMode = button(solo ? 'Играть с друзьями' : 'Заезд одному',
    () => location.assign(raceUrl(location.href, solo ? 'NEVA' : 'SOLO')));
  const root = element('section', '', 'race-panel');
  const label = element('div', 'ГОНКИ ПО ПАМЯТИ  /  ' + code, 'race-label');
  const title = element('strong', 'Входим в комнату…');
  const timer = element('b', '', 'race-timer');
  const detail = element('p', 'Выберите свой путь по улицам города.');
  const roster = element('ol', '');
  const actions = element('div', '', 'race-actions');
  const models = element('select', '');
  models.setAttribute('aria-label', 'Машина');
  for (const model of vehicles) {
    const option = element('option', model.model);
    option.value = model.id;
    models.append(option);
  }
  models.value = profile.id;
  models.onchange = () => {
    selectVehicle(game, vehicles[models.selectedIndex]);
    models.value = profile.id;
    models.blur();
  };
  const change = button('Сменить комнату', () => {
    const input = element('input', '');
    input.value = code;
    input.maxLength = 8;
    input.setAttribute('aria-label', 'Код комнаты');
    input.onkeydown = event => {
      event.stopPropagation();
      if (event.key === 'Enter') join.click();
    };
    const join = button('Войти', () => {
      const value = input.value.toUpperCase().trim();
      if (/^[A-Z0-9]{3,8}$/.test(value)) location.assign(raceUrl(location.href, value));
      else detail.textContent = 'Код из 3–8 латинских букв или цифр';
    });
    input.oninput = () => { input.value = input.value.toUpperCase(); };
    actions.replaceChildren(input, join, exit);
    input.select();
  });
  const exit = button('В город', () => location.assign(raceUrl(location.href, null)));
  let current:RaceState|undefined, own:Pilot|undefined, compact=false, notice='', editing=false;
  change.addEventListener('click', () => { editing = true; });
  actions.append(exit);
  root.append(label, title, timer, detail, roster, actions);
  root.setAttribute('aria-label', 'Гонки по памяти');
  document.body.append(root);
  document.head.append(element('style', css));
  function display(m:RaceState, id:number) {
    const me = m.players.find(p => p.id === id);
    if (!me) return;
    if (editing && current?.phase === m.phase && !me.racing) { current = m; return; }
    editing = false;
    current = m;
    own = me;
    const starting = !compact;
    compact = me.racing && !me.done && ['running', 'countdown'].includes(m.phase);
    if (!compact || m.phase !== 'countdown') briefing.hide();
    map.show(compact ? m.finish ?? null : null, m.round);
    root.classList.toggle('driving', compact);
    if (!compact && document.pointerLockElement) document.exitPointerLock();
    timer.textContent = '';
    actions.replaceChildren();
    roster.replaceChildren();
    if (compact) {
      title.textContent = m.goal ?? '';
      detail.textContent = '';
      if (starting) document.body.classList.remove('menu');
      label.textContent = 'ФИНИШ  /  ' + code;
      return;
    }
    label.textContent = 'ГОНКИ ПО ПАМЯТИ  /  ' + code;
    if (m.phase === 'loading' && me.racing) {
      title.textContent = m.start ?? '';
      detail.textContent = 'Готовим старт · ' + m.players.filter(p => p.loaded).length + ' из ' + m.players.filter(p => p.racing).length;
    } else if (me.done || m.phase === 'results') {
      title.textContent = m.phase === 'results' ? 'Итоги заезда' : 'Ваш заезд завершён';
      for (const p of [...m.places].sort((a,b) => (a.place || 99) - (b.place || 99))) {
        const value = p.place ? p.place + '. ' + p.name + ' · ' + stamp(p.ms ?? 0) : p.name + ' · ' + reasons[p.reason ?? 'invalid'];
        roster.append(element('li', value, p.id === id ? 'own' : ''));
      }
      detail.textContent = m.phase === 'results' ? 'Готовы к следующему заезду · ' + m.players.filter(p => p.ready).length + ' из ' + m.players.length : 'Ждём остальных участников';
    } else if (m.phase !== 'lobby') {
      title.textContent = 'Заезд уже начался';
      detail.textContent = 'Вы сможете стартовать в следующем заезде.';
    } else {
      title.textContent = solo ? 'Одиночный заезд' : 'До финиша любым путём';
      detail.textContent = notice || (solo ? '15 секунд на запоминание карты. Треугольник показывает направление машины. Зелёная метка на краю указывает сторону финиша. Срезы по газонам возвращают на дорогу.' : 'От 2 до 6 игроков. Для игры вместе введите одинаковый код комнаты. Когда все загрузятся, у вас будет 15 секунд на запоминание карты.');
      for (const p of m.players) roster.append(element('li', p.name + (p.id === id ? ' · вы' : '') + (p.ready ? ' · готов' : ''), p.id === id ? 'own' : ''));
    }
    if (['lobby','results'].includes(m.phase)) {
      const b = button(me.ready ? 'Отменить готовность' : m.phase === 'results' ? 'Ещё заезд' : solo ? 'Старт' : 'Готов', () => {
        document.body.classList.remove('menu');
        notice = '';
        ready(!me.ready);
      });
      b.classList.add('primary');
      if (!me.ready) actions.append(models);
      actions.append(b);
    }
    if (!me.racing && !me.ready) {
      actions.append(switchMode);
      if (!solo) actions.append(change);
    }
    actions.append(exit);
  }
  return {
    state: display,
    time(at:number) {
      if (!compact || !own || !current || current.startAt == null) return;
      briefing.update({...current,start:current.start ?? '',goal:current.goal ?? '',startAt:current.startAt}, at);
      map.tick(performance.now());
      const warning = current.recovery && at < current.recovery.resumeAt+1000;
      const caption = warning ? 'СРЕЗ · ВОЗВРАТ НА ДОРОГУ' : 'ФИНИШ  /  ' + code;
      if (label.textContent !== caption) label.textContent = caption;
      const ms = at - current.startAt;
      const value = ms < 0 ? String(Math.ceil(-ms / 1000)) : ms < 900 ? 'Марш!' : stamp(ms);
      if (timer.textContent !== value) timer.textContent = value;
    },
    notice: (text:string) => { notice = text; },
    offline(full:boolean) {
      compact = false;
      briefing.hide();
      map.show(null);
      if (document.pointerLockElement) document.exitPointerLock();
      root.classList.remove('driving');
      title.textContent = full ? 'В комнате нет мест' : 'Связь с гонкой потеряна';
      detail.textContent = 'Зайдите в комнату заново или вернитесь в город.';
      roster.replaceChildren();
      timer.textContent = '';
      actions.replaceChildren(button('Повторить', () => location.reload()), switchMode, change, exit);
    },
  };
}

const css = `
.memory-race :is(#s,#road,#edge,#metro,#tram,#mm,#mv,#mt,#mw,#tips,#hint,#start,#thr,#menu .keys){display:none!important}

.memory-race:not(.race-mapped) #mini,.memory-race :is(#ma,#map,#bmap){display:none!important}
.memory-race.race-mapped #bot{flex-direction:column;align-items:flex-start;gap:8px;right:auto;max-width:40vw}
.memory-race.play #mini{--side:min(218px,max(160px,14vw),32vh);width:var(--side);height:var(--side);border-radius:16px;box-shadow:0 0 0 2px #ffffff50,0 5px 22px #0006;pointer-events:none;cursor:default}
@media(pointer:coarse){
  .memory-race.play #mini{--side:min(31vw,19dvh,150px);position:fixed;left:calc(12px + env(safe-area-inset-left));right:auto;top:calc(126px + env(safe-area-inset-top));bottom:auto;border-radius:12px}
  .memory-race.play #top:not(.m){left:auto;right:10px;justify-content:flex-end;gap:5px}
  .memory-race.play #top:not(.m) .g,.memory-race.play #top:not(.m) #bset{display:none}
  .memory-race.play #bmenu{display:block}
  .memory-race.play #top.m{z-index:7}
  .memory-race.play #top.m ~ #bot{visibility:hidden}
  .memory-race.play #bot #pl{max-width:52vw}
  .memory-race.play .race-panel.driving{left:10px;transform:none;width:min(64vw,540px);max-width:calc(100vw - 145px)}
}
@media(pointer:coarse) and (max-height:540px){
  .memory-race.play #mini{--side:min(16vw,27dvh);top:calc(12px + env(safe-area-inset-top))}
  .memory-race.play .race-panel.driving{left:24vw;width:48vw;max-width:48vw;padding:8px 10px}
  .memory-race.play .race-timer{position:static;transform:none;font-size:15px}
  .memory-race.play #dash{top:68px}
  .memory-race.play #pl{display:none}
  .memory-race.play #bhid{position:static}
}
.memory-race #menu .g{display:flex;flex-wrap:wrap;gap:10px}
.race-panel{box-sizing:border-box;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:min(440px,93vw);max-height:90dvh;overflow:auto;z-index:16;background:#101920f5;color:#f6fafb;border:1px solid #ffffff20;border-radius:22px;padding:24px;box-shadow:0 12px 64px #0006;pointer-events:auto;font:16px/1.45 system-ui;text-align:left}
.race-label{color:#bcf783;font-size:14px;letter-spacing:1.55px;font-weight:750;margin:0 0 8px}
.race-panel strong{display:block;font-size:clamp(18px,3vw,25px);line-height:1.18}
.race-panel p{color:#c3ced7;margin:12px 0}
.race-panel ol{padding:0;list-style:none;margin:14px 0}
.race-panel li{padding:6px 0;border-bottom:1px solid #ffffff17;font-variant-numeric:tabular-nums}
.race-panel .own{color:#bcf783}
.race-actions{display:flex;gap:8px;flex-wrap:wrap}
.race-panel :is(button,input,select){border:0;border-radius:12px;background:#2c3941;color:white;padding:11px 13px;font:600 14px system-ui;cursor:pointer;pointer-events:auto;min-width:0}
.race-panel select{width:100%}
.race-panel input{max-width:130px;cursor:text;user-select:text}
.race-panel button:hover{filter:brightness(1.2)}
.race-panel .primary{background:#bcf783;color:#162312;width:100%}
.race-panel.driving{pointer-events:none;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);width:max-content;max-width:min(610px,72vw);padding:11px 100px 11px 16px;border-radius:16px;z-index:3}
.race-panel.driving :is(p,ol,.race-actions){display:none}
.race-panel.driving strong{font-size:clamp(13px,2vw,18px)}
.race-timer{font:700 21px system-ui;font-variant-numeric:tabular-nums;color:#bcf783;position:absolute;right:14px;top:50%;transform:translateY(-50%)}
.race-panel.driving .race-label{margin:0 0 3px;font-size:12px}
@media(max-width:600px){.race-panel.driving{left:10px;transform:none;width:60vw;max-width:60vw;padding:9px 10px}.race-timer{position:static;transform:none;font-size:17px}}
`;
