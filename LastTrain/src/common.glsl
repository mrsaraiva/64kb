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
float box(vec2 p,vec2 size,float r){
 vec2 d=abs(p)-size+r;
 return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
}
float aa=1.8/res.z;
float mask(float d){return 1.-S(-aa,aa,d);}
float band(float x,float w){return mask(abs(x)-w);}
float day=step(44.,T);
float lock=S(31.,36.,T)-S(39.,44.,T);
float time=T;
float zoom=1.-.23*(S(7.,21.,T)-S(45.,58.,T));
vec2 camera(vec2 p){
 return (p-.5)*vec2(3.55556,2.)*zoom+vec2(.093*sin(T*.22),.012*sin(T*2.3)+.004*sin(T*14.));
}
float pane(vec2 p){return box(p-vec2(0,.096),vec2(1.34,.591),.115);}
float segment(vec2 p,vec2 a,vec2 b){
 vec2 l=b-a;
 return length(p-a-l*sat(dot(p-a,l)/dot(l,l)));
}
// Steel bar with flexible straps and rounded triangular grips.
float grip(vec2 p){
 vec2 q=vec2(mod(p.x+.312,.624)-.312,p.y-.756);
 float i=floor((p.x+.312)/.624);
 q=rot(.118*sin(3.21*T+.65*i)+.024*sin(T*11.+i))*q;
 float ring=min(segment(q,vec2(-.068,-.237),vec2(.068,-.237)),segment(vec2(abs(q.x),q.y),vec2(.068,-.237),vec2(.013,-.136)));
 return min(ring-.014,box(q+vec2(0,.059),vec2(.019,.086),.012));
}
