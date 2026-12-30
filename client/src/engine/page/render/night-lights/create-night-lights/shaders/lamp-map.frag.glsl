precision highp float;in float vk;out vec4 O;void main(){float d=length(gl_PointCoord-.5)*2.,a=max(1./(1.+d*d*7.)-.125,0.)*.5;O=vk==1.?vec4(0,a,0,1):vec4(a,0,0,1);}
