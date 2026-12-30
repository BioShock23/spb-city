import { SCREENS } from '../../ui/screens.ts';

export const STYLE = `#hp.low.on svg{animation:hp-low .8s ease-in-out infinite alternate}@keyframes hp-low{to{transform:scale(1.18)}}@media(prefers-reduced-motion:reduce){#hp.low svg{animation:none!important}}
#wound,#death{position:fixed;inset:0;pointer-events:none;opacity:0}
#wound{background:radial-gradient(ellipse at center,transparent 52%,rgba(150,12,8,.45) 82%,rgba(110,4,4,.8))}
#death{z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#0b0c0e;color:#fff;font-family:system-ui,sans-serif;text-align:center;transition:opacity .7s}
#death b{font-size:40px;font-weight:700;line-height:1.1;letter-spacing:-.01em}#death span{font-size:16px;opacity:.7}
.dead #death{opacity:.94;transition:opacity 1.1s .5s ease-in}
body:not(.play) :is(#wound,#death),body:is(${SCREENS},.bare) :is(#wound,#death,#hp){display:none}`;
