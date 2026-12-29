const CLEAR = ':is(.br-plane,.br-watch,.br-fall,.br-card)';

export const STYLE = `#btop{position:fixed;z-index:2;left:50%;top:calc(18px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;color:#fff;font-family:system-ui,sans-serif;text-align:center;pointer-events:none}
#btop [hidden],:is(#bhint,#bwatch,#bcard)[hidden]{display:none}
#btable,#bgather{padding:10px 8px;border-radius:14px;background:rgba(14,16,19,.72)}
#btable h3{margin:0 10px 6px;font-size:14px;font-weight:600;line-height:1.2;opacity:.8}
#btable .cells{display:flex;justify-content:center;align-items:stretch}
#btable .cells div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;min-width:92px;padding:0 12px}
#btable .cells div+div{border-left:1px solid rgba(255,255,255,.14)}
#btable b{font-size:24px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
#btable .main b{font-size:32px;letter-spacing:-.01em}
#btable .main{min-width:148px}
#btable span{font-size:13px;line-height:1.2;opacity:.75;white-space:nowrap}
#btable .hot b{color:#ffce54}
#bgather{pointer-events:auto;padding:6px 10px 12px}
.br-gathering #btop{gap:0;border-radius:16px;background:rgba(14,16,19,.72)}.br-gathering #btop>div{background:none}
#bgather p{margin:8px 0 0;font-size:13px;line-height:1.2;opacity:.75}
:is(#bgather,#bcard,#bwatch) .row{display:flex;justify-content:center;gap:8px}
:is(#bgather,#bcard,#bwatch) .row button{display:flex;align-items:center;justify-content:center;gap:10px;height:44px;padding:0 16px;border-radius:11px;background:rgba(255,255,255,.12);color:#fff;font:600 15px/1 system-ui,sans-serif;white-space:nowrap}
:is(#bgather,#bcard,#bwatch) .row button:hover{background:rgba(255,255,255,.22)}
:is(#bgather,#bcard,#bwatch) .row button.main{background:#ffce54;color:#14171a}
:is(#bgather,#bcard,#bwatch) .row button.main:hover{background:#ffd973}
:is(#btop,#bhint,#bcard,#bwatch) kbd{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 6px;border-radius:6px;background:rgba(255,255,255,.18);color:inherit;font:600 12px/1 system-ui,sans-serif}
:is(#bgather,#bcard,#bwatch) .main kbd{background:rgba(20,23,26,.16)}
#bnews{padding:9px 16px;border-radius:11px;background:rgba(14,16,19,.72);font-size:17px;font-weight:650;line-height:1.2}
#bback{display:flex;align-items:center;gap:12px;padding:10px 18px 10px 14px;border-radius:14px;background:#d8371f;font-size:20px;line-height:1.1;white-space:nowrap;animation:bback .9s ease-in-out infinite alternate}
#bback b{font-weight:700}#bback span{min-width:3.2em;font-weight:600;font-variant-numeric:tabular-nums;text-align:right}
#bback svg{display:block;width:26px;height:26px;fill:#fff;transform:rotate(var(--turn))}
@keyframes bback{to{background:#a82412}}
#bhint{position:fixed;z-index:2;left:50%;top:66%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 20px;border-radius:14px;background:rgba(14,16,19,.72);color:#fff;font:600 17px/1.2 system-ui,sans-serif;text-align:center;white-space:nowrap;pointer-events:none}
#bhint>b{font-size:32px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
#bhint .pairs{display:flex;gap:18px}#bhint .pairs span{display:flex;align-items:center;gap:6px}
.br-plane #bhint{top:84%}.br-plane #bhint .pairs{font-size:24px}.br-plane #bhint kbd{height:36px;padding:0 14px;margin-right:4px;border-radius:9px;background:#ffce54;color:#14171a;font-size:18px}
.br-air #bhint{top:auto;bottom:24px;transform:translateX(-50%)}#bhint.hot{background:rgba(196,38,24,.88)}
#bwatch{position:fixed;z-index:2;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:10px;border-radius:16px;background:rgba(14,16,19,.72);color:#fff;font-family:system-ui,sans-serif;text-align:center}
#bwatch .who{display:flex;align-items:center;justify-content:space-between;gap:10px}
#bwatch .who>div{display:flex;flex-direction:column;align-items:center;gap:4px;width:180px}
#bwatch small{font-size:13px;line-height:1.1;opacity:.75}
#bwatch b{max-width:180px;overflow:hidden;text-overflow:ellipsis;font-size:20px;font-weight:700;line-height:1.2;white-space:nowrap}
#bwatch i{width:148px;height:6px;border-radius:3px;background:linear-gradient(90deg,#fff var(--left),rgba(255,255,255,.22) var(--left))}
#bwatch .who button{display:flex;align-items:center;justify-content:center;gap:6px;min-width:62px;height:48px;border-radius:11px;background:rgba(255,255,255,.12);color:#fff;font:600 24px/1 system-ui,sans-serif}
#bwatch .who button:last-child{flex-direction:row-reverse}
#bwatch .who button:hover{background:rgba(255,255,255,.22)}
#bcard{position:fixed;z-index:5;inset:0;display:flex;overflow:auto;padding:16px;background:rgba(11,12,14,.5);color:#fff;font-family:system-ui,sans-serif;text-align:center;animation:bcard .35s ease-out}
#bcard .sheet{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:min(440px,100%);margin:auto;padding:28px 32px;border-radius:20px;background:rgba(14,16,19,.88);box-shadow:0 20px 60px rgba(0,0,0,.4)}
#bcard h3{margin:0;font-size:17px;font-weight:600;line-height:1.25;opacity:.8}
#bcard h2{margin:0;max-width:12em;font-size:52px;font-weight:750;line-height:1.08;letter-spacing:-.02em;overflow-wrap:anywhere;text-wrap:balance}
#bcard p{margin:0;max-width:24em;font-size:17px;line-height:1.35;opacity:.85}
#bcard .stats{display:flex;justify-content:center;gap:36px;margin:12px 0 4px}
#bcard .stat{display:flex;flex-direction:column;align-items:center;gap:5px}
#bcard .stat>span{font-size:14px;line-height:1.2;opacity:.7}
#bcard .stat>b,#bcard .rival{font-size:22px;font-weight:700;line-height:28px;opacity:1}
#bcard .rival{display:flex;align-items:center;gap:10px;white-space:nowrap}
#bcard .rival svg{display:block;height:22px;max-width:90px;fill:#fff}
#bcard .row{margin-top:16px}
.br-victory #bcard{background:radial-gradient(ellipse at center,rgba(255,206,84,.22),rgba(11,12,14,.3) 70%)}
.br-victory #bcard .sheet{box-shadow:0 0 0 2px #ffce54,0 20px 80px rgba(255,206,84,.35)}
.br-victory #bcard h2{font-size:72px;color:#ffce54}
@keyframes bcard{from{opacity:0}}
@media(prefers-reduced-motion:reduce){#bback,#bcard{animation:none}}
.battle :is(#death,#metro,#tram,#edge,#note){display:none!important}
.battle .play #toast{top:auto;bottom:190px}.br-card #toast{display:none}
${CLEAR} :is(#tips,#arms,#aim,#gun,#crate,#loot,#board,#carmark,#hp,#joy,#eye,#jump,#down,.ped){display:none!important}
.br-air :is(#tips,#arms,#aim,#gun,#crate,#loot,#board,#carmark,#down){display:none!important}
.br-gathering #carmark{display:none!important}
body:is(.menu,.mapon,.bare) :is(#btop,#bhint,#bwatch),body:has(#top.m) :is(#btop,#bhint,#bwatch),body:not(.play) :is(#btop,#bhint,#bwatch,#bcard){display:none}
@media(pointer:coarse){:is(#btop,#bhint,#bcard,#bwatch) kbd{display:none}.br-fight #bhint{top:42%;width:max-content;max-width:calc(100vw - 48px);box-sizing:border-box;white-space:normal;text-align:center}
#btop{top:calc(70px + env(safe-area-inset-top))}
#btable{padding:8px 4px}#btable b{font-size:20px}#btable .main b{font-size:26px}#btable .cells div{min-width:78px;padding:0 9px}#btable .main{min-width:124px}
#bback{font-size:18px;padding:8px 14px}
:is(.br-plane,.br-air) #jump{display:flex!important;left:50%;right:auto;bottom:120px;width:104px;height:104px;margin-left:-52px!important;background:#ffce54}
:is(.br-plane,.br-air) #jump svg{width:48px;height:48px;transform:rotate(180deg)}:is(.br-plane,.br-air) #jump path{fill:#14171a}.br-air.br-falling #jump svg{transform:none}
.br-plane #bhint{top:auto;bottom:240px;transform:translateX(-50%);padding:0;background:none;text-shadow:0 1px 4px rgba(0,0,0,.8)}
.br-air #bhint{top:auto;bottom:236px;gap:2px;padding:6px 14px;font-size:14px}.br-air #bhint>b{font-size:24px}
.battle #top:not(.m) .g>:is(select,small){display:none!important}
.battle #kills{top:calc(240px + env(safe-area-inset-top))}
.battle #mm [data-m=car]{display:none}.battle #top:not(.m) #mm{position:fixed;right:calc(16px + env(safe-area-inset-right));top:calc(240px + env(safe-area-inset-top))}
:is(.br-plane,.br-air,.br-watch) #hint{display:none!important}
#bcard .sheet{padding:22px 18px}
#bwatch{flex-direction:column;gap:10px;bottom:calc(126px + env(safe-area-inset-bottom))}}
@media(pointer:coarse) and (max-height:500px){#btop{top:calc(12px + env(safe-area-inset-top))}#bhint{top:32%}
.battle #top:not(.m) #mm{position:static}.battle #kills{top:calc(74px + env(safe-area-inset-top))}:is(.br-plane,.br-air,.br-watch) #pl{display:none}
.br-plane #jump{bottom:24px;width:84px;height:84px;margin-left:-42px!important}.br-plane #bhint{bottom:118px}
.br-air #jump{bottom:24px;width:84px;height:84px;margin-left:-42px!important}.br-air #bhint{bottom:118px}
#bwatch{flex-direction:row;bottom:14px;padding:8px;gap:8px}#bwatch .who>div{width:130px}#bwatch b{max-width:130px}
#bcard h2{font-size:38px}.br-victory #bcard h2{font-size:52px}#bcard .sheet{gap:5px;padding:16px 24px}#bcard .stats{margin:6px 0 0}#bcard .row{margin-top:10px}}
@media(max-width:480px){#bcard h2{font-size:42px}.br-over #bcard h2{font-size:34px}.br-victory #bcard h2{font-size:58px}#bcard .row{flex-wrap:wrap}#bcard .row .main{flex:1 0 100%}#bcard .row button{flex:1}}`;
