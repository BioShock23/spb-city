in vec3 position,normal,aHub;
in vec4 color;
uniform mat4 uVP;
uniform vec4 uVehicle,uChassis,uWheels,uLights,uCabin,uColors;
out vec3 vP,vN,vPaint,vLight;
out float vGloss;
mat2 vehicleTurn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){
  vec3 p=position,n=normal;
  if(aHub.y>0.){
    bool front=aHub.z>0.;
    mat2 roll=vehicleTurn(front?-uWheels.x:-uWheels.y);
    p-=aHub;
    p.yz=roll*p.yz;
    n.yz=roll*n.yz;
    if(front){
      mat2 steer=vehicleTurn(uWheels.z*(1.+.1*sign(uWheels.z*aHub.x)));
      p.xz=steer*p.xz;
      n.xz=steer*n.xz;
    }
    p+=aHub;
  }else{
    mat2 tilt=vehicleTurn(-uChassis.y),pitch=vehicleTurn(uChassis.z);
    p.y-=.36;
    p.xy=tilt*p.xy;
    n.xy=tilt*n.xy;
    p.yz=pitch*p.yz;
    n.yz=pitch*n.yz;
    p.y+=.36+uChassis.w;
  }
  mat2 bank=vehicleTurn(-uWheels.w),slope=vehicleTurn(uChassis.x),yaw=vehicleTurn(uVehicle.w);
  p.xy=bank*p.xy;
  n.xy=bank*n.xy;
  p.yz=slope*p.yz;
  n.yz=slope*n.yz;
  p.xz=yaw*p.xz;
  n.xz=yaw*n.xz;
  p.z=-p.z;
  n.z=-n.z;
  vP=uVehicle.xyz+p;
  vN=n;
  vPaint=color.rgb;
  int kind=int(color.w+.5);
  if(kind>=8){
    int seat=(kind-8)%5;
    bool enabled=(int(uCabin.x)&(1<<seat))!=0;
    if(!enabled || (kind>=13 && kind<18 && seat==int(uCabin.y))){
      gl_Position=vec4(3.,3.,3.,1.);
      return;
    }
    if(kind>=18){
      float hue=seat==4?uCabin.z:uColors[seat];
      vPaint=.19+.155*cos(6.28318*hue+vec3(0.,2.1,4.2));
    }
  }
  vGloss=kind==1?.12:kind==2?.4:0.;
  vLight=vec3(0);
  if(kind==3)vLight=vec3(.62,.79,1.)*uLights.x*(.22+uNight);
  if(kind==4)vLight=vec3(1.,.015,.009)*(.14*uLights.x+uLights.y);
  if(kind==5&&sign(position.x)==uLights.z)vLight=vec3(1.9,.45,.012);
  if(kind==6)vLight=vec3(.85,.91,1.)*uLights.w;
  gl_Position=uVP*vec4((uVehicle.xyz-uCam)+p,0.)+uVP*vec4(uCam,1.);
}
