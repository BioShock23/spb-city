#include <cloudUniforms>
#include <vertexLighting>
#include "./shadow-offset.glsl"

#include <commonFunctions>
in vec4 aP;in vec4 aN;in vec4 aK;in vec2 aT;uniform mat4 modelMatrix,uVP,uMat;uniform float uS;
out vec4 vA,vE,vK;out vec3 vP,vN;flat out int vM;
void main(){vec4 w=uMat*vec4(aP.xyz*uS,1);vec3 P=w.xyz+modelMatrix[3].xyz,N=normalize(mat3(uMat)*aN.xyz),V=normalize(uCam-P);int m=int(aP.w+.5);vM=m;m&=63;vK=aK/255.;vec3 k=lin(vK.rgb);
 if((m==29||m==34&&aK.b<111.)&&uWinter>.5||m==30&&uWinter<.5||m==32&&uNight<.5||m==31||m==25)P=uCam;
 gl_Position=uVP*vec4(P,1);amb_(P,N);vec3 A=ambL(N)+lamps0(P,N),Fc,E=vec3(0);float f=fogK(P,Fc),nl=max(dot(N,uSun),0.)*cSh(P),ro=m==3?.7-.7*uWinter:m==9||m==15||m==29?.5:m==2?.6:0.,sp=0.;
 if(ro>.02){float e=exp2(-9.28*max(dot(N,V),0.)),R=.045+max(1.-ro-.045,0.)*e*(1.-ro);sp=spec1(N,V,ro,.045);sp/=1.+sp*ro*7.;E=env(normalize(reflect(-V,N)+N*ro*ro))*R;}
 if(uWet>.01&&(m==3||m==2))E+=env(reflect(-V,N))*uWet*.35*pow(1.-max(dot(N,V),0.),3.);
 if(m==11){E=metalS(vec3(1.,.66,.22)*.97,N,V,.06,1.,A);k=vec3(0);sp=0.;}if(m==34){E+=k*uNight*1.9;k*=.8;}if(m==14)A*=.55;
 if(m==9||m==14||m==15||m==29)k*=.93;if(m==2)k*=mix(.51,.12,smoothstep(-.9,-2.3,P.y));if(m!=11&&m!=34)k*=1.-.22*uWet;
 vK.rgb=k;if(m==1||m==12)f=1.;vA=vec4(A,nl)*f;vE=vec4(E*f+Fc*(1.-f),sp*f);vP=P;vN=N;fS=off_();}
