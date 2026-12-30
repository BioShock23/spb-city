vec3 lc(float k,float r){return k<.5?vec3(1.,.6,.27):k<1.5?mix(vec3(1.,.84,.62),vec3(.86,.93,1.),r*r):k<2.5?vec3(1.,.5,.16):k<3.5?vec3(1.,.06,.03):vec3(1.,.74,.42);}
