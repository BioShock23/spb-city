/** Те же чёрные плитки, что у крестовины с модулями (src/weapon/bench/style.ts). */
export const STYLE = `#search{position:fixed;left:0;top:0;z-index:2;transform-origin:0 0;color:#fff;font:600 14px/1.2 system-ui,sans-serif;pointer-events:none;user-select:none;-webkit-user-select:none}
#search[hidden]{display:none}
#search .card{position:relative;border-radius:16px;background:rgba(10,12,15,.8);box-shadow:0 0 0 1px rgba(255,255,255,.1),0 14px 40px rgba(0,0,0,.35);transform-origin:50% 100%;opacity:0;transform:translateY(40px) scale(.7);transition:opacity .14s,transform .2s cubic-bezier(.2,.9,.3,1.15)}
#search.on .card{opacity:1;transform:none}
#search .card::after{content:'';position:absolute;left:50%;top:100%;width:2px;height:120px;background:linear-gradient(#ff8a3c,rgba(255,138,60,0))}
#search .tile{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;box-sizing:border-box;padding:4px 6px 7px;border:1.5px solid transparent;border-radius:10px;background:rgba(255,255,255,.07);transition:background .1s,opacity .15s}
#search .tile :is(canvas,svg){width:100%;min-height:0;flex:1;object-fit:contain;opacity:.85;fill:currentColor}#search .tile.kit svg{fill:#2fc774;opacity:1;padding:4px 0;box-sizing:border-box}
#search .tile span{font-size:12.5px;white-space:nowrap}#search .tile em{font-style:normal;font-weight:500;opacity:.6}
#search .tile:is(.all,.close){flex-direction:row;justify-content:center;gap:12px;padding:0;overflow:hidden}#search .tile:is(.all,.close) svg{flex:none;width:24px;height:24px;position:relative}#search .tile.close svg{width:18px;height:18px;opacity:.7}
#search .tile.all i{position:absolute;inset:0;background:#ffce54;transform-origin:0 50%;transform:scaleX(var(--held,0))}#search .tile.all kbd{position:relative;min-width:26px;padding:5px 0;border-radius:7px;background:#ffce54;color:#14171a;font:700 14px/1.1 system-ui,sans-serif;text-align:center;box-shadow:0 0 0 1.5px rgba(20,23,26,.35)}
#search .tile.near{background:#fff;color:#14171a}#search .tile.near canvas{filter:invert(1);opacity:1}#search .tile.near span{opacity:1}
#search .tile.gone{background:none;border:1.5px dashed rgba(255,255,255,.14)}#search .tile.gone>*{visibility:hidden}
#search .cursor{position:absolute;left:0;top:0;width:12px;height:12px;margin:-6px;border-radius:50%;background:#ffce54;box-shadow:0 0 0 2px rgba(0,0,0,.55)}
body.searching :is(#tips,#aim,#crate,#carmark){visibility:hidden}
@media (pointer:coarse){#search.on .tile{pointer-events:auto}#search :is(.cursor,.all kbd){display:none}#search .tile.near:not(:active){background:rgba(255,255,255,.07);color:#fff}#search .tile.near:not(:active) canvas{filter:none}}`;
