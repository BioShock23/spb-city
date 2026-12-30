in vec3 vP,vN;in vec4 vK;in vec2 vT;flat in int vM;out vec4 O;
void main(){int m=vM;if(m==25){O=vec4(fog(vec3(.012,.013,.016)+uAmbT*.02,vP),min(1.,vT.x*1.5)*clamp((1.-abs(vT.y))/max(fwidth(vT.y),1e-4),0.,1.));return;}
 float px=max(length(dFdx(vP)),length(dFdy(vP))),W=0.;px=min(px,1.6*sqrt(length(dFdx(vP))*length(dFdy(vP))));vec3 c=vec3(.5,.5,.48);
 if(m==5){float w=.075+px*.3,ln=max(floor(vK.r*25.5+.5),1.);int bt=int(vK.g*255.+.5);float lw=((bt&16)!=0?vK.b*255./(8.*ln):3.4),p=vT.y/lw+ln*.5,id=floor(p+.5),e=abs(p-id)*lw;if(id<.5||id>ln-.5)discard;bool mid=vK.g<=.5&&abs(id-((bt&16)!=0?float(bt&15):ln*.5))<.3;int mode=int(vK.r*255.+.5)%10;bool customLine=mode==2||(mode==1&&mid);if(customLine)discard;W=smoothstep(w+px*.4,w-px*.4,e)*step(fract(vT.x/(mid?9.:12.)),mid?.66:.33)*smoothstep(.45,.15,px);}
 else if(m==60){c=vec3(.86,.86,.82);W=.96*(1.-smoothstep(125.,275.,length(uCam-vP)));}
 else if(m==61){float f=abs(fract(vT.y)-.5);
  c=vT.x>.5 && mod(floor(vT.y),2.)>.5 ? vec3(.79,.55,.09) : vec3(.85,.85,.82);
  float band=1.-smoothstep(.20,.29,f);W=band*.96*(1.-smoothstep(125.,275.,length(uCam-vP)));}
 else if(m==6){W=smoothstep(.02+px,.0,abs(fract(vT.y)-.5)-.25)*(smoothstep(.5,.2,px)*.8+.2)*.8;c=mod(floor(vT.y),2.)>.5?vec3(.65,.5,.12):vec3(.66);}
 else if(m==7||m==13){W=smoothstep(.04+px*.5,.03,abs(abs(vT.y)-.76))*smoothstep(.6,.2,px);c=m==7?vec3(.12,.13,.14):vec3(.2);}
 else discard;
 W*=(.62+.45*nz(vP.xz*.9).r)*(1.-uWinter*.45);if(W<.03)discard;O=vec4(fog(litS(c,vec3(0,1,0),1.,1.,lamps(vP,vec3(0,1,0))),vP),W);}
