export const SCREENS = '.tour,.pho,.cine,.mapon';

export const STYLE = `#hp{display:flex;align-items:center;gap:8px;height:16px;margin-bottom:8px;opacity:0;transition:opacity .5s;color:#fff;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
#hp.on{opacity:1;transition-duration:.1s}
#hp svg{width:16px;height:16px;flex:none;fill:currentColor}
#hp div{position:relative;width:148px;height:6px;border-radius:3px;background:rgba(10,12,15,.55);overflow:hidden}
#hp i{position:absolute;inset:0;border-radius:3px;background:#ff6a4d;transform-origin:0 50%;transition:transform .7s .25s ease-out}
#hp i+i{background:#fff;transition:none}
#hp.low{color:#ff6a4d}#hp.low i+i{background:#ff6a4d}
#wound,#death{position:fixed;inset:0;pointer-events:none;opacity:0}
#wound{background:radial-gradient(ellipse at center,transparent 52%,rgba(150,12,8,.45) 82%,rgba(110,4,4,.8))}
#death{z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:#0b0c0e;color:#fff;font-family:system-ui,sans-serif;text-align:center;transition:opacity .7s}
#death b{font-size:40px;font-weight:700;line-height:1.1;letter-spacing:-.01em}#death span{font-size:16px;opacity:.7}
.dead #death{opacity:.94;transition:opacity 1.1s .5s ease-in}
body:not(.play) :is(#wound,#death),body:is(${SCREENS},.bare) :is(#wound,#death,#hp){display:none}`;
