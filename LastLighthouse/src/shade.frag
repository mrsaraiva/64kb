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
// Ink, slate, indigo, lavender, surf and copper ramps.
const int sw[24]=int[](0x050621,0x101039,0x211956,0x3c2870,
 0x5d418c,0x9163aa,0xd391c1,0xffced2,
 0x0a1b48,0x12346b,0x1f5395,0x317bc3,
 0x50ade1,0xa2e7ff,0xfffce6,0xffea8a,
 0xffb13c,0xed592e,0x9d2c3c,0x542042,
 0x362349,0x604260,0xab6a79,0xff986c);
int I=0;
const int bayer[16]=int[](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
float D=float(bayer[int(mod(x,4.))+4*int(mod(y,4.))])/16.;
float flash;
bool box(V a,float w,float h){return abs(a.x)<=w&&abs(a.y)<=h;}
bool disk(V a,float r){return dot(a,a)<=r*r;}
float seg(V a,V b,V d){V u=d-b;return length(a-b-u*sat(dot(a-b,u)/dot(u,u)));}
float fog(V a){return ns(a)+.5*ns(a*2.4)+.24*ns(a*5.8)+.12*ns(a*15.);}
float envelope(float a){return max(0.,1.-abs(t-a)*2.6);}
void sky(float H){
 V u=V(x+floor(t*12.),y);
 float h=y/H;
 float v=fog(u/V(58,18)+V(0,t*.055));
 float m=length(p-V(67,66));
 float dawn=S(53.,61.,t);
 float b=h*(3.7+3.5*dawn)+1.6*sat(1.-m/69.)-1.8*v+flash*3.2;
 I=int(clamp(floor(1.+b+D*.47),1.,7.));
 if(m<24.)I=m>23.?6:(ns(p*.1)>.69?7:14);
 if(v>.97+dawn*.23&&h<.93){
  I=int(clamp(floor(b+1.3+D*.38),0.,5.));
  if(v<1.04)I=min(7,I+2);
 }
 if(y>H-19.+floor(fog(V(x/29.,5))*14.))I=2;
 if(flash>.45){
  float j=100.+34.*sin(floor(t+.5)*5.)+y*.23+17.*(fog(V(y*.05,5.))-1.);
  if(abs(x-j)<1.4||abs(x-j+abs(y-49.)*.64)<.8&&y>49.&&y<92.)I=14;
 }
}
float swell(float a,float k){
 return (sin(a*.091+k*17.+t*2.5)*2.7+sin(a*.19+k*3.+t*3.1)+sin(a*.027+k+t)*3.)*(.3+.7*k);
}
void sea(float H){
 if(y<H-5.)return;
 float d=(y-H)/(240.-H);
 float r=ns(V((x+floor(t*24.))*.065,y*.84));
 if(y>=H){
  I=d<.26?10:d<.55?9:8;
  if(r>.64)I++;
  if(abs(x-67.+25.*sin(y*3.+t))<10.+d*30.&&r>.52)I=r>.71?13:5;
 }
 for(int i=0;i<11;i++){
  float k=float(i)/10.;
  float Y=y-H-k*k*(247.-H)-swell(x,k);
  if(Y>=0.&&Y<2.+k*11.){
   float a=ns(V((x+floor(t*23.))*.054,k*91.));
   I=Y<1.6&&a>.47?(a>.68?13:11):Y<3.+k*4.?8:9;
   if(a<.32&&Y>2.)I=1;
  }
 }
}
void rain(float power){
 for(int i=0;i<2;i++){
  float k=float(i);
  V a=p-V(0,floor(t*(169.+105.*k)));
  a.x+=floor(y*.38);
  V cell=V(11.+k*5.,21.+k*12.);
  V b=mod(a,cell);
  float v=rnd(floor(a/cell));
  if(b.x==floor(v*cell.x)&&b.y<4.+k*4.&&v<power*.46&&I<12)I=i==0?10:12;
 }
}
void cliff(V a){
 float z=fog(a*.067);
 float d=a.y-abs(a.x)*.56+z*10.;
 if(d<0.)return;
 float m=ns(floor(a*V(.11,.045)+a.y*.014));
 I=d<2.?12:d<5.?10:m>.66?2:1;
 if(d>6.&&(m<.43||z<.8))I=0;
 if(d>8.&&fract(a.x*.12+a.y*.05)<.14)I=0;
}
// Lantern gallery, iron railing, arched windows and a tapered stone shaft.
void tower(V a,bool live){
 float u=abs(a.x);
 float w=11.+.083*a.y;
 if(a.y>9.&&a.y<114.&&u<=w){
  float m=a.x/w;
  int b=m<-.84?13:m<-.44?12:m<.14?11:m<.58?9:8;
  if(mod(a.y,6.)<1.||mod(a.x+floor(a.y/6.)*5.,11.)<1.)b-=1;
  I=b;
  if(mod(a.y-5.,49.)<17.)I=m<-.61?6:m<0.?18:19;
  if(u>w-1.)I=0;
  V q=V(a.x+4.,mod(a.y+10.,28.)-14.);
  if(box(q,3,5))I=0;
  if(box(q,2,4)&&q.x!=0.&&q.y!=0.)I=live?16:4;
  if(a.y>97.&&u<6.)I=u==5.?20:0;
 }
 if(box(a,12,10))I=u>=11.?0:live?15:9;
 if(box(a,10,8)&&mod(a.x+1.,6.)<2.)I=1;
 if(u<16.&&a.y>=-23.+u*.76&&a.y<=-10.)I=a.x< -4.?5:a.x<1.?3:1;
 if(box(a+V(0,25),1,5)||box(a+V(0,11),15,1))I=0;
 if(box(a-V(0,12),18,2)||abs(a.y-4.)<1.&&u<=19.||u<19.&&a.y>4.&&a.y<11.&&mod(a.x,6.)==0.)I=0;
 if(abs(a.y-10.)<1.&&u<=18.)I=11;
}
void liner(V a,float glow){
 float u=abs(a.x);
 if(a.y< -35.&&a.y> -58.&&a.x> -20.){
  float f=fog(V((a.x-t*21.)*.05,a.y*.21));
  if(abs(a.y+35.+a.x*.18+3.*sin(a.x*.18-t*2.))<f*5.)I=f>1.1?1:3;
 }
 if(a.y> -12.&&a.y<0.&&u<56.-a.y*.61){
  I=a.y< -10.?4:a.y> -4.?19:0;
  if(a.y== -7.&&mod(a.x,5.)<1.)I=glow>.35?16:3;
 }
 if(a.y<=-12.&&a.y> -25.&&u<38.+(a.y+12.)*.71){
  I=glow>.3?10:2;
  if(mod(a.y,5.)<2.)I=mod(a.x,4.)<3.?0:5;
 }
 for(int i=0;i<3;i++){
  V b=a+V(17.-16.*float(i),30.);
  b.x-=b.y*.13;
  if(box(b,4,6))I=b.y< -3.?0:18;
 }
 if(a.y< -12.&&a.y> -16.&&u>34.&&u<56.&&(mod(a.x,4.)<.8||a.y< -15.))I=1;
 if(a.y< -4.&&a.y> -11.&&abs(a.x+50.)<2.)I=13;
 if(abs(u-44.)<.8&&a.y< -12.&&a.y> -43.||abs(u-44.)<6.&&abs(a.y+36.)<.9)I=0;
 if(abs(a.y+42.-abs(u-44.)*1.29)<1.&&a.y< -12.)I=1;
}
void fleet(float H,float s){
 for(int i=0;i<30;i++){
  float j=float(i),k=floor(j/6.)*.25;
  float X=floor(16.+mod(j,6.)*37.+14.*sin(j*42.)-s*1.2);
  float Y=floor(H+7.+k*74.+9.*hash(j)+swell(X,k));
  if(abs(x-X)>16.||abs(y-Y)>28.)continue;
  float when=46.+4.*(1.62-atan(Y-61.,209.-X));
  float reveal=S(when-.24,when+.24,t);
  if(reveal<=D)continue;
  V a=rot(sin(t*2.+j)*.15)*(p-V(X,Y))/(.49+.54*k);
  float u=abs(a.x);
  if(a.y>=-4.&&a.y<1.&&u<8.-a.y*.76)I=a.y< -2.?18:0;
  if(abs(a.x)<.82&&a.y<=-4.&&a.y> -22.)I=0;
  if(a.y<=-5.&&a.y> -20.&&u>.8&&u<(20.+a.y)*(a.x<0.?.55:.34))I=a.x>0.?11:(i%3==0?15:13);
  if(disk(a+V(0,21),1.6))I=15;
  float ping=t-52.-hash(j)*6.;
  if(ping>0.&&ping<.8){
   V glint=(a+V(0,21))*(.7+abs(ping-.4)*4.);
   if(box(glint,1,7)||box(glint,7,1))I=14;
  }
  if(a.y>1.&&a.y<9.&&abs(a.x+sin(y*13.+t)*2.)<1.5&&D<.6)I=16;
 }
}
void wide(bool live){
 float H=141.;
 sky(H);
 sea(H);
 if(live){
  liner(rot(-.064+.026*sin(t*2.))*(p-V(88.,H+floor(2.*sin(t*2.)))),1.);

 }
 V a=p-V(209,61);
 float g=sat((t-46.)*2.);
 float angle=t<52.?tan(1.52-(t-46.)*.25):.39-.37*cos((t-52.)*1.04);
 float r=length(a);
 if(live&&a.x<=0.){
  float b=abs(a.y+a.x*angle)/(5.-a.x*.162);
  if(b<1.&&D<g*(.92-.61*b)&&I!=0)I=b>.88?16:(I>9?15:7);
 }
 if(live)fleet(H,t-46.);
 tower(a,live);
 cliff(p-V(213,175));
 if(live&&r<20.*g&&D<1.-r/22.)I=r<7.?14:15;
 if(live&&abs(a.y)<1.&&abs(a.x)<31.)I=14;
 if(!live||t>=55.){
  for(int i=0;i<4;i++){
   float j=float(i);
   V b=p-floor(V((live?t-56.:t)*24.+16.*j,90.+sin(t*2.+j)*5.-j*7.));
   if(abs(b.x)<6.&&abs(b.y-abs(b.x)*sin(t*6.+j)*.67)<1.)I=0;
  }
 }
 rain(live?max(.05,1.-(t-46.)*.097):.93);
}
// The keeper's boots, coat and hat share four walk poses.
void keeper(V v,float scale,float stepNo,bool lamp){
 V a=floor(v/scale);
 float walk=sin(floor(stepNo)*1.570796);
 float bob=mod(floor(stepNo),2.);
 if(!box(a,31,44))return;
 for(int i=0;i<2;i++){
  float j=float(2*i-1);
  V foot=V(j*(2.+4.*walk),-1.-max(0.,j*walk)*3.);
  if(seg(a,V(-2.*j,-11),foot)<2.5||box(a-foot-V(1,0),3,1))I=i==0?0:1;
  if(box(a-foot-V(1,0),3,0))I=10;
 }
 a.y+=bob;
 float flap=floor(1.5*sin(t*13.));
 if(box(a+V(2,16),10,8)&&a.x<6.&&a.x> -9.+(a.y+15.)*.4+flap){
  I=a.y> -10.?18:a.x< -4.?17:16;
  if(a.x==3.&&mod(a.y,4.)==0.)I=19;
 }
 if(box(a+V(1,27),6,5))I=a.x<0.?20:23;
 if(box(a-V(3,-24),4,3))I=a.x>3.?13:10;
 if(box(a-V(5,-28),0,1))I=0;
 if(box(a-V(7,-26),1,0))I=23;
 if(box(a-V(3,-26),2,0))I=13;
 if(box(a+V(1,32),9,1)||box(a+V(2,35),5,2))I=a.y== -33.?15:16;
 if(box(a+V(2,23),7,1))I=18;
 if(a.x< -7.&&a.x> -22.&&abs(a.y+24.+sin(a.x*.38+t*10.)*2.)<1.6)I=17;
 if(seg(a,V(0,-19),V(11,-16))<2.5)I=a.y< -17.?15:17;
 if(box(a-V(11,-16),2,2))I=19;
 if(lamp){
  V q=a-V(11.+floor(walk*2.),-10);
  if(disk(q,11.)&&D<.18)I=16;
  if(box(q,4,4))I=0;
  if(box(q,2,3))I=abs(q.x)<1.?14:16;
 }
}
void breaker(float base,float span){
 float z=mod(t*71.,span);
 V q=p-V(269.-z,base);
 float f=sin(3.14159*z/span);
 float h=q.y+f*51.*exp(-sq(q.x/34.))+5.*sin(q.x*.08+t*4.);
 float n=fog(V(q.x*.13,y*.21+t*3.));
 if(h>0.)I=h<3.+n*4.?13:h<12.?11:h<24.+n*9.?10:8;
 if(h>0.&&h<5.&&n>.85)I=14;
 if(h>5.&&h<29.&&mod(h+n*6.,11.)<2.&&n>1.)I=12;
 if(disk(q+V(17,45.*f),18.*f)&&!disk(q+V(23,39.*f),13.*f))I=n>.94?14:12;
 if(h<2.&&h> -16.&&abs(q.x)<48.&&rnd(floor(q*.5))>.96)I=13;
}
void crossing(){
 float u=t-8.;
 sky(105.);
 sea(105.);
 breaker(157.,319.);
 float pos=clamp(u*51.,0.,472.);
 float pan=floor(min(pos,345.));
 V q=V(x+pan,y);
 if(q.x>410.){
  V b=q-V(522,169);
  I=mod(y,12.)<2.||mod(q.x+floor(y/12.)*18.,36.)<2.?1:2;
  if(y<72.&&y>33.)I=19;
  if(abs(b.x)<32.&&b.y> -61.||disk(b+V(0,61),32.))I=10;
  if(abs(b.x)<26.&&b.y> -61.||disk(b+V(0,61),26.))I=0;
  if(box(b+V(70,78),8,12))I=0;
  if(box(b+V(70,78),6,10)&&b.x!= -70.&&b.y!= -78.)I=12;
 }
 float a=mod(q.x,32.);
 float h=167.+floor(5.*sin(floor(q.x/32.)));
 if(q.y>=h){
  float v=fog(q/V(14,8));
  I=y<h+2.?12:y<h+7.?10:y<h+12.?8:v<.86?0:1;
  if(a<2.&&y<h+13.)I=1;
 }
 float X=floor(45.+pos);
 if(y>181.&&y<199.&&mod(q.x,46.)<11.)I=2;
 keeper(p-V(X-pan,167.+floor(5.*sin(floor(X/32.)))),1.4,floor(pos/5.),true);
 for(int i=0;i<3;i++){
  V a=V(mod(x+pan*1.5+float(i)*94.,290.)-15.,y-222.-17.*sin(float(i)*4.));
  cliff(a*1.4);
 }
 rain(1.18);
}
void stairs(){
 // Outward-facing cutaway. One riser on each of 127 consecutive ticks.
 float track=min(127.,(t-17.5)*8.);
 float count=floor(track);
 float dx=floor(12.*fract(track)),dy=floor(5.*fract(track));
 float pan=12.*count+dx;
 V q=p+V(pan,-5.*count-dy);
 float u=mod(q.x,32.),v=mod(q.y,12.);
 float z=rnd(floor(q/V(32,12)));
 I=v<1.||u<1.?0:z>.7?2:1;
 if(v==1.&&z>.3)I=3;
 V b=V(mod(q.x,128.)-64.,mod(q.y+65.,180.)-87.);
 if((abs(b.x)<27.&&b.y>=-25.&&b.y<45.)||disk(b+V(0,25),27.)){
  I=3;
  if((abs(b.x)<22.&&b.y>=-25.&&b.y<40.)||disk(b+V(0,25),22.)){
   I=flash>.3?13:11;
   float f=fog(V(x+t*27.,y)*V(.046,.12));
   if(f>.84)I=flash>.3?6:4;
   if(b.y>16.+swell(x,.5))I=9;
   if(t>28.)liner((b-V(14.-(t-28.)*6.,16.))/.54,1.);
   rain(.9);
   if(abs(b.x)<1.6||mod(b.y,21.)<2.)I=0;
  }
 }
 if(box(b-V(0,45),29,2))I=b.y==43.?5:0;
 // Drive chains and the clockwork counterweights pass behind the stairs.
 V chain=V(mod(q.x,384.)-128.,mod(q.y,360.)-130.);
 if(abs(chain.x)<5.&&chain.y<0.&&abs(chain.x)<2.+sin(y*1.5))I=mod(y,6.)<2.?21:0;
 if(box(chain,10,26))I=abs(chain.y)>22.?22:chain.x< -7.?21:20;
 float stepX=floor((x+dx-117.)/12.);
 float Y=154.-stepX*5.+dy;
 if(y>Y+12.&&y<Y+29.)I=0;
 if(y>=Y&&y<=Y+12.)I=y==Y?12:y<Y+3.?10:mod(x+dx-117.,12.)<1.?0:2;
 float h=y-dy+(x+dx-117.)*5./12.;
 if(abs(h-116.)<2.||mod(x+pan,36.)<2.&&h>116.&&h<159.)I=0;
 V light=p-V(142,134);
 if(disk(light,40.)&&D<.54*(1.-length(light)/40.))I=I<4?19:22;
 keeper(p-V(122,154.-floor(3.*sin(fract(track)*3.14159))),1.8,count,true);
 V gear=V(mod(q.x-55.,512.)-256.,mod(q.y+210.,333.)-166.);
 float d0=length(gear);
 float phi=atan(gear.y,gear.x)+t*.84;
 if(d0<54.+5.*sign(sin(phi*21.))&&(abs(sin(phi*4.))<.23||d0>42.||d0<13.)&&y>Y+4.)I=d0<8.?22:d0>51.?20:0;
 // Brass stair counter.
 if(box(p-V(209,22),33,11))I=0;
 if(box(p-V(209,22),31,9))I=20;
 int digits[10]=int[](31599,11415,29671,29647,23497,31183,31215,29257,31727,31695);
 for(int i=0;i<3;i++){
  ivec2 cell=ivec2(floor((p-V(188.+float(i)*15.,15.))/3.));
  int n=(int(count)/(i==0?100:i==1?10:1))%10;
  if(cell.x>=0&&cell.x<3&&cell.y>=0&&cell.y<5&&((digits[n]>>(14-cell.y*3-cell.x))&1)==1)I=15;
 }
}
void distress(){
 sky(156.);
 V q=rot(.18*sin((t-34.)*1.7))*(p-V(123.+(t-37.)*5.,163.+sin(t*2.)*8.))/2.12;
 liner(q,flash);
 if(y>154.+swell(x,.9))sea(154.);
 breaker(210.,340.);
 rain(1.05);
}
void lens(){
 float u=t-40.;
 float activeLight=S(3.6,5.8,u);
 sky(162.);
 sea(162.);
 rain(.5);
 V a=p-V(154,106);
 float r=length(a);
 if(abs(a.x)<88.&&abs(a.y)<98.)I=0;
 if(abs(a.x)<83.&&abs(a.y)<95.)I=20;
 if(abs(a.x)<75.&&abs(a.y)<89.){
  float d=length(a*V(1.,.85));
  float edge=mod(d,9.);
  float ray=sin(atan(a.y,a.x)*11.+u);
  I=edge<1.?0:edge<3.?11:edge<5.?10:9;
  if(edge<2.&&ray>.38)I=13;
  if(d<activeLight*86.)I=edge<2.?17:edge<6.?16:15;
  if(d<activeLight*48.)I=ray>.8?15:14;
  if(d>74.)I=1;
 }
 if(abs(a.x)>75.&&abs(a.x)<80.&&mod(y,19.)<5.)I=22;
 if((abs(a.y)>82.&&abs(a.y)<92.)||y>198.)I=abs(a.y)<87.?21:0;
 keeper(p-V(38,201),2.2,0.,false);
 float turn=S(2.7,3.75,u);
 V knob=V(61.+turn*26.,155.+turn*12.);
 if(seg(p,V(89,201),knob)<3.)I=10;
 if(disk(p-knob,7.))I=17;
 if(seg(p,V(43,161),knob)<4.)I=16;
 for(int i=0;i<2;i++){
  V b=p-V(120.+float(i)*68.,220.);
  float u0=atan(b.y,b.x)+u*mix(1.,-1.,float(i))*turn;
  float r0=length(b);
  if(r0<21.+floor(3.*sin(u0*14.)))I=21;
  if(r0<16.)I=abs(sin(u0*3.))<.24||r0<6.?22:1;
 }
 if(activeLight>.1&&D<.18*activeLight&&r<114.)I=15;
}
void caption(){
 if(y>166.&&y<227.)I=D<.7?0:1;
 // Five-column capitals. The first row sits above the second.
 int glyph[65]=int[](
  1,1,127,1,1, 127,8,8,8,127, 127,73,73,73,65,
  127,64,64,64,64, 126,9,9,9,126, 70,73,73,73,49,
  65,65,127,65,65, 62,65,73,73,58, 62,65,65,65,62,
  63,64,64,64,63, 0,0,0,0,0, 127,9,25,41,70, 0,0,0,0,0);
 int letters[18]=int[](0,1,2,10,3,4,5,0,3,6,7,1,0,1,8,9,5,2);
 for(int i=0;i<2;i++){
  V v=p-V(0,2.-float(i)*2.);
  bool top=v.y<196.;
  float size=top?2.:3.;
  ivec2 q=ivec2(floor((v-V(top?81.:40.,top?175.:198.))/size));
  if(q.x>=0&&q.x<(top?48:60)&&q.y>=0&&q.y<7&&q.x%6<5){
   int a=letters[q.x/6+(top?0:8)];
   if(((glyph[a*5+q.x%6]>>q.y)&1)==1)I=i==0?3:top?16:q.y<4?14:13;
  }
 }
}
void main(){
 flash=envelope(3.)+envelope(12.)+envelope(24.)+envelope(36.)+envelope(38.);
 if(t<8.||t>=46.)wide(t>=46.);
 else if(t<17.5)crossing();
 else if(t<34.)stairs();
 else if(t<40.)distress();
 else lens();
 if(t>1.&&t<7.5&&S(1.,2.,t)-S(6.6,7.5,t)>D)caption();
 color=vec4(col(sw[I])*S(0.,1.,t)*(1.-S(61.,63.95,t)),1);
}
