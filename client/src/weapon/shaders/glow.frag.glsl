in vec4 c; in vec2 q; out vec4 o; void main(){ float a=max(1.-length(q),0.); a*=a; o=vec4(c.rgb*c.a*a, c.a*a*.35); }
