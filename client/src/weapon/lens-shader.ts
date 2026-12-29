/** Окуляр: заменяет собой нарисованное оружие, прозрачность показывает город. */
export const SHADER = `in vec4 c; in vec2 q; out vec4 o;
    float line(float at, float half_, float soft){ return smoothstep(half_+soft, half_, abs(at)); }
    void main(){ float r=length(q); if(r>1.) discard;
      vec2 p=q-c.xy, a=abs(p); float soft=fwidth(q.x), far=max(a.x, a.y), side=min(a.x, a.y);
      float thin=line(side, .002, soft)*step(.03, far), thick=line(side, .012, soft)*step(.45, far);
      float step_=.09, near=abs(fract(far/step_+.5)-.5)*step_;
      float ticks=line(near, .001, soft)*step(side, .022)*step(.05, far)*step(far, .42);
      float etched=max(max(thin, thick), ticks*.9)*c.w;
      float glow=smoothstep(.022+soft, .022-soft, length(p))+exp(-dot(p, p)*900.)*.35;
      float bars=(1.-c.w)*max(line(p.x, .004, soft)*step(p.y, -.07)*step(-.4, p.y), line(p.y, .004, soft)*step(.16, a.x)*step(a.x, .5));
      float shade=smoothstep(.72, .98, length(q-c.xy*.6)), black=max(max(etched, bars), shade);
      float red=min(1., glow*mix(1., .8, c.w));
      vec4 seen=vec4(vec3(1., .1, .05)*red, max(black, red));
      o=mix(vec4(.02, .035, .05, 1.), seen, c.z); }`;
