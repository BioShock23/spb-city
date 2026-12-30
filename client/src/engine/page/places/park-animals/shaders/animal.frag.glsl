in vec3 vP,vN,vR;in vec4 vK;flat in vec2 vI;out vec4 O;
void main(){
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN),V=normalize(uCam-vP),c=vK.rgb;float w=vK.a;if(dot(N,V)<0.)N=-N;
 if(w>.8){float s=pow(max(dot(reflect(-V,N),normalize(vec3(.3,.9,.2))),0.),20.);O=vec4(fog(lit(c,N,vP,1.,1.)+uAmbT*s*2.,vP),1);return;}
 if(w>.5){if(fract(vI.x*.5)>.25)c=mix(vec3(.17,.115,.07),vec3(.075,.05,.032),smoothstep(.45,.6,n2(vR.xz*70.)));}
 else if(w>.1){float f=n2(vR.xz*130.+vR.y*90.);c*=.72+.56*f;if(w<.3)c=mix(c,vec3(.7,.71,.73)*(.85+.25*f),uWinter*.93);else if(w>.35)c=mix(c,vec3(.23,.215,.205)*(.7+.6*f),uWinter*.85);}
 vec3 q=lit(c,N,vP,1.,1.);q+=c*pow(1.-max(dot(N,V),0.),3.)*(uAmbT*.6);O=vec4(fog(q,vP),vI.y>.5?2.+vI.y:1.);
#endif
}
