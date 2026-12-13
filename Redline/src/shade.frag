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
float dusk=S(33.,70.,t);
float dist=22.*(t-1.8*(1.-exp(-t/1.8)));
float tunnel=S(9.,11.,t)-S(23.,24.,t);
float bend=(.68*sin(t*.86)+.42*sin(t*.41))*(1.-tunnel);
float H=104.+5.*sin(t*.65)+4.*sin(t*.32);
float cx(float h){return 160.+bend*94.*sq(max(0.,1.-h*.011));}
float wave(float v){return ns(V(v,2.))+.49*ns(V(v*2.8,7))+.24*ns(V(v*6.3,1));}
float sun=203.-.9*t-32.*bend;
float hill=S(22.,27.,t)-S(38.,42.,t);
float air=S(38.,42.,t)-S(51.,55.,t);
float city=1.-S(12.,16.,t);
float localLight(float z){
 return 1.-S(0.,3.5,abs(mod(z+7.,14.)-7.));
}
void panorama(){
 float m=length(p-V(sun,H-55.+51.*S(0.,69.,t)));
 float h=1.-sat(y/H);
 vec3 top=mix(col(0x16115b),col(0x35216f),dusk);
 c=mix(top,col(0xbd378f),floor((1.-h)*16.)/16.);
 c=mix(c,col(0xff9253),S(.44,1.,1.-h));
 if(rnd(p)>.994&&h>.61)c+=.36;
 glow(0xff9236,.73*sq(sat(1.-m/93.)));
 if(m<28.+dusk*9.&&mod(y,5.)>=floor(3.*S(H-41.,H,y)))put(y<H-24.?0xffffb3:0xffdc64);
 V q=p+V(floor(t*5.-bend*24.),0.);
 float cloud=ns(q/V(53,6))+.45*ns(q/V(19,4));
 if(cloud>1.04&&y>18.)c=mix(c,col(cloud<1.11?0xff8781:0xb64a8d),.76);
 for(int i=0;i<3;i++){
  float j=float(i),u=x+floor(t*(4.+j*3.)-bend*43.);
  float a=wave(u*.013+13.*j);
  float height=(12.+hill*50.+city*6.)*a;
  height*=1.-S(49.,53.,t)*(1.-S(134.,266.,x));
  if(y>H+5.+j*4.-height){
   c=mix(col(0xce5787),col(0x492774),j*.38+.17);
   if(y<H+8.+j*4.-height)c+=.13;
  }
 }
 if(city>0.){
  for(int i=0;i<4;i++){
   float j=float(i),u=x+floor(t*(5.+j*j*1.75)-bend*28.);
   float w=9.+j*5.;
   float id=floor(u/w)+j*22.;
   float a=mod(u,w);
   float base=H+5.*j;
   float roof=floor(base-city*(7.+hash(id)*63.+8.*j)*(.41+.59*S(0.,98.,abs(x-cx(0.)))));
   if(y<roof&&abs(a-3.)<1.&&y>=roof-11.)put(y==roof-11.?pink:plum);
   if(y>=roof){
    c=mix(col(0x803b8e),col(navy),.33*j);
    if(a<2.)put(grape);
    if(mod(a,4.)<2.&&mod(y,4.)<2.&&rnd(floor(V(u,y)/4.))>.43)put(i%2==0?0xff9c87:0x6edaf7);
    if(i==3&&a>5.&&a<11.&&y>roof+7.&&y<roof+31.)put(mod(y,5.)<2.?white:pink);
   }
  }
 }
 if(y>=H&&city<.5&&x<cx(y-H)){
  float r=ns(V((x+t*13.)*.075,y*1.9));
  c=mix(col(0x443d96),col(0xe86a8e),r);
  if(abs(x-sun+11.*sin(y*37.+t))<r*28.+.21*(y-H))put(r>.5?lemon:0xff9140);
  if(r>.86)put(ice);
 }
}
void pavement(){
 float h=y-H;
 if(h<1.)return;
 float X=x-cx(h),u=abs(X),w=1.56*h;
 float z=dist+710./h;
 float strip=mod(z,8.);

 if(city>.5||X>0.||air>.4){
  put(city>.5?0x312045:air>.4?0xa8605f:0x743861);
  if(strip<4.)c*=1.18;
  if(city>.5&&abs(fract(u/(h*.83))-.5)<.022)put(0x6e347d);
  if(air>.4&&u>w*1.34&&u<w*2.9){
   put(u<w*1.42?white:steel);
   if(strip<4.&&abs(u-w*2.)<.06*h)put(white);
   if(strip<1.&&abs(u-w*1.62)<.11*h)put(gold);
   if(strip<1.8&&abs(u-w*2.38)<.18*h)put(ice);
  }
 }
 if(u<w*1.18){
  put(strip<4.?0x3b3457:0x41395f);
  if(u>w*1.05)put(navy);
  if(u>w*.965&&u<w*1.04)put(strip<4.?0xff445a:white);
  if(abs(u-w*.9)<h*.017)put(ice);
  if(abs(u-w*.32)<.026*h&&strip<3.8)put(lemon);
  if(abs(u-w*.32)<.09*h)c+=.036;
  if(mod(z,22.)<3.&&abs(u/h-.56)<.03)put(steel);
  if(strip<1.&&abs(u-w*.842)<.025*h)put(lemon);
  float glint=localLight(z);
  glow(tunnel>.5?cyan:pink,glint*(.065+tunnel*.23));
  if(mod(y,3.)==1.&&abs(X-bend*19.)<w*.4)glow(0xff9631,dusk*.15);
 }
}
void tube(){
 // The distance to the arched roof or either wall gives the texture row.
 float nearZ=22.*(14.-t),farZ=22.*(24.-t);
 if(farZ<1.)return;
 float X=x-160.,u=abs(X);
 float h=y-H;
 float k=max(u/2.04,-h/1.54);
 float z=710./max(k,1.);
 if(nearZ>0.&&nearZ<118.&&z<nearZ&&k>=h){
  float sc=710./nearZ;
  V wall=V(X,h)/sc;
  if(abs(wall.x)<7.&&wall.y> -3.7&&wall.y<1.){
   put(mod(wall.y*11.,2.)<1.?steel:navy);
   if(abs(wall.x)<2.28&&wall.y> -1.77)put(cyan);
   if(abs(wall.x)<1.8&&abs(wall.y+2.45)<.4)put(black);
   if(abs(wall.x)<1.7&&abs(wall.y+2.45)<.3&&abs(mod(wall.x+.5,1.)-.5)<.15+wall.y+2.5)put(cyan);
  }
  return;
 }
 if(z<nearZ||z>farZ||k<h)return;
 float v=mod(z+dist,14.);
 float tile=mod(h/k*12.,3.);
 // Recessed service panels and receding ceiling ribs.
 if(-h>u*.75){
  put(v<1.?0x0a092a:navy);
  if(v<1.1&&abs(u/k)<1.8)put(steel);
  if(abs(u/k-1.)<.16&&v<9.)put(v<8.?ice:ocean);
  if(abs(u/k-.44)<.04)put(grape);
 }else{
  put(v<1.?black:tile<.27?0x291958:0x40296a);
  if(v>4.&&v<10.&&abs(h/k+.01)<.2)put(navy);
  if(v>5.&&v<9.&&abs(h/k+.01)<.15&&mod(v,1.)<.35)put(grape);
  if(abs(h/k+.42)<.057)put(pink);
  if(abs(h/k-.75)<.042)put(cyan);
  if(abs(h/k-.18)<.23&&v<1.7)put(gold);
 }
 glow(cyan,.32*localLight(z+dist));
}
void palm(V a){
 float u=a.x+5.*sin(a.y*.021);
 if(a.y<=0.&&a.y> -79.&&abs(u)<3.+.02*a.y)put(u< -1.?0xbd5062:plum);
 a+=V(-5,78);
 if(!box(a,52,48))return;
 for(int i=0;i<10;i++){
  float j=float(i),k=.07+j*.637;
  V q=rot(k)*a;
  float d=abs(q.y-.012*q.x*q.x*sign(cos(k)));
  if(q.x>0.&&q.x<48.&&d<1.+(4.+2.*sin(q.x*2.-q.y))*sin(q.x*.065))put(i%2==0?0x132049:0x3d2052);
 }
}
void roadside(){
 for(int i=14;i>=0;i--){
  float z=14.*float(i)+14.-mod(dist,14.);
  if(z<2.)continue;
  float h=710./z;
  float s=h/66.;
  float worldTime=t+z/22.;
  if(worldTime>=13.2&&worldTime<24.)continue;
  for(int k=0;k<2;k++){
   float side=k==0?-1.:1.;
   V a=(p-V(cx(h)+side*h*1.87,H+h))/s;
   a.x*=side;
   if(!box(a,75,147))continue;
   float id=floor((dist+z)/14.+.1);
   if(worldTime<13.||mod(id,4.)==0.){
    if(abs(a.x)<2.&&a.y<=0.&&a.y> -121.)put(steel);
    if(line(a,V(0,-120),V(-28,-133))<2.)put(black);
    if(box(a-V(-29,-133),12,3))put(ice);
    glow(cyan,.56*sat(1.-length(a+V(29,133))/18.));
   }else if(worldTime>52.||worldTime<41.)palm(a);
   else if(box(a,2,15))put(gold);
   if(box(a,3,16))put(a.y< -9.?gold:navy);
   if(worldTime>=24.&&worldTime<41.&&mod(id,3.)==1.&&box(a+V(0,29),9,10)){
    put(lemon);
    if(abs(a.x+abs(a.y+29.)-3.)<3.)put(black);
   }
  }
 }
}
void resort(){
 if(t<11.||t>41.){
  float h=y-H;
  if(h>=0.&&city>.5&&h<23.&&abs(x-cx(h))>2.*h){
   if(mod(x,12.)<2.&&h<21.)put(navy);
   if(h<2.||abs(h-11.)<1.)put(pink);
  }
 }
 if(t>13.&&t<24.||t>41.&&t<52.)return;
 if(t>24.&&t<40.){
  float q=x+floor(t*16.+bend*20.);
  float h=y-H;
  if(x>cx(h)+2.*max(h,0.)+18.&&h> -hill*(44.*wave(q*.021)+11.)+11.){
   float u=ns(V(q*.06,y*.08))+.33*ns(V(q,y)*.29);
   put(u>.81?0x9e4d78:u>.56?0x683162:0x49255b);
   if(u>.97)put(0xe07673);
  }
 }
 if(t>24.&&t<41.||t>52.){
  for(int i=0;i<3;i++){
   float j=float(i);
   V a=p-V(mod(68.*j+3.*t,238.)-27.,H+6.+6.*j);
   if(x<cx(y-H)-(y-H)*2.){
    if(a.y<=0.&&a.y> -15.&&a.x>0.&&a.x<(15.+a.y)*.54)put(lemon);
    if(a.y<=0.&&a.y> -10.&&a.x<0.&&-a.x<(10.+a.y)*.54)put(pink);
    if(box(a,9,1))put(black);
   }
  }
 }
}
void jet(V a){
 float u=abs(a.x);
 if(u>116.||abs(a.y)>50.)return;
 if(abs(a.y+20.)<3.-.06*u&&u<37.)put(steel);
 if(u<3.+.16*(a.y+38.)&&a.y< -2.&&a.y>=-38.)put(u<2.?red:plum);
 if(a.y> -3.-u*.11&&a.y<11.-u*.18&&u<113.)put(a.y< -u*.13?ice:steel);
 if(abs(a.y+u*.1)<.74&&u>15.&&u<111.)put(lemon);
 if(u>109.&&u<114.&&abs(a.y+13.)<3.)put(a.x<0.?red:cyan);
 float r=length(V(u-39.,a.y-9.));
 if(r<10.)put(r<7.?black:0xdb9fb4);
 if(r<7.&&cos(atan(a.y-9.,u-39.)*9.+t*39.)>.3)put(steel);
 if(r<2.)put(gold);
 if(oval(a,15,18)){
  put(a.y>8.?steel:a.y>3.?0xffab8b:white);
  if(a.y< -4.&&a.y> -10.&&u<11.&&u>1.)put(navy);
 }
 if(u<14.&&abs(a.y+7.)<4.&&mod(u,5.)<.88)put(white);
 if(u>17.&&u<102.&&abs(a.y+u*.16-3.)<.7)put(navy);
 if(u>54.&&u<61.&&abs(a.y+2.)<4.)put(steel);
 if(u>109.&&u<115.&&abs(a.y+13.)<2.&&fract(t*1.6)<.18)put(white);
 if(abs(u-13.)<3.&&a.y>12.&&a.y<24.)put(black);
}
void airfield(){
 for(int i=0;i<3;i++){
  float u=x-312.+floor((t-40.)*24.)-float(i)*137.;
  float h=y-H;
  if(abs(u)<22.&&h<7.&&h> -12.)put(0x584261);
  if(abs(u)<5.&&h<=0.&&h> -44.)put(steel);
  if(abs(u)<16.&&abs(h+37.)<5.)put(h< -39.?white:navy);
  if(abs(u)<15.&&abs(h+38.)<.6&&mod(u,4.)<3.)put(cyan);
  if(u==0.&&h< -39.&&h> -51.)put(black);
  if(u==0.&&abs(h+51.)<.6&&sin(t*6.)>.2)put(red);
 }
 float u=sat((t-40.)/10.);
 float k=.087+4.8*pow(u,5.);
 V a=p-V(225.-60.*u,H-12.-18.*u-45.*k);
 jet(rot(-.09*sin(t*1.2))*a/k);
}
void rail(){
 float h=y-H;
 if(h<=0.||t>13.3&&t<24.||air>.7)return;
 float u=abs(x-cx(h));
 if(u<1.9*h||u>2.2*h)return;
 float z=dist+710./h;
 if(abs(u-2.08*h)<.08*h)put(mod(z,8.)<1.?lemon:steel);
 if(abs(u-2.16*h)<.023*h)put(0xffb29f);
}
// Two lanes of traffic share the player's projection. The passing car
// approaches its closest point at the same time as the lane adjustment.
void traffic(){
 for(int i=0;i<9;i++){
  float j=float(i);
  float z=(7.+7.*j-t)*10.+9.;
  if(z<3.||z>150.)continue;
  float h=710./z;
  float side=i%2==0?1.:-1.;
  V a=(p-V(cx(h)+side*.99*h,H+h))*74./h;
  float u=abs(a.x),v=a.y;
  if(u>34.||v>5.||v< -34.)continue;
  if(oval(a,31.,4.))put(black);
  if(v> -9.&&v<1.&&u>16.&&u<25.)put(black);
  float top=i%3==0?-32.:-26.;
  if(v< -5.&&v>=top&&u<min(26.,18.+.74*(v-top))){
   put(i%3==0?gold:i%3==1?cyan:ice);
   if(v<top+2.)put(white);
   if(v< -17.&&v>top+3.&&u<16.+.31*(v-top))put(v<top+5.?grape:navy);
   if(v> -16.&&v< -10.)put(u<14.?navy:u<23.?red:gold);
   if(v> -11.&&v< -7.&&u<6.)put(lemon);
   if(abs(v+14.)<1.&&u>16.)put(ice);
   if(v> -7.)put(plum);
   if(abs(v+17.)<.74)put(ice);
   if(u<11.&&v> -15.&&v< -12.&&mod(u,3.)<1.)put(steel);
   if(u>14.&&u<23.&&v> -13.&&v< -11.)put(rose);
   if(v>top+3.&&v< -18.&&abs(a.x+v*.61+11.)<2.)put(steel);
   if(u>23.)c*=.69;
  }
 }
}
float curveAt(float z){
 return (.68*sin(z*.86)+.42*sin(z*.41))*(1.-S(9.,11.,z)+S(23.,24.,z));
}
float lane(float z){
 float pass=0.;
 for(int i=1;i<=9;i++){
  float dt=z-float(i)*7.+.12;
  pass+=(i%2==1?-1.:1.)*exp(-sq(dt/(dt<0.?1.32:1.69)));
 }
 return curveAt(z+.51)*.23+.31*pass;
}
void coupe(){
 float depart=S(64.,71.,t);
 float speed=S(0.,5.4,t);
 float turn=curveAt(t+.27);
 float brake=S(.49,1.,abs(curveAt(t+.64)))*(1.-depart);
 float h=mix(91.-10.*speed+3.*brake,8.,depart);
 float light=localLight(dist+710./h);
 float s=h*(.00612+.0013*(1.-speed));
 float lateral=lane(t);
 float yaw=clamp(.61*turn+.91*(lane(t+.32)-lane(t-.32)),-.96,.96);
 float roll=.049*curveAt(t-.19)+.031*(lane(t)-lane(t-.32));
 V center=V(cx(h)+lateral*h,H+h);
 V q=(p-center)/s;
 float Y=q.y;
 if(abs(q.x)>112.||Y< -84.||Y>42.)return;
 // Contact remains on the asphalt while the sprung body leans.
 if(oval(q,68.,8.))c*=.24;
 if(Y>1.&&Y<32.){
  float streak=exp(-sq((abs(q.x)-39.)/13.)-Y*.096);
  glow(red,streak*(.55+.51*brake)*(.54+.46*ns(V(x*.2,y*.3+dist))));
 }
 float tire=abs(q.x);
 if(tire>34.&&tire<58.&&Y<=1.&&Y> -23.){
  put(black);
  if(mod(tire+.2*Y,6.)<1.6&&Y< -2.)put(0x332346);
 }
 q.y+=roll*q.x+.64*speed*sin(dist*1.82)+1.8*brake;
 q.x+=yaw*(q.y+10.)*.23;
 Y=q.y;
 float u=abs(q.x);
 // Reveal the inside flank when the chase camera trails the nose.
 float flank=q.x*sign(yaw)-60.;
 if(flank>0.&&flank<14.*abs(yaw)&&Y< -6.-flank&&Y> -35.-flank*.42){
  put(Y< -31.?0xff6051:Y< -22.?red:rose);
  if(Y> -19.-flank*.58)put(navy);
 }
 float edge=60.-max(0.,-Y-31.)*.6;
 // Door mirrors, glass, louvers, sunlit pillars.
 if(abs(u-57.)<8.&&Y> -47.&&Y< -38.)put(Y< -44.?0xff6b54:rose);
 if(Y> -66.&&Y< -32.&&u<34.+(Y+66.)*.78){
  put(black);
  if(Y>=-64.&&u<32.+(Y+64.)*.78){
   put(Y< -61.?0xffa268:0xde1a36);
   if(Y> -60.&&Y< -35.&&u<28.+(Y+60.)*.71){
    put(Y< -55.?0xb35b9b:Y< -48.?0x493b77:navy);
    float gl=mod(Y+(dist+710./h)*2.+q.x*.15,28.);
    if(gl<4.&&tunnel>.1)put(ice);
    if(abs(q.x-11.-turn*20.-Y*.42)<5.)glow(pink,.37);
    if(mod(Y,5.)<2.||u>37.)c*=.47;
   }
  }
 }
 if(Y>=-39.&&Y<=-5.&&u<edge){
  put(Y< -35.?0xff6652:Y< -18.?0xc01037:Y< -14.?red:0x720c34);
  if(u>53.)put(u<56.?0xff5c4b:0xb41336);
  if(abs(Y+29.)<8.&&u<54.){
   put(black);
   float d=length(V(abs(u-35.)-8.,Y+29.));
   if(d<6.7)put(d<2.6?lemon:d<5.?0xff5328:0xd30b34);
   if(d<7.)glow(lemon,brake*.44);
   if(u<19.&&mod(Y,4.)<1.9)put(0x502240);
  }
  if(Y> -20.&&Y< -7.&&u<15.)put(black);
  if(Y> -18.&&Y< -9.&&u<12.)put(lemon);
  // Resolve the plate on the final pixel grid to avoid shimmering letters.
  V plate=p-round(center+V(2.*yaw,-14.)*s);
  if(s>.41&&box(plate,5.,2.)){
   put(lemon);
   if(abs(plate.x)==3.&&abs(plate.y)<2.||abs(plate.x)<2.&&plate.y==0.)put(navy);
  }
  if(Y> -11.&&u>18.&&u<48.)put(black);
  if(abs(Y+7.)<3.&&abs(u-40.)<6.)put(abs(u-40.)<4.?black:ice);
  if(Y< -35.||Y> -22.&&Y< -18.)glow(ice,light*.64);
  if(abs(u-50.)<5.)glow(turn*q.x>0.?ice:pink,.33*abs(turn)+.26*light);
 }
 if(box(V(u-39.,Y+40.),3,5))put(black);
 if(box(q+V(0,43),57,3))put(Y< -44.?0xff9f81:Y< -42.?red:0x620e34);
 if(box(q+V(0,44),55,1.55))glow(ice,light*.87);
 if(abs(u-36.)<15.&&abs(Y+29.)<8.)glow(red,.24+.43*brake);
 if(abs(u-40.)<4.&&Y>=-5.&&Y<2.+3.*sin(t*52.)&&fract(t*.49)<.085)put(Y< -1.?ice:cyan);
}
void logo(){
 const int name[7]=int[](17,4,3,11,8,13,4);
 float enter=S(.3,1.3,t),exitTime=S(4.,5.,t);
 V a=p-V(160.+floor(450.*(enter+exitTime-1.)),38.);
 a.x+=floor(a.y*.31);
 if(abs(a.x)<152.&&abs(a.y)<16.&&mod(a.y,5.)<2.)glow(pink,.36);
 for(int j=0;j<2;j++){
  V q=floor((a+V(102,17)-V(2,3)*(1.-float(j)))/5.);
  int i=int(floor(q.x/6.));
  if(i>=0&&i<=6&&glyph(V(mod(q.x,6.),q.y),name[i]))put(j==0?black:q.y<3.?ice:q.y==3.?cyan:q.y<5.?pink:red);
 }
}
void main(){
 panorama();
 if(t>40.&&t<52.)airfield();
 pavement();resort();tube();rail();roadside();traffic();coupe();
 if(t<5.)logo();
 if(t>45.&&t<50.){
  float shadow=1.-S(.09,.63,abs(t-47.94+(y-163.)*.002));
  c*=1.-shadow*.41*S(H-4.,H+25.,y);
 }
 color=vec4(round(clamp(c,0.,1.)*31.)/31.*S(0.,.6,t)*(1.-S(69.8,71.96,t)),1.);
}
