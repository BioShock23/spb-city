in vec3 position;in vec4 iA;uniform mat4 uVP;out vec3 vP;out vec2 vU;flat out float vS;
void main(){float s=iA.w,t=uTime;vec2 w=vec2(.86,-.51),c=uCam.xz;float g=clamp(.62*sin(dot(c,w)*.052-t*.46)+.55*sin(dot(c,w)*.021-t*.173+1.3)+.05,0.,1.);
 vec2 q=mod(iA.xz*26.+w*(t*(1.1+1.5*s)+3.*sin(t*.31+s*6.))-uCam.xz,26.)-13.;q+=vec2(sin(t*1.7+s*50.),cos(t*1.3+s*90.))*.25;
 float hop=pow(abs(sin(t*(.7+s)+s*40.)),3.)*(.12+.9*g)*step(.35,fract(s*17.)),a=t*(1.+5.*step(.05,hop))*(s-.5)*4.+s*60.,f=.12+min(hop*6.,1.)*1.2*sin(t*5.+s*30.);
 vec3 p=position*(.075+.045*fract(s*7.));p=vec3(p.x*cos(a)-p.z*sin(a),0.,p.x*sin(a)+p.z*cos(a));p.y=p.x*sin(f);p.x*=cos(f);
 vP=vec3(uCam.x+q.x,.2+hop,uCam.z+q.y)+p*smoothstep(13.,9.,length(q));vU=position.xz;vS=s;gl_Position=uVP*vec4(vP,1);if(uCam.y>14.)gl_Position=vec4(2,2,2,1);}
