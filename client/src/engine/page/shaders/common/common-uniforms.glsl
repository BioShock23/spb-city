precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec3 uSun,uSunC,uAmbT,uAmbB,uZen,uHor,uGlow,uCam;uniform float uNight,uWinter,uAut,uTime,uFog,uClip,uLit,uWet,uWl,uFast,uFr;uniform vec4 uCab;
float cab(vec2 p){vec2 r=p-uCab.xy;return step(6.6,abs(dot(r,uCab.zw)))+step(1.3,abs(dot(r,vec2(-uCab.w,uCab.z))))+step(length(uCab.zw),.5);}

uniform sampler2DShadow uS0,uS1,uS2;uniform mat4 uM0,uM1,uM2;uniform vec3 uTx;
uniform vec4 uCar,uSir;
uniform sampler2D uLamp,uLampF;uniform vec3 uFwC,uFwP;uniform vec3 uLampO,uLampG;
uniform highp sampler2DArray uMt;uniform float uMq; // запечённые материалы (src/mat.js) и gs.mat 0–2
#include "../sky-uniforms.glsl"
