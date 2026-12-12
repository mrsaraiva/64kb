in vec3 world,local,shadow;
in vec2 uv;
flat in int k,id;
layout(binding=0) uniform sampler2DShadow shade;
out vec4 hdr;
vec3 paper=vec3(1.21,1.06,.817),red=vec3(.877,.066,.016),ink=vec3(.009,.005,.009);
float stripe(float x,float w){return 1.-S(w,w+.015,abs(fract(x)-.5));}
float visible(){
 vec3 q=.5+.5*shadow;
 if(max(abs(shadow.x),abs(shadow.y))>.99)return 1.;
 q.z-=.0014;
 float f=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)f+=texture(shade,q+vec3(i,j,0)*.00069);
 return f/9.;
}
float fibers(vec2 q){
 float s=ns(q*vec2(31.,610.));
 s+=.74*ns(rot(.31)*q*vec2(383.,53.));
 s+=.62*ns(q*246.);
 return s*.42;
}
vec3 gold=vec3(1.42,.704,.152);
vec3 mountains(vec2 p){
 vec2 q=p*vec2(1.777,1.);
 float noise=fibers(q);
 vec3 c=mix(vec3(1.19,.73,.424),paper,S(.13,.69,q.y));
 float sun=length(q-vec2(-.89,.418));
 float grain=ns(q*212.);
 c=mix(c,vec3(.98,.059,.019)*(.84+.26*grain),1.-S(.316,.322,sun+.006*noise));
 c+=gold*exp(-156.*abs(sun-.345))*.57;
 float cloud=ns(q*vec2(4.,23.)+.042*T)*.66+.34*ns(q*vec2(15.,84.));
 c=mix(c,paper,S(.62,.84,cloud)*.66);
 for(int i=0;i<5;i++){
  float l=float(i);
  float x=q.x+.061*scroll*(1.+l)+33.*l;
  float peak=.13+.28*ns(vec2(2.24*x,l))+.131*ns(vec2(x*5.3,l))+.028*ns(vec2(x*31.,l))-.134*l;
  float d=peak-q.y;
  if(d>0.){
   float grit=ns(vec2((x+q.y*.53)*116.,q.y*15.));
   float fog=S(.013,.32,d+.09*cloud);
   vec3 wash=mix(vec3(.37,.277,.247),vec3(.046,.087,.096),l*.24);
   c=mix(wash*(.73+.38*noise+.31*grit),paper,.53-.084*l+.45*fog);
   c+=gold*.36*exp(-180.*d)*S(.21,.77,noise);
  }
 }
 for(int i=0;i<11;i++){
  float j=float(i);
  vec2 b=vec2(.51+.45*hash(j+.27)+.17*sin(T*.46+j*.3),.58+.16*sin(j*1.77)+.031*sin(T+j));
  vec2 r=(q-b)*vec2(32.,61.);
  if(abs(r.x)<1.&&abs(r.y-(.77*sin(T*3.4+j)*abs(r.x)-.35*sq(r.x)))<.096*(1.-abs(r.x)))c=ink;
 }
 return c*(.86+.19*noise);
}
void main(){
 if(pass==0)return;
 vec3 p=local;
 vec2 m=p.xy+p.z*vec2(.7,.84);
 float grain=.72+.24*ns(m*172.)+.11*ns(m*vec2(26.,300.));
 vec3 base=red;
 if(k==80){
  hdr=vec4(mountains(world.xy),1);return;
 }
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 if(k==0||k==20){
  base=paper*(.64+.12*fibers(vec2(p.x+scroll,p.z)));
  vec2 q=vec2(world.x+scroll,world.z);
  float band=ns(q*vec2(2.,12.))+.18*ns(q*vec2(45.,116.));
  base=mix(base,vec3(.33,.208,.138),.26*run*S(.53,.81,band));
  float fiber=fibers(q);
  if(fiber>.74)base=mix(base,gold,.78*run);
  if(abs(p.x)>1.82||abs(p.z)>1.82)base*=.77+.23*fold;
  float s=world.x+scroll;
  float crease=abs(fract(.31*s+.212*world.z)-.5);
  base*=1.-.16*exp(-crease*81.)*run;
  base*=.91+.12*ns(vec2(s,world.z)*vec2(4,114));
  float shadow=exp(-.54*sq(world.x)-2.8*sq(world.z));
  base*=1.-shadow*.29*fold;
  if(world.y>.03)base=mix(base,red,.21);
  for(int i=0;i<4;i++){
   float side=i%2==0?1.:-1.,front=i<2?1.:-1.;
   float phase=stride+side*.67+(front<0.?2.53:0.);
   vec2 foot=rot(turn)*vec2(.812*front+run*.64*sin(phase)+.074,side*.295);
   base*=1.-.59*fold*(1.-leap)*exp(-51.*dot(p.xz-foot,p.xz-foot)-3.*run*max(.0,cos(phase)));
  }
 }else if(k==1){
  vec2 q=uv-.5;
  float seam=abs(abs(q.x)-abs(q.y));
  base=paper*(1.-.16*exp(-400.*seam));
  float edge=.5-max(abs(q.x),abs(q.y));
  float dust=ns(q*418.);
  float goldLine=exp(-940.*abs(edge-.031))+.63*exp(-880.*abs(edge-.038));
  base=mix(base,gold*.78,goldLine*.96);
  float finalInk=S(33.,37.,T);
  vec2 circle=q-vec2(.013,-.024);
  float angle=atan(circle.y,circle.x);
  float radius=length(circle)+.003*sin(26.*angle)+.006*dust;
  float body=1.-S(.264,.278,radius);
  base=mix(base,red,.25*finalInk*body);
  float width=.007+.021*sq(sin(angle+.64));
  if(abs(radius-.293)<width&&angle<2.92)base=mix(base,red,finalInk*(.72+.28*dust));
  if(abs(radius-.323)<.004*dust)base=mix(base,gold,.81*finalInk);
  for(int i=0;i<3;i++){
   float y=q.y+.078*float(i)-.103;
   float x=q.x+.16*float(i)-.14+.04*sin(y*18.);
   float s=S(-.26,-.21,y)*(1.-S(.111,.27,y));
   float f=ns(vec2(x*1030.,y*34.));
   float w=.042*s*(.61+.38*f+.24*ns(q*119.));

   if(abs(x)<w&&y<-.31+.67*S(.6+i,1.64+i,T))base=mix(ink,paper,finalInk);
   if(abs(x)<.12&&y<-.31+.67*S(.6+i,1.64+i,T)&&dust>.946)base=mix(ink,paper,finalInk);
  }
  vec2 seal=abs(q-vec2(.377,.377));
  if(seal.x<.045&&seal.y<.054){
   if(seal.x>.04||seal.y>.049||abs(seal.y-.017)<.004||abs(seal.x-.013)<.004)base=mix(red,base,.26*dust);
  }
 }else if(k==21)base=mix(ink,paper,S(.31,.81,uv.y));
 else if(k==22)base=uv.y<.12?ink:red;
 else if(k==16)base=id%3==0?ink:id%3==1?gold:red;
 else if(k==23||k==24){
  float t=S(-4.8,-2.19,p.z);
  base=mix(vec3(.61,.472,.321),vec3(.086,.112,.071),t);
  if(k==23){
   base*=.75+.29*uv.x;
   if(fract(uv.y*9.)<.041)base*=.51;
  }
  if(k==24&&uv.x>.46)base*=1.54;
 }
 else if(k==25)base=mix(vec3(.24,.204,.184),paper,.48+uv.x*.44);
 else if(k==26)base=gold;
 else{
  vec3 fur=mix(vec3(.854,.048,.009),vec3(1.04,.29,.026),.5+.4*n.y);
  base=fur;
  if(k==2){
   float t=p.x*4.72+.33*sin(6.*p.y+2.*p.x)+.08*sin(14.*p.y+4.*p.x);
   float w=.132+.067*sin(9.*p.x)-.24*max(0.,-p.y);
   t+=.061*fibers(vec2(p.x,p.y));
   w+=.024*sin(p.x*29.+p.y*18.);
   base=mix(fur,ink,stripe(t,w));
   if(p.y<-.243+.039*sin(10.*p.x))base=paper;
   if(p.y>.08&&abs(fract(t)-.5)<w+.022&&abs(fract(t)-.5)>w)base=gold;
  }
  if(k==3||k==5){
   float z=abs(p.z);
   float w=.18-.31*z;
   base=mix(fur,ink,stripe(7.1*(p.y+.55*z)+.28*sin(11.*z),w+.029));
   if(k==5){
    base=mix(fur,paper,S(-.22,.06,-p.y));
    if(z>.41&&stripe(7.*p.y-2.*p.x,.149)>.48)base=ink;
   }
  }
  if(k==31){
   base=cos((id+uv.x)*TAU/18.)<-.21?paper:fur;
   if(id%3==1&&uv.y>.38)base=ink;
  }
  if(k==4)base=uv.y>.34?ink:fur;
  if(k==27||k==28)base=paper;
  if(k==29)base=uv.x>.52?paper:mix(red,paper,.5);
  if(k==30)base=red;
  if(k==6||k==19||k==14)base=paper;
  if(k==6&&length(fract(p.zy*19.)-.5)<.144&&p.x>.543)base=ink;
  if(k==7||k==8||k==10||k==17||k==18)base=ink;
  if(k==9)base=vec3(2.2,.57,.028);
  if(k>=11&&k<=13)base=mix(fur,ink,stripe(uv.y*2.12+.22*sin(uv.x*TAU),.122));
  if(k==15)base=uv.y>.86?ink:mix(fur,ink,stripe(uv.y*8.,.198));
  if(k==14&&uv.y>.38&&abs(sin(8.*p.z+13.*uv.x))<.106)base=ink;
  float fleck=fibers(p.xy+p.z*.52);
  base*=.78+.37*fleck;
  base=mix(ink,base,S(.08,.6,fold));
  if(T>34.&&k==3)base=mix(base,paper,.95*stripe(p.y*6.1+abs(p.x)*.86,.083)*S(34.,37.,T));
  if(T>34.&&k==9)base=mix(base,gold,S(34.,37.,T));
  if(T>34.&&k==2)base=mix(base,paper,.93*stripe(p.x*3.21+.37*sin(5.*p.y),.104)*S(34.,37.,T));
  if(T<4.&&world.x>1.66*S(3.55,4.,T)*2.-1.69)discard;
 }
 float vis=visible();
 float light=abs(dot(n,lamp));
 vec3 c=base*(vec3(.387,.32,.30)+vis*(.35+.73*light)*vec3(1.,.96,.91));
 c*=grain;
 if(k==0)c*=.77+.23*vis;
 if(k==28)c=vec3(2.);
 if(k==26)c*=1.64;
 hdr=vec4(c,1);
}
