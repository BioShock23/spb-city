vec4 L(vec2 u){vec2 j=vec2(fb(u,ivec2(44),4,3),fb(u,ivec2(44),4,8)),w=u+vec2(fb(u,ivec2(5),3,13),fb(u,ivec2(5),3,18))*.018+j*.0045;float n=fb(u,ivec2(28),3,31)+.4*j.x;
 float G=S(-.12,.22,fb(u,ivec2(3),3,51)),Q=S(-.02,.3,fb(u,ivec2(4),3,57)+.35*G-.15);float a=vo(w*3.,ivec2(3),1,1.).y*2.667,b=vo(w*9.,ivec2(9),5,1.).y*.889,k=vo((u+j*.0035)*36.,ivec2(36),9,1.).y*.222;
 float d=(.0125+.013*n)*G,e=(.007+.009*n)*Q,f=.0055+.007*n;float A=1.-S(d*.45,d+.003,a+(1.-step(.002,d))),E=1.-S(e*.4,e+.003,b+(1.-step(.002,e))),K=1.-S(f*.3,f+.0035,k+(1.-step(.001,f)));float c=max(A,E*.85);
 return vec4(-c*.006-K*.003+S(.05,.0,a)*G*.0015,1.-K,1.-c,0);}
