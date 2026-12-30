void main(){vec4 v=L(gl_FragCoord.xy/uZ.x);float h=clamp(v.x/uZ.y+.5,0.,.99998)*255.;O=vec4(floor(h)/255.,fract(h),clamp(v.yz,0.,1.));}
