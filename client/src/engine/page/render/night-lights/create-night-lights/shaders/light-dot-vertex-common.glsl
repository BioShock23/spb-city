uniform mat4 uVP;uniform vec2 uRes;out vec3 vC;
void dot_(vec3 p,vec3 c,float R,float far){vec4 q=uVP*vec4(p,1);float d=max(length(p-uCam),1.),m=max(uRes.y/900.,.8)*2.3,s=uRes.y*R/d;gl_Position=q;gl_Position.z-=.00002*q.w;gl_PointSize=clamp(s,m,48.);
 vC=c*min(1.,pow(far/d,.95))/(1.+d*d*3.6e-8)*min(1.,.3+s/m)*exp(-d*uFog*.35)*min(1.,max(2.e7/(d*d),uCam.y*14./d));/* у горизонта огни ложатся в одну строку и сливались в белую полосу; с высоты они врозь */}
