import { SCREENS } from '../ui/screens.js';

export const STYLE = `#nick{height:46px;width:min(260px,80vw);margin:0 0 14px;padding:0 16px;border:0;border-radius:12px;background:rgba(14,17,21,.55);color:#fff;font:600 16px/1 inherit;font-family:inherit;text-align:center;outline:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}
#nick:focus{box-shadow:inset 0 0 0 2px #ffce54}#nick::placeholder{color:rgba(255,255,255,.65)}
#start.re #nick{display:none}
#nicks{position:fixed;inset:0;overflow:hidden;pointer-events:none}
#nicks span{position:absolute;left:0;top:0;padding:3px 8px;border-radius:7px;background:rgba(14,16,19,.55);color:#fff;font:600 13px/1.25 system-ui,sans-serif;white-space:nowrap;will-change:transform}
#nicks span[hidden]{display:none}
#online{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:13px;line-height:1.3}
#online::before{content:'';width:8px;height:8px;flex:none;border-radius:50%;background:#2fc774}
#online.off::before{background:#ffb13d}
#online[hidden]{display:none}
body:not(.play) #nicks,body:is(${SCREENS},.menu,.bare,.dead) #nicks,body:has(#top.m) #nicks{display:none}`;
