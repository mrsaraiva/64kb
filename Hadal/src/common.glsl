layout(location=0)uniform ivec3 res;
layout(location=1)uniform int pass;
layout(location=2)uniform ivec3 mesh;
layout(location=3)uniform int tap;
#define T ((float(res.x)+.21*float(tap))/60.)
#define PI 3.14159265
#define TAU 6.2831853
#define S smoothstep
float sat(float x){return clamp(x,0.,1.);}
float sq(float a){return a*a;}
float hash(float p){p=fract(p*.1031);p*=p+33.33;return fract(p*(p+p));}
float rnd(vec2 p){
 vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float ns(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),f.x),f.y);
}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float nose=-2.02+3.35*S(14.,26.,T)+1.31*S(26.,38.,T)+5.7*S(38.,50.,T);
float surge=S(27.,35.,T)-S(35.,43.,T);
float rise=S(37.,46.,T);
float tide=S(39.,49.,T);
float pulse=S(4.,10.,T)*(1.-S(47.,55.,T));
