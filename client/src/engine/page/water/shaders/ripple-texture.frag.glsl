precision highp float;in vec2 vU;out vec4 O;
float h(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float cell(vec2 u,float n){vec2 p=u*n,i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,n),r=g+vec2(h(c+n),h(c+n+17.7))-f;float d=length(r);if(d<a){b=a;a=d;}else b=min(b,d);}return b-a;}
void main(){vec2 s=vec2(0);float H=0.;for(int i=0;i<56;i++){float f=float(i),r=2.+30.*pow(h(vec2(f,3.1)),1.7),a=(h(vec2(f,9.4))-.5)*5.2;vec2 k=floor(vec2(cos(a),sin(a))*r+.5);float l=length(k);if(l<1.)continue;float q=6.28318*(dot(k,vU)+h(vec2(f,5.5))),m=pow(l,-1.05);H+=m*cos(q);s-=m*l*(k/l)*sin(q);}
 vec2 w=vU+s*.0016;float c=1.-smoothstep(.02,.16,cell(w,9.)),e=1.-smoothstep(.02,.2,cell(w+.31,21.)),z=.5+.5*clamp(H*.9,-1.,1.);
 O=vec4(clamp(s*.105,-1.,1.)*.5+.5,clamp(.5+H*.42,0.,1.),clamp(z*.5+c*.32+e*.22,0.,1.));}
