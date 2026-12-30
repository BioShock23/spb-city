// вершинный шейдер дерева с качанием и сменой уровня
in vec3 position,normal;in vec4 color,aX;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;uniform vec3 uLr;uniform vec4 uAn;uniform vec3 uAp;float lev(vec3 b,float R){return mix(step(distance(b,uAp),R),step(distance(b,uAn.xyz),R),uAn.w);} /* смена уровня: круг стоит на месте, пока человек не отошёл на 2,5 м, и переезжает за треть секунды */
#ifdef BAKE
uniform mat4 uBk;
#endif
out vec3 vP,vN;out vec4 vK;out vec2 vT;flat out vec4 vS;
float gust(vec2 b){float u=dot(b,vec2(.86,-.51)),v=dot(b,vec2(-.51,-.86)),k=clamp(.62*sin(u*.052-uTime*.46+sin(v*.021+uTime*.11)*1.7)+.55*sin(u*.021-uTime*.173+v*.013+1.3)+.05,0.,1.);return .3+.75*k;} /* та же фаза, что в wind.js: деревья, трава и флаги качаются вместе */
void main(){float sp=iB.z,s=iB.w,w=color.w,cl=0.,sc=1.,f=aX.w;vec3 p=position,n=normal,o=aX.xyz,b=iA.xyz+modelMatrix[3].xyz;vK=color;
#ifdef BAKE
 float d=0.;
#else
 float d=distance(b,uCam);
#endif
 float ls=iB.x*.1,wd=sp>5.5?1.:.86+.3*fract(s*5.13);
#ifdef DEPTH
 if(w>.05&&w<1.5&&fract(w*7.3)<.3)o*=0.; /* просветы: под кроной лежат пятна солнца */
#endif
 if(w>2.4){ /* палые листья под кроной */
  o*=smoothstep(.2,.8,uAut)*step(d,uLr.y*.9);vT=(vec2(1.,3.)+vec2(color.x,color.y))*.25;cl=13.;f=0.;p.y=.165/ls;
#ifdef DEPTH
  o*=0.;
#endif
 }
 else if(w>1.5){ /* листопад, зимой и летом спрятан; в дождь — капли с веток */
  float ph=fract(s*31.+w*7.7),on=max(step(.35,uAut),step(.25,uWet)*step(uWinter,.5));bool dr=uAut<.35;
  float v=dr?1.6:.07+.05*ph,t=fract(uTime*v+ph*13.),y=mix(p.y,.35/ls,dr?t*t:t);p.xz=p.xz*(1.+.25*t)+(dr?vec2(0):vec2(sin(uTime*1.3+ph*40.),cos(uTime*1.1+ph*70.))*.35+vec2(1.7,-1.)*t);p.y=y;
  float a=uTime*(2.+3.*ph)+ph*50.;vec3 q=o*on*(d<26.?1.:0.);if(dr)q=vec3(q.x*.09,q.y*1.7,q.z*.09);else{q.yz=vec2(q.y*cos(a)-q.z*sin(a),q.y*sin(a)+q.z*cos(a));q.xz=vec2(q.x*cos(a*.7)-q.z*sin(a*.7),q.x*sin(a*.7)+q.z*cos(a*.7));}
  o=q/ls;f=0.;cl=dr?-2.:-1.;vK.w=2.;
#ifdef DEPTH
  o*=0.;
#endif
 }
 else if(w>.05){float t=smoothstep(uLr.x*.5,uLr.x,d);sc=w>.38?1.-t:1.+.5*t;if(uAut>.5&&w>.9||uWinter>.5&&(sp==8.||sp==7.&&w>.16))sc=0.;if(sp==6.){p.y*=iB.y;}float v=step(.5,fract(w*17.));
  if(uWinter>.5)cl=sp==4.?8.:sp==2.?11.:10.;else cl=sp==0.?v:sp==1.?2.+v:sp==2.?4.+v:sp==3.?6.:sp==4.?8.:sp==6.?v:sp==7.?12.:sp==8.?15.:(v>.5&&fract(s*97.)>.35&&uAut<.5?9.:7.);
  vT=(vec2(mod(cl,4.),floor(cl*.25))+vec2(color.x,1.-color.y))*.25;}
 p+=o*sc;
#ifdef BAKE
 vP=p;vN=n;vS=vec4(sp,s,cl,1.);gl_Position=uBk*vec4(p,1);
#else
 /* ветер: ствол, ветка, дрожь листьев, по саду идёт волна */
 {float g=gust(b.xz)*(1.+.7*uWet),h=p.y*.1,ph=dot(position,vec3(.7,.5,.9))+s*40.;p.xz+=vec2(.82,-.48)*(g*.16+.07*sin(uTime*1.3+s*20.))*h*h;p+=vec3(sin(uTime*1.7+ph),.7*sin(uTime*2.1+ph*1.3),cos(uTime*1.5+ph*.8))*f*(.035+.085*g);if(w>.05&&w<1.5)p+=n*sin(uTime*(5.+2.*w)+ph*5.+color.x*3.)*(.02+.035*g)*color.y;}
 if(sp==7.||sp==6.&&w<.05)p.y*=iB.y;p*=vec3(ls*wd,ls,ls*(sp>5.5?1.:wd*(.92+.16*fract(s*9.7))));
 float a=iA.w,c=cos(a),z=sin(a);p=vec3(p.x*c+p.z*z,p.y,-p.x*z+p.z*c);n=vec3(n.x*c+n.z*z,n.y,-n.x*z+n.z*c);
 {vec2 q=(vec2(fract(s*71.3),fract(s*37.9))-.5)*(sp>4.5?0.:.09);p.xz+=q*p.y;} /* лёгкий наклон */
 float R1=sp>6.5?uLr.y*.6:uLr.y,k=min(1.,2.*(s<0.?1.-lev(b,R1):lev(b,R1)));vP=p+b;vN=n;vS=vec4(sp,s,cl,k);gl_Position=uVP*vec4(vP,1);if(k<=0.)gl_Position=vec4(2,2,2,1);
#endif
}
