vec4 L(vec2 u){float a=fb(u,ivec2(3),5,1),b=fb(u,ivec2(26),4,11),g=gr(u,21);vec2 k=u+vec2(b,a)*.006;float st=fb(k,ivec2(5,22),4,61),sw=fb(k,ivec2(9,60),2,65);float pit=pt(u,30,31,.34)*S(-.1,.35,fb(u,ivec2(4),2,33))+.6*pt(u,75,35,.4)*S(-.2,.3,b);float c=cr(u,ivec2(3),.009,41)*S(.02,.3,fb(u,ivec2(3),2,51));
 // заплатка после ремонта чуть другого тона, кромка правила
 float m=fb(u,ivec2(3),5,81),z=S(.3,.315,m);float h=a*.002+b*.0009+st*.0008+sw*.00045+g*.00042-pit*.002-c*.0022+z*.0007;return vec4(h,.5+a*.17+b*.12+st*.05+g*.07-pit*.16-c*.35+z*.05,1.-.45*c,0);}
