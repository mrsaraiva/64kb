layout(location=3) uniform int tap;
layout(location=0) uniform ivec3 clockRes;
layout(location=1) uniform int pass;
layout(location=2) uniform ivec3 mesh;
layout(location=5) uniform ivec4 score[96];
#define T ((float(clockRes.x)+.21*float(tap))/60.)
#define PI 3.14159265
#define TAU 6.2831853
#define S smoothstep
float sat(float x){return clamp(x,0.,1.);}
float hash(float x){return fract(52.982*fract(x*.06711056));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float fall(float t){return (4.-t)*1.38;}
vec3 sun=normalize(vec3(-.72,.58,-.54));
vec3 lightSpace(vec3 p){
 p.y-=fall(min(T,37.));
 vec3 u=normalize(cross(vec3(0,1,0),sun));
 return vec3(dot(p,u),dot(p,cross(sun,u)),-dot(p,sun)*.4)/10.;
}
