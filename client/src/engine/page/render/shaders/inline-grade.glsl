#undef main
uniform vec4 uPhX,uPhV;uniform vec3 uGhi,uGsh;uniform float uPhB;
void main(){main_c();if(uPhX.w>.5){float a=clamp(O.a,0.,1.),q=1.;vec3 c=O.rgb;if(uPhB>2.5)c*=a;else if(uPhB>1.5){q=max(a,.3);c/=q;}
 vec2 v=gl_FragCoord.xy*uPhV.xy-.5;c=max(c*uPhX.rgb*(1.-dot(v,v)*uPhV.z),0.);
 c=mat3(.88,.05,.03,.09,.9,.09,.03,.05,.88)*c;float m=max(c.r,max(c.g,c.b)),e=max(m-.9,0.);c*=(min(m,.9)+e/(1.+e*.35))/max(m,1e-4);
 vec3 s=sqrt(c),x=min(s*(.31349+.95842*s)/(.47983+s*(.04808+s)),1.);float l=dot(x,vec3(.27,.62,.11));
 x=mix(vec3(l),x,uPhV.w*(1.-.16*smoothstep(.75,1.,l)));x*=mix(uGsh,uGhi,smoothstep(.12,.72,l));
 x+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*(1./170.);if(uPhB>2.5){m=max(x.r,max(x.g,x.b));O=vec4(x*m*(.35+.65*m),1.);}else O=vec4(clamp(x,0.,1.)*q,a);}}
