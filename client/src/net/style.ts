import { SCREENS } from '../ui/screens.ts';

export const STYLE = `#nick{height:46px;width:min(260px,80vw);margin:0 0 14px;padding:0 16px;border:0;border-radius:12px;background:rgba(14,17,21,.55);color:#fff;font:600 16px/1 inherit;font-family:inherit;text-align:center;outline:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}
#nick:focus{box-shadow:inset 0 0 0 2px #ffce54}#nick::placeholder{color:rgba(255,255,255,.65)}
#start.re #nick{display:none}
#nicks{position:fixed;inset:0;overflow:hidden;pointer-events:none}
#nicks span{position:absolute;left:0;top:0;padding:3px 8px;border-radius:7px;background:rgba(14,16,19,.55);color:#fff;font:600 13px/1.25 system-ui,sans-serif;white-space:nowrap;will-change:transform}
#nicks b{font-weight:600}#nicks i{display:none;height:3px;margin-top:3px;border-radius:2px;background:linear-gradient(90deg,#ff6a4d var(--left),rgba(255,255,255,.28) var(--left))}
#nicks .hurt i{display:block}#nicks .dead b{text-decoration:line-through;opacity:.7}
#nicks span[hidden]{display:none}
#online{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:13px;line-height:1.3;white-space:nowrap}
#online::before{content:'';width:8px;height:8px;flex:none;border-radius:50%;background:#2fc774}
#online.off::before{background:#ffb13d}
#online[hidden]{display:none}
#hit{position:fixed;left:50%;top:50%;width:34px;height:34px;margin:-17px;pointer-events:none;opacity:0;stroke:#fff;stroke-width:3;stroke-linecap:round;filter:drop-shadow(0 0 2px rgba(0,0,0,.7))}
#hit.kill{stroke:#ff4a32}
#kills{position:fixed;z-index:1;left:24px;top:84px;display:flex;flex-direction:column;align-items:flex-start;gap:5px;pointer-events:none}
#kills div{display:flex;align-items:center;gap:8px;padding:4px 10px;border-radius:8px;background:rgba(14,16,19,.55);color:#fff;font:600 13px/1.3 system-ui,sans-serif}
#kills svg{height:14px;fill:#fff}#kills .own{color:#ffce54}#kills .own svg{fill:#ffce54}
@media(pointer:coarse){#kills{top:calc(var(--below,164px) + 10px);left:14px}#kills div{font-size:12px}}
@media(pointer:coarse) and (max-height:500px){#kills{top:calc(74px + env(safe-area-inset-top));left:calc(18px + env(safe-area-inset-left))}}
body:not(.play) :is(#kills,#hit),body:is(${SCREENS},.menu,.bare) :is(#kills,#hit),body.dead #hit,body:has(#top.m) #kills{display:none}
body:not(.play) #nicks,body:is(${SCREENS},.menu,.bare,.dead) #nicks,body:has(#top.m) #nicks{display:none}`;
