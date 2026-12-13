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
void cat(V a){
 float phase=t*10.,stride=sin(phase);
 a.y+=1.7*cos(phase*2.)*run;
 V last=V(-16,-16);
 for(int i=1;i<=14;i++){
  float k=float(i);
  V b=V(-16.-k*2.1+sin(k*.42+t*3.)*k*.37,-16.-sin(k*.15)*14.+k*.54*sin(t*2.)+leap*k);
  ink(a,last,b,2.6,fur);
  last=b;
 }
 for(int i=0;i<4;i++){
  float side=i<2?-1.:1.,z=phase+float(i%2)*3.14159+side*.64;
  V hip=V(13.*side,-14);
  V foot=hip+V(sin(z)*7.*run+side*leap*11.,14.-5.*max(0.,cos(z))*run-5.*leap);
  V knee=mix(hip,foot,.5)+V(-side*3.,0);
  ink(a,hip,knee,3.2,fur);
  ink(a,knee,foot,2.,fur);
  ink(a,foot,foot+V(3,0),1.8,fur);
 }
 if(oval(a+V(0,16),20.+leap*4.,8.6))c=fur;
 V h=a-V(17,-23.+stride*run);
 if(oval(h,9.,8.)||oval(h-V(6,2),6.,3.2))c=fur;
 if(h.y<0.&&h.y> -14.+2.*abs(abs(h.x)-5.)&&abs(h.x)<9.)c=fur;
 if(oval(h-V(6,-1),1.6,1.8))c=C(.86,1,.37);
 if(oval(h-V(-3,8),6.,1.4))c=C(.99,.07,.14);
 if(length(h-V(2,10))<1.8)c=amber;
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
  float roof=abs(a.x)*.72;
  if(a.y>roof||rect(a-V(11,8),3.,12.)){
   c=mix(C(.29,.215,.48),dark,k*.36)+dawn*.21;
   if(a.y>14.&&mod(a.y,14.)<7.&&mod(a.x,10.)<4.&&rnd(floor(a/V(10,14))+id)>.45)c=amber*.85;
   if(abs(a.y-roof)<2.)c=snow*.69;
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
 if(abs(v+80.-u*.68)<2.&&u<44.)c=snow;
}
void rooftops(){
 moonlit();
 if(t>43.)cathedral(p-V(540.-(t-44.)*33.,153));
 if(t>10.&&t<26.){
  V a=p-V((t-14.)*85.,117.);
  if(abs(a.y)<14.&&a.x<0.&&a.x> -540.){
   c=abs(a.y)>11.?C(.6,.14,.17):dark;
   if(abs(a.y+2.)<6.&&mod(a.x,25.)<17.)c=amber;
   if(mod(a.x,90.)<3.)c=dark;
  }
  if(abs(a.y-15.)<3.)c=dark;
 }
 float s=x+street;
 V b=V(mod(s,240.)-120.,y-190.);
 float a=abs(b.x);
 if(a<95.&&b.y>0.){
  c=dark+noise2(V(s,y)*.19)*.06;
  if(b.y<8.)c=mix(snow,C(.37,.42,.68),b.y*.1);
  if(b.y>20.&&mod(b.x,32.)<17.&&mod(b.x,32.)>2.&&mod(b.y,23.)>4.)c=amber*(.65+.35*sin(s*.1));
 }
 V l=b+V(71,75);
 if(abs(l.x)<2.&&l.y>0.&&l.y<76.)c=dark;
 if(abs(l.x)<10.-abs(l.y)*.38&&abs(l.y)<13.)c=abs(l.x)<5.&&abs(l.y)<8.?amber:dark;
 c+=amber*.85*exp(-length(l)*.045);
}
void library(){
 c=mix(C(.14,.056,.12),C(.58,.21,.11),y*.004);
 V a=V(mod(x+t*17.,96.)-48.,mod(y,29.));
 float b=rnd(V(floor((x+t*17.)/6.),floor(y/29.)));
 if(a.y<26.&&a.y>3.+9.*b)c=C(.28,.14,.13)+C(.32,.23,.22)*cos(b*12.+C(0,2,3))*.7;
 if(abs(a.x)>44.||a.y>26.)c=dark;
 if(mod(a.x,6.)<1.)c*=.56;
 if(abs(a.y-20.)<1.)c+=amber*.18;
 if(y>=190.)c=C(.31,.13,.08)+mod(y,8.)*.013;
 for(int i=0;i<17;i++){
  float k=float(i),u=mod(k*73.-t*24.,370.)-25.;
  V q=rot(.26*sin(k+t))*(p-V(u,92.+65.*sin(k*37.+t*.67)));
  float fly=S(29.,38.,t);
  if(abs(q.x)<14.){
   float dy=q.y+abs(q.x)*(.44+fly*.72*sin(t*9.+k));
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
 for(int i=0;i<6;i++){
  V b=rot(t*.22+float(i)*1.047)*q;
  float v=floor(b.x/9.);
  if(v>=0.&&v<12.&&abs(b.y+v*6.-24.)<6.)c=mod(b.x,9.)<2.?amber:C(.72,.32,.22);
 }
 if(abs(q.x)>90.+.39*y||y<15.+17.*abs(sin(x*.03)))c=C(.41,.025,.12)*(.78+.49*cos(x*.23));
 if(y>190.)c=C(.22,.06,.14)+amber*(.25+.18*sin(y*2.));
}
void home(){
 moonlit();
 if(x<35.||x>161.||y>151.||abs(x-103.)<3.||abs(y-86.)<3.)c=C(.33,.13,.13)+noise2(p*.12)*.04;
 V b=p-V(219,108);
 if(oval(b,78.,96.))c=C(.41,.065,.13)+.07*sin(b.x*.32);
 if(oval(b-V(0,54),48.,74.))c=C(.22,.27,.34)+.04*sin(b.x*.6);
 if(oval(b+V(0,39),25.,28.)||oval(b+V(-18,58),13.,13.))c=C(.88,.77,.67);
 if(oval(b+V(7,30),19.,21.)||oval(b+V(25,29),5.,4.))c=C(.95,.58,.38);
 for(int i=0;i<2;i++){
  V a=b+V(20-i*14,29);
  if(abs(length(a)-6.)<1.)c=dark;
  if(oval(a,3.,.96))c=dark;
 }
 if(oval(b+V(2,49),18.,8.))c=snow*.92;
 if(oval(b+V(11,20),4.,.9))c=C(.57,.19,.14);
 if(oval(p-V(177,226),154.,42.)||rect(p-V(85,213),90.,24.))c=C(.61,.25,.13)+.045*cos((x+y)*.22);
 float curl=S(74.,77.,t);
 V a=p-V(153,173);
 if(oval(a,36.*curl,18.*curl+sin(t*3.)*.6*curl)||oval(a-V(21,-7),16.*curl,13.*curl))c=fur;
 if(curl>.4&&abs(a.x-21.)<16.&&a.y< -10.&&a.y> -28.+2.*abs(abs(a.x-21.)-9.))c=fur;
 if(curl>.7&&oval(a-V(27,-6),4.,1.2))c=amber;
 ink(p,V(239,131),V(195,150.+sin(t*2.)*4.),9.,C(.33,.39,.46));
 if(oval(p-V(188,151.+sin(t*2.)*4.),13.,6.))c=C(.94,.58,.38);
 c+=amber*.44*exp(-length(p-V(84,100))*.009);
}
void main(){
 t=float(frame)/60.;
 at(floor(gl_FragCoord.xy));
 dawn=S(62.,80.,t);
 street=t*48.;
 run=1.-S(72.,76.,t);
 float cx=110.+40.*S(69.,76.,t);
 leap=1.-S(0.,51.,abs(mod(cx+street+120.,240.)-120.));
 if(t>=69.)home();
 else if(t>=24.&&t<42.)library();
 else if(t>=55.&&t<69.)stage();
 else rooftops();
 if(t<76.2)cat((p-V(cx,189.-leap*44.*run))/(1.+S(69.,76.,t)*.36));
 if(t<24.||(t>=42.&&t<55.)||(t>69.&&x>35.&&x<161.&&y<151.)){
  for(int j=0;j<3;j++){
   float k=float(j);
   V a=p+V(street*.67+sin(t+k)*9.,-t*(13.+k*9.));
   V cell=floor(a/31.);
   if(length(mod(a,31.)-V(15)+12.*sin(V(rnd(cell),rnd(cell+6.))*44.))<.65+k*.45)c=mix(c,C(1),.63);
  }
 }
 float cut=min(min(abs(t-24.),abs(t-42.)),min(abs(t-55.),abs(t-69.)));
 c*=.32+.68*S(0.,.38,cut);
 finish(84.);
}
