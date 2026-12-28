import { STYLE as CROSSHAIR_STYLE } from './crosshair.js';

export const STYLE = `#gun{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
      ${CROSSHAIR_STYLE}
      #arms{position:fixed;z-index:1;right:24px;bottom:28px;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
      #arms button{display:flex;align-items:center;gap:10px;padding:0;color:#fff;opacity:.5;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7));transition:opacity .2s}
      #arms svg{display:block;height:28px;fill:currentColor;transition:height .16s ease-out}#arms kbd{width:10px;font:600 12px/1 system-ui,sans-serif;text-align:center}
      #arms button.on{opacity:1}#arms button.on svg{height:44px}#arms button.on kbd{color:#ffce54}#arms.idle button:not(.on){opacity:.28}.gpon #arms{display:none}
      #ammo{display:flex;align-items:baseline;gap:7px;margin-right:20px;color:#fff;font:600 17px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px rgba(0,0,0,.75)}
      #ammo b{font-size:38px;font-weight:700;letter-spacing:-.02em}#ammo span{opacity:.7}#ammo.low b,#ammo.none span{color:#ff6a4d;opacity:1}#ammo.fill b{opacity:.45}#ammo[hidden]{display:none}
      #crate{position:fixed;z-index:1;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:4px;color:#ffce54;font:600 13px/1 system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none}
      #crate svg{height:22px;fill:currentColor;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}
      #gun[hidden],#aim[hidden],#arms[hidden],#crate[hidden],:is(.bare,.pho,.tour,.cine,.mapon,.menu) #crate,:is(.bare,.pho,.tour,.cine,.mapon) :is(#gun,#aim,#arms){display:none}`;
