in vec3 vP;in vec2 vQ;flat in vec3 vS;flat in vec3 vN;out vec4 O;
void main(){vec2 q=vS.z<0.?vQ:(vQ-vec2(0,.45))*1.9;float a=atan(q.y,q.x),r=length(q);
 float edge=.74+.11*sin(a*2.+vS.x)+.08*sin(a*3.+vS.x*2.3)+.04*sin(a*7.+vS.x*5.1);
 float cover=smoothstep(edge,edge-.05,r);
 if(vS.z>=0.){float u=vQ.x*8.+vS.x,k=fract(sin(floor(u)*12.99+vS.x)*437.58),low=.45-(.25+1.15*k*k)*vS.z;cover=max(cover,step(abs(vQ.x),.36)*smoothstep(.2,.1,abs(fract(u)-.5))*step(vQ.y,.45)*smoothstep(low,low+.05,vQ.y));}
 cover*=vS.y;if(cover<.01)discard;
 vec3 N=vN,V=normalize(uCam-vP);
 vec3 c=lit(mix(vec3(.13,.004,.004),vec3(.2,.008,.006),smoothstep(edge-.25,edge,r)),N,vP,1.,1.);
 c+=env(reflect(-V,N))*(.02+.12*pow(1.-max(dot(N,V),0.),5.));
 O=vec4(fog(c,vP),cover*.94);}
