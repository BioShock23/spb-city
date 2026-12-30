// окрас: 0..5 коты, 10 воробьи
in vec3 vP,vN,vR;in vec4 vK;flat in vec2 vI;flat in float vG;out vec4 O;
void main(){
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN),V=normalize(uCam-vP),c=vK.rgb;float k=vI.x,s=vI.y;
 if(vK.w>.5){float g=pow(max(dot(N,V),0.),2.);O=vec4(fog(lit(c,N,vP,1.,1.)+c*uNight*1.2*g,vP),vG>.5?2.+vG:1.);return;}
 if(k<8.5){float w=vK.r,l=vK.g,px=length(uCam-vP);
  // l — вдоль тела для полос, w — низ, лапы и морда
  float st=smoothstep(.1,.5,sin(l*1.+n2(vR.xz*26.+s*9.)*2.6)*(1.-smoothstep(14.,40.,px)));vec3 a,b,u;
  if(k<.5){a=vec3(.52,.2,.045);b=vec3(.3,.09,.02);u=vec3(.72,.5,.3);}
  else if(k<1.5){a=b=vec3(.017,.016,.017);u=s>.6?vec3(.7,.68,.64):a;w=w>.75?1.:0.;}
  else if(k<2.5){a=vec3(.17,.145,.115);b=vec3(.035,.03,.027);u=vec3(.42,.37,.3);}
  else if(k<3.5){a=b=u=vec3(.74,.72,.67);}
  else if(k<4.5){float q=n2(vR.xz*13.+s*40.)+.12*(vR.y-.2)*9.;a=q>.62?vec3(.02,.018,.018):q>.43?vec3(.5,.18,.04):vec3(.74,.71,.66);b=a;u=vec3(.74,.71,.66);}
  else{a=b=vec3(.16,.165,.18);u=vec3(.7,.68,.65);w=w>.6?w:0.;}
  c=mix(mix(a,b,st),u,w);c*=.88+.24*n2(vR.xz*90.+vR.y*70.);}
 else if(k>9.5)c=mix(c,c*1.7,step(.5,s));
 vec3 q=lit(c,N,vP,1.,1.);q+=c*pow(1.-max(dot(N,V),0.),3.)*(uAmbT*.5);O=vec4(fog(q,vP),vG>.5?2.+vG:1.);/* номер бегущего для сглаживания, post.js */
#endif
}
