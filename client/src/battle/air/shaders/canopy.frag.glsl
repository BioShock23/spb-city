in vec3 vP,vN;in vec2 vQ,vK;flat in vec3 vA,vB,vC;out vec4 O;
void main(){float k=vK.x;vec3 N=normalize(vN),V=normalize(uCam-vP);if(dot(N,V)<0.)N=-N;vec3 c=vec3(.025,.028,.034),glow=vec3(0);
 if(IS_CLOTH){float cell=floor(vK.y),part=fract(vK.y),mid=abs(cell-MIDDLE_CELL),along=abs(vQ.x);
  if(vQ.y<.5)c=mid>7.5?vC:mid>4.5?vA:mid>2.5?vB:vA;
  else if(vQ.y<1.5)c=mod(cell,2.)<.5?vA:mid>5.5?vC:vB;
  else{float slope=along*3.+mid*.33;c=slope<2.2?vA:slope<3.1?vC:vB;}
  c*=1.-.3*smoothstep(.05+fwidth(vK.y),.02,min(part,1.-part));
  if(vQ.x<=0.&&along<.075)c=vec3(.012);
  glow=c*uSunC*max(dot(-N,uSun),0.)*.42+c*(uAmbT*.35+.012*uNight);
 }else if(IS_LINE)c=mix(vA,vec3(.5),.55)*.55;
 else if(IS_PILOT)c=vK.y<.5?vA*.7:vK.y<1.5?vec3(.55,.33,.22):vec3(.03,.035,.05);
 O=vec4(fog(lit(c,N,vP,1.,1.)+glow,vP),1.);}
