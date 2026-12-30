in vec2 vU;flat in vec4 vC;flat in float vM;in vec3 vP;out vec4 O;
void main(){float a,r=length(vU);
 if(vM<1.5){vec2 q=max(abs(vU)-vec2(.45,.72),0.)/vec2(.55,.28);a=max(0.,1.-length(q));a*=a*(1.6-.6*a);}
 else if(vM<2.5){float l=(vU.y+1.)*.5,x=vU.x,b=smoothstep(.62,.0,abs(abs(x)-.3));a=b*smoothstep(0.,.22,l)*pow(max(0.,1.-l),1.6)*(1.-smoothstep(.75,1.,abs(x)));a*=.75+.25*n2(vP.xz*3.);}
 else if(vM<3.5){float n=.55+.9*n2(vec2(vP.x+vP.z,vP.x-vP.z)*vec2(1.3,5.));a=max(0.,1.-vU.x*vU.x);a*=a*pow(max(0.,1.-abs(vU.y)),1.3)*n;}
 else if(vM<4.5){// искра: белая точка, рваные лучи и слабый ореол; каждый миг другая
  float g=max(0.,1.-r),k=floor(uTime*38.);a=g*g*g*g*.22+pow(max(0.,1.-r*7.),2.)*3.;for(int i=0;i<5;i++){float w=fract(sin(k*3.1+float(i)*17.3)*437.)*6.283,l=.35+.65*fract(sin(k*5.7+float(i)*9.1)*291.);vec2 e=vec2(cos(w),sin(w));float t=dot(vU,e),h=abs(dot(vU,vec2(-e.y,e.x)));a+=step(0.,t)*max(0.,1.-t/l)*smoothstep(.035*(1.-t/l)+.012,0.,h)*1.3;}}
 else{a=smoothstep(1.,.15,r)*(.55+.45*n2(vU*2.4+vC.a*9.));}
 if(a<=.002)discard;float d=distance(vP,uCam),k=exp(-d*uFog*1.2);O=vC*a*k;}
