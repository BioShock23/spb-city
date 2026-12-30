// точка мира до подъёма, если шейдер не отдаёт её сам
vec3 flatPoint(){vec4 p=inverse(uVP)*gl_Position;return p.xyz/p.w;}
