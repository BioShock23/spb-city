layout(location=0) in vec3 position; layout(location=1) in vec3 normal; layout(location=2) in vec3 color;
       uniform vec3 offset, turn, shift, twist, pivot; uniform vec2 lens; out vec3 n, c, p;
       vec3 rotate(vec3 v, vec3 by){ float s=sin(by.z), k=cos(by.z); v=vec3(v.x*k-v.y*s, v.x*s+v.y*k, v.z);
         s=sin(by.x); k=cos(by.x); v=vec3(v.x, v.y*k-v.z*s, v.y*s+v.z*k);
         s=sin(by.y); k=cos(by.y); return vec3(v.x*k+v.z*s, v.y, -v.x*s+v.z*k); }
       void main(){ p=rotate(rotate(position-pivot, twist)+pivot+shift, turn)+offset; n=rotate(rotate(normal, twist), turn); c=color;
         gl_Position=vec4(p.xy*lens, -p.z*1.002-.02, -p.z); }
