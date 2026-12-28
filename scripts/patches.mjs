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
];
