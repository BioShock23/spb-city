import { SCREENS } from '../ui/screens.ts';

export const STYLE = `#nick{height:46px;width:min(260px,80vw);margin:0 0 14px;padding:0 16px;border:0;border-radius:12px;background:rgba(14,17,21,.55);color:#fff;font:600 16px/1 inherit;font-family:inherit;text-align:center;outline:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}
#nick:focus{box-shadow:inset 0 0 0 2px #ffce54}#nick::placeholder{color:rgba(255,255,255,.65)}
#start.re #nick{display:none}
#nicks{position:fixed;inset:0;overflow:hidden;pointer-events:none}
#nicks span{position:absolute;left:0;top:0;padding:3px 8px;border-radius:7px;background:rgba(14,16,19,.55);color:#fff;font:600 13px/1.25 system-ui,sans-serif;white-space:nowrap;will-change:transform}
#nicks b{font-weight:600}#nicks i{display:none;height:3px;margin-top:3px;border-radius:2px;background:linear-gradient(90deg,#ff6a4d var(--left),rgba(255,255,255,.28) var(--left))}
#nicks .hurt i{display:block}#nicks .dead b{text-decoration:line-through;opacity:.7}
#nicks span[hidden]{display:none}
#online{display:flex;align-items:center;gap:6px;width:max-content;max-width:100%;margin-top:4px;padding:0;color:inherit;font:inherit;font-size:13px;line-height:1.3;white-space:nowrap;text-shadow:inherit;pointer-events:auto}
#online kbd{height:18px;min-width:18px;display:inline-flex;align-items:center;justify-content:center;border-radius:5px;background:rgba(255,255,255,.22);font:600 11px/1 system-ui,sans-serif;text-shadow:none}#online.off kbd{display:none}
#online::before{content:'';width:8px;height:8px;flex:none;border-radius:50%;background:#2fc774}
#online.off::before{background:#ffb13d}
#online[hidden]{display:none}
#roster{position:fixed;z-index:3;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100vw - 32px));max-height:calc(100vh - 220px);box-sizing:border-box;overflow:auto;scrollbar-width:none;display:flex;flex-direction:column;gap:16px;padding:16px;border-radius:16px;background:rgba(14,16,19,.93);color:#fff;font:600 15px/1.25 system-ui,sans-serif;pointer-events:none}
#roster[hidden]{display:none}
#roster h3{display:flex;align-items:baseline;gap:8px;margin:0 10px 6px;font-size:14px;font-weight:650}#roster small{font-size:13px;font-weight:500;opacity:.6}#roster h3 i{margin-left:auto;font-size:12px;font-style:normal;font-weight:500;opacity:.6}
#roster ul{display:grid;gap:2px;margin:0;padding:0;list-style:none}#roster .long ul{grid-template-columns:1fr 1fr;gap:2px 8px}
#roster li{display:flex;align-items:baseline;gap:8px;min-width:0;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.07)}
#roster li span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#roster li b{margin-left:auto;font-variant-numeric:tabular-nums}
#roster .own{background:rgba(255,206,84,.2);color:#ffce54}#roster .out{opacity:.45}#roster .out span{text-decoration:line-through}
#roster .long li{padding:4px 10px;font-size:13px}
#hit{position:fixed;left:50%;top:50%;width:34px;height:34px;margin:-17px;pointer-events:none;opacity:0;stroke:#fff;stroke-width:3;stroke-linecap:round;filter:drop-shadow(0 0 2px rgba(0,0,0,.7))}
#hit.kill{stroke:#ff4a32}
#kills{position:fixed;z-index:1;left:24px;top:84px;display:flex;flex-direction:column;align-items:flex-start;gap:5px;pointer-events:none}
#kills div{display:flex;align-items:center;gap:8px;padding:4px 10px;border-radius:8px;background:rgba(14,16,19,.55);color:#fff;font:600 13px/1.3 system-ui,sans-serif}
#kills svg{height:14px;fill:#fff}#kills .own{color:#ffce54}#kills .own svg{fill:#ffce54}
@media(pointer:coarse){#online{min-height:32px;margin-top:6px;padding:0 12px;border-radius:10px;background:rgba(14,16,19,.55)}#online kbd{display:none}#roster{pointer-events:auto}#kills{top:calc(var(--below,164px) + 10px);left:14px}#kills div{font-size:12px}}
@media(pointer:coarse) and (max-height:500px){#roster{max-height:calc(100vh - 32px)}#kills{top:calc(74px + env(safe-area-inset-top));left:calc(18px + env(safe-area-inset-left))}}
body:not(.play) :is(#kills,#hit),body:is(${SCREENS},.menu,.bare) :is(#kills,#hit),body.dead #hit,body:has(#top.m) #kills{display:none}
body:not(.play) #nicks,body:is(${SCREENS},.menu,.bare,.dead) #nicks,body:has(#top.m) #nicks{display:none}`;
