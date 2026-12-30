// вершинный шейдер машин
in vec3 position,normal;in vec4 color;in vec4 iA,iB,iC;uniform mat4 modelMatrix,uVP;
out vec3 vP,vN,vL;out vec4 vK;out vec2 vT;flat out float vS;flat out vec4 vA;
void main(){vec3 p=position,n=normal;vK=color;vS=fract(iB.w);vT=vec2(floor(iB.w)*.0981748,0.);float w=color.w;
 // «Чижик»: ширина экземпляра чуть больше единицы — красное в салатовое, пояс окон в чёрное, верх в белое
 if(iB.x>1.001&&iB.x<1.003&&w>.445&&w<.457){if(color.r>.2&&color.g<.03)vK.rgb=vec3(.29,.52,.02);else if(color.r>.59&&color.r<.61)vK.rgb=vec3(.02,.021,.023);else if(color.r>.57)vK.rgb=vec3(.6,.61,.6);}
 if(w>.565&&w<.572&&uWinter<.5||w>.572&&w<.578&&uWinter>.5)p*=0.;
 if(iC.w>17.5&&uWinter>.5&&n.y>.55&&p.y>.6)p.y+=.05*(.6+vS)*smoothstep(.55,.95,n.y);
 bool wh=w>.515&&w<.54;
 if(wh){float z0=(w<.525?color.r:color.b)*8.-4.;if(z0>.3&&abs(iC.x)>.004){float c=cos(iC.x),s=sin(iC.x);vec3 o=vec3(sign(p.x)*(abs(p.x)-.1),0.,p.z-z0);vec2 q=vec2(p.x-sign(p.x)*.8,p.z-z0);q=vec2(q.x*c+q.y*s,q.y*c-q.x*s);p.xz=q+vec2(sign(p.x)*.8,z0);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);}}
 else if(iC.w>1.5){float a=iC.y,b=iC.z,y=p.y-.35;p=vec3(p.x-y*b,p.y+p.x*b-p.z*a,p.z+y*a);n=normalize(vec3(n.x-n.y*b,n.y+n.x*b-n.z*a,n.z+n.y*a));}
 p*=iB.xyz;vL=p;float c=cos(iA.w),s=sin(iA.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vA=vec4(c,s,iC.w,iB.y);
 // за километры от центра города мировые координаты грубее зазора между стеклом и бортом: положение берём от камеры, общая часть у всех вершин одна
 vec3 o=iA.xyz+(modelMatrix[3].xyz-uCam);vP=p+iA.xyz+modelMatrix[3].xyz;vN=n;gl_Position=uVP*vec4(p+o,0)+uVP*vec4(uCam,1);}
