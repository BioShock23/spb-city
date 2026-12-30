in vec3 vP;in vec2 vQ;flat in vec4 vS;flat in float vFar;out vec4 O;
void main(){float pulse=.85+.15*sin(uTime*2.+vP.x);
 float glow=vS.w>.5?pow(max(0.,1.-length(vQ)),1.6)*.75:pow(max(0.,1.-abs(vQ.x)),1.5)*pow(1.-vQ.y,1.7)*.6;
 float a=min(.92,glow*pulse*mix(1.,2.6,smoothstep(35.,110.,vFar)))*smoothstep(3.,14.,vFar)*smoothstep(290.,220.,vFar);if(a<.004)discard;
 O=vec4(fog(vS.rgb*1.6,vP),a);}
