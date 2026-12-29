import { humanShaderChunk } from '../../far-person.ts';

/** вершинный шейдер прохожих */
export const crowdVertex = `
in vec3 position,normal;in vec4 aH,aB,iA,iB,iC,iD,iE;uniform mat4 modelMatrix,uVP;uniform sampler2D uBn;out vec3 vP,vN,vR;out vec4 vK;flat out vec3 vS;flat out float vG;
// \u0442\u043A\u0430\u043D\u0438: \u043C\u043E\u043B\u043D\u0438\u044F, \u0444\u0443\u0442\u0431\u043E\u043B\u043A\u0430, \u043F\u0430\u043B\u044C\u0442\u043E, \u043F\u0438\u0434\u0436\u0430\u043A, \u043F\u0443\u0445\u043E\u0432\u0438\u043A, \u0432\u044F\u0437\u043A\u0430, \u043A\u043B\u0435\u0442\u043A\u0430, \u0448\u0451\u043B\u043A; \u0448\u0442\u0430\u043D\u044B: \u0434\u0435\u043D\u0438\u043C, \u0433\u043B\u0430\u0434\u043A\u0438\u0435, \u043A\u043E\u0441\u0442\u044E\u043C
const float TK[9]=float[9](17.,17.,10.,3.,18.,5.,6.,14.,20.),PK[4]=float[4](4.,10.,18.,4.);
vec3 un(float f){vec3 c=vec3(floor(f/65536.),floor(mod(f,65536.)/256.),mod(f,256.))/255.;return c*c*(c*.3+.7);}
void fr(float f,int b,float w,inout vec4 x,inout vec4 y,inout vec4 z){int r=int(f);float k=fract(f);x+=w*(1.-k)*texelFetch(uBn,ivec2(b,r),0);y+=w*(1.-k)*texelFetch(uBn,ivec2(b+1,r),0);z+=w*(1.-k)*texelFetch(uBn,ivec2(b+2,r),0);if(k>.02){x+=w*k*texelFetch(uBn,ivec2(b,r+1),0);y+=w*k*texelFetch(uBn,ivec2(b+1,r+1),0);z+=w*k*texelFetch(uBn,ivec2(b+2,r+1),0);}}
void bn(float b,float w,inout vec4 x,inout vec4 y,inout vec4 z){int q=int(b+.5)*3;if(iC.z<.995)fr(iC.x,q,w*(1.-iC.z),x,y,z);if(iC.z>.005)fr(iC.y,q,w*iC.z,x,y,z);}
void main(){vec3 p=position,n=normal;vR=p;float o=aH.w,s=aH.x;/* \u0437\u043E\u043D\u0442 \u0441\u043B\u043E\u0436\u0435\u043D: \u043A\u0443\u043F\u043E\u043B \u043F\u0440\u0438\u0436\u0430\u0442 \u043A \u0434\u0440\u0435\u0432\u043A\u0443, \u043D\u0435\u0441\u0443\u0442 \u043E\u0441\u0442\u0440\u0438\u0451\u043C \u0432\u043D\u0438\u0437 */if(o==4.&&mod(floor(iC.w),2.)>.5){vec3 q=p-vec3(-.206,.815,.02);float r=length(q.xy);float h=q.z>.7?1.05-(1.05-q.z)*2.6:q.z;/* \u043A\u0443\u043F\u043E\u043B \u0432\u044B\u0442\u044F\u043D\u0443\u0442 \u0432\u0434\u043E\u043B\u044C \u0434\u0440\u0435\u0432\u043A\u0430: \u0442\u043E\u043D\u043A\u0438\u0439 \u043A\u0443\u043B\u0451\u043A */q.xy*=min(1.,(.011+.028*smoothstep(1.03,.45,h)*step(.7,q.z))/max(r,1e-4));q.z=h;p=vec3(-.206+q.x,.815-q.z*.76,.02+q.y);n=normalize(vec3(n.x,-n.z*.3,n.y));}
 bool vis=o<.5||mod(floor(iE.w/exp2(o)),2.)>.5;
 float hw=aB.x==2.?1.:aB.y==2.?aB.z/255.:0.;if(aB.w>.5)p=(p-vec3(0,1.5,0))*1.3+vec3(0,1.5,0);
 if(hw>0.){float a=iB.z*hw,b=(iB.w-2.*floor(iB.w*.5+.5))*hw,c=cos(b),q=sin(b);p-=vec3(0,1.54,0);p.yz=vec2(p.y*c-p.z*q,p.z*c+p.y*q);n.yz=vec2(n.y*c-n.z*q,n.z*c+n.y*q);c=cos(a);q=sin(a);p.xz=vec2(p.x*c+p.z*q,p.z*c-p.x*q);n.xz=vec2(n.x*c+n.z*q,n.z*c-n.x*q);p+=vec3(0,1.54,0);}
 /* \u043E\u0434\u0435\u0436\u0434\u0430 \u0432\u0434\u0430\u043B\u0438 \u0442\u0430 \u0436\u0435, \u0447\u0442\u043E \u0432\u0431\u043B\u0438\u0437\u0438: \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0439 \u0440\u0443\u043A\u0430\u0432, \u0448\u043E\u0440\u0442\u044B, \u0433\u043E\u043B\u044B\u0435 \u043D\u043E\u0433\u0438 \u0438\u043B\u0438 \u0447\u0443\u043B\u043A\u0438 \u043F\u043E\u0434 \u044E\u0431\u043A\u043E\u0439, \u044E\u0431\u043A\u0430 \u0434\u0440\u0443\u0433\u043E\u0433\u043E \u0446\u0432\u0435\u0442\u0430 (cut \u0432 who) */float cu=mod(floor(iC.w*.25),16.),sl=mod(cu,2.),lg=mod(floor(cu*.5),4.);bool ab=aB.x>2.5&&aB.x<6.5;/* \u0440\u0443\u043A\u0430, \u0430 \u043D\u0435 \u0448\u0438\u0440\u043E\u043A\u0438\u0439 \u043F\u043E\u0434\u043E\u043B */if(cu>.5){if(s==1.&&ab&&p.y<1.2&&sl>.5)s=0.;else if(s==1.&&p.y<1.02&&cu>7.5)s=2.;if(s==2.&&p.y<(lg<1.5?.53:.9)&&lg>.5&&!(o==15.))s=lg>2.5?13.:0.;}
 /* \u0438 \u0442\u043A\u0430\u043D\u044C \u0442\u0430 \u0436\u0435: \u043F\u0443\u0445\u043E\u0432\u0438\u043A, \u043A\u043B\u0435\u0442\u043A\u0430, \u0434\u0435\u043D\u0438\u043C (cl \u0432 who). \u0420\u0430\u043D\u044C\u0448\u0435 \u0432\u0434\u0430\u043B\u0438 \u0432\u0441\u0451 \u0431\u044B\u043B\u043E \u0433\u043B\u0430\u0434\u043A\u0438\u043C, \u0438 \u043F\u0440\u0438 \u043F\u043E\u0434\u043C\u0435\u043D\u0435 \u0444\u0438\u0433\u0443\u0440\u044B \u043A\u0443\u0440\u0442\u043A\u0430 \u043C\u0435\u043D\u044F\u043B\u0430 \u0446\u0432\u0435\u0442 */float kd=aH.y;int cl=int(iC.w)>>6,t=cl&15;
 if(cl>0){if(aH.x==1.){bool ar=ab||abs(p.x)>.185&&p.y>1.2;kd=o==15.&&lg>.5&&t!=3&&t!=5?20.:ar&&(t==1||t==3||t==4)?19.:ar&&t==8?10.:TK[t];if((cl&128)>0&&!ar&&p.y>.96&&p.y<1.44&&s==1.){s=10.;kd=10.;}}else if(aH.x==2.){kd=PK[(cl>>4)&3];if((cl&64)>0&&p.y<.42){s=4.;kd=7.;}}if(s!=aH.x&&s==0.)kd=0.;if(s==13.)kd=10.;/* \u0434\u043B\u0438\u043D\u043D\u044B\u0439 \u043F\u043E\u0434\u043E\u043B; \u043F\u043E\u0440\u0442\u0444\u0435\u043B\u044C \u0432 \u0440\u0443\u043A\u0435, \u0430 \u043D\u0435 \u0441\u0443\u043C\u043A\u0430 \u0447\u0435\u0440\u0435\u0437 \u043F\u043B\u0435\u0447\u043E */if(o==15.&&((cl&256)>0||lg>.5))p.y-=((cl&256)>0?.26:.16)*smoothstep(.98,.60,p.y);if((cl&512)>0&&o==7.){if(p.y>1.05)vis=false;p.y-=.28;}}
 vec4 x=vec4(0),y=x,z=x;float w=aB.z/255.;if(vis){bn(aB.x,1.-w,x,y,z);if(w>.004)bn(aB.y,w,x,y,z);}vec4 h=vec4(p,1);vG=floor(iB.y*.5);float wd=iB.y-vG*2.;p=vec3(dot(x,h),dot(y,h),dot(z,h))*vec3(wd,1.,wd)*iB.x;n=vec3(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n));
 float fa=radians(floor(iB.w*.5+.5));if(fa!=0.&&(o<9.5||o>12.5)){float k=cos(fa),u=sin(fa);p.yz=vec2(p.y*k-p.z*u+.13*abs(u),p.y*u+p.z*k);n.yz=vec2(n.y*k-n.z*u,n.y*u+n.z*k);}
 float c=cos(iA.w),q=sin(iA.w);p=vec3(p.x*c+p.z*q,p.y,-p.x*q+p.z*c);n=vec3(n.x*c+n.z*q,n.y,-n.x*q+n.z*c);
 vK=vec4(s<.5?un(iE.z):s<1.5?un(iD.x):s<2.5?un(iD.y):s<3.5?un(iD.z):s<4.5?un(iE.y):s<5.5?un(iE.x):s<6.5?un(iD.w):s<7.5?vec3(.5):s<8.5?vec3(.012):s<9.5?vec3(.68,.68,.65):s<10.5?un(iD.x)*.5:s<11.5?vec3(.6):s<12.5?un(iD.y):s<13.5?vec3(.02,.018,.02):un(iD.w),aH.z/255.);
 float sd=fract(iC.w);vS=vec3(sd,mod(floor(iC.w*.5),2.),kd);vP=p+iA.xyz+modelMatrix[3].xyz;vN=n;gl_Position=vis?uVP*vec4(vP,1):vec4(2,2,2,1);}`;

export const crowdFragment = `
in vec3 vP,vN,vR;in vec4 vK;flat in vec3 vS;flat in float vG;out vec4 O;
#ifndef DEPTH
${humanShaderChunk}
#endif
void main(){if(uClip>.5&&vP.y<uClip-9.)discard;
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN);if(dot(N,uCam-vP)<0.)N=-N;O=vec4(fog(hum(vK.rgb,vS.z,vR,vP,N,vK.w,vS.xy),vP),vG>.5?2.+vG:1.);
#endif
}`;

/** пар изо рта на морозе: три клуба на человека */
export const breathVertex = `
in vec2 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec3 vQ;
void main(){float j=floor(float(gl_VertexID)/4.),t=fract(uTime/3.3+iB.x)*3.3-j*.16,k=clamp(t/1.15,0.,1.);vec3 P=iA.xyz+modelMatrix[3].xyz+vec3(sin(iA.w),.12*k,cos(iA.w))*(.10+.42*(1.-exp(-2.4*k)));float s=(.035+.15*k)*step(.001,t)*step(t,1.149);
 vec3 F=normalize(uCam-P),R=normalize(vec3(F.z,0,-F.x)),U=cross(F,R);vQ=vec3(position,.0);vQ.z=(1.-k)*min(1.,t*7.);vP=P+(R*position.x+U*position.y)*s;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);}`;

export const breathFragment = `
in vec3 vP,vQ;out vec4 O;void main(){float a=exp(-dot(vQ.xy,vQ.xy)*3.2)-.05;if(a*vQ.z<.004)discard;O=vec4(fog(lit(vec3(.62),vec3(0,1,0),vP,1.,1.),vP),a*vQ.z*.34);}`;
