import { SCREENS } from '../ui/screens.ts';

export const STYLE = `#slain{position:fixed;z-index:2;left:50%;bottom:112px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;color:#fff;font-family:system-ui,sans-serif;text-align:center;text-shadow:0 1px 4px rgba(0,0,0,.85);white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .45s}
#slain.on{opacity:1;transition:none}
#slain .skulls{display:flex;justify-content:center;gap:6px;height:58px}
#slain svg{display:block;width:52px;height:58px;fill:#fff;filter:drop-shadow(0 2px 5px rgba(0,0,0,.75));animation:slain-skull .42s cubic-bezier(.2,.9,.3,1) both}
#slain .head{fill:#ffce54}
#slain b{margin-top:4px;font-size:34px;font-weight:750;line-height:1.05;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
#slain b.pop{animation:slain-points .3s ease-out}
#slain p{margin:2px 0 0;font-size:16px;font-weight:600;line-height:1.3}
#slain small{min-height:1.3em;font-size:14px;font-weight:600;line-height:1.3;color:#ffce54}
@keyframes slain-skull{0%{opacity:0;transform:translateY(70px) scale(.5)}45%{opacity:1;transform:translateY(-6px) scale(1.4)}70%{transform:translateY(2px) scale(.94)}100%{transform:none}}
@keyframes slain-points{0%{transform:scale(1.45)}100%{transform:none}}
@media(prefers-reduced-motion:reduce){#slain svg,#slain b.pop{animation:none}}
@media(pointer:coarse){#slain{bottom:60%}#slain .skulls{height:46px}#slain svg{width:42px;height:46px}#slain b{font-size:26px}#slain p{font-size:14px}#slain small{font-size:13px}}
@media(pointer:coarse) and (max-height:500px){#slain{bottom:26%}#slain .skulls{height:36px}#slain svg{width:33px;height:36px}#slain b{margin-top:2px;font-size:20px}#slain :is(p,small){display:none}}
body:not(.play) #slain,body:is(${SCREENS},.menu,.bare,.dead,.br-card) #slain{display:none}`;
