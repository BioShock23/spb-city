// поднимает готовую точку на холм
uniform highp sampler2D uHills;uniform vec4 uHillGrid,uHillLevels;
vec2 hillAt(vec2 p){
  vec2 size=vec2(textureSize(uHills,0));
  vec2 g=clamp((vec2(p.x,-p.y)-uHillGrid.xy)*uHillGrid.z,vec2(0),size-1.001);
  ivec2 i=ivec2(g);vec2 f=g-vec2(i);
  return mix(mix(texelFetch(uHills,i,0).rg,texelFetch(uHills,i+ivec2(1,0),0).rg,f.x),
    mix(texelFetch(uHills,i+ivec2(0,1),0).rg,texelFetch(uHills,i+ivec2(1,1),0).rg,f.x),f.y);
}
float landLift(vec2 p){return hillAt(p).r-uHillGrid.w;}
float waterLift(vec2 p){return hillAt(p).g-uHillGrid.w;}
float houseLift(float level){return uHillLevels.x+(level-1.)*uHillLevels.y-uHillGrid.w;}
void main(){
  flatMain();
  // тени солнце рисует ровной камерой, спрятанные точки стоят за краем экрана
  bool isSun=uVP[0][3]==0.&&uVP[1][3]==0.&&uVP[2][3]==0.;
  if(!isSun&&gl_Position!=vec4(2,2,2,1))gl_Position+=uVP*vec4(0,LIFT,0,0);
}
