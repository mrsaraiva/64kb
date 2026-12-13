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
C dark=C(.035,.026,.095),amber=C(1,.64,.24),snow=C(.76,.86,1),fur=C(.023,.014,.052);
float dawn,street,leap,run;
// A tapered stroke with round ends. All coordinates are in the local pose.
void taper(V a,V b,V d,float r,float s,C col){
 V j=d-b;
 float u=sat(dot(a-b,j)/max(.001,dot(j,j)));
 if(length(a-b-u*j)<mix(r,s,u))c=col;
}
void dab(V a,float w,float h,C col){if(oval(a,w,h))c=col;}
float walk,fold,tilt,press,look;
C edge=C(.22,.19,.34),mid=C(.084,.065,.15);
void cat(V a){
 float breath=sin(t*3.)*.32;
 float phase=walk/26.;
 float bob=.59*cos(phase*12.566)*run;
 float belly=-12.+press*3.+fold*5.-leap*2.+breath;
 V hip=V(-8.-leap*2.,belly+bob-tilt);
 V chest=V(8.+leap*2.,belly-bob+tilt+fold*2.);
 V head=chest+V(5.+fold*1.5,-5.-look*3.+leap*2.+fold*4.);
 // Tail follows the pelvis, then wraps around the sleeping cat.
 V tail=hip;
 for(int i=1;i<=16;i++){
  float k=float(i)/16.;
  V b=hip+V(-23.*k,(-9.+leap*9.+sin(t*2.-k*4.)*4.)*k-5.*sin(k*3.14));
  b=mix(b,hip+V(11.-17.*cos(3.12*k-1.),6.*sin(3.12*k-1.)+1.),fold);
  taper(a,tail,b,1.62,1.45,mid);
  tail=b;
 }
 // Stance covers 57% of one stride. A grounded paw travels at floor speed.
 for(int i=0;i<4;i++){
  bool fore=i%2==1;
  float side=fore?1.:-1.;
  float z=fract(phase+(i<2?.5:0.)+(fore?.23:0.));
  float swing=sat((z-.57)/.43);
  float dx=7.41-26.*min(z,.57)+14.82*S(0.,1.,swing);
  V joint=fore?chest:hip;
  V paw=V(8.*side+dx*run,-.9-5.1*sin(swing*3.14159)*run);
  paw=mix(paw,joint+V(side*(10.+float(i)),(i<2?7.:3.)-side*tilt),leap);
  paw=mix(paw,V(8.*side,-2.),fold);
  V elbow=mix(joint,paw,.42)-V(side*(fore?1.8:3.6),.5);
  V ankle=mix(joint,paw,.74)+V(side*(fore?.15:1.8),0.);
  C leg=i<2?edge:fur;
  taper(a,joint,elbow,fore?2.6:4.,1.75,leg);
  taper(a,elbow,ankle,1.8,1.23,leg);
  taper(a,ankle,paw,1.25,1.,leg);
  dab(a-paw-V(.86,0),2.1,1.1,leg);
 }
 taper(a,hip,chest,5.8+fold,4.9,fur);
 dab(a-hip,6.1,6.2,fur);
 taper(a,chest,head,4.7,3.8,fur);
 taper(a,hip+V(-3,-5),chest-V(1,4),.8,.43,edge);
 V h=rot(.14+look*.37-fold*.43)*(a-head);
 dab(h,5.3,5.1,fur);
 dab(h-V(4,1),3.3,2.2,fur);
 taper(h,V(-2,-3),V(-4,-8),2.7,.48,fur);
 taper(h,V(2,-3),V(3,-7),2.,.47,fur);
 taper(h,V(-2,-4),V(-3,-6),1.,.27,C(.61,.29,.36));
 if(fold<.8&&fract(t*.32)>.038)dab(h-V(3,-.65),1.3,1.52,C(.88,1,.33));
 else ink(h,V(1,0),V(4,.4),.52,C(.74,.52,.38));
 ink(h,V(-5,3),V(1,5),.85,C(1,.095,.18));
 dab(h-V(1,6),1.05,1.1,amber);
}
void moonlit(){
 float n=mist(V(x*.011+t*.03,y*.035));
 c=mix(C(.035,.025,.15),C(.64,.36,.65),y*.005+n*.33);
 c=mix(c,mix(C(.93,.47,.41),C(1,.84,.57),y*.006),dawn);
 float moon=length(p-V(229,51));
 c+=C(.8,.66,.47)*exp(-moon*.049);
 if(moon<24.)c=C(1,.97,.83)-n*.12;
 if(rnd(p)>.995)c+=.6;
 for(int j=0;j<3;j++){
  float k=float(j),u=x+street*(.06+.13*k);
  float id=floor(u/42.),seed=rnd(V(id,k));
  V a=V(mod(u,42.)-21.,y-95.+seed*53.-k*36.);
  float roof=abs(a.x)*(.46+seed*.64);
  if(seed<.31)roof=max(0.,abs(a.x)-13.)*1.7;
  if(seed>.94&&abs(a.x)<4.&&a.y> -22.){
   c=dark+.11;
   if(abs(a.x)<1.5&&a.y< -14.)c=amber;
  }
  if(a.y>roof||rect(a-V(11,8),3.,12.)){
   c=mix(C(.29,.215,.48),dark,k*.36)+dawn*.21;
   if(a.y>14.&&mod(a.y,14.)<7.&&mod(a.x,10.)<4.&&rnd(floor(a/V(10,14))+id)>.45)c=amber*.85;
   if(a.y>17.&&mod(a.y,14.)<1.)c*=.81;
   if(a.y>roof&&a.y<15.)c*=.61;
   if(abs(a.y-roof)<1.35)c=snow*.78;
   if(a.y>1.&&a.y<11.&&abs(a.x)<3.)c=amber*(.55+.41*seed);
  }
 }
}
void cathedral(V a){
 float u=abs(a.x),v=a.y;
 if(u>93.)return;
 float tower=abs(u-62.);
 if(v> -80.+u*.68||(tower<18.&&v> -134.+tower*2.9)){
  c=dark*1.9+noise2(floor(a)*.2)*.062;
  if(tower<4.&&v> -82.&&v< -55.)c=amber;
  if(u<42.&&v> -23.&&mod(u,14.)<6.)c=amber*.9;
  V b=a+V(0,49);
  float r=length(b),angle=atan(b.y,b.x);
  if(r<22.&&fract(angle*2.546)>.13&&mod(r,7.)>.95)c=.69+.31*cos(C(.3,2,4)+angle*8.+floor(r/7.)*2.);
  c+=C(.33,.12,.09)*exp(-r*.04);
 }
 if(v> -86.&&tower<17.){
  if(mod(v,18.)<2.)c+=.13;
  if(tower>13.)c+=.065;
  if(abs(tower-7.)<2.&&mod(v,29.)<14.)c=amber*.68;
 }
 if(abs(v+80.-u*.68)<2.&&u<44.)c=snow;
}
void rooftops(){
 moonlit();
 // Layers of moonlit fog isolate the silhouette from the windows.
 c=mix(c,C(.39,.396,.63),.78*S(110.,185.,y));
 if(t>43.)cathedral(p-V(540.-(t-44.)*33.,153));
 if(t<24.){
  V a=p-V((t-14.)*85.,117.+136.*(1.-S(5.,12.,t)));
  if(abs(a.y)<14.&&a.x<0.&&a.x> -540.){
   c=abs(a.y)>11.?C(.6,.14,.17):dark;
   if(abs(a.y+2.)<6.&&mod(a.x,25.)<17.)c=amber;
   if(mod(a.x,90.)<3.)c=dark;
  }
  if(a.y>12.&&a.y<20.)c=dark;
  if(a.y>20.&&a.y<23.)c=snow*.58;
  if(a.y>23.&&length(V(mod(x+street*.25,60.)-30.,min(0.,a.y-49.)))>26.)c=dark+.07;
  if(a.x<0.&&a.x> -540.){
   float u=mod(a.x,90.);
   if(abs(a.y-10.)<1.)c=amber;
   if(abs(a.y+14.)<1.)c=snow;
   if(abs(a.y+2.)<6.&&mod(a.x,25.)<17.){
    if(mod(a.x,25.)<2.||abs(a.y+6.)<.6)c=dark;
    if(oval(V(mod(a.x,25.)-9.,a.y-1.),3.,4.))c=dark+.16;
   }
   if(abs(u-45.)<3.&&a.y< -14.&&a.y> -22.)c=dark;
  }
  if(abs(a.y+22.)<.9)c=dark;
  c+=amber*.7*exp(-length(a)*.057);
 }
 float s=x+street;
 V b=V(mod(s,240.)-120.,y-190.);
 float a=abs(b.x);
 if(a<95.&&b.y>0.){
  c=dark+noise2(V(s,y)*.19)*.06;
  if(mod(b.y,5.)<1.||mod(b.x+floor(b.y/5.)*7.,13.)<1.)c+=.044;
  if(b.y>8.&&b.y<13.)c=C(.19,.18,.26);
  if(b.y<8.)c=mix(snow,C(.37,.42,.68),b.y*.1);
  if(b.y>16.){
   V w=V(mod(b.x,32.)-10.,b.y-30.);
   if(rect(w,10.,14.))c=dark;
   if(rect(w,8.,12.)&&abs(w.x)>1.&&abs(w.y+3.)>1.)c=amber*(.73+.22*cos(w.x*.55));
   if(rect(w-V(0,14),12.,2.))c=snow*.7;
  }
 }
 V l=b+V(71,75);
 if(abs(l.x)<2.&&l.y>0.&&l.y<76.)c=dark;
 if(abs(l.x)<10.-abs(l.y)*.38&&abs(l.y)<13.)c=abs(l.x)<5.&&abs(l.y)<8.?amber:dark;
 if(abs(l.x)<12.&&abs(l.y+12.)<1.5)c=snow;
 if(abs(l.x)<9.&&l.y< -12.&&l.y> -21.+abs(l.x))c=dark;
 if(abs(l.x)<4.&&abs(l.y-71.)<6.)c=dark;
 c+=amber*.85*exp(-length(l)*.045);
 if(abs(l.x)<29.&&abs(l.y-77.)<3.)c+=amber*(1.-abs(l.x)/29.)*.35;
}
void library(){
 c=mix(C(.14,.056,.12),C(.58,.21,.11),y*.004);
 V a=V(mod(x+street*.51,96.)-48.,mod(y,29.));
 float b=rnd(V(floor((x+street*.51)/6.),floor(y/29.)));
 if(a.y<26.&&a.y>3.+9.*b)c=C(.28,.14,.13)+C(.32,.23,.22)*cos(b*12.+C(0,2,3))*.7;
 if(abs(a.x)>44.||a.y>26.)c=dark;
 if(mod(a.x,6.)<1.)c*=.56;
 if(abs(a.y-20.)<1.)c+=amber*.18;
 if(a.y>11.&&a.y<25.&&abs(a.x)<44.&&mod(a.x,6.)>1.&&mod(a.x,6.)<5.){
  if(abs(a.y-23.)<.65||abs(a.y-13.)<.6)c=amber*.74;
  if(mod(a.x,6.)<3.&&a.y>15.&&a.y<19.)c+=.08;
 }
 float window=mod(x+street*.51,384.)-192.;
 if(length(V(window,min(0.,y-85.)))<52.){
  c=mix(C(.084,.14,.36),C(.68,.42,.63),y/170.);
  if(rnd(V(window,y))>.989)c=snow;
  if(abs(window)<3.||abs(y-91.)<3.||abs(window)>48.)c=dark;
 }
 if(y>=190.)c=C(.31,.13,.08)+mod(y,8.)*.013+.033*cos((x+street)*.25);
 if(abs(y-191.)<1.5||abs(y-201.)<1.)c=amber;
 if(y>205.)c*=.67+.24*cos((x+street)*.35);
 for(int i=0;i<17;i++){
  float k=float(i),u=mod(k*73.-t*24.,370.)-25.;
  V q=rot(.26*sin(k+t))*(p-V(u,92.+65.*sin(k*37.+t*.67)));
  float fly=S(28.+mod(k,5.),36.+mod(k,5.),t);
  if(fly>.6){
   dab(q,4.,2.,snow);
   taper(q,V(-2,0),V(-8,3),1.5,.3,snow);
   dab(q-V(3,-1),2.,2.,snow);
   ink(q,V(5,-1),V(7,0),.7,amber);
  }
  if(abs(q.x)<14.){
   float dy=q.y+abs(q.x)*(.44+fly*.72*sin(t*9.+k-.08*abs(q.x)));
   if(abs(dy)<3.7-.17*abs(q.x))c=mix(C(1,.8,.49),snow,fly);
   if(dy>2.&&dy<5.&&fly<.7)c=dark;
  }
 }
 c+=amber*.32*exp(-length(p-V(147,160))*.011);
}
void stage(){
 c=mix(dark,C(.45,.055,.18),y*.004);
 for(int j=-1;j<=1;j+=2){
  V a=p-V(160+j*96,20);
  if(abs(a.x+float(j)*a.y*.51)<a.y*.34)c+=C(.32,.19,.1);
 }
 V q=p-V(160,100);
 float radius=length(q);
 if(abs(radius-79.)<1.5||abs(radius-74.)<.7)c=amber;
 if(abs(radius-83.)<2.&&cos(atan(q.y,q.x)*60.)>.71)c=amber;
 c+=C(.28,.11,.09)*exp(-radius*.018);
 for(int i=0;i<6;i++){
  V b=rot(t*.22+float(i)*1.047)*q;
  float v=floor(b.x/9.);
  if(v>=0.&&v<12.&&abs(b.y+v*6.-24.)<6.)c=mod(b.x,9.)<2.?amber:C(.72,.32,.22);
 }
 if(abs(q.x)>90.+.39*y||y<15.+17.*abs(sin(x*.03)))c=C(.41,.025,.12)*(.78+.49*cos(x*.23));
 if(y>190.)c=C(.14,.045,.082)+amber*(.44+.1*cos((x+street)*.18))*(1.-(y-190.)*.018);
 if(y>216.)c=dark;
 V bulb=V(mod(x+street,23.)-11.,y-216.);
 c+=amber*exp(-length(bulb)*.28);
}
// Three-quarter portrait, lit from the window on the left.
C skin=C(.96,.64,.45),rose=C(.71,.35,.28),tea=C(.29,.12,.16);
C wool=C(.19,.33,.39),cream=C(1,.88,.67);
void portrait(V a){
 C silver=C(.88,.79,.72),shade=C(.54,.44,.49);
 // Chignon and loose wisps
 V bun=a-V(30,-20);
 dab(bun,17.,16.,shade);
 dab(bun+V(2,3),15.,13.,silver);
 if(length(bun)<14.&&mod(length(bun+V(2,2)),4.)<1.)c*=.86;
 ink(a,V(18,-20),V(40,-40),1.3,tea);
 dab(a-V(40,-40),3.,3.,amber);
 dab(a-V(3,-6),31.,32.,shade);
 dab(a-V(0,-9),30.,29.,silver);
 // The jaw narrows below the cheekbones.
 V face=a+V(5,-2);
 float u=face.x,v=face.y;
 if(oval(face,24.,27.)&&u<19.-max(0.,v-7.)*.83){
  c=mix(skin,rose,.16+.48*S(2.,19.,u)+.2*S(16.,26.,v));
  if(u< -18.)c+=C(.1,.1,.06);
  c+=C(.055,-.068,-.032)*exp(-length(face-V(1,9))*.14);
 }
 dab(face-V(-6,19),12.,8.,skin*.94);
 // Hairline follows the brow and curls around the ear.
 if(oval(a+V(1,7),29.,30.)&&v< -14.+.059*(u+10.)*(u+10.)&&v<6.){
  float arc=length(a-V(-15,-30));
  c=mix(cream,shade,S(-19.,29.,a.x)*.89);
  if(mod(arc+.03*a.x,5.)<1.)c*=.9;
  if(abs(arc-19.)<2.||abs(arc-24.)<1.)c+=.09;
 }
 dab(a-V(16,5),5.,7.,rose);
 dab(a-V(15,4),4.,5.,skin);
 dab(a-V(15,6),2.,3.,rose);
 dab(a-V(16,13),2.4,2.8,amber);
 dab(a-V(15,12),1.,1.,cream);
 // Nose, mouth, dimple and smile lines
 taper(face,V(-14,3),V(-17,11),2.1,2.2,rose);
 taper(face,V(-15,2),V(-18,10),1.9,2.,skin);
 ink(face,V(-19,11),V(-15,12),.64,tea);
 ink(face,V(-14,17),V(-8,17),.86,tea);
 ink(face,V(-8,17),V(-4,15),.83,tea);
 ink(face,V(-12,19),V(-8,19),.72,rose);
 taper(face,V(-5,12),V(-2,17),.7,.28,rose);
 ink(face,V(-16,-9),V(-6,-10),.57,rose);
 // Wire rims, temples and eyelids
 ink(face,V(8,1),V(20,-2),.94,tea);
 ink(face,V(-15,2),V(-9,2),.9,tea);
 for(int j=0;j<2;j++){
  V e=face-V(j==0?-20.:0.,3.);
  float w=j==0?5.7:8.8;
  float r=length(e/V(w,7.));
  if(r<1.)c=mix(c,C(.94,.78,.64),.19);
  if(abs(r-1.)<.118)c=tea;
  if(abs(r-.86)<.088&&e.y< -2.)c=cream;
  if(abs(e.x)<w*.59&&abs(e.y-.9+.064*e.x*e.x)<.82)c=tea;
  taper(e,V(-w*.55,-8),V(w*.3,-9),.85,1.32,shade);
  ink(e,V(2,3),V(5,2),.55,rose);
 }
}
void home(){
 moonlit();
 // Window frame, wallpaper, velvet chair and turned wooden trim
 if(x<23.||x>132.||y>149.){
  c=C(.42,.19,.17)+.045*cos(x*.42);
  if(abs(sin(x*.19)+cos(y*.14))<.18)c+=.052;
 }
 if(abs(x-75.)<3.||abs(y-85.)<3.||abs(x-132.)<6.||abs(x-23.)<6.||abs(y-150.)<6.)c=tea+.08*mod(x,4.);
 if(y>151.&&y<158.&&x<142.)c=cream*.72;
 V seat=p-V(226,123);
 float dist=length(seat/V(82,111));
 if(dist<1.){
  c=C(.36,.064,.146)*(.87+.15*cos((x+y)*.14)+.135*cos((x-y)*.14));
  if(dist>.91)c=dist<.94?amber*.82:tea;
  if(length(mod(seat,23.)-11.)<2.)c*=.53;
 }
 float breath=sin(t*2.)*.64;
 V b=p-V(216,146.+breath);
 // Knitted cardigan, scalloped collar, brooch
 if(oval(b,54.,59.)||rect(b-V(0,36),51.,23.)){
  c=wool*(1.05+.13*cos(b.x*.45+sin(b.y*.14))-.005*b.x);
  if(mod(b.y+abs(mod(b.x,6.)-3.),6.)<1.)c+=.048;
  if(abs(b.x+16.)<4.)c*=.65;
  if(length(V(b.x+16.,mod(b.y,16.)-8.))<2.)c=amber;
 }
 taper(b,V(-12,-56),V(0,-35),14.,13.,rose);
 for(int j=-1;j<=1;j+=2){
  V r=rot(-.56*float(j))*(b-V(-9+j*13,-33));
  dab(r,10.,19.,cream*.92);
  if(abs(r.x)<8.&&abs(r.y)<13.&&mod(r.x,4.)<1.)c*=.87;
 }
 dab(b+V(10,18),6.,5.,amber);
 dab(b+V(10,18),4.,3.,C(.09,.59,.61));
 portrait(rot(-.19-.09*look-.085*fold)*(p-V(201.-fold*4.,71.+breath+fold*4.)));
 // A quilt with diamonds and stitched edging
 if(y>191.||oval(p-V(151,223),90.,32.)){
  V a=V(x+.34*y,y*1.45);
  float d=dot(abs(mod(a,32.)-16.),V(1));
  c=mix(C(.49,.105,.125),C(.86,.35,.18),step(15.,d));
  if(abs(d-14.)<1.4||d<4.)c=cream*.91;
  c*=.84+.11*cos(x*.092)+.055*sin(x*.29);
  if(y<196.)c=tea;
 }
 // Teacup and steam on the sill
 if(x<83.){
  if(abs(length(p-V(65,138))-6.)<1.8)c=cream;
  dab(p-V(51,149),20.,2.,cream);
  if(abs(x-51.)<11.-.22*(y-131.)&&y>131.&&y<149.)c=cream*(1.-.018*(x-45.));
  dab(p-V(51,132),11.,2.,tea);
  if(y<131.&&y>101.&&abs(x-51.+3.*sin(y*.27+t*3.))<1.3)c+=.24*S(101.,126.,y);
 }
 c+=amber*.34*exp(-length(p-V(80,100))*.009);
}
void strokeCat(bool sleeve){
 float pet=S(74.,76.,t);
 V hand=V(202.-45.*pet+pet*9.*cos(t*2.5),157.+9.*pet+pet*3.*sin(t*2.5));
 if(sleeve){
 V elbow=V(251,155);
 taper(p,V(251,127),elbow,15.,15.,wool*.76);
 taper(p,elbow,hand+V(15,0),15.,10.,wool);
 taper(p,elbow-V(0,11),hand+V(17,-8),2.,1.,wool*1.48);
 ink(p,hand+V(14,-7),hand+V(13,9),3.2,cream);
 return;
 }
 V a=p-hand;
 taper(a,V(10,1),V(-4,0),6.,6.,rose);
 taper(a,V(10,0),V(-5,-1),5.5,5.6,skin);
 for(int j=0;j<3;j++){
  float k=float(j);
  taper(a,V(-6,3.-k*3.),V(-13.-k,7.-k*2.5),2.,1.4,rose);
  taper(a,V(-6,2.-k*3.),V(-13.-k,6.-k*2.5),1.6,1.,skin);
 }
 dab(a+V(8,2),1.1,1.9,amber);
}
void main(){
 t=float(frame)/60.;
 at(floor(gl_FragCoord.xy));
 dawn=S(62.,76.,t);
 bool outside=t<24.||(t>=42.&&t<55.);
 float homeward=S(69.,74.8,t);
 float cx=110.;
 // Gather at the edge, cross 68 pixels in 0.84s, settle on impact.
 float cycle=mod(t,5.);
 float roadTime=cycle*41.+35.*S(2.06,2.9,cycle);
 street=240.*floor(t/5.)+roadTime;
 walk=street/.8;
 float air=sat((cycle-2.06)/.84);
 float jump=outside?4.*air*(1.-air):0.;
 leap=outside?S(0.,.55,jump):0.;
 tilt=leap*(air-.5)*5.;
 press=outside?max(1.-S(0.,.21,abs(cycle-2.05)),1.-S(0.,.22,abs(cycle-2.93))):0.;
 fold=S(74.5,76.6,t);
 look=S(73.,74.,t)*(1.-S(74.,75.6,t));
 run=1.-leap;
 float scale=.8;
 if(t>=69.){
  street=3312.;
  home();
  strokeCat(true);
  cx=mix(-38.,154.,homeward);
  scale=1.58;
  walk=cx/scale;
  run=S(69.,70.,t)*(1.-S(73.,74.6,t));
 }else if(!outside){
  // Let the last book fly past before resuming the walk.
  float stop=t<42.?33.:62.;
  float slow=S(stop-1.,stop,t)*(1.-S(stop+2.,stop+3.,t));
  float pauseTime=clamp(t-stop,0.,2.);
  float startRamp=clamp(t-stop+1.,0.,1.),endRamp=clamp(t-stop-2.,0.,1.);
  float lost=pauseTime+startRamp*startRamp*startRamp*(1.-.5*startRamp)
             +endRamp-endRamp*endRamp*endRamp*(1.-.5*endRamp);
  street=(t-lost)*33.;
  look=slow;
  run=1.-slow;
  walk=street/scale;
  if(t<42.)library();else stage();
 }else rooftops();
 float ground=189.;
 if(t>=69.)ground=191.;
 if(!outside||abs(mod(cx+street,240.)-120.)<95.)
  dab(p-V(cx,ground+1.),16.*scale,1.5*scale,mix(c,dark,.58-.49*jump));
 cat((p-V(cx,ground-jump*30.))/scale);
 if(t>=69.)strokeCat(false);
 if(outside&&cycle>2.9&&cycle<3.5){
  float dt=cycle-2.9;
  for(int j=0;j<12;j++){
   float k=float(j);
   V point=V(117.-dt*(14.+k*5.),189.-dt*(39.+21.*sin(k)-124.*dt));
   if(point.y<190.)dab(p-point,.94,.94,snow);
  }
 }
 if(outside||(t>69.&&x>23.&&x<132.&&y<149.)){
  for(int j=0;j<3;j++){
   float k=float(j);
   V a=p+V(street*(.4+.2*k)+sin(t+k)*9.,-t*(13.+k*9.));
   V cell=floor(a/31.);
   if(length(mod(a,31.)-V(15)+12.*sin(V(rnd(cell),rnd(cell+6.))*44.))<.6+k*.42)c=mix(c,C(1),.63);
  }
 }
 float cut=min(min(abs(t-24.),abs(t-42.)),min(abs(t-55.),abs(t-69.)));
 c*=S(0.,.46,cut);
 finish(84.);
}
