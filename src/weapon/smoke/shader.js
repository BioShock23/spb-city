export const SHADER = `in vec4 c; in vec2 q; uniform float soft; out vec4 o;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){ float a;
      if(soft>.5){ float d=max(1.-length(q),0.); a=d*d*(.45+1.1*noise(q*2.5+c.a*9.)); }
      else { float e=max(1.-q.x*q.x,0.); float line=q.x-.45*sin(q.y*1.3);
        a=e*e*(.35+.85*exp(-line*line*9.))*(.45+.8*noise(vec2(q.x*1.5,q.y))); }
      a*=c.a; o=vec4(c.rgb*a, a); }`;
