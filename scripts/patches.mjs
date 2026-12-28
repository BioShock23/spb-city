/** Правки кода игры, которые нельзя сделать снаружи: применяются при сборке, engine/main.js остаётся исходным. */
export const mainPatches = [
  {
    why: 'игра загружена: запускается наш код (src/index.js)',
    from: 'sunAt:{value:oz}})}',
    to: 'sunAt:{value:oz}}),window.__game.start(window.__spb)}',
  },
  {
    why: 'наружу отдаётся весь список нарисованных людей: тротуары, площадь, скамейки, пассажиры; там же каждый кадр рисуются лужи, ящики с патронами и гильзы',
    from: 'function iit(t){Pi.draw((h8?',
    to: 'function iit(t){let kit_={add:no,Geometry:hs,Attribute:a1,InstancedAttribute:so};window.__game.drawWorld(kit_);Pi.draw(window.__game.showCrowd(h8?',
  },
  {
    why: 'прохожий передаёт в шейдер угол падения man.fall в градусах вместе с наклоном головы',
    from: 'xt[++K]=at.hp||0',
    to: 'xt[++K]=(at.hp||0)+2*Math.round(at.fall||0)',
  },
  {
    why: 'наклон головы отделяется от угла падения',
    from: 'float a=iB.z*hw,b=iB.w*hw,c=cos(b)',
    to: 'float a=iB.z*hw,b=(iB.w-2.*floor(iB.w*.5+.5))*hw,c=cos(b)',
  },
  {
    why: 'тело наклоняется вокруг ступней до поворота по курсу; тележка, коляска и собака (вещи 10, 11, 12) остаются стоять',
    from: 'n=vec3(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n));\n float c=cos(iA.w),q=sin(iA.w);',
    to: 'n=vec3(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n));\n float fa=radians(floor(iB.w*.5+.5));if(fa!=0.&&(o<9.5||o>12.5)){float k=cos(fa),u=sin(fa);p.yz=vec2(p.y*k-p.z*u+.13*abs(u),p.y*u+p.z*k);n.yz=vec2(n.y*k-n.z*u,n.y*u+n.z*k);}\n float c=cos(iA.w),q=sin(iA.w);',
  },
  {
    why: 'крупная подпись сайта на последнем кадре фильма не нужна',
    from: 'o.fillText("ptikh.net/spb",E/2,C*.5+80*R)',
    to: 'void 0',
  },
  {
    why: 'подпись сайта в углу каждого кадра фильма не нужна',
    from: 'o.fillText("ptikh.net/spb",36*R,C-36*R-(e.tall?C*.02:0))',
    to: 'void 0',
  },
  {
    why: 'физика машины из Unity-версии: четыре колеса, подвеска, занос, коробка (src/car/drive.js)',
    from: 'a.thr+=(Qe-a.thr)*dn(1,qt*(Qe>a.thr?4.5:9)),',
    until: 'let di=g0(a.v)*qt+g0(a.vl)*qt',
    to: '0;let Dq=window.__game.car.drive(a,qt,{throttle:ae?Re<0?-Re:0:Qe,brake:De,steering:Me,handbrake:$t,reverse:ae,grip:St/8.2,slope:a.sp,cap:i.cap}),Y1=g0(a.v),C0=.6,Y0=ds(a.a),N0=sa(a.a),So=0,fo=0;o.yaw+=Dq*window.__game.car.follow,O+=Dq*window.__game.car.follow;',
  },
  {
    why: 'быстрее 110 км/ч: предел скорости 180',
    from: 'aC=30.6;',
    to: 'aC=50;',
  },
  {
    why: 'машина больше не тормозит сама перед людьми',
    from: 'tt=1e9,g0(a.v)>.6)',
    to: 'tt=1e9,!1)',
  },
  {
    why: 'крен корпуса считает подвеска (src/car/drive.js)',
    from: 'Cs(-a.w*a.v*.0088,-.075,.075)',
    to: 'Cs(window.__game.car.bodyRoll,-.17,.17)',
  },
  {
    why: 'клевок корпуса считает подвеска (src/car/drive.js)',
    from: 'Cs(a.ax*.0085,-.06,.035)',
    to: 'Cs(window.__game.car.bodyPitch,-.09,.09)',
  },
  {
    why: 'камера возвращается туда, куда машина едет, а не куда смотрит нос',
    from: 'let ne=dn(1,qt*2.6),Ce=Cs(a.st*.45,-.2,.2);',
    to: 'let ne=dn(1,qt*4.5),Ce=window.__game.car.heading(a);',
  },
  {
    why: 'наклон камеры сзади машины',
    from: 'o.pitch+=(-.09-o.pitch)*ne',
    to: 'o.pitch+=(window.__game.car.pitch-o.pitch)*ne',
  },
  {
    why: 'кроме салона есть виды сзади',
    from: 'i.cam=qt=>{qt.x=It[0],qt.y=It[1],qt.z=It[2];',
    to: 'i.cam=qt=>{if(!window.__game.car.inside)return window.__game.car.camera(a,qt,o);qt.x=It[0],qt.y=It[1],qt.z=It[2];',
  },
  {
    why: 'сглаживание кадров следует за кузовом',
    from: 'i.own=()=>t.own(It[0],It[1],It[2],.34,Ht(),at)',
    to: 'i.own=()=>window.__game.car.inside?t.own(It[0],It[1],It[2],.34,Ht(),at):t.own(a.x,a.g+6,-a.y,6.15,Ht())',
  },
  {
    why: 'салон рисуется только в виде от первого лица',
    from: 'i.draw=(qt,Re)=>{if(!i.mesh)return;',
    to: 'i.draw=(qt,Re)=>{window.__game.car.draw(a);if(!i.mesh)return;if(!window.__game.car.inside){Ot(!1);return}',
  },
  {
    why: 'звук мотора свой',
    from: 'Jt=qt=>{if(!We&&!i.on)return;',
    to: 'Jt=qt=>{return window.__game.car.sound(i,qt,nt>0,{ac:t.ac(),out:t.out(),on:t.snd()});if(!We&&!i.on)return;',
  },
  {
    why: 'следы шин и приборка на каждом кадре',
    from: 'let s=ko;if(As.on){let a=tit;',
    to: 'window.__game.car.frame({add:no,Geometry:hs,Attribute:a1},As);let s=ko;if(As.on){let a=tit;a.st=Io.st;a.brk=Io.brk;',
  },
  {
    why: 'в видах сзади кузов виден',
    from: 'a.nob=re=="car",',
    to: 'a.nob=re=="car"&&window.__game.car.inside,',
  },
  {
    why: 'на скорости поле зрения шире',
    from: '58+Math.min(6,Math.abs(Io.v)*.2)',
    to: '58+Math.min(14,Math.abs(Io.v)*.36)',
  },
  {
    why: 'камера вздрагивает от выстрела (src/weapon/recoil.js)',
    from: 'on.position.copy(n),on.rotation.set(s,o,(_0.roll||0)+a)',
    to: '[s,o,a]=window.__game.player.view(s,o,a,on),on.position.copy(n),on.rotation.set(s,o,(_0.roll||0)+a)',
  },
  {
    why: 'в прицеле мышь медленнее (src/weapon/aim.js)',
    from: 'C*=v1.sens,Io.look=0',
    to: 'C*=v1.sens*window.__game.player.lookSpeed(),Io.look=0',
  },
  {
    why: 'в прицеле шаг медленнее (src/weapon/aim.js), бег прерывают прицел и стрельба (src/weapon/sprint.js)',
    from: 'jl.walk(t,e,n,o,$0)',
    to: 'jl.walk(t,e*window.__game.player.walkSpeed(),n*window.__game.player.walkSpeed(),window.__game.player.running(o,e),$0)',
  },
  {
    why: 'рывок по двойному Shift быстрее обычного бега (src/weapon/sprint.js)',
    from: 'let ut=(X?11:4.2)*(1-.55*e.drag)/ft',
    to: 'let ut=(X?11*window.__game.player.boost():4.2)*(1-.55*e.drag)/ft',
  },
  {
    why: 'на бегу шаги шире, а не чаще: камера, звук шагов и оружие идут в одном темпе (src/weapon/sprint.js)',
    from: 'e.bob+=Math.min(Be,_t?It?2.2:0:20)*nt*1.75',
    to: 'e.bob+=window.__game.player.cadence(Math.min(Be,_t?It?2.2:0:20))*nt',
  },
  {
    why: 'скорость показывает приборка, второй раз не нужно',
    from: 're=="car"?["",Math.round(Math.abs(Io.v)*3.6)+" ',
    to: 're=="car"?["",""&&" ',
  },
  {
    why: 'от быстрой машины прохожий не успевает отпрыгнуть',
    from: '(s.dg=xn((s.dg||0)+B*o*9,-3,3))',
    to: '(s.dg=xn((s.dg||0)+B*o*(Math.abs(Io.v)>5?1.2:9),-3,3))',
  },
  {
    why: 'быстрая машина сбивает, а не расталкивает',
    from: 'Math.abs(y)<2.5&&Math.abs(R)<1.25&&',
    to: 'Math.abs(Io.v)<4&&Math.abs(y)<2.5&&Math.abs(R)<1.25&&',
  },
  {
    why: 'подсказка про вид камеры',
    from: 'Q \\u0438 E \\u2014 \\u043F\\u043E\\u0432\\u043E\\u0440\\u043E\\u0442\\u043D\\u0438\\u043A\\u0438, \\u043C\\u044B\\u0448\\u044C',
    to: 'L — сменить вид, Q и E — поворотники, мышь',
  },
  {
    why: 'удар по машине передаёт ей импульс (src/car/crash.js)',
    from: 'if(z0<0){U1=uo(U1,-z0),So-=e1*z0*1.12',
    to: 'let Hq=Je==2&&P?window.__game.crash.strike(a,P,So,fo,e1,x1,a.x+Y0*Pe+N0*Ie[1]-e1*Ie[2],a.y+N0*Pe-Y0*Ie[1]-x1*Ie[2]):null;if(Hq)So=Hq[0],fo=Hq[1],U1=uo(U1,Hq[2]);else if(z0<0){U1=uo(U1,-z0),So-=e1*z0*1.12',
  },
  {
    why: 'сдвинутая машина не держит как стена',
    from: 'if(B1&&qt>0){let ne=((a.x-d0)',
    to: 'if(B1==1&&qt>0){let ne=((a.x-d0)',
  },
  {
    why: 'припаркованную машину можно сдвинуть',
    from: 'oC-Ke[$e+2],2.15,.9,1)',
    to: 'oC-Ke[$e+2],2.15,.9,2,window.__game.crash.parked(De,$e))',
  },
  {
    why: 'стоящую машину можно сдвинуть, сама с собой она не сталкивается',
    from: 'St.on!==0&&St!==i.pk&&g0(St.x-qt)<we+3',
    to: 'St.on!==0&&(St!==i.pk||window.__game.crash.self)&&St!==window.__game.crash.self&&g0(St.x-qt)<we+3',
  },
  {
    why: 'стоящая машина знает, что её ударили',
    from: 'x(St.x,St.y,St.yaw||0,2.2,.95,1);',
    to: 'x(St.x,St.y,St.yaw||0,2.2,.95,2,St);',
  },
  {
    why: 'доступ к препятствиям для src/car/crash.js',
    from: 'i.hit=(qt,Re,Me)=>{R(',
    to: 'window.__game.crash.connect({gather:R,press:(qt,Re,Me)=>{let we=L(qt,Re,Me);return[we,k,T,P]},game:t,parked:()=>i.pk}),i.hit=(qt,Re,Me)=>{R(',
  },
  {
    why: 'сигналят только живые водители',
    from: 'B1==2&&t.honk(.8)',
    to: 'B1==2&&P&&!P.cell&&!P.body&&t.honk(.8)',
  },
  {
    why: 'сдвинутая припаркованная машина пропадает со старого места',
    from: 'F1,U2+(n?0:.5),',
    to: 'F1,U2+(n?0:.5)+window.__game.crash.version/4096,',
  },
  {
    why: 'сквозь сдвинутую машину не пройти',
    from: 'function bH(t,e,n,o){',
    to: 'function bH(t,e,n,o){let Cq=window.__game.crash.block(n,o);if(Cq)return Cq;',
  },
  {
    why: 'звук удара своей машины по силе (src/car/crash-sound.js)',
    from: 'i.hits++,t.bump(dn(1,U1/13))',
    to: 'i.hits++,t.bump(dn(1,U1/13)),window.__game.crash.crunch(a.x,a.y,U1)',
  },
  {
    why: 'прохожего больше не переставляет вбок перед машиной: он отбегает сам (src/people/dodge.js)',
    from: 're=="car"){let w=s.x-Io.x',
    to: '!1){let w=s.x-Io.x',
  },
  {
    why: 'рывок в сторону от бегущего игрока не нужен, когда игрок в машине',
    from: 'if(O>3.4&&_t<3.4&&Nt>.55',
    to: 'if(window.__spb?.mode!="car"&&O>3.4&&_t<3.4&&Nt>.55',
  },
  {
    why: 'прохожий, замерший вплотную к чужой машине, больше не теряет координаты: сторона обхода задана всегда',
    from: 'f=e.v<.5&&s?a*1.5:0;',
    to: 'f=e.v<.5&&s?a*1.5:0;t.se??=1;',
  },
  {
    why: 'Esc освобождает курсор и открывает меню',
    from: String.raw`M0("Esc \u2014 \u0432\u0435\u0440\u043D\u0443\u0442\u044C \u043A\u0443\u0440\u0441\u043E\u0440")`,
    to: '0',
  },
  {
    why: 'сообщение о кортеже выделено, чтобы отличать его от справок о месте',
    from: 'pt.textContent=rt,pt.classList.add("on")',
    to: 'pt.innerHTML="<b></b>",pt.firstChild.textContent=rt,pt.classList.add("on")',
  },
  {
    why: 'клавиши параплана показывает общая полоса подсказок, во всплывающем сообщении остаётся только совет про искры',
    from: String.raw`M0(matchMedia("(pointer:coarse)").matches?"\u041D\u0430\u0434`,
    to: String.raw`M0(1?"\u041D\u0430\u0434`,
  },
  {
    why: 'приземление с высоты ранит (src/player/health.js)',
    from: 'D(-e.vy),e.y3=me',
    to: 'D(-e.vy),window.__game.player.land(-e.vy),e.y3=me',
  },
  {
    why: 'приземление на крышу пониже тоже ранит (src/player/health.js)',
    from: 'i&&!Xa.air&&l0.bump&&Xa.hit>5',
    to: 'i&&!Xa.air&&window.__game.player.land(Xa.hit),i&&!Xa.air&&l0.bump&&Xa.hit>5',
  },
  {
    why: 'погибший видит мир с земли (src/player/health.js)',
    from: 'on.rotation.set(s,o,(_0.roll||0)+a)',
    to: 'on.rotation.set(s,o,(_0.roll||0)+a),window.__game.player.camera(on)',
  },
  {
    why: 'взгляд пальцем доступен кнопке огня (src/ui/touch.js)',
    from: 'il=rS(f1("#eye"),b),',
    to: 'il=rS(f1("#eye"),b),window.__game.offerLook(il.drag),',
  },
  {
    why: 'ручник на телефоне: та же клавиша, что и пробел (src/ui/touch.js)',
    from: '["#hrn","Horn"]]',
    to: '["#hrn","Horn"],["#hbr","Space"]]',
  },
  {
    why: 'ручник и смена вида видны вместе с педалями (src/ui/touch.js)',
    from: '["#gas","#brk","#hrn"]',
    to: '["#gas","#brk","#hrn","#hbr","#view"]',
  },
  {
    why: 'подсказка про кнопку, прячущую интерфейс, не закрывает экран в первую минуту',
    from: 'cB("spbh1")||i("spbh1"',
    to: 'cB("spbh1")||r>40&&i("spbh1"',
  },
  {
    why: 'полицейские видны на миникарте (src/police/index.js)',
    from: 'e.fillStyle="#ff5a3c",e.strokeStyle="#fff",e.lineWidth=2.5,e.beginPath(),e.moveTo(0,-13)',
    to: 'window.__game.police.drawMap(e,o,n/2-14),e.fillStyle="#ff5a3c",e.strokeStyle="#fff",e.lineWidth=2.5,e.beginPath(),e.moveTo(0,-13)',
  },
  {
    why: 'дороги вокруг игрока для полицейских машин (src/police/chase)',
    from: 'get TF(){return H4}',
    to: 'get TF(){return H4},roads:xT,shut:vT',
  },
  {
    why: 'свет мигалок полицейских машин (src/police/chase)',
    from: 'Du.lights(_1.uSir.value)',
    to: 'Du.lights(_1.uSir.value),window.__game.police.lights(_1.uSir.value)',
  },
  {
    why: 'при розыске миникарта ближе (src/police/index.js)',
    from: 'o=1.6*(it.y3>200?.4:1)*2*Gu',
    to: 'o=1.6*(it.y3>200?.4:window.__game.police.wanted?re=="car"?1.5:2.4:1)*2*Gu',
  },
  {
    why: 'смотреть можно, ведя пальцем по экрану',
    from: '\\u0431\\u0435\\u0436\\u0430\\u0442\\u044C. \\u041F\\u0440\\u0430\\u0432\\u044B\\u0439 \\u043A\\u0440\\u0443\\u0433 \\u2014 \\u0441\\u043C\\u043E\\u0442\\u0440\\u0435\\u0442\\u044C',
    to: 'бежать. Веди пальцем справа — смотреть',
  },
  {
    why: 'Safari на айфоне глушит Web Audio в беззвучном режиме, пока страница не попросит звук как у видео',
    from: 'let u=window.AudioContext||window.webkitAudioContext;u&&(e=new u,',
    to: 'if(navigator.audioSession)navigator.audioSession.type="playback";let u=window.AudioContext||window.webkitAudioContext;u&&(e=new u,',
  },
  {
    why: 'игра начинается на пустыре у эстакады, а не среди людей на Дворцовой',
    from: 'var Fr=[[',
    to: 'var Fr=[["Набережная Макарова",-3336.5,1996.6,290],[',
  },
  {
    why: 'кнопка возврата на прежнее место прячется рядом с новой стартовой точкой',
    from: 'bt(B.x-52,B.y+60)>150',
    to: 'bt(B.x-Fr[0][1],B.y-Fr[0][2])>150',
  },
];
