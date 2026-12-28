/** Правки кода игры, которые нельзя сделать снаружи: применяются при сборке, src/main.js остаётся исходным. */
export const mainPatches = [
  {
    why: 'наружу отдаётся весь список нарисованных людей: тротуары, площадь, скамейки, пассажиры; там же каждый кадр рисуются лужи',
    from: 'function iit(t){Pi.draw((h8?',
    to: 'function iit(t){window.__drawPools?.({add:no,Geometry:hs,Attribute:a1,InstancedAttribute:so});Pi.draw(window.__crowd=(h8?',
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
    why: 'физика машины своя: занос, сцепление осей, коробка (src/drive.js)',
    from: 'a.thr+=(Qe-a.thr)*dn(1,qt*(Qe>a.thr?4.5:9)),',
    until: 'let di=g0(a.v)*qt+g0(a.vl)*qt',
    to: '0;let Dq=window.__porsche.drive(a,qt,{throttle:ae?Re<0?-Re:0:Qe,brake:De,steering:Me,handbrake:$t,reverse:ae,grip:St/8.2,slope:a.sp,cap:i.cap}),Y1=g0(a.v),C0=.6,Y0=ds(a.a),N0=sa(a.a),So=0,fo=0;o.yaw+=Dq*window.__porsche.follow,O+=Dq*window.__porsche.follow;',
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
    why: 'корпус кренится от настоящей боковой перегрузки, а не от угла поворота',
    from: 'Cs(-a.w*a.v*.0088,-.075,.075)',
    to: 'Cs((a.lat||0)*.0075,-.085,.085)',
  },
  {
    why: 'габариты для столкновений под 911',
    from: 'I=[1.24,.84,.42,0,-.42,-.84,-1.24],N=.81',
    to: 'I=[1.3,.86,.43,0,-.43,-.86,-1.3],N=.88',
  },
  {
    why: 'углы габаритов под 911',
    from: '[qt*1.77,Re*.52,.29]',
    to: '[qt*1.88,Re*.6,.29]',
  },
  {
    why: 'камера возвращается туда, куда машина едет, а не куда смотрит нос',
    from: 'let ne=dn(1,qt*2.6),Ce=Cs(a.st*.45,-.2,.2);',
    to: 'let ne=dn(1,qt*4.5),Ce=window.__porsche.heading(a);',
  },
  {
    why: 'наклон камеры сзади машины',
    from: 'o.pitch+=(-.09-o.pitch)*ne',
    to: 'o.pitch+=(window.__porsche.pitch-o.pitch)*ne',
  },
  {
    why: 'камера сзади вместо салона',
    from: 'i.cam=qt=>{qt.x=It[0],qt.y=It[1],qt.z=It[2];',
    to: 'i.cam=qt=>{if(window.__porsche)return window.__porsche.camera(a,qt,o,Ht().elements);qt.x=It[0],qt.y=It[1],qt.z=It[2];',
  },
  {
    why: 'сглаживание кадров следует за кузовом',
    from: 'i.own=()=>t.own(It[0],It[1],It[2],.34,Ht(),at)',
    to: 'i.own=()=>window.__porsche.inside?t.own(a.x,a.g-3,-a.y,4.4,Ht()):t.own(a.x,a.g+6,-a.y,6.15,Ht())',
  },
  {
    why: 'вместо салона рисуется 911 снаружи',
    from: 'i.draw=(qt,Re)=>{if(!i.mesh)return;',
    to: 'i.draw=(qt,Re)=>{if(window.__porsche){Ot(!1),window.__porsche.draw(a,qt,Ht().elements);return}if(!i.mesh)return;',
  },
  {
    why: 'звук мотора свой',
    from: 'Jt=qt=>{if(!We&&!i.on)return;',
    to: 'Jt=qt=>{if(window.__porsche)return window.__porsche.sound(i,qt,nt>0,{ac:t.ac(),out:t.out(),on:t.snd()});if(!We&&!i.on)return;',
  },
  {
    why: 'припаркованную машину рисует src/porsche.js',
    from: 'yaw:a.a,k:9,c:i.c,lit:0,on:1}',
    to: 'yaw:a.a,k:9,c:i.c,lit:0,on:1,nob:!0}',
  },
  {
    why: 'кузов Жигулей под 911 не рисуется, тень и свет фар остаются',
    from: 'let s=ko;if(As.on){let a=tit;',
    to: 'window.__porsche.frame({add:no,Geometry:hs,Attribute:a1},As);let s=ko;if(As.on){let a=tit;',
  },
  {
    why: 'кузов Жигулей не нужен и в фоторежиме',
    from: 'a.nob=re=="car",',
    to: 'a.nob=!0,',
  },
  {
    why: 'на скорости поле зрения шире',
    from: '58+Math.min(6,Math.abs(Io.v)*.2)',
    to: '58+Math.min(14,Math.abs(Io.v)*.36)',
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
    to: 'L — вид из салона, Q и E — поворотники, мышь',
  },
];
