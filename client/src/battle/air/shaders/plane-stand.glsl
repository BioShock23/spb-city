// Место, поворот по курсу, крен вправо и нос вверх: iA = место и курс, iB = размер, крен, тангаж.
mat3 stand(vec4 a,vec4 b){float s=sin(a.w),c=cos(a.w),r=sin(b.y),k=cos(b.y),p=sin(b.z),q=cos(b.z);
 return mat3(c,0,s,0,1,0,-s,0,c)*mat3(1,0,0,0,q,p,0,-p,q)*mat3(k,-r,0,r,k,0,0,0,1);}
