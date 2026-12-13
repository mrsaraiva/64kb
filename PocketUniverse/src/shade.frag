layout(location=0)uniform int frame;
out vec4 color;
#define S smoothstep
#define V vec2
vec3 c;
V screen=floor(gl_FragCoord.xy)-V(128,96);
V p;
float t,x,y;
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
vec3 col(int a){return vec3(a>>16,(a>>8)&255,a&255)/255.;}
#define PI 3.14159265
#define TAU 6.2831853
const int night=0x000055,ink=0x000000,violet=0x5500aa,pink=0xff55aa,
 ruby=0xaa0055,coral=0xff5555,gold=0xffaa00,cream=0xffffaa,
 white=0xffffff,aqua=0x55ffff,mint=0x55ffaa,teal=0x00aaaa,blue=0x0055aa;
void put(int a){c=col(a);}
bool oval(V q,float w,float h){V a=q/V(w,h);return dot(a,a)<=1.;}
bool box(V q,float w,float h){return abs(q.x)<=w&&abs(q.y)<=h;}
float line(V a,V b,V d){V u=d-b;return length(a-b-u*sat(dot(a-b,u)/dot(u,u)));}
float fb(V q){return ns(q)+.49*ns(q*2.38)+.24*ns(q*5.37);}
void glint(V q,float s){
 V a=abs(q);
 if(a.x+a.y<s*.58||max(a.x,a.y)<s&&min(a.x,a.y)<.8)put(white);
}
void leaf(V q,float size,float angle,bool dark){
 V a=rot(angle)*q/size;
 float h=abs(a.y)+a.x*a.x*.31;
 if(h>1.)return;
 float vein=abs(fract((a.x-abs(a.y)*.77)*2.4)-.5);
 put(dark?(a.y<0.?0x005555:night):(a.y<0.?0x55aa00:0x005500));
 if(abs(a.y)<.065||vein<.065||h>.91&&a.y<0.)put(dark?teal:0xaaff55);
}
void flower(V q,float s,int hue){
 float v=length(q)/s;
 if(v<.8+.19*cos(atan(q.y,q.x)*5.+t*.23))put(v<.36?gold:v<.6?cream:hue);
}
void garden(){
 put(teal);
 V g=p+V(floor(t*3.),0);
 float d=fb(g*.027);
 if(d>.68)put(d>1.18?0x005555:0x00aa55);
 if(d<.63)put(mint);
 if(ns(g*.23)>.71)put(0x55aa00);
 for(int i=0;i<8;i++){
  float j=float(i);
  V a=p-V(40.+56.*sin(j*4.),-106.+j*28.);
  leaf(a,27.,sin(j+t*.8),i%2==0);
  flower(a-V(4,8),9.+5.*sin(j),i%2==0?pink:white);
 }
 // Three-quarter portrait. The eye tracks the highlight on the drop.
 V a=p+V(86,34.+floor(2.*sin(t*2.)));
 if(oval(a,75,89)){
  put(ink);
  if(oval(a,72,86))put(a.y< -65.?cream:a.y>45.?0xaa5500:gold);
  if(oval(a-V(2,-1),61,71))put(ink);
  if(oval(a-V(4,0),55,67))put(0x550000);
  if(oval(a-V(9,13),49,51)){
   put(a.y>54.||a.x< -12.?coral:0xffaa55);
   if(oval(a-V(31,33),12,5))put(coral);
   if(oval(a-V(46,36),3,2))put(0xaa5500);
   if(abs(a.x-37.)<7.&&abs(a.y-47.+.065*sq(a.x-37.))<1.1)put(0x550000);
   if(oval(a-V(43,33),3,1))put(cream);
   if(oval(a-V(9,39),3,2)||oval(a-V(16,36),1,1))put(0xaa5500);
  }
  V e=a-V(32,13);
  float blink=max(0.,1.-abs(t-2.3)*6.);
  e.y/=1.-.95*blink;
  if(oval(e,13,17)){
   put(ink);
   if(oval(e-V(0,2),12,14))put(white);
   V iris=e-V(4.+floor(sin(t*2.)),3);
   if(oval(iris,9,13))put(iris.y>6.?teal:night);
   if(oval(iris,6,10))put(ink);
   if(oval(iris+V(3,5),3,3)||oval(iris-V(3,6),1,1))put(white);
  }
  if(oval(a-V(29,-11),12,2))put(0x550000);
  if(oval(a+V(4,31),49,22)||oval(rot(-.48)*(a+V(9,16)),17,46)||oval(a-V(8,-25),12,31))put(0x550000);
  if(a.y< -23.&&a.y> -30.&&abs(a.x)<38.&&mod(a.x+a.y*.5,11.)<6.)put(0xaa5500);
  if(oval(a+V(19,-22),10,14))put(coral);
  if(oval(a+V(18,-22),6,8))put(0xaa5500);
  if(oval(a+V(17,-24),4,6))put(0xffaa55);
  if(oval(a+V(22,-33),3,3))put(cream);
  if(a.y< -39.&&a.x< -18.&&mod(a.x+a.y,17.)<3.)put(0xaa5500);
 }
 if(oval(a-V(-11,116),65,58))put(a.x<23.?gold:0xaa5500);
 if(oval(a-V(-4,75),49,13))put(a.y<78.?cream:gold);
 if(oval(a-V(1,109),4,4))put(cream);
 if(line(a,V(0,87),V(7,127))<1.)put(0x550000);
 // The tip of the leaf is exactly one drop radius below its centre.
 if(line(p,V(-80,102),V(70,43))<3.)put(0x005500);
 leaf(p-V(32,43),24.,-.18,false);
 leaf(p-V(93,68),22.,.48,true);
 flower(p-V(94,58),15.,pink);
 V hand=p-V(-36,79);
 if(oval(hand,14,10))put(0xffaa55);
 for(int i=0;i<3;i++){
  V finger=hand-V(-9.+float(i)*7.,-5.);
  if(oval(finger,5,7))put(finger.y< -5.?cream:finger.x< -2.?coral:0xffaa55);
 }
 V bug=p-floor(V(71.+28.*sin(t*1.6),-45.+12.*cos(t*2.)));
 for(int i=0;i<2;i++){
  V wing=V(bug.x*float(i*2-1),bug.y);
  wing.x/=.72+.27*sin(t*17.);
  if(oval(wing-V(10,-6),10,10)||oval(wing-V(7,6),7,7)){
   put(night);
   if(oval(wing-V(10,-6),8,8)||oval(wing-V(7,6),5,5))put(wing.y<0.?pink:coral);
   if(oval(wing-V(13,-8),3,3))put(cream);
  }
 }
 if(box(bug,1,8))put(night);
 for(int i=0;i<17;i++){
  float j=float(i);
  V b=p-floor(V(mod(251.*hash(j)-t*29.,282.)-134.,mod(211.*hash(j+1.)+t*134.,218.)-110.));
  if(abs(b.x+b.y*.24)<.59&&abs(b.y)<5.)put(aqua);
 }
}
void fish(V a,float s,int hue){
 a/=s;
 if(oval(a,9,5)||a.x< -5.&&a.x> -12.&&abs(a.y)<-a.x-5.)put(hue);
 if(oval(a,8,4)&&abs(a.x)<1.6)put(cream);
 if(oval(a-V(5,-1),1.5,1.5))put(night);
}
void jelly(V q,float s,int hue){
 V v=q/s;
 if(!box(v-V(0,11),26,42))return;
 float h=sin(t*3.+q.x*.01);
 if(v.y>0.&&v.y<39.+sin(v.x*.29)*8.&&abs(v.x)<16.&&mod(v.x+4.*sin(v.y*.21+t*3.),6.)<1.65)put(v.y<25.?hue:teal);
 if(oval(v,22.+h*2.,20.-h*2.)&&v.y<4.+sin(v.x*.73)*2.){
  put(v.y>0.?cream:v.y> -9.?hue:0xaaaaFF);
  if(oval(v+V(7,11),6,3))put(white);
  if(v.y> -10.&&mod(v.x,6.)<2.)put(pink);
 }
}
void coralFan(V q,float k){
 if(!box(q,30,52))return;
 for(int i=0;i<6;i++){
  float j=float(i),u=(j-2.5)*7.;
  V end=V(u,-27.-13.*sin(j*2.+k));
  float r=min(line(q,V(0,2),V(u,-13)),line(q,V(u,-13),end));
  if(r<=3.)put(r>2.?ruby:i%2==0?pink:coral);
  if(length(q-end)<2.6)put(cream);
 }
}
void ocean(){
 float z=sin(x*.065+y*.024+t)+sin(x*.14-y*.057+t*1.21);
 put(y< -59.?teal:y< -14.?blue:y<42.?0x0000aa:night);
 if(z>1.3)c.g+=.3333;
 if(z>.92&&mod(x+y,2.)==0.)c.g+=.3333;
 if(y< -44.&&sin(x*.16+t)+sin(y*.18+x*.09+t*2.)>1.65)put(aqua);
 V q=V(x+floor(t*11.),y);
 if(y< -84.+6.*sin(x*.053+t*2.)+3.*sin(x*.19+t))put(ns(q/V(9,2))>.53?white:aqua);
 for(int i=0;i<24;i++){
  float j=float(i);
  V b=p-floor(V(mod(293.*hash(j)+t*(21.+mod(j,8.)),287.)-144.,-52.+j*4.1+sin(t*3.+j)*4.));
  fish(b,.44+.35*hash(7.+j),i%3==0?gold:mint);
 }
 jelly(p-floor(V(-73.+6.*sin(t),-28.+12.*sin(t*1.7))),1.21,pink);
 jelly(p-floor(V(68.+12.*sin(t),-39.+7.*sin(t*2.))),.89,0xaa55ff);
 jelly(p-floor(V(105.,1.+4.*sin(t*2.))),.54,coral);
 for(int i=0;i<24;i++){
  float j=float(i);
  V a=p-V(mod(j*31.,271.)-133.+sin(t*2.+j)*4.,95.);
  float h=21.+hash(j)*38.;
  if(a.y> -h&&abs(a.x+4.*sin(a.y*.14+t*2.+j))<3.+cos(a.y*.27)*2.)put(i%3==0?coral:teal);
  if(y>66.+fb(p*.08)*14.)put(y>78.+fb(p*.08)*14.?night:blue);
  V b=p-floor(V(126.*sin(j*4.)+sin(t*4.+j)*4.,mod(193.*hash(j)-t*26.,210.)-105.));
  float r=length(b);
  if(r>2.&&r<3.)put(aqua);
 }
 coralFan(p-V(-103,93),1.);
 coralFan(p-V(78,101),4.);
 if(y>76.+ns(p*.065)*18.)put(night);
}
void cells(){
 float field=sin(.065*x+t)+sin(.068*y-t)+sin(length(p)*.1-t);
 put(field< -1.?night:field<.4?violet:field<1.7?0x550055:0xaa0055);
 for(int i=0;i<17;i++){
  float j=float(i),s=5.+hash(j+41.)*13.;
  float orbit=TAU*j*.382+t*(.13+.08*hash(j));
  V q=rot(j+t*.39)*(p-V(cos(orbit),sin(orbit))*(39.+hash(j+53.)*82.+sin(t+j)*6.));
  if(!box(q,42,41))continue;
  float a=atan(q.y,q.x),r=length(q)/s;
  float m=r+.12*sin(5.*a+t*2.)+.06*cos(a*9.-t*3.);
  if(m<1.32&&cos(18.*a+t*2.)>.46)put(aqua);
  if(i%4==1){
   if(r<1.13+.08*sin(a*8.+t))put(r>1.?cream:r>.86?coral:cos(a*12.)>.1?ruby:pink);
   if(r<.32)put(gold);
  }else if(m<1.11){
   put(m>1.?white:m>.85?mint:m>.73?teal:blue);
   if(ns(floor(q)*.33)>.71)put(mint);
   if(length(q-V(2,1))<s*.38)put(m<.21?cream:pink);
  }
 }
 for(int i=0;i<10;i++){
  float j=float(i);
  float h=j*17.+t*.21;
  V b=p-V(cos(h),sin(h))*(92.+13.*sin(j));
  b=rot(-h+1.57)*b;
  if(box(b,15,18)){
   float u=sin(b.y*.34+t)*9.;
   if(mod(b.y,5.)<1.&&abs(b.x)<abs(u))put(cream);
   if(abs(b.x-u)<1.7)put(mint);
   if(abs(b.x+u)<1.7)put(coral);
  }
 }
 for(int i=0;i<16;i++){
  float j=float(i);
  V a=rot(j+t*.72)*(p-V(mod(hash(j)*315.+17.*t,286.)-143.,83.*sin(j*18.+t*.4)));
  if(oval(a,8,4))put(abs(a.y)>2.?gold:abs(a.x)<2.?cream:coral);
  if(a.x< -5.&&a.x> -19.&&abs(a.y-sin(a.x*.51+t*6.)*2.)<.6)put(gold);
 }
}
void city(){
 put(y< -70.?night:y< -51.?violet:y< -33.?ruby:y< -14.?pink:0xffaa55);
 if(oval(p-V(0,3),58,58)&&(y< -23.||mod(y,6.)>1.))put(y< -31.?cream:gold);
 if(y< -40.&&rnd(p)>.99)put(white);
 for(int i=0;i<4;i++){
  float k=float(i);
  float X=x+floor((4.+k*k*3.)*t);
  float w=10.+6.*k;
  float j=floor(X/w);
  float a=mod(X,w);
  float h=24.+24.*k-hash(j+31.*k)*78.+floor(42.*exp(-sq((j*w+w*.5-floor((4.+k*k*3.)*t))/53.)));
  if(y>h-11.&&a==2.)put(night);
  if(abs(y-h+10.)<.6&&a==2.&&sin(t*4.+j)>0.)put(white);
  if(y>h){
   put(i==0?0xaa55aa:i==1?violet:i==2?night:ink);
   if(a<2.)put(i<2?pink:blue);
   if(mod(y,5.)<2.&&mod(a,5.)<3.&&a>2.&&rnd(V(floor(X/5.),floor(y/5.)))>.34)put(i<2?cream:i==2?aqua:pink);
   if(y-h<2.)put(coral);
   if(i==2&&a>4.&&a<13.&&y-h<32.){
    put(a<6.||a>11.||mod(y-floor(h),7.)<2.?pink:0xaa0055);
   }
  }
 }
 float h=61.+floor(8.*sin(x*.019));
 if(y>=h&&y<h+11.)put(y==h?pink:y<h+3.?blue:ink);
 if(y>=h+11.&&mod(x,71.)<9.)put(night);
 if(y>=h+3.&&y<=h+8.&&mod(x,12.)<2.)put(violet);
 if(y==h+10.)put(blue);
 V q=V(mod(x-floor(t*92.),405.)-160.,y-h+10.);
 if(box(q,62,9)&&abs(q.x)<62.-abs(q.y)*.87){
  put(q.y< -7.?white:q.y<3.?aqua:q.y<7.?coral:night);
  if(q.y<2.&&q.y> -6.&&mod(q.x,13.)>2.)put(night);
 }
 for(int i=0;i<7;i++){
  float j=float(i);
  V a=p-floor(V(mod(293.*hash(j)+t*(31.+j*8.),308.)-148.,-76.+j*17.+6.*sin(t+j)));
  if(box(a,7,2)||box(a+V(-1,2),3,2))put(gold);
  if(a.x<0.&&a.x> -26.&&abs(a.y)<1.)put(aqua);
 }
}
void space(){
 float n=fb((p+V(floor(t*2.),0))*.032);
 put(n>1.23?violet:n>1.?0x0000aa:night);
 if(rnd(p)>.978)put(sin(t*3.+x)>0.?white:0xaaaaff);
 for(int i=0;i<11;i++){
  float j=float(i);
  glint(p-floor(V(hash(j),hash(j+11.))*V(256,192)-V(128,96)),2.+2.*sin(t*4.+j));
 }
}
void planet(V q,float r,bool ring,int hue){
 V a=rot(.36)*q;
 float d=length(a*V(1.,3.8))/r;
 float m=length(q)/r;
 bool belt=ring&&d>1.23&&d<2.1&&abs(d-1.48)>.05;
 if(belt)put(d>1.88?pink:d>1.57?gold:cream);
 if(m<1.){
  float z=sqrt(1.-m*m);
  float u=(a.x-a.y)*.4/r+z;
  float f=sin((a.y/r+.14*z)*21.+ns(a*.08+V(t,0))*3.);
  put(u<.18?night:u<.44?violet:f<-.38?ruby:f<.37?hue:f<.81?0xffaa55:cream);
  if(m>.94&&a.y<0.)put(aqua);
 }
 if(belt&&a.y>0.)put(d>1.88?pink:d>1.57?gold:cream);
}
void comet(V q){
 V a=rot(.53)*q;
 if(a.x>0.&&a.x<96.&&abs(a.y)<4.*(1.-a.x/96.)){
  put(abs(a.y)<1.?aqua:blue);
  if(rnd(floor(a))<a.x*.009)put(violet);
 }
 glint(q,8.);
}
void planets(){
 space();
 comet(p-floor(V(121.-t*51.,-94.+t*29.)));
 planet(p-V(-79.,-41.+floor(5.*sin(t))),36.,true,pink);
 planet(p-V(89.,59.+floor(5.*cos(t))),26.,false,coral);
 for(int i=0;i<15;i++){
  float j=float(i);
  V a=rot(.26)*p;
  float h=j*2.4+t*(.4+.29*hash(j));
  V q=a-V(112.*cos(h),67.*sin(h));
  if(length(q)<2.+4.*hash(j))put(q.y<0.?mint:blue);
 }
 V q=rot(-.47)*(p-V(73.-6.*t,-49.+6.*sin(t)));
 if(oval(q,12,5)||box(q,3,11))put(white);
 if(box(q,2,8))put(blue);
 if(oval(q+V(6,1),3,2))put(teal);
 if(q.x>4.&&q.x<10.&&abs(q.y)<6.)put(coral);
 if(q.x>9.&&q.x<21.+sin(t*23.)*3.&&abs(q.y)<3.)put(gold);
}
void galaxy(){
 space();
 V a=rot(.38)*p;
 a.y*=1.52;
 float h=atan(a.y,a.x)+t*.43+length(a)*.056;
 float d=length(a);
 float f=cos(h*3.)+fb(rot(t*.12)*a*.092)*1.9-d*.017;
 if(f>.22)put(f<.68?violet:f<.99?0xaa55ff:f<1.3?pink:f<1.63?0xffaaaa:cream);
 if(rnd(p)>.94&&f>.31)put(white);
 for(int i=0;i<22;i++){
  float j=float(i),r=35.+j*4.;
  float u=j*TAU/3.-r*.056-t*.43;
  V q=rot(-.38)*(V(cos(u),sin(u)/1.52)*r);
  glint(p-floor(q),3.+2.*sin(t*3.+j));
 }
}
void world(int i){
 if(i==0)garden();
 if(i==1)ocean();
 if(i==2)cells();
 if(i==3)city();
 if(i==4)planets();
 if(i==5)galaxy();
}
void main(){
 int tick=(frame+2880)%2880;
 int stage=tick/480;
 float time=float(tick%480)/60.;
 V uv=screen;

 for(int layer=0;layer<4;layer++){
  int i=(stage+layer)%6;
  t=time-float(layer)*8.;
  float dive=S(3.2,8.,t);
  float radius=22.+1.5*sin(t*2.)+318.*pow(dive,3.);
  float size=mix(.24,1.,S(3.4,7.9,t));
  p=floor(uv+.5);
  x=p.x;y=p.y;
  V a=uv/radius;
  float r=length(a);
  // Recurse in screen space. At the handover the next layer has
  // unit magnification and the old rim is outside the visible area.
  if(r>1.||layer==3){
   world(i);
   if(dive>.12&&r<1.8){
    float ray=atan(a.y,a.x)*18.;
    float streak=fract(r*1.9+hash(floor(ray))*3.-t*3.);
    if(fract(ray)<.14&&streak<.25*dive)put(white);
   }
   break;
  }
  float phase=atan(a.y,a.x)+t;
  float plasma=sin(6.*phase+r*18.)+sin(5.*phase-t*7.+r*29.);
  if(r>.88){
   put(r>.965?night:r>.928?white:plasma>.6?pink:aqua);
   break;
  }
  if(length(a+V(.43,.48))<.145*(1.-dive*.83)||length(a+V(.19,.67))<.055*(1.-dive*.83)){
   put(white);break;
  }
  if(r>.71&&plasma>1.1){put(mint);break;}
  uv=uv/size*(1.+.14*r*r*(1.-dive));
 }
 color=vec4(round(clamp(c,0.,1.)*3.)/3.,1.);
}
