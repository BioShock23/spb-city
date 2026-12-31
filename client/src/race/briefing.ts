import { CITY_MIN_X, CITY_MIN_Y, TILE_SIZE } from '../engine/shared/city/grid.ts';

type Point = { x: number; y: number };
type Round = {
  round: number; phase: string; startAt: number;
  start: string; goal: string; origin?: Point; finish?: Point;
};
type Painter = (ctx: CanvasRenderingContext2D, left:number, bottom:number, right:number, top:number) => void;

// Fit in CSS pixels. Both points share one north-up frame irrespective of
// the driver's grid slot. Keep room for the markers on all four edges.
export function previewView(from: Point, to: Point, width: number, height: number) {
  const x = (from.x + to.x) / 2, y = (from.y + to.y) / 2;
  const padX = Math.min(72, width * .25), padY = Math.min(66, height * .34);
  const scale = Math.min(
    (width - 2*padX) / Math.max(360, Math.abs(to.x-from.x)),
    (height - 2*padY) / Math.max(300, Math.abs(to.y-from.y)),
  );
  const left = width/2 - x*scale, top = height/2 + y*scale;
  const project = (p: Point) => [left+p.x*scale, top-p.y*scale] as const;
  const tile = (edge: number) => Math.floor(edge/TILE_SIZE);
  const tiles = [
    tile(-left/scale-CITY_MIN_X), tile((top-height)/scale-CITY_MIN_Y),
    tile((width-left)/scale-CITY_MIN_X), tile(top/scale-CITY_MIN_Y),
  ] as const;
  return {scale, left, top, project, tiles};
}

export function createBriefing(paint: Painter) {
  const overlay = document.createElement('section');
  overlay.className = 'race-preview';
  overlay.setAttribute('aria-label','Карта перед стартом');
  overlay.innerHTML = `
    <header>
      <div><h2>Запомните карту</h2><p>Север сверху. Путь выбираете вы.</p></div>
      <div class="preview-clock">До старта <b role="timer"></b></div>
    </header>
    <div class="preview-chart">
      <canvas role="img" aria-label="Карта Петербурга со стартом и финишем"></canvas>
      <div class="preview-pin from"><span>Старт</span></div>
      <div class="preview-pin to"><span>Финиш</span></div>
    </div>
    <footer>
      <div class="from"><b>Старт</b><span></span></div>
      <div class="to"><b>Финиш</b><span></span></div>
    </footer>`;
  const chart = overlay.querySelector<HTMLElement>('.preview-chart')!;
  const canvas = chart.querySelector('canvas')!;
  const clock = overlay.querySelector('header b')!;
  const pins = [...chart.querySelectorAll<HTMLElement>('.preview-pin')];
  const addresses = [...overlay.querySelectorAll('footer span')];
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  // This canvas is independent of the interactive city map. No jump, drag,
  // pointer lock or zoom handlers are installed here.
  for (const name of ['pointerdown','click','dblclick','wheel','contextmenu']) {
    overlay.addEventListener(name, e=>{ e.stopPropagation(); e.preventDefault(); }, {passive:false});
  }
  let showing: number | undefined, finished = -1, dirty = true;
  const invalidate = () => { dirty = true; };
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(invalidate) : null;

  function hide() {
    if (showing == null) return;
    finished = Math.max(finished,showing);
    showing = undefined;
    observer?.disconnect();
    removeEventListener('resize',invalidate);
    overlay.remove();
    document.body.classList.remove('memorizing');
    canvas.width = canvas.height = 1;
    for (const line of addresses) line.textContent = '';
  }
  addEventListener('pagehide',hide,{once:true});

  function update(state: Round, now: number) {
    const {round,phase,startAt,origin,finish} = state;
    if (phase !== 'countdown' || !origin || !finish || now >= startAt || round <= finished) {
      if (now >= startAt || phase === 'running') finished = Math.max(finished,round);
      hide();
      return;
    }
    if (showing !== round) {
      hide();
      showing = round;
      addresses[0].textContent = state.start;
      addresses[1].textContent = state.goal;
      document.body.classList.add('memorizing');
      document.body.append(overlay);
      addEventListener('resize',invalidate);
      observer?.observe(chart);
      dirty = true;
    }
    const value = String(Math.ceil((startAt-now)/1000));
    if (clock.textContent !== value) clock.textContent = value;
    if (!dirty) return;
    const w=chart.clientWidth, h=chart.clientHeight;
    if (!w || !h) return;
    dirty = false;
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3200000/(w*h)));
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    const area=previewView(origin,finish,w,h);
    const sx=canvas.width/w, sy=canvas.height/h;
    const ctx=canvas.getContext('2d',{alpha:false})!;
    ctx.fillStyle='#23262a';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(sx*area.scale,0,0,-sy*area.scale,sx*area.left,sy*area.top);
    paint(ctx,...area.tiles);
    for (const [i,point] of [origin,finish].entries()) {
      const [x,y]=area.project(point);
      pins[i].style.left=x+'px';
      pins[i].style.top=y+'px';
      pins[i].classList.toggle('above', y<h/2);
    }
  }
  return {update,hide};
}

const css = `
.memory-race.memorizing :is(.race-panel,#mini,#dash,#top,#bot){visibility:hidden!important}
.race-preview{position:fixed;inset:0;box-sizing:border-box;z-index:1000;display:grid;grid-template-rows:auto minmax(0,1fr) auto;grid-template-columns:minmax(0,1fr);grid-template-areas:'head' 'chart' 'info';gap:clamp(10px,2vh,22px);padding:max(15px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right),calc((100vw - 1360px)/2)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left),calc((100vw - 1360px)/2));background:#0e171e;color:#f6fafb;font:500 16px/1.28 system-ui;user-select:none;touch-action:none;pointer-events:auto}
.race-preview header{grid-area:head;display:flex;align-items:center;justify-content:space-between;gap:12px}
.race-preview h2{margin:0;font:720 clamp(20px,3vw,32px)/1.1 system-ui;letter-spacing:-.03em}
.race-preview p{font-size:clamp(12px,1.35vw,16px);color:#bacad5;margin:6px 0 0}
.race-preview .preview-clock{display:flex;align-items:center;gap:14px;color:#c2f78f;font-size:15px;font-weight:650;white-space:nowrap}
.race-preview .preview-clock b{display:grid;place-items:center;min-width:2em;padding:6px 0;background:#bcf783;color:#162312;border-radius:12px;font:800 clamp(26px,3.8vw,42px)/1.1 system-ui;font-variant-numeric:tabular-nums}
.preview-chart{grid-area:chart;position:relative;overflow:hidden;border-radius:16px;box-shadow:0 0 0 1px #ffffff38;background:#23262a}
.preview-chart canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.race-preview .from{--ink:#61caff}
.race-preview .to{--ink:#bcf783}
.preview-pin{position:absolute;transform:translate(-50%,-50%);width:22px;height:22px;display:grid;place-items:center;border:3px solid #fff;box-shadow:0 0 0 3px #10212d,0 3px 14px #000a;background:var(--ink);border-radius:50%}
.preview-pin.from:before{content:'';display:block;width:9px;height:9px;border-radius:50%;background:#10212d}
.preview-pin.to:before{content:'';display:block;background:repeating-conic-gradient(#10212d 0 25%,#fff 0 50%) 0 0/8px 8px;width:16px;height:12px;border:1px solid #10212d}
.preview-pin span{position:absolute;top:31px;left:50%;transform:translateX(-50%);background:#09141ef7;color:var(--ink);padding:4px 10px;border-radius:7px;box-shadow:0 2px 6px #0006;font:800 13px/1.15 system-ui;letter-spacing:.04em;text-transform:uppercase}
.preview-pin.above span{top:auto;bottom:31px}
.race-preview footer{grid-area:info;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start}
.race-preview footer div{border-left:3px solid var(--ink);padding-left:12px}
.race-preview footer b{display:block;color:var(--ink);text-transform:uppercase;font-size:12px;letter-spacing:.09em;margin-bottom:3px}
.race-preview footer span{font-size:clamp(14px,1.65vw,20px);overflow-wrap:anywhere}
@media(max-width:640px){
 .race-preview footer{grid-template-columns:1fr;gap:11px}
 .race-preview .preview-clock{flex-direction:column;gap:3px;font-size:12px}
}
@media(orientation:landscape) and (max-height:520px){
 .race-preview{grid-template-columns:minmax(0,1fr) clamp(175px,32vw,290px);grid-template-rows:auto minmax(0,1fr);grid-template-areas:'chart head' 'chart info';gap:14px}
 .race-preview header{align-items:flex-start;flex-direction:column;gap:10px}
 .race-preview .preview-clock{flex-direction:row;gap:8px;font-size:14px}
 .race-preview footer{display:flex;flex-direction:column;gap:12px;align-self:center}
 .race-preview h2{font-size:19px}
 .race-preview p{font-size:12px}
 .race-preview footer span{font-size:13px}
}
@media(max-height:350px){.race-preview p{display:none}.race-preview footer{gap:7px}.race-preview header{gap:6px}}
`;
