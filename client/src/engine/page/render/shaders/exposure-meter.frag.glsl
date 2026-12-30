precision highp float;in vec2 vU;out vec4 O;uniform sampler2D tC;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=textureLod(tC,vU+(vec2(i&1,i>>1)-.5)*.05,0.).rgb;O=vec4(c*.25,1);}
