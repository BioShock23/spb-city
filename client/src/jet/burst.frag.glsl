in vec2 vQ;
in vec3 vP;
flat in float vAge,vTrail;
out vec4 O;

float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float cloud(vec2 p) {
  vec2 a=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
void main() {
  if(vTrail>.5) {
    float a=(1.-abs(vQ.x))*(1.-abs(vQ.y))*(1.-smoothstep(.07,.14,vAge));
    O=vec4(8.,3.1,.48,a);
    return;
  }
  vec2 p=vQ*4.-vec2(0.,vAge*3.);
  float noise=cloud(p)*.6+cloud(p*2.2)*.3+cloud(p*5.1)*.1;
  float r=length(vQ)+.54*(noise-.5);
  float a=(1.-smoothstep(.5,.88,r))*(1.-smoothstep(.24,1.05,vAge));
  if(a<.01) discard;
  float hot=1.-smoothstep(.22,.99,r+vAge*2.4);
  vec3 smoke=mix(vec3(.034,.029,.026),vec3(.38,.32,.27),noise);
  vec3 flame=mix(vec3(2.6,.22,.015),vec3(9.,5.,1.2),hot*hot);
  O=vec4(mix(smoke,flame,hot),a);
}
