float caus(vec2 p,float t){vec2 a=mod(p,6.2832)-250.,i=a;float c=1.;for(int n=0;n<4;n++){float q=t*(1.-3.5/float(n+1));i=a+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));c+=1./length(vec2(a.x*.005/sin(i.x+q),a.y*.005/cos(i.y+q)));}c=1.17-pow(c/4.,1.4);return min(pow(abs(c),7.),2.5);}
vec3 cauL(vec3 P,vec3 N,float d){float h=P.y-uWl;vec3 L=vec3(uSun.x,-uSun.y,uSun.z);bool up=N.y<-.35;float k=(up?1.15:max(dot(N,L),0.)*.75+.3)*(up?smoothstep(12.,1.,h):smoothstep(5.2,.2,h))*(1.-smoothstep(45.,75.,d))*(1.-uWinter);if(k<.01||h<0.||uSun.y<.03)return vec3(0);vec2 u=up?P.xz:vec2(dot(P.xz,normalize(vec2(-N.z,N.x)+1e-5)),P.y*.62-P.x*.1);vec3 W=vec3(P.x,uWl+.1,P.z),Z=vec3(uSun.x,0.,uSun.z);vec3 M=Z/max(uSun.y,.25)*h;float s=shadow(W+(up?M:(N*1.4+Z*.4)*h),vec3(0,1,0));if(up)s=.62+.3*s+.2*
#ifdef S1
 s;
#else
 shadow(W+M*2.6,vec3(0,1,0));
#endif
 /* под сводом свет приходит и от дальней освещённой воды */return uSunC*k*s*(.04+caus(u*(up?1.7/(1.+h*.14):2.1),uTime*.8+9.)*2.6);}
