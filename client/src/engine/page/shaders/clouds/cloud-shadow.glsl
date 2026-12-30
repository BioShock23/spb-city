uniform sampler2D uClS;uniform vec4 uClP;
float cSh(vec3 P){vec2 g=(P.xz-uSun.xz/max(uSun.y,.04)*P.y-uClP.xy)*uClP.z;return 1.-uClP.w*texture(uClS,g+.5).r*smoothstep(.5,.4,max(abs(g.x),abs(g.y)));}
