layout(location=0)uniform int frame;
out vec4 color;
#define V vec2
#define C vec3
#define S smoothstep
float t,x,y;
V p;
C c;
float sat(float a){return clamp(a,0.,1.);}
float hash(float n){return fract(52.982*fract(n*.06711056+n*.00583715));}
float rnd(V a){
 vec3 q=fract(a.xyx*.1031);q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise2(V a){
 V b=floor(a),f=fract(a);f=f*f*(3.-2.*f);
 return mix(mix(rnd(b),rnd(b+V(1,0)),f.x),mix(rnd(b+V(0,1)),rnd(b+1.),f.x),f.y);
}
float mist(V a){return noise2(a)*.54+noise2(a*2.1)*.27+noise2(a*4.3)*.14+noise2(a*9.)*.05;}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
bool rect(V a,float w,float h){return abs(a.x)<=w&&abs(a.y)<=h;}
bool oval(V a,float w,float h){return length(a/V(w,h))<1.;}
float line(V a,V b,V d){V j=d-b;return length(a-b-j*sat(dot(a-b,j)/dot(j,j)));}
void ink(V a,V b,V d,float r,C col){if(line(a,b,d)<r)c=col;}
void at(V a){p=a;x=a.x;y=a.y;}
void finish(float seconds){
 V uv=gl_FragCoord.xy/V(320,240);
 float d=fract(dot(floor(gl_FragCoord.xy),V(.5,.25)));
 c*=1.-.36*dot(uv-.5,uv-.5);
 c*=S(0.,1.4,t)*(1.-S(seconds-2.,seconds-.15,t));
 color=vec4(floor(clamp(c,0.,1.)*31.+d)/31.,1);
}
C black=C(.043,.027,.09),peach=C(1,.6,.25),blue=C(.19,.88,1.);
bool old;
// 3 by 5 lettering in five octal rows
bool glyph(V q,int bits){
 ivec2 a=ivec2(floor(q));
 if(a.x<0||a.x>2||a.y<0||a.y>4)return false;
 return ((bits>>(14-3*a.y-a.x))&1)==1;
}
void caption(V q){
 int text[9]=int[](0x78887,0x69996,0x9db99,0xf4444,0xe444e,0x9db99,0x99996,0xf8e8f,0xe1202);
 ivec2 a=ivec2(floor(q));
 if(a.x<0||a.x>=45||a.x%5==4||a.y<0||a.y>4)return;
 if(((text[a.x/5]>>(19-4*a.y-a.x%5))&1)==1)c=C(1,.95,.67);
}
void dateStamp(V q){
 int a[8]=int[](026227,075711,075711,075757,071747,075557,071747,075757);
 int i=int(floor(q.x/4.));
 if(i>=0&&i<4&&glyph(V(mod(q.x,4.),q.y),a[i+(old?4:0)]))c=C(1,.88,.6);
}
void dab(V a,float w,float h,C col){if(oval(a,w,h))c=col;}
void taper(V a,V b,V d,float r,float s,C col){
 V j=d-b;
 float u=sat(dot(a-b,j)/max(.001,dot(j,j)));
 if(length(a-b-u*j)<mix(r,s,u))c=col;
}
C denim=C(.08,.22,.43),skin=C(.92,.49,.27),brick=C(.62,.086,.11),cream=C(1,.85,.57);
void child(V a,bool one){
 // Each player leans into a turn. The second child bounces at the score flash.
 float turn=sin(2.*t)*.13;
 float reach=S(8.,8.35,t)*(1.-S(9.,9.4,t));
 float side=one?1.:-1.;
 float lean=turn+(one?-.15:.14)+.13*sin(t*.74);
 V neck=V(-lean*29.,14.+(one?0.:-5.*reach));
 V b=rot(-lean)*(a-neck-V(0,18));
 C shirt=one?denim:C(.85,.25,.074);
 // Hands, controller, directional cross and thumb buttons
 V grip=V(35.*side+neck.x,25.+3.*sin(4.*t+side)-reach*7.);
 for(int j=-1;j<=1;j+=2){
  float k=float(j);
  V wrist=grip+V(11.*k,5);
  V elbow=V((k==side?34.:18.)*side,44.);
  taper(a,elbow,wrist,5.,3.4,skin*(k==side?.94:.67));
  taper(a,neck+V(16.*side,17),elbow,8.,5.,shirt*.92);
 }
 V r=rot(-turn*2.)*(a-grip);
 dab(r,14.,5.,black);
 for(int j=-1;j<=1;j+=2){
  float k=float(j);
  V l=r-V(9.*k,0);
  dab(l,6.,6.,C(.15,.12,.19));
  dab(l-V(2.*k,4),4.,6.,skin);
  if(j<0){
   if(rect(l,3.,1.)||rect(l,1.,3.))c=black;
  }else{
   dab(l-V(0,-2),1.1,1.1,blue);
   dab(l-V(2,0),1.1,1.1,brick);
  }
  ink(l,V(3.*k,4),V(1.*k,1.+sin(t*11.+side)),2.,skin*1.17);
 }
 ink(b,V(15.*side,1),V(23.*side,10),8.1,shirt*.87);
 if(oval(b-V(0,11),23.,31.)||oval(b,23.,17.)){
  c=shirt*(1.-abs(b.x)*.016+.12*cos(b.x*.48+b.y*.12));
  if(one&&abs(b.y-1.)<3.)c=cream*.89;
  if(!one&&mod(b.y+.017*b.x*b.x,9.)<2.)c=brick;
  if(abs(b.x)>19.)c*=.75;
 }
 dab(b+V(0,13),13.,6.,shirt*.57);
 dab(b+V(0,16),9.,6.,skin*.79);
 V h=rot(lean+.045*sin(t*3.))*(a-neck+V(0,15));
 h.x*=side;
 C hair=one?C(.08,.038,.089):C(.29,.085,.053);
 dab(h,18.,19.,skin);
 dab(h-V(17,4),4.,5.,skin);
 dab(h-V(18,4),2.,2.8,skin*.62);
 if(oval(h+V(2,4),20.,21.)||oval(h+V(4,-4),17.,14.)){
  float u=h.x,v=h.y;
  c=hair*(1.1+.19*cos(u*.92+v*.17)+.24*cos(v*.33));
  if(v< -14.+u*u*.023||u< -18.)c+=peach*.25;
  if(v>10.)c*=.65;
 }
 for(int j=-3;j<=3;j++){
  float k=float(j);
  V tuft=h-V(k*4.-2.,12.+2.*cos(k*3.));
  taper(tuft,V(0,-4),V(k*.72,4.),3.2,.26,hair);
 }
 if(!one){
  V tie=V(-16,3);
  V pony=rot(-.35+sin(t*3.)*.12)*(h-tie);
  taper(pony,V(0,0),V(-11,24),7.,5.,hair);
  taper(pony,V(-11,24),V(-18,31),5.2,.37,hair);
  ink(pony,V(-7,9),V(-10,21),1.,hair*1.56);
  dab(h-tie,4.,5.,cream);
  dab(h-tie+V(5,1),4.,3.,brick);
  ink(h,V(9,-9),V(16,-12),1.5,peach);
 }else{
  if(oval(h+V(2,10),21.,16.)&&h.y< -8.+.007*h.x*h.x){
   c=mix(brick*.61,brick*1.43,sat(.49+h.x*.029));
   if(abs(h.x+4.+.009*h.y*h.y)<.9)c*=.63;
   if(h.y> -11.+.007*h.x*h.x)c*=.66;
  }
  dab(h-V(1,-26),2.5,1.3,brick);
  dab(h-V(19,-8),9.,2.,brick);
  dab(h+V(5,9),6.,3.,black);
  ink(h,V(-11,-8),V(1,-8),1.,brick);
 }
 if(length(h-V(20,3))<2.)c+=peach*.38;
}
void power(V a){
 // Extended index, bent middle fingers, thumb and knitted cuff
 C shadow=C(.43,.19,.19),light=C(.89,.53,.35);
 taper(a,V(-135,71),V(-46,12),19.,13.,denim);
 taper(a,V(-62,21),V(-31,5),10.,10.,shadow);
 taper(a,V(-55,15),V(-28,2),8.,10.,skin*.75);
 V cuff=rot(.51)*(a+V(57,-18));
 if(rect(cuff,7.,14.))c=denim*(1.21+.2*cos(cuff.y*2.));
 for(int i=0;i<3;i++){
  float k=float(i);
  V b=a+V(21.+k*6.,-k*2.);
  taper(b,V(-6,-4),V(3,3),4.,3.,shadow);
  taper(b,V(3,3),V(4,11),3.,2.,shadow);
  ink(b,V(-3,-4),V(2,2),2.,skin*.79);
  ink(b,V(2,2),V(3,9),1.8,skin*.67);
 }
 taper(a,V(-27,-4),V(-12,-3),5.,3.4,skin*.91);
 taper(a,V(-12,-3),V(0,0),3.4,2.3,light);
 ink(a,V(-5,-2),V(-2,-1),1.,cream);
 taper(a,V(-38,7),V(-26,12),5.6,3.2,light);
 ink(a,V(-26,12),V(-21,10),3.,skin);
}
void stillLife(){
 // Potted fern, ceramic glaze and a stack of game cases
 V a=p-V(279,143);
 if(abs(a.x)<14.-a.y*.17&&a.y>0.&&a.y<23.)c=brick*(1.24-.032*a.x);
 if(rect(a-V(0,3),16.,3.))c=peach*.72;
 for(int j=-5;j<=5;j++){
  float k=float(j);
  V leaf=rot(k*.29+.06*sin(t+k))*(a+V(0,2));
  float l=25.+14.*sin(k*24.);
  if(oval(leaf+V(0,l*.57),4.,l*.61)){
   c=mix(C(.05,.12,.11),C(.61,.56,.18),.35-.065*leaf.x-.009*leaf.y);
   if(abs(leaf.x)<.54)c+=.16;
  }
 }
 V cases=p-V(50,182);
 if(rect(cases,23.,12.)){
  c=mod(cases.y,6.)<1.?black:denim+.18*cos(floor(cases.y/6.)+C(1,3,4));
  if(abs(cases.x)<14.&&mod(cases.y,6.)<4.&&mod(cases.y,6.)>2.)c=cream*.65;
 }
}
void room(){
 float lamp=old?S(79.,80.,t):1.;
 float n=noise2(p*V(.035,.48));
 c=C(.49,.25,.19)+.07*n+.04*cos(x*.29);
 if(y>150.)c=C(.28,.105,.1)+.11*n;
 if(y>150.&&mod(y,9.)<1.)c*=.58;
 if(abs(y-148.)<3.)c=black;
 if(x>90.&&y<149.&&abs(sin(x*.21)+sin(y*.24))<.17)c+=.048;
 if(y>156.&&oval(p-V(160,192),120.,28.))c=mix(c,denim,.43);
 if(abs(length((p-V(160,192))/V(117,26))-1.)<.033)c=peach*.64;
 if(x<91.&&y<110.){
  c=mix(C(.84,.16,.18),C(1,.94,.44),y*.01);
  if(length(p-V(49,57))<21.)c=C(1,1,.75);
  if(y>82.-25.*rnd(V(floor(x/11.))))c=C(.43,.17,.26);
  if(y>90.-14.*rnd(V(floor(x/7.)))&&mod(x,5.)<2.&&mod(y,7.)<3.)c=peach;
  if(mod(y,10.)<3.||mod(x,44.)<4.||y>105.)c=C(.32,.13,.13);
 }
 // A framed mountain print and a shelf of cartridge cases
 if(rect(p-V(270,38),32.,26.))c=black;
 if(rect(p-V(270,38),28.,22.))c=y>28.+abs(x-264.)*.76?C(.24,.23,.34):peach;
 if(rect(p-V(168,24),53.,3.))c=black;
 if(rect(p-V(168,12),46.,9.))c=mod(x,7.)<2.?black:C(.44,.21,.18)+.22*cos(C(0,2,4)+floor(x/7.));
 if(rect(p-V(270,38),28.,22.)){
  dab(p-V(282,30),6.,6.,cream);
  if(y>35.+abs(x-277.)*.93)c=denim;
  if(y>50.+3.*sin(x*.4))c=black;
 }
 if(abs(x-93.)<4.&&y<110.)c=black;
 if(!old)stillLife();
 // Desk fan
 V f=p-V(56,110);
 if(rect(f-V(0,30),3.,31.)||rect(f-V(0,55),20.,3.))c=black;
 if(length(f)<29.){
  V r=rot(old?0.:t*6.)*f;
  for(int j=0;j<3;j++){
   if(oval(r-V(13,0),13.,7.))c=C(.36,.53,.48);
   r=rot(2.094)*r;
  }
  if(mod(length(f),5.)<1.||length(f)>27.||abs(f.x)<1.)c=black;
 }
 dab(f,5.,5.,peach*.61);
 if(rect(p-V(164,157),74.,25.))c=C(.28,.115,.081)+.09*n;
 if(rect(p-V(164,151),64.,11.))c=black;
 V a=p-V(165,88);
 if(rect(a,65.,49.)){
  c=C(.17,.13,.18)+.055*n;
  if(abs(a.y)>46.||abs(a.x)>63.)c+=.09;
  if(abs(a.x)>61.&&abs(a.y)>45.)c*=.45;
  if(a.x>47.&&a.y>34.&&mod(a.x,5.)<2.)c=cream*.49;
  if(a.x>49.&&mod(a.y,4.)<2.)c=black;
  if(length(a-V(56,40))<2.)c=C(1,.2,.12);
 }
 V q=a+V(5,1);
 q*=1.+.043*dot(q/V(55,42),q/V(55,42));
 if(rect(q,54.,43.)){
  c=black;
  if(rect(q,50.,39.)){
   if(!old){
    c=mix(C(.14,.07,.48),C(.89,.21,.53),q.y*.02+.5);
    if(q.y>10.*sin(q.x*.14+t)+6.)c=C(.15,.09,.32);
    if(length(q-V(20,-12))<10.)c=peach;
    if(q.y>11.)c=mod(q.y+t*28.,6.)<1.?blue:C(.08,.07,.24);
    V ship=q-V(18.*sin(t*2.),3.);
    if(abs(ship.x)<10.&&ship.y>abs(ship.x)*.75-5.&&ship.y<5.)c=abs(ship.x)>7.?brick:cream;
    if(abs(ship.x)<2.&&abs(ship.y)<4.)c=blue;
    if(abs(ship.x)<5.&&abs(ship.x)>2.&&ship.y>4.&&ship.y<10.)c=blue;
    if(abs(q.y+32.)<1.&&q.x< -5.&&q.x> -42.)c=blue;
    c+=.35*exp(-abs(t-8.)*5.);
   }else{
    c+=C(.05,.14,.29)*lamp+blue*exp(-abs(q.y)*.31)*sin(lamp*3.14159);
    if(t>80.){
     caption((q+V(44,6))/2.);
     if(abs(q.y-12.)<1.&&abs(q.x)<8.&&fract(t)<.67)c=blue;
    }
   }
   c*=.9+.1*cos(y*3.14);
   c+=C(.084,.049,.052)*S(18.,40.,-q.x-.45*q.y);
  }
 }
 // Controller cords, system, memory card and soda can
 for(int j=-1;j<=1;j+=2){
  if(abs(x-160.-float(j)*(y-148.)*.79-6.*sin(y*.13))<1.4&&y>150.)c=black;
 }
 if(rect(p-V(160,164),29.,10.))c=C(.58,.54,.53)-step(166.,y)*.24;
 if(oval(p-V(160,159),15.,4.))c=black+.24;
 V deck=p-V(160,164);
 if(rect(deck,28.,8.)){
  if(abs(deck.x)>19.&&deck.y<1.&&mod(deck.x,2.)<.8)c*=.61;
  if(abs(deck.y-2.)<.6)c*=.4;
  if(abs(abs(deck.x)-16.)<5.&&abs(deck.y-5.)<1.9)c=black;
  if(abs(deck.x)<3.&&abs(deck.y+5.)<1.)c=blue*.61;
 }
 if(rect(p-V(160,172),9.,6.))c=C(.83,.74,.59);
 if(rect(p-V(160,171),6.,3.))c=mix(black,blue,lamp);
 V card=p-V(160,171);
 if(rect(card,5.8,2.9)){
  c*=.62+.19*cos(card.y*4.);
  if(abs(card.x)<4.&&abs(card.y)<2.)c=black;
  if(abs(card.x)<3.5&&abs(card.y)<1.7&&mod(card.x+.4,1.)<.72)c=blue*lamp;
 }
 if(length(p-V(137,166))<2.)c=C(.1,1,.34)*lamp;
 if(!old&&rect(p-V(246,174),7.,14.))c=abs(y-174.)>11.?C(.86):C(.78,.05,.065)+.26*cos(x*.41);
 if(!old&&rect(p-V(246,174),6.,11.)){
  if(abs(y-174.+3.*sin(x*.51))<1.6)c=cream;
  if(x<244.)c+=.14;
 }
 if(old){
  c=mix(c,C(.05,.092,.21)+c.bgr*.49,.88);
  // Dust and a diagonal shaft of morning light replace the blind shadows.
  float ray=x-.66*y;
  c+=C(.11,.14,.18)*exp(-abs(ray-19.)*.034);
  if(abs(y-38.)<1.2&&abs(x-165.)<65.)c+=.12;
  if(x>238.&&y>132.+.27*abs(x-282.)&&y<173.+.19*abs(x-282.))
   c=C(.19,.22,.32)+.056*cos(x*.34+y*.056)+.025*n;
 }
 c+=blue*lamp*.185*exp(-length(a)*.012);
 if(old){
  float hand=S(74.,78.,t)*(1.-S(79.,82.,t));
  V tip=V(138,166)+V(-171,82)*(1.-hand);
  power(p-tip+V(0,3.-3.*S(78.,79.,t)));
 }
 if(!old){
  child(p-V(106,164.+2.*sin(t*3.)),true);
  child(p-V(213,158.+3.*sin(t*2.)),false);
 }
 if(y>206.+5.*cos(x*.043)){
  c=old?C(.29,.26,.34)+.055*cos(x*.15):C(.44,.103,.13)+.1*cos((x+y)*.25)*cos((x-y)*.25);
 }
 if(old&&y>205.)c+=.042*sin(x*.22+y*.05);
 if(!old)c+=peach*.18*S(.46,.57,fract((y-.38*x)*.082))*(1.-x/320.);
 if(!old)c+=peach*.38*exp(-length(p-V(49,57))*.014);
 for(int i=0;i<2;i++){
  V b=p+V(t*4.,-t*float(i+1)*3.);
  V h=floor(b/31.);
  if(length(mod(b,31.)-V(15)+12.*sin(V(rnd(h+1.7),rnd(h+3.))*21.))<.8)c+=peach*.67;
 }
}
float cross2(V a,V b){return a.x*b.y-a.y*b.x;}
void tri(V a,V b,V d,C hue){
 float det=cross2(b-a,d-a);
 if(abs(det)<.1)return;
 V uv=V(cross2(p-a,d-a),cross2(b-a,p-a))/det;
 if(min(uv.x,uv.y)>=0.&&uv.x+uv.y<=1.)c=hue*(.68+.29*uv.x+.16*uv.y+.13*rnd(floor(uv*32.)));
}
// Adjacent slices share their edge so the gorge is continuous as it streams by.
V bank(float k,float z,float side,float h){
 float n=rnd(V(k,side));
 float bend=1.56*sin(k*.34);
 float width=3.6+n*1.22+h*(.43+n*.63+.23*sin(k*.7));
 return floor(V(160,101)+160./z*V(bend+side*width,2.-h*(1.05+n*1.56+.49*sin(k*.51))));
}
void canyon(float k,float z,float side){
 V a=bank(k,z,side,0.),b=bank(k+1.,z+1.,side,0.);
 C fog=C(.64,.75,.91);
 float light=.76+.34*side+.23*sin(k*13.);
 for(int layer=0;layer<4;layer++){
  float h=float(layer+1);
  V d=bank(k,z,side,h),e=bank(k+1.,z+1.,side,h);
  C rock=layer==0?C(.12,.33,.29):C(.29,.32,.44);
  if(layer==3)rock=C(1,.98,.92);
  rock=mix(rock*light,fog,sat(z*.048));
  tri(a,b,d,rock);
  tri(d,e,b,rock*1.17);
  if(layer==2)tri(d,e,mix(b,e,.58),mix(rock,C(1),.83));
  if(layer==0){
   ink(p,a,b,max(.53,6./z),C(.68,.94,.96));
   for(int i=0;i<6;i++){
    float f=float(i)/6.;
    V base=mix(mix(a,d,.27),mix(b,e,.27),f);
    float w=(4.+rnd(V(k,f))*8.)/z;
    tri(base-V(w,0),base+V(w,0),base-V(0,w*4.),C(.058,.17,.21)+z*.018);
   }
  }
  a=d;b=e;
 }
 // Pairs of gates give a speed cue independently of the horizon.
 if(mod(k,5.)==0.){
  V pole=V(160,101)+V(side*2.55,2.)*160./z;
  float s=16./z;
  ink(p,pole,pole-V(0,31.*s),s,black);
  ink(p,pole-V(0,23.*s),pole-V(0,30.*s),.8*s,peach);
  dab(p-pole+V(0,31.*s),s*1.7,s*1.7,cream);
 }
}
void asteroid(V a,float w,float seed,C hue){
 if(length(p-a)>w*1.5)return;
 V pivot=a+w*V(-.29,.14);
 V prev=V(0);
 for(int i=0;i<=8;i++){
  float angle=float(i)*.785398+seed*6.28+t*(seed-.48);
  V dir=V(cos(angle),sin(angle));
  V q=a+dir*w*(.74+.47*rnd(V(i%8,seed)));
  if(i>0){
   C face=hue*(.52+.63*sat(.42-dir.y*.74-dir.x*.38));
   tri(prev,q,pivot,face);
   tri(prev,mix(prev,q,.43),mix(prev,pivot,.51),face*1.32);
  }
  prev=q;
 }
}
void fighter(V a,float sway){
 float boost=.5+.5*sin(11.*t);
 float bankAngle=.54*sway;
 V b=rot(bankAngle)*(a-V(48.*sway,61.+7.*sin(t*2.)));
 float u=abs(b.x),v=b.y;
 C alloy=C(.78,.83,.96)*(1.-.36*sin(bankAngle)*sign(b.x));
 C stripe=C(1,.18,.16);
 if(u<52.&&v>u*.69-21.&&v<u*.15+14.){
  c=alloy*(v>u*.69-17.?1.:.68);
  if(u>41.||abs(u-34.)<2.)c=stripe;
  if(abs(v-u*.15-10.)<1.4)c=denim;
  if(v>u*.15+12.)c=black;
 }
 if(abs(u-48.)<1.5&&v>7.&&v<23.)c=alloy;
 if(u<9.&&v> -25.+u*1.85&&v<18.)c=u<5.?alloy:denim;
 if(oval(b+V(0,7),5.6,11.)){
  c=mix(denim,blue*.93,sat(-v*.053));
  if(abs(b.x+2.)<1.)c+=.34;
 }
 V pod=V(u-13.,v-9.);
 if(rect(pod,6.,11.))c=abs(pod.x)<4.?alloy*.87:denim;
 if(abs(pod.x+.21*v)<2.6&&v<11.&&v> -11.)c=v< -6.?stripe:alloy;
 if(rect(pod-V(0,8),6.4,4.))c=black;
 if(abs(pod.x)<5.&&v>16.&&v<20.)c=blue;
 float flame=v-20.;
 if(flame>0.&&flame<26.+boost*6.&&abs(pod.x)<4.-flame*.13)c=mix(C(1),blue*.43,flame*.05);
 c+=blue*1.13*exp(-length(V(pod.x,flame*.56))*.21);
 if(length(V(u-48.,v-16.))<2.&&fract(t*2.)<.19)c=C(1);
}
void flight(){
 bool space=t>=44.;
 float sway=sin(t*.78);
 V a=p-V(160,101);
 float r=length(a);
 if(space){
  c=C(.021,.02,.115)+C(.46,.13,.68)*pow(mist(p*.012+t*.04),3.);

  float id=floor(atan(a.y,a.x)*98.);
  if(fract((210./(r+1.)+t*2.+rnd(V(id)))*.24)<.014&&rnd(V(id))>.74)c+=.7;
  V b=p-V(215.-(t-44.)*4.,70);
  float l=length(b);
  c+=C(.83,.21,.43)*exp(-abs(l-53.)*.084);
  if(l<53.)c=mix(C(.98,.48,.19),C(.15,.055,.29),sat(.55+.009*(b.x+b.y)+.18*sin(b.y*.52+1.4*noise2(b*.2))));
  V ring=rot(.29)*b;
  float radius=length(ring*V(1,5));
  if((ring.y>0.||l>53.)&&radius<102.&&radius>66.)c=mix(c,peach,.49+.26*cos(radius*2.));
 }else{
  float dusk=S(26.,43.,t);
  c=mix(mix(C(.09,.36,.85),C(.22,.065,.38),dusk),mix(C(1,.79,.48),C(1,.37,.12),dusk),sat(y*.009));
  c+=.34*S(.55,.72,mist(V(x*.013+t*.21,y*.066)));
  if(length(a-V(69.-dusk*102.,-47.+32.*dusk))<22.)c=C(1,1,.79);
  if(y>100.){
   float z=260./(y-99.);
   float facet=noise2(floor(V((x-160.)*.07*z,z*57.+t*171.))*.2);
   c=mix(C(.04,.19,.38),C(.17,.84,.86),facet*.81+sat(z*.043));
   if(abs(x-229.+102.*dusk+18.*(facet-.5))<76.*facet&&facet>.54)c+=peach*.64;
  }
 }
 for(int j=17;j>=1;j--){
  float z=float(j)-mod(t*3.,1.)+.22;
  float k=float(j)+floor(t*3.);
  float s=160./z;
  for(int i=-1;i<=1;i+=2){
   float n=rnd(V(k,i));
   V mid=floor(V(160.+s*(float(i)*(3.+n*4.)+2.*sin(k*.34)),101.+s*(space?n*6.-3.:2.)));
   if(space){
    asteroid(mid,s*(.33+.42*n),n,mix(C(.54,.31,.46),C(.48,.44,.68),sat(z*.048)));
   }else canyon(k,z,float(i));
  }
 }
 if(!space)c=mix(c,c*C(1.18,.65,.75)+C(.1,.024,.049),S(29.,43.,t));
 fighter(a,sway);
 if(abs(r-16.)<1.&&abs(a.x*a.y)>55.)c=blue;
}
void main(){
 t=float(frame)/60.;
 old=t>=68.;
 V q=floor(gl_FragCoord.xy);
 at(q);
 if(t<20.||old){
  float zoom=old?S(81.,87.,t):S(13.,20.,t);
  V target=old?V(160,87):V(160,171);
  at(mix(q,target,zoom*(old?.65:.98)));
  room();
  if(t<5.||(old&&t<73.))dateStamp((q-V(18,18))/2.);
 }else flight();
 float cut=min(abs(t-20.),abs(t-44.));
 c=mix(c,C(.93,.98,1),1.-S(0.,.89,cut));
 c*=S(0.,1.85,abs(t-68.));
 finish(90.);
}
