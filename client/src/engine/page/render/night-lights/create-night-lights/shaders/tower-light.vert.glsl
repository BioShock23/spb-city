#include "./light-dot-vertex-common.glsl"
#include "./lamp-color.glsl"
in vec3 aP;in vec4 aL;
void main(){gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vC=vec3(0);if(uNight<.05||aL.w>.5)return;float k=floor(aL.x*255.+.5),t=uTime;vec3 c=k>4.5?.5+.5*cos(aP.y*.016-t*.35+vec3(0.,1.1,2.4)+.6*sin(t*.07)):lc(k,aL.y);
 float b=k>4.5?11.*(.55+.45*sin(aP.y*.05-t*1.3+aL.y*3.)):k>2.5&&k<3.5?6.*(.25+.75*smoothstep(.2,.9,sin(t*2.2+aL.y*6.3))):4.;dot_(aP,c*b*uNight,.2+aL.z*2.+(k>4.5?1.6:0.),k>2.5&&k<3.5?2600.:1500.);}
