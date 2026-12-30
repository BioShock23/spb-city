// вершинный шейдер теней и пятен света машин
in vec3 position;in vec4 iA,iB,iC;uniform mat4 uVP;uniform vec3 uO;uniform float uFx;out vec2 vU;flat out vec4 vC;flat out float vM;out vec3 vP;
// iA — место и поворот, iB — [полуширина, перёд, зад, высота фар], iC — [огни, скорость, номер, крыша]
void main(){int id=int(position.z);vec2 u=position.xy;vU=u;vC=vec4(0);vM=0.;float c=cos(iA.w),s=sin(iA.w);vec3 F=vec3(s,0.,c),X=vec3(c,0.,-s),B=iA.xyz+uO,p=B;int f=max(int(iC.x+.5)-2,0);bool on=(f&8)!=0,rear=false;gl_Position=vec4(0,0,-2,1);
 float d=distance(B,uCam),nt=uNight;vec3 hc=mix(vec3(1.,.74,.45),vec3(.8,.9,1.),step(.45,fract(iC.z*57.3)));vec2 to=normalize(uCam.xz-B.xz+1e-4);
 if(iC.w>.5){ // искры на проводе: вспышка и капли
  if(id>11||d>320.)return;float T=iC.y,fl=.4+.6*fract(sin(floor(uTime*38.)*7.7+iC.z)*437.);vec3 v=normalize(uCam-B),rt=normalize(cross(vec3(0,1,0),v)),up=cross(v,rt);float z=1.3*fl*(1.-T*.6);p=B;
  if(id>0){float a=float(id)*2.4+iC.z*9.,q=fract(sin(float(id)*12.9+iC.z*78.)*437.);p+=vec3(cos(a),.6,sin(a))*T*(.5+q)*1.3;p.y-=4.4*T*T;z=.06*(1.2-T);}
  p+=(rt*u.x+up*u.y)*z;vC=vec4(id>0?vec3(12.,6.8,2.4):vec3(3.4,4.6,6.6)*mix(.7,1.3,nt),0.);vM=4.;vP=p;gl_Position=uVP*vec4(p,1);return;}
 if(id==0){if(d>160.)return;p=B+X*u.x*(iB.x+.42)+F*((iB.y+iB.z)*.5+u.y*((iB.y-iB.z)*.5+.42));p.y+=.018;vC=vec4(0,0,0,.72*smoothstep(160.,90.,d));vM=1.;}
 else if(!on)return;
 else if(id==1){if(nt<.05||d>260.||iB.y<.1)return;float l=(u.y+1.)*.5;p=B+F*(iB.y+.3+l*17.)+X*u.x*(1.3+l*4.2);p.y+=.05;vC=vec4(hc*nt*.24*(1.-.35*uWinter)*smoothstep(260.,150.,d)*clamp((uCam.y-p.y)*9./(d+4.),.18,1.),0.);vM=2.;}
 else if(id<6){ // мокрый асфальт: полоса от фонаря к зрителю
  float w=max(uWet,.12*nt);rear=id>3;if(rear?iB.z>-.1:iB.y<.1)return;if(uFx<.5||w<.03||d>200.)return;float sd=(id&1)==0?1.:-1.;vec3 a=B+F*(rear?iB.z:iB.y)+X*sd*iB.x*1.1;vec2 v=uCam.xz-a.xz;float D=length(v);v/=D;float H=uCam.y-a.y,q=D*iB.w/(H+iB.w);float fc=dot(v,F.xz)*(rear?-1.:1.);if(fc<.02||H<.3||H>60.)return;vec2 n=vec2(-v.y,v.x);float l=min(q*.5+1.2,6.);p=a+vec3(v.x,0.,v.y)*(q+u.y*l)+vec3(n.x,0.,n.y)*u.x*(.16+D*.0035);p.y=B.y+.035;
  bool br=(f&1)!=0;float day=max(nt,.25*uWet);vC=vec4((rear?vec3(1.,.04,.02)*(br?.8:.32):hc*1.05)*w*day*smoothstep(.02,.4,fc)*smoothstep(200.,90.,d),0.);vM=3.;}
 else if(id<10){rear=id>7;if(rear?iB.z>-.1:iB.y<.1)return;if(uFx<.5||d>900.)return;float sd=(id&1)==0?1.:-1.;vec3 a=B+F*(rear?iB.z+.1*step(-4.,iB.z):iB.y-.14*step(iB.y,4.))+X*sd*iB.x*(rear?1.16:1.13);a.y+=iB.w+(rear&&iB.y<2.8?.14:0.);vec3 v=uCam-a;float D=length(v);v/=D;float fc=dot(v,F)*(rear?-1.:1.);bool br=(f&1)!=0;float e=rear?(br?mix(.35,.9,nt):.28*nt):nt;if(fc<.05||e<.02)return;vec3 rt=normalize(cross(vec3(0,1,0),v)),up=cross(v,rt);float z=(rear?.32:.62)*(1.+D*.012);p=a+v*.25+(rt*u.x+up*u.y)*z;vC=vec4((rear?vec3(1.,.05,.03):hc)*e*smoothstep(.05,.8,fc)*(rear?.7:1.25),0.);vM=4.;}
 else{ // дымок зимой и брызги в дождь
  if(d>70.)return;float k=float(id-10),h=fract(iC.z*91.7+k*.377),v=iC.y;
  if(uWinter>.5){float T=fract(uTime*(.42+.1*h)+k/8.);p=B-X*iB.x*.55+F*iB.z;p.y+=.26;p+=-F*(.12+T*(1.5+v*.35))+vec3(sin(k*2.4+uTime*.7)*.3+.5,.75,cos(k*1.7)*.25)*T*T;float z=.07+T*.5;vec3 q=normalize(uCam-p),rt=normalize(cross(vec3(0,1,0),q)),up=cross(q,rt);p+=(rt*u.x+up*u.y)*z;vC=vec4((uAmbT*1.1+uAmbB*.5+uSunC*.12+vec3(1.,.62,.36)*nt*.22+((f&1)!=0?vec3(.5,.02,.01)*nt*(1.-T):vec3(0))),.3*(1.-T)*smoothstep(0.,.1,T)*smoothstep(70.,40.,d));}
  else{float w=uWet*smoothstep(2.,11.,v);if(w<.03)return;float T=fract(uTime*(1.5+.5*h)+k/8.),sd=(id&1)==0?1.:-1.;p=B+X*sd*(iB.x*.9+T*.5)+F*((id&2)==0?iB.z*.6:iB.y*.55)-F*T*(.8+v*.16);p.y+=.1+T*(1.-T)*1.7*w;float z=.12+T*(.35+v*.03);vec3 q=normalize(uCam-p),rt=normalize(cross(vec3(0,1,0),q)),up=cross(q,rt);p+=(rt*u.x+up*u.y)*z;vC=vec4(uAmbT*.9+uHor*.35+vec3(1.,.62,.36)*nt*.25,.3*w*(1.-T)*smoothstep(70.,40.,d));}
  vC.rgb*=vC.a;vM=5.;}
 vP=p;gl_Position=uVP*vec4(p,1);}
