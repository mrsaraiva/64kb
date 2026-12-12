layout(location=0)uniform int frame;
out vec4 color;
#define S smoothstep
#define V vec2
float t=float(frame)/60.;
V p=floor(gl_FragCoord.xy);
vec3 c;
float x=p.x,y=p.y;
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
vec3 mixc(int a,int b,float f){return mix(col(a),col(b),sat(f));}
void ink(int a){c=col(a);}
bool box(V a,float w,float h){return abs(a.x)<=w&&abs(a.y)<=h;}
bool oval(V a,float w,float h){V q=a/V(w,h);return dot(q,q)<=1.;}
float seg(V a,V b,V d){V u=d-b;return length(a-b-u*sat(dot(a-b,u)/dot(u,u)));}
float fb(V a){return ns(a)+.5*ns(a*2.21)+.25*ns(a*5.6)+.13*ns(a*13.);}
float ridge(float a){return fb(V(a,9));}
float dither=mod(x+y,2.)*.5;
float band(float f,float n){return floor(f*n+dither)/n;}
int region;
float clock;
float sunX;
vec3 horizon;
void sky(){
 int top[7]=int[](0x3454a3,0x255ca7,0x257bbe,0x463a84,0x291b60,0x100f38,0x315bbb);
 int low[7]=int[](0xffd79c,0xffeeaf,0xffc889,0xffac68,0xff7154,0xd0779d,0xffd694);
 int base[7]=int[](0x9683b1,0x84b2c9,0xb47889,0xad527a,0x662865,0x4e367a,0xad81b3);
 int lit[7]=int[](0xfff4d2,0xfffee0,0xffebac,0xffcc73,0xff9271,0x986594,0xffecb9);
 float sy[7]=float[](66.,25.,32.,79.,92.,42.,104.);
 sunX=(region==5?232.:region==6?105.:region==0?145.:80.)-clock*1.3;
 V sun=V(sunX,sy[region]-(region==6?clock*2.:0.));
 float l=length(p-sun);
 horizon=col(low[region]);
 float a=band(y/120.,28.);
 c=mixc(top[region],region==5?0x544399:region>=3?0xe87a98:0x6cd3e5,a);
 c=mix(c,horizon,S(49.,125.,y));
 if(region==5){
  V z=p+V(floor(t*2.),0);
  c+=vec3(.14,.08,.19)*S(.88,1.46,fb(z*.033))*(1.-S(2.,56.,abs(z.x+1.4*y-280.)));
  if(rnd(z)>.992&&y<96.)c+=.54+.34*sin(t*3.+x);
 }
 c+=vec3(.51,.29,.09)*sat(1.-l/89.)*sat(1.-l/89.);
 if(l<15.)ink(0xfffcd7);
 if(region==5&&length(p-sun+V(5,4))<14.&&l<15.)ink(0x44347a);
 for(int i=0;i<2;i++){
  float k=float(i);
  V q=p+V(floor(t*(3.+3.*k)),67.*k);
  float h=y-52.-34.*k-18.*sin(q.x*.024+k*4.);
  float v=fb(q/V(38.,22.))+.08*ns(q*.5)-max(-h*.029,h*.13);
  float f=1.01-.17*k;
  if(v>f&&!(region==5&&l<16.)){
   float m=ns((q+V(2,4))/V(38,22))+.19*ns(q/7.);
   vec3 b=mixc(lit[region],base[region],band(.31+h*.026+m*.61,4.));
   if(v<f+.078&&h<2.)b=col(lit[region]);
   c=mix(c,b,.84+.16*k);
  }
 }
 if(region!=5)c+=vec3(.069,.042,.011)*max(0.,sin((x-sunX)/(abs(y-sun.y)+45.)*15.))*sat(1.-l/130.);
}
// Ripples are one scanline high. Widen the flecks close to the lens.
void water(float h,int farC,int nearC){
 float d=y-h;
 if(d<0.)return;
 V q=V(x+floor(4.*t)+floor(3.*sin(y*5.+t*3.)),y);
 float r=ns(q/V(9.+d*.08,.53));
 c=mixc(farC,nearC,band(d/88.,16.)+.22*(r-.5));
 if(r>.74)c=mix(c,horizon,.33);
 if(abs(x-sunX+sin(y*43.+t*2.)*7.)<4.+d*.34+21.*r&&r>.46)
 c=mix(c,horizon,r);
 if(r>.87)ink(0xfff7c1);
}
void house(V q,float w,int wall,int shade,int roof){
 float a=abs(q.x);
 if(a>w+2.||q.y< -5.||q.y>40.)return;
 if(q.y>=0.&&a<=w){
  ink(q.x>w*.45||q.y<2.?shade:wall);
  if(mod(floor(q.y),4.)==0.&&rnd(q)>.75)c*=.84;
  V u=V(mod(q.x+w,7.)-3.,mod(q.y,10.)-5.);
  if(box(u,1,2)&&a<w-1.)ink(u.y==2.?0xffefb4:0x2e2546);
  if(q.x< -w+1.)c*=1.2;
 }
 if(q.y<=0.&&q.y>=-3.+max(0.,a-w)){
  ink(q.y==0.?0x482440:roof);
  if(q.y< -2.)c+=.17;
  if(mod(q.x-q.y,3.)<1.)c*=.86;
 }
}
void sail(V q,float k){
 q/=k;
 if(abs(q.x)<11.-q.y&&q.y>=0.&&q.y<3.)ink(0x342844);
 if(abs(q.x)<.65&&q.y<0.&&q.y> -23.)ink(0x443452);
 if(q.y< -1.&&q.y> -21.&&q.x>=1.&&q.x<(q.y+21.)*.49)ink(0xfffed7);
 if(q.y< -1.&&q.y> -15.&&q.x<=-1.&&-q.x<(q.y+15.)*.52)ink(0xff7252);
}
void rio(){
 float pan=4.*clock+14.*max(clock-9.,0.);
 float u=x+floor(pan*.49);
 for(int i=0;i<3;i++){
  float k=float(i);
  float m=97.+k*8.-26.*ridge(u*.013+k*14.);
  if(y>m+18.)c=mixc(0x8999c2,0x4b70a1,k*.43);
 }
 water(113.,0x64c9cc,0x214283);
 float a=x+floor(pan)-254.;
 float z=fb(V(a,y)*V(.09,.03));
 float h=114.-69.*exp(-pow(abs(a/25.),2.65))-30.*exp(-sq((a+53.)/24.))-z*6.;
 if(y>=h&&y<=115.){
  float v=band(z*.33-.38*sin(a*.062)+.12*ns(V(a,y)*.62),5.);
  c=mixc(0x283562,0x8399ab,v);
  if(y-h<5.||y>97.-z*6.)c=mixc(0x1e4561,0x65ac83,v);
  if(y-h<1.6&&a<0.)ink(0xffdc93);
  if(y>=112.)ink(0x2c4775);
 }
 if(y>115.&&y<139.&&abs(a+21.)<65.+sin(y*39.+t)*13.)c*=vec3(.71,.82,.92);
 float wire=36.+max(-a,0.)*.39;
 if(a<=0.&&a> -90.&&abs(y-wire)<.56)ink(0x342947);
 V tram=V(a+78.-mod(floor(t*5.),76.),y-floor(wire));
 if(box(tram-V(0,3),3,2))ink(tram.y<4.?0x412542:0xe34a38);
 if(abs(a)<6.&&y>34.&&y<42.)ink(y<37.?0xfff1b3:0x282b4c);
 for(int i=0;i<6;i++){
  float k=float(i);
  sail(V(mod(x-floor(5.*t+k*67.),390.)-25.,y-122.-floor(hash(k)*25.)),.28+.08*k);
 }
 for(int i=0;i<6;i++){
  float k=float(i),w=6.+2.*k;
  float r=x+floor(pan*(1.23+.4*k))+k*77.;
  float id=floor(r/(2.*w))+k*103.;
  float v=hash(id);
  float H=100.+k*16.+min(61.,.31*(x+pan))-v*22.+6.*sin(id*3.);
  V q=V(mod(r,2.*w)-w,y-floor(H));
  if(q.y< -3.&&q.y> -11.&&q.x>0.&&q.x<6.)ink(q.y< -9.?0x333258:0x517694);
  int walls[6]=int[](0xffb247,0xff7545,0x45c4b9,0xf65a60,0xffdf9f,0x7382d1);
  house(q,w,walls[int(hash(id+7.)*6.)],0xa34b62,0xb83c37);
 }
 float Y=y-174.-max(x-82.+max(pan-37.,0.)*4.,0.)*.42;
 if(Y>=0.){
  ink(Y<2.?0xffdb81:Y<6.?0xd7744c:Y<11.?0x702a46:0x442441);
  if(Y>12.&&mod(Y,7.)<1.)c*=.71;
  if(Y>13.&&mod(x+floor(Y/7.)*9.+floor(max(pan-37.,0.)*4.),18.)<1.)c*=.76;
 }
}
// A canopy is built up from overlapping, light-edged clusters.
void leaves(V a,float w,float h,int dark,int mid,int light){
 if(!box(a,w*1.3,h*1.3))return;
 float g=fb(a*.17),d=length(a/V(w,h))-.35*(g-.9);
 if(d>1.)return;
 float f=g-.48*a.y/h-.24*a.x/w+.24*rnd(a);
 ink(f>1.48?light:f>1.?mid:dark);
 if(d>.91&&a.y<0.&&f>1.)c+=.12;
}
// A bank of scalloped clouds, painted from back to front.
void bank(){
 if(region==5)return;
 float a=x+floor(t*4.);
 float h=y-81.-14.*sin(a*.022);
 if(h< -57.||h>18.)return;
 float r=mod(a,132.)-66.;
 float J=fb(floor(V(a,y))*.22);
 float f=100.;
 for(int i=0;i<6;i++){
  float j=float(i);
  V z=V(mod(r+47.-j*18.+66.,132.)-66.,h+7.+17.*sin(j*.72));
  f=min(f,length(z*V(.88,1.))-13.-6.*cos(j*6.84));
 }
 f+=1.7-2.8*J;
 if(f>0.||h>9.+4.*sin(a*.06))return;
 vec3 high=col(region<3||region==6?0xfff9da:0xffad74);
 vec3 low=col(region<3||region==6?0x948fb9:0x823769);
 float v=.64+.014*h-.34*ns(V(a,y)*.13)+.12*J;
 vec3 b=mix(high,low,sat(band(v,5.)));
 if(f> -2.&&h< -7.)b=high;
 c=mix(c,b,.78);
}
void terrace(float pan){
 V q=p+V(floor(max(pan-37.,0.)*4.),0);
 if(q.x>101.)return;
 if(abs(q.x-13.)<2.&&q.y>67.&&q.y<175.)ink(0x352242);
 if(q.y>72.&&q.y<95.&&mod(q.y,6.)==0.&&abs(q.x-13.)<(q.y-64.)*.45)ink(0x32213c);
 float line=118.+.68*q.x-.0035*q.x*q.x;
 if(q.x<88.&&abs(q.y-line)<.74)ink(0x321938);
 if(q.x>=88.-1.&&q.x<=89.&&q.y>139.&&q.y<179.)ink(0x44203c);
 V a=V(q.x-34.,q.y-floor(line));
 a.x+=floor(2.*sin(t*4.+a.y*.2));
 if(abs(a.x)<13.&&a.y>=0.&&a.y<18.){
  ink(a.x<0.?0x1f8caa:0x2e718c);
  if(a.y==2.||a.y==15.)ink(0xffe490);
 }
 if(abs(a.x+29.)<9.&&a.y>=0.&&a.y<23.)ink(mod(a.x,4.)<1.?0xffbf99:0xfffacc);
 if(q.x<=88.&&q.y>=167.&&q.y<=173.)ink(q.y<=168.?0xffb451:0x9f4544);
 if(q.x<32.){
  if(abs(q.x-14.)<10.-.25*(q.y-160.)&&q.y>=158.&&q.y<174.)ink(q.x<13.?0xf27336:0xc6382b);
  leaves(q-V(8,153),11.,8.,0x163942,0x308349,0x93c949);
  if(oval(q-V(11,147),3,3))ink(0xfe4641);
 }
}
void tree(V q,float size,bool gold){
 V a=q/size;
 if(!box(a,68,110))return;
 int D=gold?0xa1372b:0x182744,M=gold?0xf57b1e:0x126251,L=gold?0xffda30:0x63ab50;
 float v=a.x+6.*sin(a.y*.095);
 if(abs(v)<6.+a.y*.046&&a.y<=0.&&a.y> -57.)ink(v< -1.?0x994236:0x452039);
 for(int i=0;i<7;i++){
  float k=float(i);
  V b=V((k-3.)*13.,-76.+sq(k-3.)*2.2+sin(k*8.)*8.);
  V elbow=V(b.x*.72,-40.+k);
  if(seg(a,V(-2,-28),elbow)<3.||seg(a,elbow,b)<2.)ink(0x452039);
 }
 for(int i=0;i<7;i++){
  float k=float(i);
  V b=V((k-3.)*13.,-76.+sq(k-3.)*2.2+sin(k*8.)*8.);
  leaves(floor((a-b)+V(sin(t*2.+k)*1.4,0)),19.,15.,D,M,L);
 }
}
void church(V a){
 float u=abs(a.x);
 if(u>32.||a.y>1.)return;
 if(a.y> -35.+u*.52&&u<27.)ink(u>24.?0xad573c:0xffefc7);
 if(abs(a.y+35.-u*.52)<1.6)ink(0x98403b);
 if((a.y> -16.&&a.y<0.&&u<=5.)||oval(a+V(0,15),5,5))ink(u<4.?0x472139:0xcb824e);
 if(length(a+V(0,26))<4.)ink(length(a+V(0,26))<3.?0x387da0:0xd56634);
 if(u>=14.&&u<=28.&&a.y> -45.)ink(u>=26.?0xc17a58:u==15.||u==24.?0xd57738:0xffecbe);
 float b=abs(u-21.);
 if(b<9.&&(abs(a.y+24.)<2.||abs(a.y+44.)<2.||a.y==0.))ink(0x9f4434);
 if(b<3.&&abs(a.y+34.)<5.)ink(0x472139);
 if(b<3.&&abs(a.y+15.)<4.)ink(0x377597);
 if(b<9.&&a.y< -45.&&a.y>=-58.+b*1.46)ink(u<21.?0x537695:0x364260);
 if((b==0.&&abs(a.y+59.)<5.)||(b<3.&&a.y== -61.))ink(0x623143);
}
void interior(bool gold){
 float m=clock*(gold?33.:21.);
 for(int i=0;i<5;i++){
  float k=float(i),a=x+floor(m*(.11+k*.085));
  float h=108.+12.*k-(gold?24.:43.)*ridge(a*.008+k*6.);
  if(gold)h+=floor(4.*sin(a*.02))*3.;
  if(y>h){
   c=mixc(gold?0xe69174:0x73adc7,gold?0x9c394c:0x235d60,k*.23);
   if(k>1.&&fb(V(a,y)*.14)>1.07)c+=vec3(.045,.06,.01);
   if(y<h+2.)c+=.08;
  }
 }
 if(!gold){
  float X=x+floor(m*.81);
  for(int i=0;i<3;i++){
   float k=float(i),u=X+9.*k;
   float Y=127.+k*23.+18.*cos(X*.025);
   if(y>=Y)c=mixc(0x387450,0xacc547,ns(V(X,y)*.085));
   V q=V(mod(u,24.)-12.,y-floor(Y-11.*hash(floor(u/24.))));
   house(q,11.,0xffe0a6,0x9983a0,0xda522e);
   if(i==0){
    if(y>123.&&abs(X-270.)<34.)ink(abs(X-270.)<12.+.35*(y-124.)?(mod(y,3.)<1.?0xa25846:0xe7ae67):0x814136);
    church(V(X-270.,y-124.));
   }
  }
 }
 float r=(x-160.)/max(12.,y-104.);
 V field=rot(.28*sin(clock*.49))*V(64.*r,8900./max(12.,y-104.))+V(m,m*.5);
 float n=fb(floor(field)*V(.044,.13));
 if(y>160.+sin((x+m)*.025)*15.-n*6.){
  c=mixc(gold?0xb74726:0x156149,gold?0xffe665:0xd1df50,band(n-.39,5.));
  if(fract(field.y*.049)<.05)c*=.81;
 }
 for(int i=0;i<4;i++){
  float k=float(i);
  tree(V(x+floor(m)-k*171.-56.,y-166.-19.*sin(k*8.)),gold?.74+.41*hash(k):.45,gold);
 }
 if(gold)tree(V(x+floor(m*1.46)-390.,y-214.),1.61,true);
 for(int i=0;i<2;i++){
  float u=x+floor(m*(1.6+float(i)*.51)),a=mod(u,37.)-18.;
  leaves(V(a,y-213.-14.*sin(floor(u/37.))),26.,21.,0x132739,gold?0x983934:0x10544b,gold?0xff9026:0x68af41);
 }
 for(int i=0;i<42;i++){
  float k=float(i);
  V a=p-floor(V(mod(396.*hash(k)-t*(32.+k),355.),mod(307.*hash(k+3.)+36.*sin(k+t*1.9)+t*12.,235.)));
  if(box(a,1,0)||box(a+V(1,1),0,0))ink(gold?0xffdc2c:0xfffcdb);
 }
}
void bird(V a,float k,float s,bool macaw){
 a/=s;
 float f=sin(t*5.+k*24.);
 float d=abs(a.x);
 if(abs(a.y-(f*1.3-.25)*d+.048*d*d)<1.6-.10*d&&d<11.)ink(macaw?(d<6.?0xf02d22:0x1555aa):0x29234a);
 if(macaw){
  if(oval(a,6,2))ink(0xff351e);
  if(oval(a-V(4,-1),2,1.6))ink(0xffd65d);
  if(seg(a,V(-3,1),V(-16,4))<1.1)ink(0x235acf);
 }
}
void palm(V a,float s);
void wetlands(bool jungle){
 float m=clock*(jungle?26.:18.);
 for(int i=0;i<4;i++){
  float k=float(i),u=x+floor(m*(.13+k*.14));
  float h=104.-(jungle?33.:12.)*ridge(u*.015+4.*k)+k*11.;
  if(y>h)c=mixc(jungle?0x944477:0xbd6174,0x281d4d,.3*k+.08*ns(V(u,y)*.2));
 }
 water(124.,jungle?0xc15b78:0xff9061,jungle?0x24163b:0x24417b);
 for(int i=0;i<10;i++){
  float k=float(i),u=x+floor(m*.71)-64.*k;
  V a=V(u,y-126.);
  if(abs(u)<58.&&y>126.&&y<169.-abs(u)*.54&&ns(V(u*.05,y*4.+floor(3.*t)))>.28)c*=vec3(.52,.49,.79);
  if(jungle||i%3!=1)tree(a,jungle?.57+.28*hash(k):.24+.22*hash(k),false);
  if(oval(a,51,3))ink(0x201e3f);
  leaves(a+V(13,3),27.,6.+hash(k)*9.,0x201e3f,0x4e3154,0xb25253);
 }
 for(int i=0;i<9;i++){
  float k=float(i);
  bird(p-floor(V(mod(63.*k+t*22.,430.)-42.,41.+sin(k*7.)*24.+k*3.+9.*sin(t+k))),k,jungle?1.:.48,jungle);
 }
 for(int i=0;i<39;i++){
  float k=float(i),s=.24+.027*k;
  V a=p-floor(V(mod(hash(k)*561.-m*s,420.)-40.,145.+2.*k+sin(t*2.+k)));
  if(jungle||i%3==0){
   if(oval(a,19.*s,5.*s))ink(0x16263f);
   a.y+=2.;
   if(oval(a,18.*s,5.*s)&&a.x> -abs(a.y)*6.)ink(a.y< -2.?0xf6ab59:0x198164);
   if(i%4==0&&oval(a+V(2,5),5,3))ink(a.y< -5.?0xffecba:0xf15b84);
  }else if(i%5==1){
   if(a.y<0.&&a.y> -19.&&(a.x==1.||a.x==4.))ink(0x431d3d);
   if(oval(a+V(0,19),11,6))ink(a.y< -21.?0xfff3cc:0xf08e9b);
   if(oval(a+V(4,18),7,4))ink(0xc54160);
   float b=3.*sin(k+t);
   if(seg(a,V(7,-20),V(11+b,-36))<1.7||oval(a-V(12+b,-36),4,3))ink(0xffe4ba);
   if(oval(a-V(18+b,-36),4,1))ink(0x381d38);
  }
 }
 if(jungle){
  for(int i=0;i<5;i++){
   float k=float(i),v=x+floor(m*1.22)-k*132.;
   palm(V(v,y-143.),.74);
   leaves(V(v+13.,y-128.),46.,21.,0x131c37,0x184043,0x30745b);
  }
  tree(V(x+floor(m*1.6)-393.,y-226.),2.02,false);
  for(int i=0;i<6;i++){
   float u=x+floor(m*2.)-float(i)*169.;
   leaves(V(u,y-209.),84.,39.,0x111331,0x123947,0x217363);
   leaves(V(u,y+23.),95.,46.,0x171737,0x135050,0x18836c);
  }
 }
}
void palm(V a,float s){
 a/=s;
 float b=a.x-13.*sin(a.y*.021);
 if(abs(b)<5.+.016*a.y&&a.y<0.&&a.y> -105.)ink(b< -1.?0xb74f37:mod(a.y+b*.5,6.)<2.?0x331d39:0x56203a);
 a+=V(12,104);
 for(int i=0;i<10;i++){
  float k=float(i);
  V v=rot((i<6?-.05-.61*k:.47+.71*(k-6.))+.04*sin(t*2.+k))*a;
  float h=abs(v.y+.008*v.x*v.x*(k<3.?1.:-1.));
  if(v.x>0.&&v.x<64.&&h<(6.+2.*sin(v.x*2.+v.y))*sin(.049*v.x)+1.)ink(h<2.?0x163344:i%2==0?0x1a7255:0x134553);
 }
}
void coast(bool night){
 float m=night?clock*17.:min(clock,7.)*12.+17.*S(7.,11.,clock);
 water(111.,night?0x7675c9:0x69dcca,night?0x151549:0x0979a1);
 if(night){
  for(int i=0;i<6;i++){
   float k=float(i),a=x+floor(m*(.15+.16*k))+115.*k;
   float b=sin(a*.019)+.33*sin(a*.043);
   float h=103.+k*21.+(7.+2.*k)*b;
   if(y>=h){
    float f=cos(a*.019)+.75*cos(a*.043);
    c=mixc(0x3b367f,0xffd1c6,band(.51+.46*f-.013*(y-h),7.));
    if(y-h<1.9)ink(0xffe6d3);
   }
   V pool=V(mod(a+106.,331.)-165.,y-114.-k*21.);
   if(oval(pool,61.,7.)){
    float ripple=ns(V(a*.044,y*4.+floor(t*3.)));
    c=mixc(0x202259,0x32baca,.55+ripple*.64-.09*abs(pool.y));
    if(ripple>.77||pool.y< -5.)ink(0x99eeeb);
   }
  }
  V a=p-V(mod(130.*(clock-7.),2000.),29.+37.*(clock-7.));
  if(a.x<0.&&a.x> -73.&&abs(a.y-a.x*.285)<1.)c+=sat(1.+a.x/73.);
 }else{
  sail(p-floor(V(35.+clock*2.,128.+sin(t*3.))),.68);
  sail(p-floor(V(210.-clock*2.,137.+sin(t*2.))),1.12);
  float dx=x+floor(m);
  float h=161.+11.*sin(dx*.017)+5.*sin(.05*dx+t*1.6)+ns(V(dx*.2,t))*4.;
  float r=y-h;
  if(r> -3.&&r<1.+rnd(p)*4.)ink(0xfffecd);
  if(r>1.)c=mixc(0xff9c66,0xffe294,band((r+ns(V(dx,y)*V(.04,.11))*14.)*.049,5.));
  if(r>16.&&rnd(V(dx,y))>.989)ink(0xdb734d);
  if(r>0.&&r<4.)ink(0xfffbcb);
  palm(V(dx-56.,y-197.),1.21);
  palm(V(dx-388.,y-206.),1.44);
  palm(V(dx-422.,y-206.),1.);
  for(int i=0;i<10;i++){
   float u=dx-float(i)*31.;
   if(i<3||i>=5)leaves(V(u+(i<3?0.:-191.),y-225.),39.,23.,0x182740,0x136451,0x50a24d);
  }
 }
}
// Local coordinates are measured from the feet. The boy faces left.
void child(V q,bool boy,float stepX,float reach){
 float b=abs(stepX);
 if(!box(q,29,48))return;
 if(oval(q-V(4,0),17,2))c*=vec3(.81,.59,.69);
 q.y+=floor(2.*b);
 for(int i=0;i<2;i++){
  float j=float(2*i-1);
  V shoe=V(j*(4.+stepX*6.),-1.-max(0.,j*stepX)*4.);
  if(seg(q,V(j*3,-13),shoe)<2.)ink(i==0?0x883439:0xc65836);
  if(box(q-shoe-V(1,0),3,1))ink(boy?0x53263d:0xffe8a1);
 }
 if(box(q+V(0,12),6,3))ink(0x273258);
 if(seg(q,V(1,-22),V(-10,-16.-stepX*8.))<2.)ink(0xb14f36);
 if(q.y>=-26.&&q.y<=-12.&&abs(q.x)<5.+(q.y+26.)*(boy?.09:.24)){
  ink(boy?(q.x<0.?0x137094:0x31d2bd):(q.x<0.?0xf06524:0xffbf26));
  if(q.y== -13.||q.y== -22.)ink(0xfff5c0);
 }
 V arm=V(14,-29.+reach);
 if(seg(q,V(4,-23),arm)<1.9||oval(q-arm,2,2))ink(0xe07a40);
 if(oval(q+V(-4,23),3,3))ink(boy?0x36d4bb:0xffea81);
 q.y+=33.;
 if(!boy){
  V puff=q+V(12,4.+floor(2.*sin(t*4.)));
  if(oval(puff,8,8)||oval(puff+V(5,3),5,4))ink(puff.y< -4.?0x63304a:0x301937);
  if(oval(q+V(8,5),2,5))ink(0xff3933);
 }
 if(oval(q,9,9))ink(0x281531);
 if(oval(q-V(2,1),7,7)||box(q-V(9,1),1,1))ink(q.y>4.?0xc45a33:0xf0924d);
 if(oval(q+V(3,3),8,6)||oval(q+V(-4,6),5,3)||box(q+V(6,0),2,5))ink(q.y< -6.?0x622e41:0x301735);
 if(oval(q+V(3,-2),2,2))ink(0xd66238);
 if(q.x==6.&&abs(q.y)<2.&&mod(t,3.)>.16)ink(0x281531);
 if(q.y==3.&&q.x==4.)ink(0xff4f30);
 if(boy&&(oval(q+V(1,6),9,4)||box(q-V(6,-4),7,1)))ink(q.y< -6.?0xffc426:0xf35324);
}
void story(){
 float lift=S(2.,6.,t),snap=S(9.,10.,t),land=S(80.,85.,t),up=S(87.,88.6,t);
 float walk=S(83.,87.,t);
 float retreat=floor(max(0.,4.*t+14.*max(t-9.,0.)-37.)*4.);
 V girl=V(54.-retreat,174.);
 float arm=floor(sin(t*3.)*2.+11.*S(9.,9.7,t));
 V boy=V(352.-floor(164.*walk),201.);
 if(t<12.)child(p-girl,false,0.,arm);
 float run=sin(t*15.)*S(83.,83.5,t)*(1.-S(86.,87.,t));
 if(t>82.)child((p-boy)*V(-1,1),true,run,10.-up*11.);
 V k=V(163.+31.*sin(t*.64)+11.*sin(t*1.7),53.+16.*sin(t*.82)+9.*cos(t*1.5));
 k=mix(V(112.+lift*63.+sin(t*2.)*8.,101.-lift*62.+sin(t*3.)*6.),k,snap);
 k=mix(k,V(162.,182.-18.*up),land);
 k=floor(k);
 if(t>9.&&t<9.6){
  for(int i=0;i<9;i++){
   float k0=float(i);
   V a=rot(.698*k0)*(p-V(134,84));
   if(abs(a.y)<1.&&abs(a.x-9.-(t-9.)*46.)<6.-10.*(t-9.))ink(0xfff7ae);
  }
 }
 if(t<10.){
  V a=girl+V(14,-29.+arm);
  float h=sat((x-a.x)/(k.x-a.x));
  if(h>0.&&h<1.&&abs(y-mix(a.y,k.y,h)-(14.+sin(t*3.)*5.)*h*(1.-h)-(h<.58?snap*h*103.:-snap*(1.-h)*97.))<.78&&(t<9.||h<.58*(1.-snap)||h>.58+snap*.8))ink(0xfff6c9);
 }
 float angle=mix(.34+.31*sin(2.76*t)+.17*sin(t*4.),1.23-up*.89,land);
 V r=rot(angle)*(p-k);
 float scale=1.-.24*S(10.,16.,t)+.24*land;
 r/=scale;
 V last=V(0,16);
 for(int i=1;i<=14;i++){
  float h=float(i)/14.;
  V a=V(-48.*h+sin(t*5.-9.*h)*h*8.,16.+22.*h+sin(11.*h-t*4.)*h*10.);
  V beach=V(-21.*h-4.*sin(h*7.),15.+22.*h-4.*sin(h*4.));
  a=mix(a,rot(angle)*beach,land);
  if(seg(r,last,a)<.91)ink(0x7d1838);
  if(i%2==0&&abs(r.x-a.x)+abs(r.y-a.y)<3.9)ink(i%4==0?0xffde24:0xf92727);
  last=a;
 }
 float e=abs(r.x)/13.+abs(r.y)/(r.y<0.?12.:18.);
 if(e<=1.12){
  ink(r.x*r.y>0.?(r.x>0.?0xc30b39:0xff2632):(r.x>0.?0xffe72c:0xff9421));
  if(e>.96)ink(0x7f163e);
  if(e>.84&&e<=.96||abs(r.x)<.72||abs(r.y)<.72)ink(0xfffcd5);
  if(e<.26)ink(0x1c568f);
 }
}
// Eight 5 by 7 letters in column order.
void title(){
 int glyph[40]=int[](126,9,9,9,126,62,65,81,33,94,63,64,64,64,63,126,9,9,9,126,127,9,25,41,70,127,73,73,73,65,127,64,64,64,64,126,9,9,9,126);
 for(int i=0;i<2;i++){
  V a=p-V(66,32)-V(2,3)*(1.-float(i));
  ivec2 q=ivec2(floor(a/4.));
  if(q.x>=0&&q.x<47&&q.y>=0&&q.y<7&&q.x%6!=5&&t>88.5+float(q.x/6)*.12&&((glyph[q.x/6*5+q.x%6]>>q.y)&1)==1)ink(i==0?0x48205c:q.y<4?0xfffaca:0xffcb55);
 }
}
void main(){
 float times[7]=float[](0.,15.,27.,39.,51.,64.,79.);
 region=0;
 float bleed=0.;
 for(int i=1;i<7;i++){
  float d=t-times[i]+.8-x/210.+.36*(fb(p*.035)-1.);
  if(d>=0.)region=i;
  bleed=max(bleed,1.-S(.01,.21,abs(d)));
 }
 clock=t-times[region];
 sky();bank();
 if(region==0){rio();terrace(4.*clock+14.*max(clock-9.,0.));}
 else if(region<=2)interior(region==2);
 else if(region<=4)wetlands(region==4);
 else coast(region==5);
 c=mix(c,col(0xffefd1),bleed);
 story();
 if(t>88.)title();
 if(t<4.){
  float m=dot(c,vec3(.29,.58,.13));
  float trail=x*.007+y*.002+ns(p*.09)*.18;
  vec3 paper=col(0xfff3d6)-.05*rnd(p);
  vec3 line=paper*(.4+.6*m-.28*step(.18,abs(dFdx(m))+abs(dFdy(m))));
  c=mix(mix(paper,line,S(trail*.44,trail*.44+.11,t)),c,S(trail+.83,trail+1.23,t));
 }
 color=vec4(round(clamp(c,0.,1.)*31.)/31.*S(0.,.36,t)*(1.-S(94.,95.98,t)),1);
}
