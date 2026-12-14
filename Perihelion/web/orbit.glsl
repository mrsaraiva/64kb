#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D atlas;
uniform vec4 cam;
uniform float zoom;
uniform int frame;
out vec4 frag;
float rnd(int i){return texelFetch(atlas,ivec2(i%513,i/513),0).r;}
float lattice(vec2 p){
 ivec2 a=ivec2(floor(p))&511;
 vec4 c=texelFetch(atlas,a,0);
 vec2 s=smoothstep(vec2(0),vec2(1),fract(p));
 return mix(mix(c.x,c.y,s.x),mix(c.z,c.w,s.x),s.y)-1.5;
}
float cloud(vec2 p,bool ridge){
 float sum=0.,amp=1.;
 for(int i=0;i<(ridge?8:7);i++){
  float v=lattice(p);
  sum+=amp*(ridge?.148-abs(v):v);
  amp*=ridge?.54:.59;
  p=(ridge?mat2(1.96,-.61,.61,1.96):mat2(1.61,1.23,-1.23,1.61))*p;
 }
 return sum;
}
float wave(float x){
 x-=roundEven(x);
 x*=8.-16.*abs(x);
 return x*(.775+.225*abs(x));
}
void rot(float x,float y,float t,out float u,out float v){
 float c=wave(t+.25),s=wave(t);
 u=x*c-y*s;v=y*c+x*s;
}
TABLES
vec4 ray(vec2 xy){
 REGISTERS
 int ir1,ir2,ir3,ir4,ir6;
 bool k1,k2,k3,k4,k5,k6;
 int shot=frame/240;
 bool wet=shot==2||shot>=6;
 float depth=-10.;
 r30=1.;r31=0.;
 r23=float(frame%240)/240.;r24=float(frame)/60.;
 r20=xy.x;r22=xy.y;
 s0=cam.x;s1=cam.y;s2=cam.z;s3=cam.w;
 SCENE
 return vec4(r16,r17,r18,depth);
}
void main(){
 vec2 p=gl_FragCoord.xy/zoom-vec2(640.5,359.5);
 vec4 a=ray((p+.25/zoom)/360.),b=ray((p-.25/zoom)/360.);
 frag=vec4(.5*(a.rgb+b.rgb),b.a);
}
