in vec3 vP;flat in vec3 vO;out vec4 O;
void main(){vec3 v=vP-uCam;float d=length(v);vec2 out_=normalize(vP.xz-vO.xy);
 float slant=1.-abs(dot(v/d,vec3(out_.x,0,out_.y))),near=smoothstep(140.,8.,d),h=max(vP.y,0.);
 float t=uTime*.16,soft=1.-smoothstep(120.,500.,d);
 float veil=n3(vec3(vP.xz*.085,h*.018-t))*.65+n3(vec3(vP.xz*.31+7.,h*.03-t*1.7))*.35*soft+.17*(1.-soft);
 float thread=pow(1.-abs(fract(n2(vP.xz*.07+t*.6)*2.5+h*.0015+t*.35)*2.-1.),7.)*(.35+.65*soft);
 float rise=pow(max(0.,1.-h/FADE_HEIGHT),1.15),foot=exp(-h*.22);
 float body=mix(.36,.3,near)*(.45+.9*veil)+.16*slant*slant*slant;
 float a=(body+thread*mix(.16,.3,near))*rise+foot*.16*(.6+.8*veil);
 a*=smoothstep(.4,5.,d);if(a<.004)discard;
 float day=1.-uNight;vec3 c=mix(vec3(.05,.36,.95),vec3(.4,.7,1.),clamp(thread*.9+foot*.4+veil*.25,0.,1.))*(mix(.95,.5,near)+day*mix(.62,1.05,near));
 O=vec4(mix(fog(c,vP),c,.65),min(a,.62));}
