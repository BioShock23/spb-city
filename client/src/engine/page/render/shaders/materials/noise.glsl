float f4(vec2 p,int s){float a=.5,r=0.;int q=16;for(int i=0;i<4;i++){r+=a*vn(p,ivec2(q),s+i);p*=2.;q*=2;a*=.5;}return r;}
vec4 L(vec2 u){vec2 p=u*16.;return vec4(f4(p,1),f4(p,11),vn(p,ivec2(16),21),vn(p*4.,ivec2(64),31));}
