in vec3 position;out vec2 vU;
#ifdef SUNF
uniform sampler2D tD,uClA,uClB;uniform vec3 uSp,uSu,uCa,uCb;uniform vec2 uCx;flat out float vS;
float cA(sampler2D s,vec3 d){return textureLod(s,d.xz/(1.+d.y)*.49+.5,0.).a;}
#endif
void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);
#ifdef SUNF
 vS=0.;if(uSp.z>0.)for(int i=0;i<16;i++){float a=float(i)*2.4;vec2 u=uSp.xy+vec2(cos(a),sin(a))*sqrt(float(i)/16.)*.008;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)vS+=step(.9999,textureLod(tD,u,0.).r)/16.;}
 vS*=1.-.96*smoothstep(.15,.9,mix(cA(uClA,normalize(uSu+uCa*uSu.y)),cA(uClB,normalize(uSu+uCb*uSu.y)),uCx.x)*uCx.y); // облако закрыло солнце — лучей нет
#endif
}
