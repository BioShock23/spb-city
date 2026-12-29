/** вершинный шейдер котов и воробьёв: кости лежат в текстуре */
export const catVertex = `
in vec3 position,normal;in vec4 color;in vec3 aB;in vec3 iC;uniform sampler2D uBn;uniform mat4 uVP,modelMatrix;out vec3 vP,vN,vR;out vec4 vK;flat out vec2 vI;flat out float vG;
mat4 bn(float i){int y=int(i+.5);return mat4(texelFetch(uBn,ivec2(0,y),0),texelFetch(uBn,ivec2(1,y),0),texelFetch(uBn,ivec2(2,y),0),texelFetch(uBn,ivec2(3,y),0));}
void main(){mat4 m=bn(iC.x+aB.x);if(aB.z>.001)m=m*(1.-aB.z)+bn(iC.x+aB.y)*aB.z;vK=color;vR=position;vG=floor(iC.y/16.);vI=vec2(iC.y-vG*16.,iC.z);vec3 r=(m*vec4(position,1)).xyz+(modelMatrix[3].xyz-uCam);vP=r+uCam;vN=mat3(m)*normal;gl_Position=uVP*vec4(r,0)+uVP*vec4(uCam,1);}`;

/** окрас: 0..5 коты, 10 воробьи */
export const catFragment = `
in vec3 vP,vN,vR;in vec4 vK;flat in vec2 vI;flat in float vG;out vec4 O;
void main(){
#ifdef DEPTH
 O=vec4(1);
#else
 vec3 N=normalize(vN),V=normalize(uCam-vP),c=vK.rgb;float k=vI.x,s=vI.y;
 if(vK.w>.5){float g=pow(max(dot(N,V),0.),2.);O=vec4(fog(lit(c,N,vP,1.,1.)+c*uNight*1.2*g,vP),vG>.5?2.+vG:1.);return;}
 if(k<8.5){float w=vK.r,l=vK.g,px=length(uCam-vP);
  // l \u2014 \u0432\u0434\u043E\u043B\u044C \u0442\u0435\u043B\u0430 \u0434\u043B\u044F \u043F\u043E\u043B\u043E\u0441, w \u2014 \u043D\u0438\u0437, \u043B\u0430\u043F\u044B \u0438 \u043C\u043E\u0440\u0434\u0430
  float st=smoothstep(.1,.5,sin(l*1.+n2(vR.xz*26.+s*9.)*2.6)*(1.-smoothstep(14.,40.,px)));vec3 a,b,u;
  if(k<.5){a=vec3(.52,.2,.045);b=vec3(.3,.09,.02);u=vec3(.72,.5,.3);}
  else if(k<1.5){a=b=vec3(.017,.016,.017);u=s>.6?vec3(.7,.68,.64):a;w=w>.75?1.:0.;}
  else if(k<2.5){a=vec3(.17,.145,.115);b=vec3(.035,.03,.027);u=vec3(.42,.37,.3);}
  else if(k<3.5){a=b=u=vec3(.74,.72,.67);}
  else if(k<4.5){float q=n2(vR.xz*13.+s*40.)+.12*(vR.y-.2)*9.;a=q>.62?vec3(.02,.018,.018):q>.43?vec3(.5,.18,.04):vec3(.74,.71,.66);b=a;u=vec3(.74,.71,.66);}
  else{a=b=vec3(.16,.165,.18);u=vec3(.7,.68,.65);w=w>.6?w:0.;}
  c=mix(mix(a,b,st),u,w);c*=.88+.24*n2(vR.xz*90.+vR.y*70.);}
 else if(k>9.5)c=mix(c,c*1.7,step(.5,s));
 vec3 q=lit(c,N,vP,1.,1.);q+=c*pow(1.-max(dot(N,V),0.),3.)*(uAmbT*.5);O=vec4(fog(q,vP),vG>.5?2.+vG:1.);/* \u043D\u043E\u043C\u0435\u0440 \u0431\u0435\u0433\u0443\u0449\u0435\u0433\u043E \u0434\u043B\u044F \u0441\u0433\u043B\u0430\u0436\u0438\u0432\u0430\u043D\u0438\u044F, post.js */
#endif
}`;
