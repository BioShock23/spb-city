in vec3 vP,vN;flat in vec2 vK;out vec4 O;
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);float metal=max(vK.x,1.-vK.y);
 vec3 tint=mix(vec3(.42,.02,.015),vec3(.36,.2,.05),metal);
 vec3 c=lit(tint,N,vP,1.,1.)+env(reflect(-V,N))*mix(vec3(.05),vec3(.5,.31,.09),metal);
 O=vec4(fog(c,vP),1.);}
