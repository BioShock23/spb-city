 float S=dot(Ng,uSun)>0.?shadow(vP,Ng):0.;vec3 L0=lamps(vP,N),q=litS(c,N,ao,S,L0)*kl+ad;
 if(uWet>.01&&wg){ks=max(ks,uWet*.8*smoothstep(-.2,.6,Ng.y+.35));gz=mix(gz,90.,uWet*.6);f0=max(f0,vec3(.045));}
 if(vK.a<.97&&(m==15||m==23||m>33&&m!=36&&m!=38&&m!=41))q+=k*uNight*vec3(1.5,1.1,.8)*(m==23||m==35?.45:.55)*1.5*clamp(.68-.42*N.y+.2*(N.x*.8+N.z*.6),.12,1.2)*mix(.22,1.,ao); // прожекторы снизу: верх полок и щели темнее
 if(ks>.02){vec3 R=reflect(-V,N);float nv=1.-max(dot(N,V),0.);nv*=nv;vec3 F=(f0+max(vec3(1.)-f0,0.)*nv*nv*sqrt(nv)*(lm>.5?.5:.9))*ks;float ro=clamp(1.-gz*.006,0.,.8),s=max(dot(R,uSun),0.);
  vec3 e=envL(R,ro);if(ro>.3)e=mix(e,mix(uAmbB,uAmbT,R.y*.5+.5)*.8+uHor*.12,ro*.6);
  if(f0.r>f0.b*3.)e=mix(e,vec3(1.04,1.,.94)*dot(e,vec3(.32,.46,.22)),.65); // золото не зеленеет от синего неба
  q+=F*(e*mix(.25,1.,ao)+min(uSunC*S*pow(s,gz)*(.35+gz*.05),vec3(60.))+L0*.45*lm);
  if(lm<.5&&gz>50.)A=1.-clamp(F.g,0.,.95);}
