uniform highp sampler2D uCliffs;uniform highp vec4 uCliffGrid;
// сколько остаётся от вытоптанной тропинки: на крутом склоне ничего
float trailAt(vec2 p){
  ivec2 i=ivec2((vec2(p.x,-p.y)-uCliffGrid.xy)*uCliffGrid.z);
  if(any(lessThan(i,ivec2(1)))||any(greaterThan(i,textureSize(uCliffs,0)-3)))return 1.;
  vec2 rise=vec2(texelFetch(uCliffs,i+ivec2(2,0),0).r-texelFetch(uCliffs,i-ivec2(1,0),0).r,
    texelFetch(uCliffs,i+ivec2(0,2),0).r-texelFetch(uCliffs,i-ivec2(0,1),0).r)*uCliffGrid.z/3.;
  return smoothstep(.6,.3,length(rise));
}
