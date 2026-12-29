export const STYLE = `*,button{touch-action:pan-x pan-y}
@media(pointer:coarse){input{font-size:16px!important}}
#fire,#sight,#load,#swap,#view,#low{--low:152px;background:rgba(18,21,25,.36);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
:is(#fire,#sight,#load,#swap,#view,#low) svg{pointer-events:none}
#fire{right:22px;bottom:calc(var(--low) + 14px);width:96px;height:96px;border-radius:50%;background:rgba(190,48,32,.5)}#fire svg{width:40px;height:40px}
#fire:active{background:rgba(230,70,48,.75)}
#sight{right:38px;bottom:calc(var(--low) + 122px);width:64px;height:64px;border-radius:50%}#sight svg{width:32px;height:32px}
#sight.held{background:#ffce54;box-shadow:none}#sight.held svg{stroke:#14171a}
#load{left:50%;bottom:var(--low);width:64px;height:64px;margin-left:-32px!important;border-radius:50%;box-shadow:none}#load svg{width:28px;height:28px}
#low{left:50%;bottom:calc(var(--low) + 148px);width:64px;height:64px;margin-left:-32px!important;border-radius:50%}#low svg{width:32px;height:32px}
#low.held{background:#ffce54;box-shadow:none}#low.held svg{stroke:#14171a}
#swap{right:22px;bottom:calc(var(--low) + 198px);height:48px;padding:0 14px;gap:10px;border-radius:24px;color:#fff;box-shadow:none;font-variant-numeric:tabular-nums}
#swap svg{height:24px;max-width:76px;fill:currentColor}#swap b{font-size:18px}#swap span{opacity:.7}#swap.low b{color:#ff6a4d}
#view{right:16px;bottom:308px;width:72px;height:44px}#view svg{width:26px;height:26px}
.armed #eye{display:none!important}
body:has(#top.m) :is(#gun,#aim,#crate){visibility:hidden}
@media(pointer:coarse){#gas{height:92px!important}#hbr{right:16px;bottom:254px;width:72px;height:44px}
.play #dash{top:auto;bottom:366px;right:18px}}
@media(pointer:coarse) and (max-height:500px){#fire,#sight,#load,#swap,#low{--low:24px}#fire{right:26px}#sight{right:42px}#swap{right:122px;bottom:172px}#load{left:auto;right:154px;margin-left:0!important}#low{left:auto;right:232px;bottom:24px;margin-left:0!important}
#hbr{right:20px;bottom:126px}#view{right:20px;bottom:178px;height:36px}.play #dash{bottom:182px;right:108px}}
@media(pointer:coarse) and (max-height:500px) and (min-width:821px) and (max-width:900px){#top:not(.m) #s{flex:none!important;width:100px!important}}
@media(pointer:coarse) and (min-height:501px) and (max-height:700px){.play #dash{bottom:306px;right:104px}}`;
