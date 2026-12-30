in vec3 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;uniform vec3 uLr;uniform vec4 uAn;uniform vec3 uAp;float lev(vec3 b,float R){return mix(step(distance(b,uAp),R),step(distance(b,uAn.xyz),R),uAn.w);} /* смена уровня: круг стоит на месте, пока человек не отошёл на 2,5 м, и переезжает за треть секунды */uniform vec2 uSp[6];
out vec3 vP,vX,vY,vZ;out vec4 vT;flat out vec4 vS;flat out vec2 vR;
float gust(vec2 b){float u=dot(b,vec2(.86,-.51)),v=dot(b,vec2(-.51,-.86)),k=clamp(.62*sin(u*.052-uTime*.46+sin(v*.021+uTime*.11)*1.7)+.55*sin(u*.021-uTime*.173+v*.013+1.3)+.05,0.,1.);return .3+.75*k;} /* та же фаза, что в wind.js: деревья, трава и флаги качаются вместе */
void main(){float s=iB.w,ls=iB.x*.1,wd=.86+.3*fract(s*5.13);int sp=int(iB.z);vec3 b=iA.xyz+modelMatrix[3].xyz;vec2 q=uSp[sp];vec3 c=b+vec3(0,q.x*ls,0);
 float d=distance(b,uCam),k=uClip>.5?0.:max(0.,2.*lev(b,uLr.y)-1.);
#ifdef DEPTH
 vec3 F=uSun;
#else
 vec3 F=normalize(uCam-c);
#endif
 vec3 X=normalize(cross(vec3(0,1,0),F)+vec3(1e-5,0,0)),Y=cross(F,X);float e=asin(clamp(F.y,-1.,1.))*57.296,v=floor(fract(s*19.3)*2.),fr=float(sp)*5.,f0,f1,m;
 if(e<40.){f0=fr+v;f1=fr+2.+v;m=smoothstep(.2,.8,clamp((e-8.)/32.,0.,1.));}else{f0=fr+2.+v;f1=fr+4.;m=smoothstep(.2,.8,clamp((e-40.)/40.,0.,1.));}
 float mx=fract(s*43.1)<.5?-1.:1.;vec2 l=position.xy;vec3 p=X*l.x*wd+Y*l.y*mix(1.,wd,abs(F.y));p*=q.y*ls;{float h=(l.y*.5+.5);p.xz+=vec2(.82,-.48)*(gust(b.xz)*.16)*h*h*ls*abs(1.-F.y);}
 vec2 g=vec2(l.x*mx,l.y)*.49+.5;vT=vec4((vec2(mod(f0,8.),floor(f0/8.))+g)/vec2(8,4),(vec2(mod(f1,8.),floor(f1/8.))+g)/vec2(8,4));
 vP=c+p;vX=X*mx;vY=Y;vZ=F;vS=vec4(iB.z,s,m,k);vR=vec2(q.y*ls,ls);gl_Position=uVP*vec4(vP,1);if(k>=1.||d>uLr.z)gl_Position=vec4(2,2,2,1);}
