invariant gl_Position;
in vec4 aE,aY,aC,aF;uniform mat4 modelMatrix;uniform mat4 uVP;
out vec3 vP;out vec2 vU;flat out vec4 vD;flat out vec4 vC;flat out vec4 vF;flat out vec3 vN;flat out float vA;
void main(){vec4 e=aE*.05;float y0=aY.x*.05,y1=aY.y*.05;int i=gl_VertexID;vec2 d=e.zw-e.xy;float L=length(d);d/=L;vN=vec3(-d.y,0.,d.x);
#ifdef CORN
 int k=i/2;float s=float(i&1),st=aC.w;float o,h;bool top=k<8;
 float H=y1-y0,b=y0<1.?.6:0.;float fh0=st==6.?4.6:st==1.?3.5:3.7;float nf=max(1.,floor((H-1.-b)/fh0+.5)),fh=(H-1.-b)/nf;
 float P0[8]=float[8](0.,.12,.14,.42,.5,.5,.58,0.),P1[8]=float[8](-.95,-.85,-.55,-.38,-.3,-.1,0.,.05);
 float Q0[4]=float[4](0.,.13,.16,0.),Q1[4]=float[4](-.12,-.08,.1,.17);
 if(top){o=P0[k];h=y1+P1[k];}else{o=Q0[k-8];h=y0+b+fh+Q1[k-8];}
 int fi=int(aF.x);bool ok=(st==0.||st==1.||st==6.)&&fi<128&&H>4.&&(top||(nf>1.5&&y0<1.&&fi%8>=4));if(H<6.)o*=.5;
 if((fi&16)!=0)o*=.6;else if(st==0.)o*=.78+.34*fract(aF.y*.137);float ea=aF.z/60.*o,eb=aF.w/60.*o;vec2 p=mix(e.xy-d*ea,e.zw+d*eb,s)+vN.xz*o;
 vP=vec3(p.x,h,p.y)+modelMatrix[3].xyz;vU=vec2(s*L,h);
 if(!ok){gl_Position=vec4(2,2,2,1);return;}
#else
 float s=(i==1||i==2)?1.:0.,t=i>1?1.:0.;vec2 p=mix(e.xy,e.zw,s);float y=mix(y0<.5?-.3:y0,y1,t);float sh=fract(aY.w*.618)*.05;p+=vN.xz*sh+d*(s*2.-1.)*sh;vP=vec3(p.x,y,p.y)+modelMatrix[3].xyz;vU=vec2(s*L,y);
#endif
 vD=vec4(L,y0,y1,aY.w);vC=vec4(aC.rgb/255.,aC.w);vF=vec4(aF.x,aF.y/255.,aF.z,aF.w);vA=aY.z;gl_Position=uVP*vec4(vP,1);}
