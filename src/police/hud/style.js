import { SCREENS } from '../screens.js';

export const STYLE = `#wanted{position:fixed;z-index:1;top:24px;right:24px;display:flex;flex-direction:column;align-items:flex-end;gap:6px;color:#fff;font:600 14px/1.2 system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none;opacity:0;transition:opacity .35s}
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
