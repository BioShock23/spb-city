export const SHADER = `in vec4 c; in vec2 q; out vec4 o;
    void main(){ float r=length(q), soft=fwidth(r);
      float mark=max(smoothstep(c.x+soft, c.x-soft, r), c.y*smoothstep(.05+soft, .05-soft, abs(r-.85)));
      float halo=exp(-r*r*7.)*.3*smoothstep(1., .6, r);
      o=vec4(vec3(1., .1, .05)*(mark+halo), mark)*c.a; }`;
