// iA: место плеч и курс. iB: раскрытие, крен, номер расцветки, 1 для параплана, которому нужна простая фигурка, 2 для пустого после посадки.
in vec3 position,normal;in vec4 aLook,iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP,vN;out vec2 vQ,vK;flat out vec3 vA,vB,vC;
const vec3 COLORS[COLOR_SETS*3]=vec3[](COLOR_LIST);
void main(){float k=aLook.x,w=aLook.w,o=iB.x,e=1.-o;vec3 p=position,n=normal;
 float wave=sin(uTime*13.+p.x*2.3+p.z*3.1)*.5+sin(uTime*21.+p.x*4.7-p.z)*.3;
 p.x*=mix(1.,mix(.14,1.,o*o*(3.-2.*o)),w);p.z=mix(p.z,p.z*mix(.45,1.,o)+2.2*e*e,w);p.y*=mix(1.,mix(.5,1.,min(1.,o*1.7)),w);
 p+=vec3(.25,.3,.35)*wave*e*w;
 if(IS_CLOTH){float back=max(0.,abs(aLook.z)-.6);p.y+=back*back*.35*sin(uTime*9.+p.x*3.);}
 if(IS_PILOT&&abs(iB.w-1.)>.5||IS_SEAT&&iB.w>1.5)p=vec3(0,-99,0);
 float lean=iB.y*mix(.35,1.,w),r=sin(lean),q=cos(lean),s=sin(iA.w),c=cos(iA.w);
 mat3 m=mat3(c,0,s,0,1,0,-s,0,c)*mat3(q,-r,0,r,q,0,0,0,1);
 vP=iA.xyz+m*p;vN=m*n;
 if(IS_LINE||IS_STRAP){vec3 v=vP-uCam;float d=length(v),half_=IS_STRAP?.022:clamp(d*.00042,.004,.03);
  vec3 a=normalize(cross(normalize(vN),v/d));vP+=a*aLook.y*half_;vN=-v/d;}
 int id=int(iB.z+.5),set=(id%COLOR_SETS)*3;vA=COLORS[set];vB=COLORS[set+1];vC=COLORS[set+2];
 vK=vec2(k,aLook.y);vQ=vec2(aLook.z,float((id/COLOR_SETS)%PATTERNS));
 gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}
