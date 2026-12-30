// position.z: 0 у столба, 1 у пятна на земле. Издалека то и другое толще, чтобы не терялось с высоты.
in vec3 position;in vec4 iA,iB;uniform mat4 modelMatrix,uVP;out vec3 vP;out vec2 vQ;flat out vec4 vS;flat out float vFar;
void main(){vec3 to=uCam-iA.xyz;float far=length(to);vec2 side=normalize(vec2(-to.z,to.x)+vec2(1e-4,0));
 vP=position.z>.5?iA.xyz+vec3(position.x,0,position.y)*max(1.1,far*.02)+vec3(0,.07,0):iA.xyz+vec3(side.x,0,side.y)*position.x*max(.3,far*.009)+vec3(0,position.y*(11.+far*.09),0);
 vQ=position.xy;vS=vec4(iB.rgb,position.z);vFar=far;gl_Position=uVP*vec4(vP-uCam,0)+uVP*vec4(uCam,1);gl_Position.z-=.0004;}
