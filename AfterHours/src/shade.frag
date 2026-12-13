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
const int black=0x09051c,navy=0x151237,plum=0x341449,pink=0xff3089,rose=0xb2135c,
 gold=0xffae26,lemon=0xffef85,ice=0xc2ffff,cyan=0x24edff,ocean=0x2372b5,
 red=0xeb2840,white=0xfffbef,steel=0x555484,grape=0x8645c7;
float pulse=exp(-6.*fract(2.*t));
float dawn=S(71.,76.,t);
float power=1.-S(5.,5.3,t)+S(9.,9.4,t)-S(70.,71.,t);
void put(int a){c=col(a);}
void glow(int a,float f){c+=col(a)*max(0.,f);}
bool box(V q,float w,float h){return abs(q.x)<=w&&abs(q.y)<=h;}
bool oval(V q,float w,float h){V a=q/V(w,h);return dot(a,a)<=1.;}
float line(V q,V a,V b){V u=b-a;return length(q-a-u*sat(dot(q-a,u)/dot(u,u)));}
void sparkle(V a,float s){
 if(length(a)<s*.38||min(abs(a.x),abs(a.y))<.8&&max(abs(a.x),abs(a.y))<s)put(white);
}
// Five-column sign lettering. Index 26 is a space.
bool glyph(V a,int n){
 const int letters[135]=int[](
 126,9,9,9,126,127,73,73,73,54,62,65,65,65,34,127,65,65,34,28,127,73,73,73,65,
 127,9,9,9,1,62,65,73,73,58,127,8,8,8,127,65,65,127,65,65,32,64,65,63,1,
 127,8,20,34,65,127,64,64,64,64,127,2,12,2,127,127,4,8,16,127,62,65,65,65,62,
 127,9,9,9,6,62,65,81,33,94,127,9,25,41,70,70,73,73,73,49,1,1,127,1,1,
 63,64,64,64,63,31,32,64,32,31,63,64,56,64,63,99,20,8,20,99,7,8,112,8,7,
 97,81,73,69,67,0,0,0,0,0);
 ivec2 u=ivec2(floor(a));
 return u.x>=0&&u.x<5&&u.y>=0&&u.y<7&&((letters[5*n+u.x]>>u.y)&1)!=0;
}
bool label(V a,int id){
 const int words[24]=int[](19,20,17,1,14,26,26,26, 1,4,0,19,18,26,26,26, 5,11,0,17,4,26,26,26);
 int i=int(floor(a.x/6.));
 return i>=0&&i<5&&glyph(V(mod(a.x,6.),a.y),words[id*8+i]);
}
void sign(V a){
 const int names[11]=int[](0,5,19,4,17,26,7,14,20,17,18);
 float z=a.x+.25*a.y;
 if(box(a,110,13)){
  put(black);
  for(int j=0;j<2;j++){
   V q=floor((V(z,a.y)-V(-97,-10)-V(0,2-j*2))/3.);
   int i=int(floor(q.x/6.));
   if(i>=0&&i<11&&glyph(V(mod(q.x,6.),q.y),names[i]))put(j==0?rose:i<5?(q.y<3.?white:cyan):(q.y<3.?lemon:pink));
  }
  glow(pink,.21);
 }else if(abs(a.y)<9.&&mod(a.y,4.)<2.)put(a.y<0.?cyan:pink);
}
// The three attract screens have independent motion and animation clocks.
void game(V a,int id){
 if(id==0){
  put(a.y< -9.?0x7031bb:0xff4d70);
  if(oval(a+V(2,7),9,9)&&mod(a.y,3.)>0.)put(lemon);
  float h=a.y+3.;
  float r=abs(a.x-5.*sin(t*2.+h*.08));
  if(h>=0.){
   put(r<h*1.31?navy:grape);
   if(abs(r-h*1.31)<2.)put(cyan);
   if(abs(r-.56*h)<1.&&mod(77./(1.+h)+t*9.,6.)<3.)put(white);
  }
  if(t<14.||t>69.5){
   V b=a-V(floor(7.*sin(3.*t)),11.);
   if(box(b,6,3)||box(b+V(0,3),4,2))put(red);
   if(box(b+V(0,3),3,1))put(ice);
   if(abs(b.x)>3.&&abs(b.x)<7.&&b.y==1.)put(lemon);
  }
 }else if(id==1){
  put(navy);
  float j=floor((a.x+28.)/5.);
  if(a.y>13.-floor((.65+.35*sin(j*5.+t*6.))*(17.+pulse*12.))&&mod(a.x+28.,5.)<4.&&mod(a.y,3.)<2.)put(a.y< -6.?pink:a.y<3.?gold:cyan);
  if(t<24.||t>69.5){
   V b=a-V(0,floor(2.*pulse));
   if(box(b,11,8))put(ice);
   if(box(b,9,5))put(black);
   if(abs(b.x)>2.&&abs(b.x)<6.&&abs(b.y)<3.)put(cyan);
  }
 }else{
  put(0x331371);
  if(oval(a-V(14,-9),7,7))put(lemon);
  if(a.y>6.+sin(a.x*.2)*6.)put(grape);
  V q=V(mod(a.x+floor(t*21.),19.)-9.,a.y-11.);
  if(box(q,7,3))put(q.y< -1.?lemon:rose);
  if(t<38.||t>69.5){
   V b=a-V(-8,3.-floor(12.*abs(sin(t*4.))));
   if(oval(b,6,5)||box(b-V(4,-3),4,3))put(0x51ef76);
   if(box(b-V(4,-4),1,1))put(black);
  }
 }
 if(mod(a.y,2.)<1.)c*=.84;
}
void cabinet(V a,int id){
 float u=abs(a.x);
 int rim=id==0?pink:id==1?cyan:gold;
 if(u>46.||a.y< -127.||a.y>0.)return;
 float w=a.y< -104.?41.:a.y< -59.?38.:a.y< -45.?44.:36.;
 if(u>w)return;
 put(black);
 if(u>w-5.)put(u>w-2.?rim:steel);
 if(a.y< -105.){
  if(box(a+V(0,116),35,8))put(id==0?rose:id==1?ocean:0xbb3c17);
  if(label(floor((a+V(29,123))/2.),id))put(white);
  if(u>30.&&u<36.&&mod(a.y,4.)==0.)put(lemon);
 }else if(a.y< -59.){
  V q=a+V(0,82);
  if(box(q,32,21))put(steel);
  if(box(q,31,20))put(black);
  if(box(q,29,18)&&abs(q.x)+abs(q.y)<45.&&power>.01){
   game(q,id);
   if(mod(q.x+q.y,60.)<6.)c+=.08;
  }
 }else if(a.y< -45.){
  put(a.y< -57.?steel:a.y< -49.?navy:rim);
  if(mod(a.x,3.)==0.&&u>28.)c*=.6;
  if(oval(a+V(18,55),6,2))put(black);
  for(int j=0;j<4;j++){
   V b=a-V(4+j*6,-54-j%2*2);
   if(oval(b,3,2))put(j<2?red:gold);
   if(b.y== -1.&&b.x==0.)put(white);
  }
 }else{
  if(u<31.&&a.y< -5.)put(navy);
  if(abs(u-23.)<5.&&a.y< -9.&&mod(u+a.y*.43,7.)<3.)put(plum);
  if(box(a+V(0,25),11,14))put(steel);
  if(box(a+V(0,25),10,13))put(black);
  if(abs(u-5.)<=2.&&abs(a.y+32.)<3.)put(abs(u-5.)==0.?black:red);
  if(box(a+V(0,20),6,3))put(steel);
  if(box(a+V(0,21),5,2))put(black);
  if(abs(a.y+10.)<2.&&abs(a.x)<14.&&mod(a.x,4.)<2.)put(black);
 }
 if(box(a+V(18,60),1,5))put(ice);
 if(oval(a+V(18,65),4,4))put(a.y< -66.?ice:red);
 glow(rim,.21*sat(1.-length((a+V(0,79))/V(44,46))));
}
void room(V a){
 V q=a;
 float floorY=a.y-166.;
 if(floorY>0.)q.y=166.-floorY*1.72+floor(3.*sin(a.y*18.+t));
 put(plum);
 if(mod(q.y,9.)<1.||mod(q.x+floor(q.y/9.)*11.,22.)<1.)put(navy);
 if(q.y<33.)sign(q-V(160,16));
 float j=clamp(floor((q.x-10.)/100.),0.,2.);
 float x0=q.x-60.-100.*j;
 if(abs(x0)>44.&&q.y>32.)put(abs(x0)==48.?cyan:navy);
 cabinet(floor(V(x0,q.y-166.)),int(j));
 c*=.12+.88*power;
 if(floorY>0.){
  c*=vec3(.56,.47,.79);
  glow(j==1.?cyan:pink,.22*power*sat(1.-abs(x0)/39.));
  if(mod(3100./(floorY+40.),12.)<.65||mod((a.x-160.)*53./(floorY+65.),27.)<1.)c*=.23;
  c+=.035*rnd(a);
 }
 float haze=ns(a/V(55,12)+V(t*.31,0));
 glow(grape,.32*power*sat(haze-.32));
 glow(0xff985e,dawn*sat(.77-a.x/400.+a.y/850.)*(mod(a.y+a.x*.31,19.)<10.?.71:.3));
}
void token(V a,float s,float spin){
 a/=s;
 float w=2.+abs(cos(spin))*13.;
 if(oval(a-V(2,0),w+1.,16.))put(mod(floor(a.y),3.)<1.?gold:0xb24912);
 if(oval(a,w,16.)){
  put(lemon);
  if(oval(a,w*.88,14.))put(0xbb4c0c);
  if(oval(a,w*.78,13.))put(gold);
  if(oval(a,w*.67,11.))put(0xf77c0b);
  if(abs(a.x/w)<.15&&abs(a.y)<8.||abs(a.y-7.)<1.&&abs(a.x)<w*.37)put(lemon);
  if(abs(a.x*.6+a.y+14.*sin(spin))<1.7)c+=.34;
 }
 if(cos(spin)>.78)sparkle(a+V(w*.7,11),5.);
}
void shadow(V a,float w,int hue){
 if(oval(a,w,7.))c*=.32;
 if(oval(a,w*.78,4.))glow(hue,.18);
}
void chrome(V a,float r){
 float d=length(a);
 if(d<r+1.5)put(black);
 if(d<r)put(a.y< -r*.55?ice:a.y<0.?0x659acc:a.y<r*.69?steel:ocean);
 if(d<r*.57)put(navy);
 if(d<r*.29)put(cyan);
}
void car(V a,float s){
 a/=s;
 if(!box(a,89,58))return;
 float u=abs(a.x);
 shadow(a,74.,pink);
 if(a.x< -60.&&abs(a.y+15.)<3.+4.*sin(t*37.))put(a.y< -15.?gold:pink);
 if(box(a+V(59,29),3,10)||box(a+V(62,37),13,2))put(black);
 if(box(a+V(62,39),13,1))put(pink);
 if(a.y>=-45.&&a.y< -22.&&abs(a.x+7.)<21.+(a.y+45.)*1.27){
  put(a.y< -42.?pink:navy);
  if(a.y> -41.&&abs(a.x+7.)<14.+(a.y+41.)*1.18){
   put(a.y< -34.?cyan:ocean);
   if(mod(a.x+a.y*.75,23.)<5.)put(ice);
   if(abs(a.x+16.)<2.)put(black);
  }
 }
 if(u<70.&&a.y>=-28.+max(0.,a.x-28.)*.22&&a.y< -5.){
  put(a.y< -22.?0xff778f:a.y< -15.?red:a.y< -9.?rose:plum);
  if(abs(a.y+13.+a.x*.116)<2.)put(lemon);
  if(a.x>57.&&a.y< -14.)put(white);
  if(abs(a.x+mod(t*127.,201.)-99.+a.y*.51)<3.)c+=.22;
  if(box(a-V(22,-21),4,1))put(plum);
  if(a.x< -59.&&a.y< -19.)put(gold);
  if(a.x> -32.&&a.x< -15.&&mod(a.x+.3*a.y,5.)<2.&&a.y> -21.)put(black);
  if(box(a-V(4,-16),10,8))put(ice);
  if(abs(a.x-4.+(a.y+16.)*.53)<2.&&abs(a.y+16.)<7.||box(a-V(6,-22),5,1))put(navy);
 }
 V wheel=V(abs(a.x+1.)-45.,a.y+12.);
 float r=length(wheel);
 if(r<15.)put(black);
 if(r<10.)put(grape);
 if(r<8.)put(cos(6.*atan(wheel.y,wheel.x)+t*58.)>0.?ice:steel);
 if(r<3.)put(gold);
 if(a.x>67.&&abs(a.y+17.)<(a.x-65.)*.4)glow(lemon,.6);
}
void drum(V a,float r){
 float d=length(a);
 if(d<=r+3.)put(black);
 if(d<=r+2.)put(a.x+a.y<0.?ice:ocean);
 if(d<=r)put(navy);
 if(d<r*.9)put(plum);
 if(d<r*.8)put(black);
 if(d<r*.55&&abs(a.x+a.y*.46)<r*.2)put(pink);
 if(d<r*.55&&abs(a.x+a.y*.46-r*.29)<r*.06)put(cyan);
}
void robot(V a,float s,bool play,V hand){
 a=floor(a/s);
 if(!box(a,105,154))return;
 shadow(a,54.,cyan);
 float bounce=play?4.*pulse:2.*sin(t*6.283185);
 for(int i=0;i<2;i++){
  float j=float(2*i-1);
  V foot=a-V(17.*j,-7.);
  if(box(foot+V(0,10),8,17))put(steel);
  if(box(foot,13,7))put(black);
  if(box(foot,11,5))put(foot.y< -2.?ice:foot.y>2.?ocean:cyan);
 }
 V body=a+V(0,43.-bounce);
 if(box(body,21,22))put(black);
 if(box(body,18,20))put(body.x< -12.?ice:steel);
 if(box(body,14,14))put(navy);
 if(box(body,10,9)){
  if(mod(body.y,4.)<2.)put(body.y> -9.*pulse?pink:rose);
 }
 float glance=play?sin(t*3.14159):-.74;
 V head=rot(.06*glance)*(body+V(-3.*glance,38));
 if(box(body-V(0,21),18.,1.))put(ice);
 if(abs(head.x)<2.&&head.y< -15.&&head.y> -32.)put(ice);
 if(length(head+V(0,33))<4.)put(pulse>.4?white:pink);
 if(box(head,29,22)&&abs(head.x)+abs(head.y)<44.)put(black);
 if(box(head,26,20)&&abs(head.x)+abs(head.y)<40.)put(head.y< -14.?ice:head.y>13.?ocean:0x72a5dd);
 if(box(head,22,14)&&abs(head.x)+abs(head.y)<33.)put(black);
 V eye=V(abs(head.x-3.*glance)-10.,head.y-(play?0.:3.*sin(3.14159*t)));
 if(box(eye,4,6)){
  if(mod(eye.y,2.)==0.&&mod(t,3.5)>.11)put(cyan);
  if(abs(eye.y)<1.)put(ice);
 }
 if(abs(head.x)<7.&&abs(head.y-10.+.05*sq(head.x))<1.3+.31*bounce)put(pink);
 if(box(V(abs(head.x)-18.,head.y-6.),2.,1.))put(rose);
 if(box(head-V(0,-17),12,1)&&mod(head.x,4.)<2.)put(steel);
 if(box(V(abs(head.x)-28.,head.y),4,11))put(head.y< -6.?lemon:pink);
 if(play){
  for(int i=0;i<2;i++){
   V q=V(a.x*float(2*i-1),a.y);
   if(abs(q.x-58.)<2.&&q.y<0.&&q.y> -62.)put(steel);
   V h=rot(.13+.12*pulse)*(q-V(58,-63));
   if(oval(h,20,4))put(h.y<0.?lemon:gold);
   if(box(q-V(38,-26),16,11))put(q.x<30.?pink:rose);
   if(abs(q.x-38.)<15.&&mod(q.x,9.)<2.&&q.y< -15.&&q.y> -38.)put(steel);
   if(oval(q-V(38,-38),17,5))put(ice);
   if(box(q-V(38,-16),17,1))put(steel);
  }
  drum(a+V(0,23),22.);
 }
 for(int i=0;i<2;i++){
  float j=float(2*i-1);
  float hit=pow(.5+.5*cos(12.56637*t+3.14159*float(i)),3.);
  V shoulder=V(j*25.,-51.+bounce);
  V fist=V(j*36.,-54.+hit*11.);
  if(!play)fist=i==0?hand:V(38,-37.+bounce);
  V elbow=V(j*(42.-hit*5.),-39.-hit*4.);
  if(line(a,shoulder,elbow)<6.||line(a,elbow,fist)<5.)put(steel);
  chrome(a-shoulder,8.);
  chrome(a-elbow,6.);
  if(play){
   V tip=mix(V(j*13.,-87.),V(j*29.,-37.),hit);
   if(i==1)tip=mix(V(76,-91),V(61,-64),hit);
   if(line(a,fist,tip)<1.62)put(lemon);
   if(hit>.73)sparkle(a-tip,7.);
  }
  chrome(a-fist,7.);
 }
}
void dab(V a,float w,float h,int hue){if(oval(a,w,h))put(hue);}
void stroke(V a,V b,V d,float r,float s,int hue){
 V j=d-b;
 float u=sat(dot(a-b,j)/max(.001,dot(j,j)));
 if(length(a-b-u*j)<mix(r,s,u))put(hue);
}
// One skeleton for the serve, the rally and the victory dance.
// 'hand' stays in foot coordinates so the paddle does not drift during a lunge.
void dragon(V a,float s,V hand,V gaze,float swing,float dance){
 a/=s;
 if(!box(a,125.,160.))return;
 const int dark=0x104565,shade=0x087c78,jade=0x19cb8c,lime=0x87f558;
 const int light=0xd3ff78,pearl=0xfff1b5,amber=0xff7131;
 float beat=t*6.283185;
 float coil=sin(beat)*2.4+4.*swing;
 float hop=pow(max(0.,sin(beat)),2.)*dance;
 float tilt=.13*sin(beat)*dance-.14*swing;
 V hip=V(7.*swing+6.*dance*sin(beat),-33.+coil-16.*hop);
 V chest=hip+V(3.+5.*swing,-20.+2.*sin(beat-.65));
 V head=chest+V(1.+2.*swing,-26.+2.*cos(beat-.56)-3.*dance);
 if(t>=40.&&t<=66.)shadow(a,39.-9.*hop,dark);
 // The tail unfurls behind the hips with a delayed wave.
 float tailD=100.,tailU=0.;
 V prev=hip;
 for(int j=1;j<=12;j++){
  float k=float(j)/12.;
  V point=hip+V(-70.*k,19.*sin(k*3.8)+7.*k*sin(beat-5.*k)-hop*k*9.);
  float distanceToTail=line(a,prev,point)-(14.-12.*k);
  if(distanceToTail<tailD){tailD=distanceToTail;tailU=k;}
  prev=point;
 }
 if(tailD<1.6)put(tailD>0.?black:tailD> -2.?shade:tailU<.5?shade:jade);
 dab(a-prev,5.,5.,lemon);
 // A hinged wing with three membranes and independent trailing edge.
 V wing=rot(.19+.22*sin(beat-.7)-hop*.45)*(a-chest+V(14,3));
 wing.x=-wing.x;
 float fold=.78+.19*cos(beat-.9);
 wing.x/=fold;
 if(wing.x>0.&&wing.x<53.){
  float u=wing.x;
  float top=-.84*u-8.+.007*u*u;
  float low=18.-u*.22-9.*sin(3.14159*fract(u/17.));
  if(wing.y>top&&wing.y<low){
   put(wing.y<top+3.?lemon:wing.y>low-3.?rose:pink);
   if(abs(wing.y+.91*u-13.)<2.||abs(wing.y+.31*u-15.)<2.)put(rose);
  }
 }
 // Far arm, dorsal plates, body and scalloped bib.
 V farPaw=chest+V(27.,13.-12.*swing-17.*dance*cos(beat));
 stroke(a,chest,farPaw,11.,6.,dark);
 dab(a-farPaw,7.,7.,jade);
 for(int j=0;j<4;j++){
  float k=float(j);
  V b=hip+V(-18.+k*2.,-k*11.);
  stroke(a,b,b-V(12.,9.),7.,.7,amber);
 }
 V b=rot(tilt)*(a-hip+V(0,6));
 dab(b,25.,31.,black);
 dab(b,23.5,29.,jade);
 if(oval(b,23.5,29.)&&b.x< -13.+b.y*.21)put(shade);
 V bib=b-V(9,6);
 if(oval(bib,14.,22.)){
  put(bib.x>7.?pearl:lemon);
  if(mod(bib.y+.019*bib.x*bib.x,8.)<1.3)put(gold);
 }
 dab(b+V(13,3),3.,3.,lime);
 dab(b+V(17,-3),2.,2.,lime);
 for(int i=0;i<2;i++){
  float side=float(i*2-1);
  V foot=V(side*16.+hop*side*5.,-8.-hop*(i==0?22.:12.)-max(0.,side*sin(beat))*dance*5.);
  stroke(a,hip+V(side*12.,0),foot,9.,6.,shade);
  V q=rot(side*hop*.35)*(a-foot);
  dab(q,15.,9.,black);
  dab(q,13.,7.,shade);
  dab(q+V(0,2),12.,5.,jade);
  for(int k=0;k<3;k++)dab(q-V(3.+float(k)*4.,2.),1.7,2.8,pearl);
 }
 V h=rot(tilt-.13*gaze.y)*(a-head);
 // Swept ears and horns with a lit ridge.
 stroke(h,V(-17,-9),V(-37,-15),10.,.7,dark);
 stroke(h,V(-19,-8),V(-34,-14),6.,.4,pink);
 stroke(h,V(-10,-19),V(-21,-37),8.,1.1,gold);
 stroke(h,V(-11,-22),V(-21,-37),4.5,.5,pearl);
 stroke(h,V(7,-20),V(6,-34),6.,1.,gold);
 dab(h,28.,26.,black);
 dab(h,26.,24.,jade);
 if(oval(h,26.,24.)){
  if(h.y< -11.+.014*h.x*h.x)put(lime);
  if(h.y>16.+h.x*.29)put(shade);
 }
 dab(h+V(5,19),7.,2.,light);
 dab(h+V(16,11),3.,2.,lime);
 dab(h+V(20,6),2.,2.,lime);
 float blink=1.-S(0.,.097,abs(mod(t+.34,2.75)-1.375));
 for(int j=1;j>=0;j--){
  V e=h-V(j==0?1.:18.,-5.);
  e.x*=j==0?1.:1.28;
  if(blink<.91){
   e.y/=1.-blink;
   dab(e,9.7,13.5,dark);
   dab(e,8.5,12.,white);
   V iris=e-V(2.+gaze.x*1.8,1.+gaze.y*4.);
   if(oval(e,8.5,12.)){
    dab(iris,5.6,8.7,navy);
    dab(iris-V(0,4),4.5,4.,ocean);
    dab(iris,4.,6.,black);
    dab(iris+V(2,4),2.3,2.6,white);
    dab(iris-V(2,3),1.2,1.3,ice);
   }
  }else stroke(e,V(-6,1),V(6,0),1.6,1.4,dark);
  stroke(h,V(-6.+17.*float(j),-19.),V(5.+17.*float(j),-20.+4.*swing),1.5,1.2,dark);
 }
 // Rounded muzzle, nostrils and a jaw that opens on the accent.
 float open=3.+6.*swing+6.*dance*(.5+.5*sin(beat));
 V mouth=h-V(17,10);
 dab(mouth-V(0,open),17.,9.,dark);
 dab(mouth-V(0,open),15.,7.,lemon);
 dab(mouth-V(0,open*.51),17.,6.+open*.46,black);
 dab(mouth-V(2,open),9.,3.,pink);
 for(int j=-1;j<=1;j+=2)stroke(mouth,V(j*11,1),V(j*10,6),2.4,.5,white);
 dab(mouth-V(1,-4),20.,9.,lime);
 dab(mouth-V(2,-6),17.,6.,light);
 dab(mouth-V(8,-6),2.,2.4,dark);
 dab(mouth-V(15,-6),1.6,2.,dark);
 dab(h+V(10,-10),5.,2.5,0xff9e72);
 // Elbow bends down on the backswing, then follows the wrist through contact.
 V shoulder=chest+V(-9,4);
 V elbow=mix(shoulder,hand,.47)+V(-3.,16.+swing*2.);
 stroke(a,shoulder,elbow,9.,7.,dark);
 stroke(a,elbow,hand,7.,6.,dark);
 stroke(a,shoulder,elbow,7.,5.2,jade);
 stroke(a,elbow,hand,5.4,4.6,jade);
 dab(a-hand,8.5,8.5,dark);
 dab(a-hand,7.,7.,lime);
 for(int j=0;j<3;j++)dab(a-hand-V(4.,float(j)*4.-4.),3.,2.1,light);
}
void clockFace(V a,int minute){

 if(!box(a,40,14))return;
 put(black);
 if(box(a,38,12))put(plum);
 if(box(a,36,10))put(black);
 const int digits[10]=int[](31599,11415,29671,29647,23497,31183,31215,29257,31727,31695);
 for(int i=0;i<4;i++){
  int n=i<2?minute/60:minute%60;
  n=i%2==0?n/10:n%10;
  ivec2 q=ivec2(floor((a+V(31-i*14-(i/2)*10,7))/3.));
  if(q.x>=0&&q.x<3&&q.y>=0&&q.y<5&&((digits[n]>>(14-q.y*3-q.x))&1)==1)put(pink);
 }
 if(abs(a.x)<2.&&abs(abs(a.y)-3.)<2.&&fract(t)<.65)put(lemon);
 glow(red,.23);
}
void owner(V a){
 float z=t*74./71.;
 float h=sin(z*6.283185);
 shadow(a,39.,ocean);
 for(int i=0;i<2;i++){
  float phase=fract(z+.5*float(i)),k=sat((phase-.54)/.46);
  float dx=19.17-min(phase,.54)*71.+38.34*S(0.,1.,k);
  V foot=V(dx,-6.-14.*sin(k*3.14159));
  V knee=mix(V(0,-64),foot,.48)+V(5.+sin(k*3.14159)*12.,-2.);
  int pants=i==0?black:navy;
  stroke(a,V(0,-69),knee,13.,9.,pants);
  stroke(a,knee,foot,9.,7.,pants);
  dab(a-foot-V(5,0),14.,6.,black);
  stroke(a,foot-V(6,-4),foot+V(17,4),1.,1.,steel);
 }
 a.y+=abs(h)*3.;
 if(abs(a.x)<23.+(a.y+79.)*.044&&a.y< -63.&&a.y> -125.)put(a.x< -14.?0x534076:navy);
 if(box(a+V(0,70),24.,4.))put(black);
 if(box(a+V(-17,102),6.,6.))put(steel);
 if(box(a+V(-17,109),6.,1.))put(ice);
 stroke(a,V(-6,-127),V(4,-142),9.,10.,0x8a4358);
 dab(a+V(0,144),21.,24.,0xbc655c);
 dab(a-V(18,-137),6.,10.,0xd48465);
 dab(a-V(16,-129),7.,6.,0x66384d);
 dab(a+V(5,155),23.,16.,black);
 dab(a+V(14,143),10.,12.,black);
 dab(a+V(6,144),4.,6.,0xe38b62);
 if(box(a-V(14,-149),9.,5.))put(black);
 if(box(a-V(15,-149),7.,3.))put(cyan);
 stroke(a,V(5,-150),V(-4,-146),1.3,1.3,navy);
 if(box(a-V(19,-136),5.,1.3))put(black);
 if(box(a-V(1,-161),27.,2.))put(steel);
 V hand=V(8.-h*21.,-64.-abs(h)*4.);
 V elbow=V(-8.-h*13.,-90.);
 stroke(a,V(-10,-116),elbow,12.,9.,0x594279);
 stroke(a,elbow,hand,8.,6.,0x594279);
 stroke(a,hand+V(-6,-7),hand+V(5,-6),1.8,1.8,ocean);
 dab(a-hand,8.,8.,0xc47662);
 V key=rot(.34*sin(z*6.283185-.75))*(a-hand-V(0,11));
 if(abs(length(key)-6.)<1.5||box(key-V(1,13),1.,9.)||box(key-V(4,19),3.,2.))put(gold);
}
void table(V a){
 float u=abs(a.x);
 if(box(a,64,40)&&a.y>=0.&&abs(u-55.)<3.)put(a.x<0.?steel:ocean);
 if(box(a,73,9)&&a.y>=0.)put(a.y<3.?cyan:navy);
 if(a.y<=0.&&a.y>=-18.&&u<73.+.59*a.y){
  put(a.y< -16.||u>70.+.59*a.y||abs(a.y+9.)<1.?ice:0x13859a);
 }
 if(a.y> -27.&&a.y< -5.&&abs(a.x)<2.+.31*(a.y+27.))put(mod(a.y,3.)<1.?ice:ocean);
 if(box(a+V(0,17),2,18))put(white);
 if(box(a+V(0,34),3,1))put(gold);
}
void paddle(V a,float j){
 V q=rot(-.43*j)*a;
 if(box(q,2,11))put(gold);
 if(oval(q+V(0,16),10,13))put(white);
 if(oval(q+V(-1,16),9,12))put(j<0.?ocean:red);
}
void match(){
 float m=t-40.;
 float gameTime=max(0.,m)+max(0.,m-8.);
 float b=fract(gameTime);
 float direction=mod(floor(gameTime),2.)<1.?1.:-1.;
 float h=b<.75?b/.75:(1.-b)*4.;
 float Y=111.+33.*h-(b<.75?43.+10.*sin(floor(gameTime)*2.):9.)*4.*h*(1.-h);
 float X=160.+direction*(b-.5)*130.;
 float left=pow(sat((124.-X)/29.),2.);
 float right=pow(sat((X-196.)/29.),2.);
 float wind=direction<0.?sin(b*3.14159):0.;
 V pa=V(85.+left*4.-wind*4.,141.-left*15.+wind*6.);
 V pb=V(237.-right*6.,133.-right*7.);
 float entry=S(38.,40.,t);
 V da=mix(V(260,84),V(45,182),entry)-V(0,61.*sin(entry*3.14159));
 V rb=mix(V(160,197),V(287,182),entry);
 float size=.14+entry*.62;
 // Keep the racket in local coordinates until the players have landed.
 V focus=normalize(V(X,Y)-da+V(0,60));
 float ready=S(39.7,40.,t);
 V reach=mix(V(36,-47),V(58,-74),ready);
 V grip=entry<1.?reach:(pa-da)/size;
 dragon(p-da,size,grip,focus,left*ready,0.);
 float robotSize=1.37-.52*entry;
 V other=mix(V(-31,-41),V(-56,-58),ready);
 robot(p-rb,robotSize,false,mix(other,(pb-rb)/robotSize,step(1.,entry)));
 table(p-V(160,151.+100.*(1.-entry)));
 if(entry<1.){
  if(ready>0.){
   paddle((p-da-reach*size)/ready,1.);
   paddle((p-rb-other*robotSize)/ready,-1.);
  }
  return;
 }
 paddle(p-pa,1.);
 paddle(p-pb,-1.);
 for(int i=0;i<4;i++){
  float k=float(i);
  if(length(p-V(X-direction*k*4.,Y))<4.-k*.78)put(i==0?white:gold);
 }
 if(h<.18)sparkle(p-V(X,Y),10.);
 if(h>.91)sparkle(p-V(X,146),6.);
 // Rally meter. Every return lights another segment.
 if(box(p-V(160,48),63,6))put(black);
 if(box(p-V(160,48),59,3)&&mod(x-101.,6.)<5.)put(x-101.<6.*(1.+floor(gameTime))?(direction>0.?cyan:pink):plum);
}
void race(){
 float u=t-14.;
 float f=S(0.,1.6,u);
 float drive=S(1.6,2.9,u);
 float cross=S(3.,5.5,u);
 float finish=S(8.,10.,u);
 float X=60.+80.*f+295.*drive-285.*cross+35.*sin(u*4.)*cross+310.*finish;
 if(u>=3.)X=-126.+280.*cross+29.*sin(u*4.)*cross+310.*finish;
 V a=V(floor(X),floor(84.+112.*f-48.*sin(3.14159*f)+6.*sin(u*3.)*cross));
 float s=.13+1.05*f+.49*cross;
 for(int i=0;i<33;i++){
  float j=float(i),v=fract(j*.618+t*1.7);
  V q=p-a+V(54.*s+v*135.,6.+v*35.*hash(j));
  if(drive>0.&&length(q)<(5.+v*10.)*hash(j+1.))c=mix(c,col(i%2==0?pink:ice),.57*(1.-v));
 }
 if(p.y>a.y){
  vec3 floorC=c;
  car((p-a)*V(1,-1.4),s);
  c=mix(floorC,c,.32);
 }else car(p-a,s);
}
void party(){
 float out0=S(66.,69.5,t);
 float u=S(54.,56.,t);
 V da=mix(V(45,182),V(76,183),u)-V(0,14.*sin(u*3.14159));
 V rb=mix(V(287,182),V(223,180),u);
 da=mix(da,V(260,84),out0)-V(0,74.*sin(out0*3.14159));
 rb=mix(rb,V(160,84),out0)-V(0,45.*sin(out0*3.14159));
 float beat=sin(t*6.28318);
 V hand=mix(V(58,-74),V(46.+8.*cos(beat),-52.+21.*beat),S(54.,54.4,t));
 dragon(p-da,.76+.11*u-.74*out0,hand,V(.8,.53*beat),0.,u);
 if(t<54.36)paddle((p-da-hand*.76)/max(.01,1.-S(54.,54.36,t)),1.);
 robot(p-rb,.85+.15*u-out0*.86,true,V(0));
 if(t<56.)table(p-V(160,151.+108.*u));
 if(t<66.) {
  float z=mod((t-54.)*134.,536.)-108.;
  car(p-V(z,216.),.89);
 }else{
  car(p-mix(V(-63,214),V(60,84),out0),.89-.76*out0);
 }
}
void lighting(){
 float show=S(23.,26.,t)-S(65.,66.,t);
 if(show<=0.)return;
 for(int i=0;i<4;i++){
  float j=float(i);
  float center=32.+86.*j+y*sin(t*1.6+j*2.)*.65;
  float d=abs(x-center)/(4.+y*.24);
  float v=ns(V(x*.04+t*.67,y*.087-t));
  if(d<1.&&y>32.)glow(i%2==0?cyan:pink,show*(.09+.12*pulse)*(.28+v)*(1.-d*.79));
 }
 if(t<38.||t>54.){
  for(int i=0;i<21;i++){
   float j=float(i),f=fract(t*.43+j*.523);
   V a=p-floor(V(20.+hash(j*3.)*280.+sin(t*3.+j)*11.,182.-155.*f));
   if(j<10){
    if(oval(a,4,3)||box(a-V(3,-6),1,6)||box(a-V(6,-10),3,1)){
     vec3 b=c;
     put(i%2==0?lemon:pink);
     c=mix(b,c,show*sin(f*3.14159));
    }
   }else if(f<.88)sparkle(a,show*(2.+pulse*3.));
  }
 }
}
void shutter(){
 // Corrugations pass across the lens when the owner lowers the grille.
 float h=240.*S(4.5,5.56,t);
 if(y<h){
  float z=mod(h-y,14.);
  float w=mod(x,32.);
  if(z<5.||w<2.){
   vec3 old=c;
   put(z<1.?steel:z<3.?navy:black);
   c=mix(c,old,S(5.56,6.4,t));
  }else c*=.41+.59*S(5.56,6.4,t);
 }
}
void main(){
 // Push in on the solo and pull back for the rally.
 float solo=S(26.,29.,t)-S(35.,37.95,t);
 float rally=S(40.,41.,t)-S(52.,54.,t);
 float scale=1.+solo*(.25+.03*sin(t*6.28318))+.055*rally;
 p=floor((p-V(160,112))/scale+V(160,112)+V(9.*solo*sin(t*1.57)-7.*rally*cos((t-40.)*3.14159),6.*solo)+.5);
 x=p.x;y=p.y;
 float slide=S(16.,17.,t)-S(23.,24.,t);
 float pan=floor(160.*clamp(t-16.,0.,8.));
 V bg=p;
 if(slide>0.)bg.x=mod(bg.x+pan,320.);
 room(bg);
 float dance=S(13.,14.,t)-S(68.,70.,t);
 c*=1.-.57*dance;
 lighting();
 if(t<6.)owner(p-V(floor(-48.+74.*t),202));
 if(t>4.5&&t<6.4)shutter();
 if(t>5.6&&t<10.){
  float z=1.+1.5*S(5.,6.,t)-1.5*S(9.,10.,t);
  clockFace(floor((p-V(160,106))/z),t<8.?1439:0);
 }
 if(t>=10.&&t<14.){
  float u=t-10.;
  float drop=S(0.,.59,u);
  float launch=S(2.7,4.,u);
  V b=mix(V(160,143.+32.*drop-30.*abs(sin(u*3.59))*sat(2.8-u)*.47),V(60,84),launch);
  shadow(p-V(b.x,191),19.*drop,gold);
  token(p-b,.15+.85*drop-.91*launch,t*8.);
 }
 if(t>=14.&&t<24.)race();
 if(t>=24.&&t<38.){
  float z=S(24.,26.,t);
  V a=mix(V(160,84),V(160,207),z)-V(0,48.*sin(z*3.14159));
  float size=.22+1.15*z;
  if(y>a.y){
   vec3 old=c;
   robot((p-a)*V(1,-1.2),size,true,V(0));
   c=mix(old,c,.33);
  }else robot(p-a,size,true,V(0));
 }
 if(t>=38.&&t<54.){
  if(y>191.){
   vec3 old=c;
   V save=p;
   p.y=182.-(p.y-182.)*1.28;
   match();
   p=save;
   c=mix(old,c,.26);
  }else match();
 }
 if(t>=54.&&t<69.5)party();
 if(t>63.&&t<71.)clockFace(p-V(160,17),t<66.?359:360);
 if(t>=69.5){
  float u=t-69.5;
  float size=.35+1.5*S(2.,7.,u);
  V center=V(160,180.-size*16.-52.*abs(sin(u*4.))*sat(1.-u*.28));
  shadow(p-V(160,181),20.*size,gold);
  float spin=u*9.-.437*u*u+.82;
  if(y>180.){
   vec3 old=c;
   token((p-V(160,180))*V(1,-1.33)+V(0,180.-center.y),size,spin);
   c=mix(old,c,.39);
  }else token(p-center,size,spin);
 }
 color=vec4(round(clamp(c,0.,1.)*31.)/31.*S(0.,.6,t)*(1.-S(78.,79.96,t)),1);
}
