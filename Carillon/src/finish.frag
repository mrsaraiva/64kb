in vec2 uv;in vec3 fromEye,ray;
layout(binding=0) uniform sampler2DShadow sunMap;
layout(binding=1)uniform sampler2D img;
layout(binding=2)uniform sampler2D depth;
out vec4 rgb;
float random(vec2 p){
 vec3 q=fract(p.xyx*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(random(i),random(i+vec2(1,0)),f.x),
 mix(random(i+vec2(0,1)),random(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 float f=0.,w=.5;
 for(int i=0;i<7;i++){f+=noise(p)*w;p=mat2(1.7,1.25,-1.25,1.7)*p+21.;w*=.53;}
 return f;
}
vec3 night(vec2 p){
 vec2 q=p*vec2(1.77778,1);
 q+=vec2(.004,-.002)*(T-44.);
 float cloud=fbm(q*4.+14.);
 vec3 c=mix(vec3(.004,.009,.028),vec3(.062,.188,.272),pow(1.-sat(q.y+.34),3.));
 float w=abs(q.y-.12*sin(q.x*4.)-.06);
 c+=vec3(.079,.221,.32)*pow(cloud,2.)*exp(-w*5.);
 for(int i=0;i<3;i++){
  vec2 a=q*(63.+i*91.);
  float h=random(floor(a));
  float d=length(fract(a)-.5);
  c+=mix(vec3(.34,.67,1),vec3(1,.75,.42),fract(h*533.))*step(.964,h)
       *exp(-d*21.)*3.*(.7+.3*sin(T*2.+h*1170.));
 }
 float base=q.y+.29;
 float mist=fbm(q*vec2(3.,8.)+vec2(T*.009,8.));
 c=mix(c,mix(vec3(.006,.013,.027),vec3(.11,.22,.32),mist*mist),1.-S(-.07,.014,base-.32*(mist-.38)));
 return c;
}
float seg(vec2 p,vec2 a,vec2 b){
 vec2 v=b-a;
 return length(p-a-v*sat(dot(p-a,v)/dot(v,v)));
}
float glyph(vec2 p,int i){
 float d=100.;
 if(i==0||i==6){
  d=abs(length(p*vec2(1.31,1.))-.5)*.8;
  if(i==0)d=max(d,p.x-.263);
 }else if(i==1){
  d=seg(vec2(abs(p.x),p.y),vec2(.38,-.5),vec2(0,.5));
  d=min(d,seg(p,vec2(-.24,-.147),vec2(.24,-.147)));
 }else if(i==2){
  d=seg(p,vec2(-.3,-.5),vec2(-.3,.5));
  vec2 q=p-vec2(-.05,.242);
  d=min(d,abs(length(vec2(max(0.,q.x),q.y))-.257)+max(-.25-q.x,0.));
  d=min(d,seg(p,vec2(-.085,-.01),vec2(.337,-.5)));
 }else if(i==3)d=seg(p,vec2(0,-.5),vec2(0,.5));
 else if(i<6){
  d=seg(p,vec2(-.265,-.5),vec2(-.265,.5));
  d=min(d,seg(p,vec2(-.265,-.5),vec2(.295,-.5)));
 }else{
  d=seg(vec2(abs(p.x),p.y),vec2(.32,-.5),vec2(.32,.5));
  d=min(d,seg(p,vec2(-.32,.5),vec2(.32,-.5)));
 }
 return d;
}
vec3 lettering(vec2 p){
 vec2 q=(p+vec2(.263,0))*vec2(1.77778,1.)/(.070-.003*S(43.,48.,T));
 float d=20.;
 for(int i=0;i<8;i++){
  vec2 j=q-vec2(float[]( -4.09,-2.78,-1.55,-.59,.27,1.40,2.57,3.93)[i],0);
  d=min(d,glyph(j,i)-(.022+.011*S(.23,.49,abs(q.y))));
 }
 vec2 k=abs(q)-vec2(0,1.04);
 d=min(d,abs(abs(k.x)+abs(k.y)-.144)-.013);
 d=min(d,seg(k,vec2(.22,0),vec2(3.28,0))-.008);
 float aa=15./float(clockRes.z);
 return vec3(1,.724,.36)*(1.-S(-aa,aa,d)+.18*exp(-abs(d)*14.));
}
vec3 film(vec3 c){
 c=max(c,vec3(0));
 return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);
}
void main(){
 vec2 p=uv-.5;
 if(abs(p.y)>.422){rgb=vec4(0,0,0,1);return;}
 vec4 s=textureLod(img,uv,0);
 float z=.04/(1.000125-texture(depth,uv).r);
 float end=S(37.,43.,T);
 float k=float(clockRes.y)/1280.;
 float blur=S(.14,.81,abs(s.a))*(3.55+log2(k))*(1.-end);
 vec3 c=textureLod(img,uv,blur).rgb;
 if(z>310.)c=night(p)*S(37.,41.,T);
 vec3 glow=vec3(0);
 for(int i=2;i<8;i++){
  float f=float(i);
  vec3 b=textureLod(img,uv,f).rgb;
  glow+=max(b-.16,vec3(0))*.086;
 }
 c+=glow;
 // Integrate light only in the visible part of the nave.
 if(T<40.){
  float span=min(z,14.);
  float dither=random(gl_FragCoord.xy+float(tap)*31.);
  vec3 fog=vec3(0);
  for(int i=0;i<30;i++){
   vec3 w=fromEye+ray*(span*(i+dither)/30.);
   vec3 l=.5*lightSpace(w)+.5;
   float open=texture(sunMap,l);
   vec2 pane=(w.xy+sun.xy*(-6.7-w.z)/sun.z);
   float lamp=S(.25,.81,sin(pane.x*2.3+.6)*cos(pane.y*1.7));
   float vane=.51+.49*cos(pane.x*7.+pane.y*1.33);
   fog+=open*(.11+lamp*(.5+vane*.58))*vec3(.92,.61,.34);
  }
  c+=fog*(span*.00161)*(1.-S(35.,40.,T));
 }
 c+=vec3(.046,.131,.207)*exp(-length(uv-vec2(.97,.28))*3.)*(1.-end);
 c*=1.1*max(.13,1.-dot(p,p)*1.93);
 if(T>42.)c+=lettering(p)*S(42.7,44.2,T);
 c+=vec3(1,.76,.48)*.08*exp(-6.*max(0.,T-44.))*step(44.,T);
 c=pow(film(c),vec3(.4545));
 c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+T))-.5)*.025;
 c*=S(0.,1.,T)*(1.-S(47.,48.,T));
 rgb=vec4(c,1.);
}
