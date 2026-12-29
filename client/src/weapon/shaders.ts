/** Детали оружия и рука: свет солнца, неба, земли и вспышки. */
export const SOLID = {
  vertex: `layout(location=0) in vec3 position; layout(location=1) in vec3 normal; layout(location=2) in vec3 color;
       uniform vec3 offset, turn, shift, twist, pivot; uniform vec2 lens; out vec3 n, c, p;
       vec3 rotate(vec3 v, vec3 by){ float s=sin(by.z), k=cos(by.z); v=vec3(v.x*k-v.y*s, v.x*s+v.y*k, v.z);
         s=sin(by.x); k=cos(by.x); v=vec3(v.x, v.y*k-v.z*s, v.y*s+v.z*k);
         s=sin(by.y); k=cos(by.y); return vec3(v.x*k+v.z*s, v.y, -v.x*s+v.z*k); }
       void main(){ p=rotate(rotate(position-pivot, twist)+pivot+shift, turn)+offset; n=rotate(rotate(normal, twist), turn); c=color;
         gl_Position=vec4(p.xy*lens, -p.z*1.002-.02, -p.z); }`,
  fragment: `in vec3 n, c, p; uniform vec3 sun, sunColor, sky, earth; uniform float flash; out vec4 o;
       void main(){ vec3 m=normalize(n), v=normalize(-p), h=normalize(sun+v);
         vec3 light=mix(earth, sky, m.y*.5+.5)+sunColor*max(dot(m,sun),0.)+vec3(1.,.62,.25)*flash*(.35+max(-m.z,0.));
         vec3 shine=sunColor*pow(max(dot(m,h),0.),42.)*.22+sky*pow(1.-max(dot(m,v),0.),4.)*.25;
         vec3 x=c*light+shine; x=x/(1.+x); o=vec4(pow(x,vec3(1./2.2)),1.); }`,
};

/** Плоские пятна: след пули, вспышка, дым, метка прицела. */
export const SPRITE_VERTEX = `layout(location=0) in vec4 position; layout(location=1) in vec4 color; layout(location=2) in vec2 corner;
       out vec4 c; out vec2 q; void main(){ c=color; q=corner; gl_Position=position; }`;

export const GLOW_FRAGMENT = `in vec4 c; in vec2 q; out vec4 o; void main(){ float a=max(1.-length(q),0.); a*=a; o=vec4(c.rgb*c.a*a, c.a*a*.35); }`;
