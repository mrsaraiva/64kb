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
float elev(vec2 q){
 float d=length((q+vec2(16,0))*vec2(.081,.132));
 // A shallow inlet and two rocky spits interrupt the retreating waterline.
 d+=(1.-S(.86,1.38,d))*(.38*(ns(q*.246+5.)-.5)+.19*(ns(q*.7)-.5)+.091*sin(q.x*1.13+.53*q.y));
 float bed=-.34+1.27*S(.46,1.23,d+.037*sin(2.*q.y)+.048*sin(q.x+q.y));
 float far=S(1.5,3.,d);
 return mix(bed+.14*ns(q*.43)+.18*ns(q*1.25)+far*(.93*ns(q*.14)+.63*sin(q.y*.43)+.46*sin(q.x*.27)),.93+.05*ns(q),1.-S(4.6,8.,length(q-vec2(15,1.85))));
}

float path(vec2 q){
 float d=13.2-q.x;
 return abs(q.y-1.85+.39*d+.56*sin(.59*d))+.12*ns(3.*q)+max(0.,abs(d-5.9)-6.);
}

// Map XY is the projection plane, Z is height toward the observer.
float spanGI=T>=45.&&T<65.?3.:22.;
vec3 atlas(vec3 p){
 return vec3(.8*p.x+.6*p.y,p.z,.8*p.y-.6*p.x);
}

layout(binding=6)uniform sampler2D matter;
// Two joint systems shared by silhouette displacement and mineral shading.
vec2 joints(vec3 x){
 float warp=.057*ns(x.xz*3.+x.y)+.031*ns(x.yz*11.);
 return abs(fract(vec2(dot(x,vec3(.97,.24,.45)),dot(x,vec3(.19,.82,-.38)))+warp)-.5);
}
