import { iconRules } from './icons.ts';

export const OVERLAYS = '.gpon,.mapon,.bare,.br-card';

export const STYLE = `
#top,#hint{display:none!important}
#toast{top:24px;font-size:14px;padding:9px 16px;z-index:3}

.play #bot{left:24px;right:24px;bottom:24px;flex-direction:row-reverse;justify-content:flex-end;gap:16px}
.play #mini{width:132px;height:132px;flex:none;box-shadow:0 0 0 2px rgba(255,255,255,.22),0 4px 18px rgba(0,0,0,.35)}
.play #pl{padding-bottom:4px;text-shadow:0 1px 3px rgba(0,0,0,.75)}
.play #pl::before{content:none}
.play #street{font-size:17px;font-weight:650;letter-spacing:0}
.play #house{margin-top:1px;font-size:13px;opacity:.8}
#osm{opacity:.6}
#gp{top:16px!important}

:is(#metro,#tram,#edge,#road).p{bottom:150px;padding:10px 16px;font-size:14px;font-weight:600;background:rgba(14,16,19,.78)!important}
:is(#metro,#tram,#edge,#road).p:hover{background:rgba(14,16,19,.95)!important}

#menu{position:fixed;z-index:4;left:50%;top:50%;width:min(760px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;scrollbar-width:none;transform:translate(-50%,-48%);opacity:0;visibility:hidden;transition:opacity .14s,transform .14s,visibility .14s;padding:14px;border-radius:18px;background:rgba(14,16,19,.88);box-shadow:0 20px 60px rgba(0,0,0,.4)}
.menu #menu{opacity:1;visibility:visible;transition:opacity .14s,transform .14s;transform:translate(-50%,-50%)}
#menu .p{background:none;border-radius:0}
#menu .bar{display:flex;gap:8px;align-items:flex-start}
#menu #s{flex:1!important;width:auto!important}
#menu #q{height:44px;border-radius:12px;background:rgba(255,255,255,.08)}
#menu #res{border-radius:12px;background:rgba(255,255,255,.06);max-height:40vh}
#menu .g{display:block;width:auto;margin:0}
#menu .b,#menu .mp{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;padding:0}
#menu .mn{display:block}
#menu .mp{position:static;min-width:0}
#menu .g :is(.mb,.mp p){display:none!important}
#menu .g>*{margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.09)}
#menu .g .last{display:grid;grid-template-columns:5fr 2fr;gap:4px}
#menu .g .last:has(#braces){grid-template-columns:5fr 3fr}
#menu .last .b{border:0;margin:0;padding:0}
#menu .g button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;width:auto;height:auto;min-height:64px;padding:11px 3px 8px!important;border-radius:12px;font-size:12px;line-height:1.2;text-align:center;white-space:normal;color:#dfe3e7}
#menu .g button[hidden]{display:none}
#menu .g button::before{content:'';width:24px;height:24px;flex:none;background:currentColor;-webkit-mask:var(--icon) center/contain no-repeat;mask:var(--icon) center/contain no-repeat}
#menu .g button:hover{background:rgba(255,255,255,.1);color:#fff}
#menu .g button.on{background:#fff;color:#14171a}
#menu #mm button{min-height:78px;padding-top:15px!important;font-size:13px}
#menu #mm button::before{width:30px;height:30px}
.battle #menu{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;width:min(440px,calc(100vw - 32px));box-sizing:border-box}
.battle #menu .g{order:-1}
.battle #menu .g .last{display:block;margin:0;padding:0;border:0}
.battle #menu :is(#mm,#mk){display:none!important}
.battle #menu :is(.bar,#mi){display:contents}
.battle #menu #bq{flex-direction:column;justify-content:flex-start;gap:6px;width:auto;height:64px;padding:11px 3px 8px;font-size:12px;line-height:1.2;color:#dfe3e7;background:none}
.battle #menu #bq::after{content:attr(aria-label)}
.battle #menu #bq:hover{background:rgba(255,255,255,.1);color:#fff}
.battle #menu .g{grid-column:span 2}
.battle #menu:has(#braces,#bfinish:not([hidden])){grid-template-columns:repeat(4,1fr)}
.battle #menu:has(#braces,#bfinish:not([hidden])) .g{grid-column:span 3}
.battle #menu:has(#braces):has(#bfinish:not([hidden])){grid-template-columns:repeat(5,1fr);width:min(540px,calc(100vw - 32px))}
.battle #menu:has(#braces):has(#bfinish:not([hidden])) .g{grid-column:span 4}
.battle #menu #vol{grid-column:1/-1;order:1;padding:0 6px 0 0;background:none}
.battle #menu .keys{order:2}
.battle #menu .keys{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:9px 16px;margin-top:6px;padding:14px 6px 4px}
#menu:has(#res.on) :is(.g,.keys){display:none}
#menu .g kbd{display:block;position:absolute;right:7px;top:6px;margin:0;padding:0;font-size:10px;font-weight:600;opacity:.45}
#menu #mi{display:flex;gap:8px}
#menu #mi button{width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:rgba(255,255,255,.08);color:#fff}
#menu #mi button:hover{background:rgba(255,255,255,.18)}
#menu #vol{padding-right:4px;border-radius:12px;background:rgba(255,255,255,.08)}
#menu #vol button{flex:none;background:none}
#menu #mi #bfull[hidden]{display:none}
#menu #mi #bfull.on{background:rgba(255,255,255,.26)}
#menu #fresh:not([hidden]){display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:10px;padding:10px 14px;border-radius:12px;background:rgba(255,206,84,.16)}
#menu #fresh b{color:#ffce54}
.battle #menu #vol:has(~ #bfull:not([hidden])){grid-column:1/-2}
.battle #menu #bfull{order:1;justify-self:end;width:44px;height:44px}
#menu #credits{display:flex;gap:14px;margin-top:12px;font-size:11px;opacity:.45}
#menu #credits a{color:inherit;text-decoration:none}
#menu #credits a:hover{text-decoration:underline}
#menu:has(#res.on) #credits{display:none}
#menu .keys{margin-top:10px;padding-top:12px;border-top:1px solid rgba(255,255,255,.09);justify-content:flex-start}

.keys{display:flex;flex-wrap:wrap;gap:7px 16px;font-size:12px;color:#dfe3e7}
.keys span{display:flex;align-items:center;gap:5px;white-space:nowrap}
.keys kbd{min-width:20px;height:20px;padding:0 5px;display:inline-flex;align-items:center;justify-content:center;border-radius:5px;background:rgba(255,255,255,.16);color:#fff;font:600 11px/1 inherit;font-family:inherit}
#tips{position:fixed;z-index:1;left:50%;bottom:24px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:9px;width:max-content;max-width:min(640px,calc(100vw - 770px));padding:7px 14px 11px;border-radius:14px;background:rgba(14,16,19,.6);pointer-events:none}
/* лишнее уходит во второй ряд, а его не видно */
#tips .keys:empty,#more small:empty{display:none}#tips .keys{justify-content:center;gap:7px 12px;height:20px;overflow:hidden}
#more{display:flex;align-items:center;gap:9px;padding:5px 9px;border-radius:9px;color:#fff;font-size:13px;line-height:1.3;white-space:nowrap;pointer-events:auto}
#more:hover{background:rgba(255,255,255,.12)}
#more kbd{height:22px;padding:0 8px;display:inline-flex;align-items:center;border-radius:6px;background:#ffce54;color:#14171a;font:700 12px/1 system-ui,sans-serif}
#more b{font-weight:650}
#more small{font-size:12px;opacity:.75}
#more.new kbd{animation:call 1.8s ease-out infinite}
@keyframes call{0%{box-shadow:0 0 0 0 rgba(255,206,84,.7)}70%,100%{box-shadow:0 0 0 9px rgba(255,206,84,0)}}
@media(prefers-reduced-motion:reduce){#more.new kbd{animation:none}}
body:not(.play) #tips,body:is(.menu,${OVERLAYS}) #tips,body:not(.play) #menu,body:is(${OVERLAYS}) #menu{display:none}
@media(max-width:1560px){.play #pl{max-width:200px}}
@media(max-width:1180px){#tips{left:auto;right:24px;top:20px;bottom:auto;transform:none;max-width:none;padding:3px}#tips .keys{display:none}}
@media(max-width:700px){#menu :is(.b:not(#mi),.mp){grid-auto-flow:row;grid-template-columns:repeat(4,1fr)}#menu .g .last{display:block}#menu #ma:has(#braces){grid-auto-flow:column;grid-template-columns:none}}
${iconRules}`;
