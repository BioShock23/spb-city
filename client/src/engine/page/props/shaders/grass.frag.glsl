in vec3 vP,vN;in vec4 vK;flat in float vS;flat in float vG;out vec4 O;
void main(){if((vP.y-uClip)<0.)discard;vec3 V=normalize(uCam-vP),N=normalize(vec3(0,1,0)+vN*.45),c;
 if(vK.w>1.5){c=fract(vS*613.)<.6?vec3(.8,.58,.03):vK.r>.5?vec3(.78,.77,.72):vec3(.8,.58,.03);O=vec4(fog(lit(c,N,vP,1.,1.),vP),1);return;}
 float a=fbm(vP.xz*.21),d=smoothstep(.55,.8,fbm(vP.xz*.083+3.)),y=vK.w;c=mix(vec3(.05,.076,.021),vec3(.092,.112,.036),a);c=mix(c,vec3(.125,.115,.05),d*.45);c*=(.62+.8*y)*(.82+.4*fract(vS*37.));if(fract(vS*91.)>.93)c=mix(c,vec3(.2,.17,.075),.6*y);
 c=mix(c,vec3(.13,.125,.035)*(.5+.8*y),uAut*(.12+.2*y));vec3 q=lit(c,N,vP,.55+.45*y,1.);q*=1.+.45*max(vG,0.)*y;q+=c*uSunC*pow(max(dot(-V,uSun),0.),4.)*.7*y;O=vec4(fog(q,vP),1);}
