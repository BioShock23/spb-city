uniform highp sampler3D uN3;uniform vec4 uK0,uK1;uniform vec3 uO;
float dn(vec3 p,bool fine){float h=(p.y-uK0.x)/(uK0.y-uK0.x);if(h<=0.||h>=1.)return 0.;
 vec4 w=textureLod(uN3,vec3(p.xz/21000.,.37),0.);float st=uK1.x,c=uK0.z+(w.b-.5)*mix(.62,.35,st),top=mix(.35+.65*smoothstep(.3,.75,w.r+w.b-.4),.8,st);
 float g=smoothstep(0.,mix(.07,.2,st),h)*smoothstep(top,top*mix(.15,.6,st),h);
 float n=textureLod(uN3,p/vec3(4700.,3900.,4700.),0.).r;n=mix(n,n*.45+.4*textureLod(uN3,p/vec3(11000.,9000.,11000.)+.4,0.).r+.12,st*.7);
 float d=clamp((n*g-1.+c)/max(c,.05),0.,1.)*c;if(d<=0.)return 0.;
 if(fine){float e=textureLod(uN3,p/vec3(1150.)+w.rgb*.15,0.).g;e=mix(1.-e,e,clamp(h*4.,0.,1.));d=clamp((d-e*uK1.y)/(1.-e*uK1.y),0.,1.);}
 return d*uK0.w;}
