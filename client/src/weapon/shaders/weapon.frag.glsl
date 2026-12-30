in vec3 n, c, p; uniform vec3 sun, sunColor, sky, earth; uniform float flash; out vec4 o;
       void main(){ vec3 m=normalize(n), v=normalize(-p), h=normalize(sun+v);
         vec3 light=mix(earth, sky, m.y*.5+.5)+sunColor*max(dot(m,sun),0.)+vec3(1.,.62,.25)*flash*(.35+max(-m.z,0.));
         vec3 shine=sunColor*pow(max(dot(m,h),0.),42.)*.22+sky*pow(1.-max(dot(m,v),0.),4.)*.25;
         vec3 x=c*light+shine; x=x/(1.+x); o=vec4(pow(x,vec3(1./2.2)),1.); }
