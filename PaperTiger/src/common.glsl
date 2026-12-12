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
float run=S(9.,12.,T)-S(27.,30.,T);
float leap=S(26.,30.,T)-S(30.,36.,T);
float fold=S(4.,9.,T)-S(30.,37.,T);
float stride=TAU*(T-10.)*.8;
float scroll=(T-10.)*2.44;
float tilt=S(3.,11.,T)-S(30.,37.,T);
float turn=.37+.27*sin(.45*T)+1.27*S(23.,30.,T);
vec3 lamp=normalize(vec3(-.66,.91,-.56));
vec3 light(vec3 p){
 vec3 r=normalize(cross(lamp,vec3(0,1,0)));
 return vec3(dot(r,p)/5.,dot(cross(r,lamp),p)/5.,-dot(lamp,p)/12.);
}
