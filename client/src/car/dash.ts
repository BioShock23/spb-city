import { clamp } from '../shared/math.ts';
import type { CarState } from '../engine/page/player/car-drive/state.ts';

export const createDash = () => {
  const style = document.createElement('style');
  style.textContent = `#dash{position:fixed;right:28px;bottom:28px;z-index:1;display:none;align-items:flex-end;gap:16px;color:#fff;font:600 13px/1 system-ui,sans-serif;text-shadow:0 1px 4px rgba(0,0,0,.7);pointer-events:none}
#dash.on{display:flex}#dash.in .r{display:none}#dash b{order:1;min-width:34px;font-size:46px;line-height:.8;text-align:center;color:#ffce54}#dash .r{width:150px}#dash .v{margin-bottom:9px;font-size:46px;line-height:.8;text-align:right;font-variant-numeric:tabular-nums}#dash .v small{font-size:12px;opacity:.75;margin-left:6px}
#dash .t{height:4px;border-radius:2px;background:rgba(255,255,255,.28);overflow:hidden}#dash .t i{display:block;height:100%;width:100%;transform-origin:0 50%;background:#fff}#dash.hot .t i{background:#ff3b30}#dash.hot b{color:#ff6257}
body:is(.mapon,.bare,.hid,.gpon) #dash{display:none}@media(pointer:coarse){#dash{right:12px;bottom:auto;top:120px}#dash .r{width:96px}#dash b,#dash .v{font-size:30px}}`;
  const root = Object.assign(document.createElement('div'), { id: 'dash' });
  root.innerHTML = '<b></b><div class="r"><div class="v"><span></span><small>км/ч</small></div><div class="t"><i></i></div></div>';
  document.body.append(style, root);
  const [gear, speed, bar] = ['b', '.v span', '.t i'].map((query) => root.querySelector(query) as HTMLElement);
  return {
    show(car: Pick<CarState, 'rpm' | 'gear' | 'speed' | 'sideSpeed'>, inside: boolean) {
      root.classList.add('on');
      root.classList.toggle('in', inside);
      root.classList.toggle('hot', car.rpm > 5400);
      gear.textContent = car.gear < 0 ? 'R' : car.gear as unknown as string;
      speed.textContent = Math.round(Math.hypot(car.speed, car.sideSpeed) * 3.6) as unknown as string;
      bar.style.transform = `scaleX(${clamp(car.rpm / 6800, 0, 1).toFixed(3)})`;
    },
    hide: () => root.classList.remove('on'),
  };
};
