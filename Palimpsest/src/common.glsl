layout(location=0)uniform ivec3 res;
layout(location=1)uniform int pass;
layout(location=2)uniform ivec3 mesh;
layout(location=3)uniform int tap;
#define T ((float(res.x)+.18*float(tap))/60.)
#define PI 3.14159265
#define TAU 6.2831853
#define S smoothstep
float sat(float x){return clamp(x,0.,1.);}
float hash(float x){return fract(52.982*fract(x*.06711056));}
float rnd(vec2 p){
 vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),f.x),f.y);
}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float flood(){return S(40.,46.,T)-S(46.,51.,T);}
float age(){return S(6.,40.,T);}
vec3 light(vec3 p){
 vec3 d=normalize(vec3(.81,.75,.35));
 vec3 r=normalize(cross(d,vec3(0,1,0)));
 p.z-=14.;
 return vec3(dot(r,p)/35.,dot(cross(r,d),p)/31.,-dot(d,p)/60.);
}
