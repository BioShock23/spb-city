// Вблизи вещь видно и так, поэтому рядом свечение слабее. Издалека и с высоты его нет.
in vec3 vP;in vec2 vQ;flat in vec4 vS;in vec2 vSeen;out vec4 O;
void main(){float soft=max(0.,1.-length(vQ)),far=vSeen.x;
 float glow=vS.w>.5?pow(soft,1.5)*.6:pow(soft,1.6)*.6*smoothstep(0.,.3,vSeen.y);
 float a=glow*mix(.28,1.,smoothstep(8.,40.,far))*smoothstep(1.2,4.,far)*smoothstep(75.,45.,far);if(a<.004)discard;
 O=vec4(vS.rgb*1.3,a);}
