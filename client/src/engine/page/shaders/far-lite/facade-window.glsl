#include <facadeLayout>
float ty,v7=0.;bool bay,tw,en;
#include <staircaseWindows>
#include <otherBuildings>
vec3 win1(){float b=bw*.5;if(ty>.5)return bay?vec3(b-.07,0.,fh-.17):ty==7.?v7==1.||v7==3.?vec3(bw*.42,.3,fh-.7):v7==2.?vec3(bw*.34,.4,2.1):v7==4.?vec3(bw*.44,.9,1.65):vec3(.88,.55,1.75):tw?vec3(.7,.85,sd>.4&&ty!=5.?1.45:0.):ty==3.?vec3(bw*.43,.8,1.5):vec3(ty==5.?.92:ty<4.?.76:.85,.85,1.47);
 if(k_>0.)return st==4.?k_==1.?vec3(bw*.47,.2,2.35):k_==2.?vec3(b-.02,.9,fh-.92):vec3(bw*.42,.9,fh-1.7):st==5.?k_==7.?vec3(b-.03,0.,fh):k_==2.?vec3(b,fh-2.6,ehs>.35?1.3:0.):vec3(bw*.4,1.4,fh*.55):st==7.?k_==1.?vec3(min(1.3,bw*.42),.02,2.25):k_==2.?vec3(.55,.3,1.4):k_==3.?vec3(bw*.44,.85,H-1.75):vec3(b-.03,0.,fh):vec3(min(.55,bw*.28),.75,1.4);
 if(old)return arc?vec3(bw*.33,.35,fh*.74):vec3(min(st==6.?.85:wk,bw*.3),.72,fh*(st==6.?.6:hk-.03));
 return st==2.?vec3(.82,.85,1.45):st==3.?vec3(bw*.4,.6,1.85):st==4.?vec3(bw*.47,.55,fh-.8):st==5.?vec3(bw*.34,1.4,fh*.55):st==8.?nf<4.?vec3(min(1.05,bw*.35),.8,min(1.75,fh-1.)):vec3(.75,.85,1.45):st==7.?vec3(.5,.5,0.):vec3(min(.65,bw*.26),.9,1.4);}
