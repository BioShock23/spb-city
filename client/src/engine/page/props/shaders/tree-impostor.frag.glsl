#include "./wind-gust.glsl"

in vec3 vP,vX,vY,vZ;in vec4 vT;flat in vec4 vS;flat in vec2 vR;out vec4 O;uniform sampler2D uTi;uniform float uMs;
void main(){if(uClip>.5&&vP.y<uClip-9.)discard;if(vS.w>0.&&ign(gl_FragCoord.xy)<vS.w)discard;
 vec4 x=mix(texture(uTi,vT.xy),texture(uTi,vT.zw),vS.z);x.rgb/=max(x.a,.02);
#ifdef DEPTH
 if(x.a<.4)discard;O=vec4(1);
#else
 vec2 e=vT.xy*vec2(textureSize(uTi,0)),e0=dFdx(e),e1=dFdy(e);float m=.5*log2(max(dot(e0,e0),dot(e1,e1))),al=x.a*(1.+max(m,0.)*.3);if(uWinter>.5&&vS.x!=4.){al=min(1.,x.a*1.35);if(uMs<.5||uClip>.5)al=al>ign(gl_FragCoord.xy+3.)?1.:0.;}else al=clamp((al-.42)/max(fwidth(al),.08)+.5,0.,1.);if(al<(uMs>.5&&uClip<.5?.03:.5))discard;
 vec2 r=x.rg*2.-1.;vec3 N=normalize(vX*r.x+vY*r.y+vZ*sqrt(max(.05,1.-dot(r,r)))),V=normalize(uCam-vP);float lf;vec3 c=tcol(vS.x,vS.y,x.b,lf);
 float ao=.35+.65*clamp((x.b-.35)/.4,0.,1.);if(vS.x==5.&&x.b>.8&&uAut<.5&&uWinter<.5&&fract(vS.y*97.)>.35)c=vec3(.4,.26,.48);
 O=vec4(fog(tlit(c,lf,N,V,vP,vP+uSun*vR.x*.9,ao),vP),uMs>.5?al:1.);
#endif
}
