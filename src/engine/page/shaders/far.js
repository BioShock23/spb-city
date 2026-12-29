export const farCityVertex = 'in vec3 position;out vec3 vP;uniform mat4 uVP;void main(){vP=position;gl_Position=uVP*vec4(position,1);}';

export const farGroundFragment =
  'in vec3 vP;out vec4 O;uniform sampler2D uMask;uniform vec4 uMB;uniform vec2 uHole;void main(){vec2 u=vec2((vP.x-uMB.x)/uMB.z,(uMB.y-(-vP.z))/uMB.w);float w=0.;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){if(distance(vP.xz,uCam.xz)<uHole.x)discard;w=texture(uMask,u).r;}else if(u.x<=0.&&u.y>.2524&&u.y<.7333)w=1.;if(w>.5)discard;float a=fbm(vP.xz*.004),b=n2(vP.xz*.02);vec3 c=mix(vec3(.035,.062,.02),vec3(.1,.135,.04),smoothstep(.44,.56,a))*(.75+.45*b);c=mix(c,vec3(.7,.75,.84)*(.7+.4*b),uWinter*.85);O=vec4(fog(lit(c,vec3(0,1,0),vP,1.,0.)+c*uSunC*max(uSun.y,0.)*.8,vP),1);}';
