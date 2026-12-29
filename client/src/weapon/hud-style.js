import { STYLE as CROSSHAIR_STYLE } from './crosshair.js';

export const STYLE = `#gun{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
      ${CROSSHAIR_STYLE}
      #arms{position:fixed;z-index:1;right:24px;bottom:28px;display:flex;flex-direction:column;align-items:flex-end;gap:10px}
      #arms button{display:flex;align-items:center;gap:10px;padding:0;color:#fff;opacity:.5;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7));transition:opacity .2s}
      #arms svg{display:block;height:28px;fill:currentColor;transition:height .16s ease-out}#arms kbd{width:10px;font:600 12px/1 system-ui,sans-serif;text-align:center}
      #arms button.on{opacity:1}#arms button.on svg{height:44px}#arms button.on kbd{color:#ffce54}#arms.idle button:not(.on){opacity:.28}.gpon #arms{display:none}
      #arms .free{display:flex;align-items:center;gap:10px;color:#fff;opacity:.35}#arms .free i{width:58px;height:22px;border:1.5px dashed currentColor;border-radius:6px}
      #ammo{display:flex;align-items:baseline;gap:7px;margin-right:20px;color:#fff;font:600 17px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px rgba(0,0,0,.75)}
      #ammo b{font-size:38px;font-weight:700;letter-spacing:-.02em}#ammo span{opacity:.7}#ammo.low b,#ammo.none span{color:#ff6a4d;opacity:1}#ammo.fill b{opacity:.45}#ammo[hidden]{display:none}
      #crate{position:fixed;z-index:1;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:4px;color:#ffce54;font:600 13px/1 system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none}
      #crate i{display:contents}#crate svg{display:block;height:20px;fill:currentColor;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}
      #loot{position:fixed;z-index:2;left:50%;top:62%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:10px;min-height:44px;padding:0 16px;border-radius:12px;background:rgba(14,16,19,.72);color:#fff;font:600 16px/1.2 system-ui,sans-serif;white-space:nowrap}
      #loot kbd{padding:4px 9px;border-radius:7px;background:#ffce54;color:#14171a;font:700 14px/1.2 system-ui,sans-serif}#loot.news{pointer-events:none}#loot.news kbd{display:none}@media(pointer:coarse){#loot kbd{display:none}#loot{top:40%;background:#ffce54;color:#14171a}#loot.news{background:rgba(14,16,19,.72);color:#fff}}
      #gun[hidden],#aim[hidden],#arms[hidden],#crate[hidden],#loot[hidden],:is(.bare,.mapon,.menu) :is(#crate,#loot),:is(.bare,.mapon) :is(#gun,#aim,#arms){display:none}`;

export const BATTLE_STYLE = `#kits{display:flex;align-items:center;gap:8px;height:44px;margin-right:-6px;padding:0 8px;border-radius:12px;color:#fff;font:600 16px/1 system-ui,sans-serif;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7));transition:background .2s}
#arms #kits svg{height:22px;fill:#3ddc84}#kits b{font-size:17px;font-weight:700;font-variant-numeric:tabular-nums}#kits span{display:none;margin:0 4px 0 6px}
#arms #kits kbd{width:auto;min-width:28px;padding:7px 0;border-radius:7px;background:#fff;color:#14171a;font:700 14px/1 system-ui,sans-serif}
#kits.hurt{background:rgba(14,16,19,.72);filter:none}#kits.hurt span{display:block}#arms #kits.hurt kbd{background:#3ddc84}#kits[hidden]{display:none}`;
