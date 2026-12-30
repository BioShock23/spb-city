in vec3 position,normal,aV;in vec4 color;in vec2 aG;in vec4 iA,iP,iQ;uniform vec3 uHd;uniform mat4 uVP,modelMatrix;out vec3 vP,vN,vR;out vec4 vK;flat out vec2 vI;
vec2 r2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
void main(){vec3 p=position,n=normal;float g=aG.x,w=aG.y,a=0.;vI=vec2(mod(iQ.w,16.),floor(iQ.w/16.));
 if(g==7.){p.yz=r2(p.yz-aV.yz,-iQ.z)+aV.yz;n.yz=r2(n.yz,-iQ.z);}
 if(g==2.){float b=iQ.z*.12,k=iQ.z*.35+1e-3,t=k*w;vec2 q=vec2(1.-cos(t),-sin(t))/k+r2(vec2(p.y-aV.y,0.),t);p=aV+vec3(p.x-aV.x,r2(q,b));n.yz=r2(n.yz,t+b);}
 if(g>2.5&&g<4.5){a=-iP.w-sin(iP.y)*iP.z*(1.-2.*w);}
 if(g>4.5&&g<6.5){a=sin(iP.y)*iP.z*1.15+w*iP.x;}
 if(a!=0.){p.yz=r2(p.yz-aV.yz,a)+aV.yz;n.yz=r2(n.yz,a);}
 if(g==8.)p=fract(vI.x)>.5?p:vec3(0,.05,0);
 if(g==1.||g==7.||g==8.){vec3 o=uHd;p-=o;p.yz=r2(p.yz,-iQ.x);p.zx=r2(p.zx,iQ.y);p+=o;n.yz=r2(n.yz,-iQ.x);n.zx=r2(n.zx,iQ.y);}
 p.yz=r2(p.yz,-iP.x);n.yz=r2(n.yz,-iP.x);p.zx=r2(p.zx,iA.w);n.zx=r2(n.zx,iA.w);
 vK=color;vR=position;vec3 r=p+iA.xyz+(modelMatrix[3].xyz-uCam);vP=r+uCam;vN=n;gl_Position=uVP*vec4(r,0)+uVP*vec4(uCam,1);}
