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
void main(){
 if(pass==0)return;
 vec3 p=local;
 vec2 m=p.xy+p.z*vec2(.7,.84);
 float grain=.72+.24*ns(m*172.)+.11*ns(m*vec2(26.,300.));
 vec3 base=red;
 if(k==80){
  vec2 q=world.xy;
  vec3 sky=paper*(.63+.21*q.y);
  float sun=length((q-vec2(-.49,.39))*vec2(1.777,1.));
  sky=mix(sky,red,1.-S(.305,.31,sun));
  for(int i=0;i<3;i++){
   float d=q.x*4.+float(i)*32.+scroll*(.05+.047*i);
   float y=.31*ns(vec2(d,0))+.13*ns(vec2(4.*d,3.))-.13*float(i)-.05;
   sky=mix(sky,vec3(.53,.401,.294)*(.72-.14*i),1.-S(y-.01,y,q.y));
  }
  hdr=vec4(sky*grain,1);return;
 }
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 if(k==0||k==20){
  base=paper*.74;
  float s=world.x+scroll;
  float crease=abs(fract(.31*s+.212*world.z)-.5);
  base*=1.-.16*exp(-crease*81.)*run;
  base*=.91+.12*ns(vec2(s,world.z)*vec2(4,114));
  float shadow=exp(-.54*sq(world.x)-2.8*sq(world.z));
  base*=1.-shadow*.29*fold;
  if(world.y>.03)base=mix(base,red,.21);
 }else if(k==1){
  vec2 q=uv-.5;
  float seam=abs(abs(q.x)-abs(q.y));
  base=paper*(1.-.16*exp(-400.*seam));
  for(int i=0;i<3;i++){
   float y=q.y+.078*float(i)-.103;
   float x=q.x+.16*float(i)-.14+.04*sin(y*18.);
   float s=S(-.26,-.21,y)*(1.-S(.111,.27,y));
   float w=.042*s*(.86+.22*ns(q*119.));
   if(abs(x)<w&&y<-.31+.67*S(.6+i,1.64+i,T))base=mix(ink,paper,S(33.,37.,T));
  }
  vec2 seal=abs(q-vec2(.347,-.349));
  if(seal.x<.038&&seal.y<.048){
   if(seal.x>.032||seal.y>.043||abs(seal.y-.017)<.004||abs(seal.x-.013)<.004)base=red;
  }
 }else if(k==21)base=mix(ink,paper,S(.31,.81,uv.y));
 else if(k==22)base=uv.y<.12?ink:red;
 else if(k==16)base=id%3==0?ink:red;
 else{
  vec3 fur=mix(vec3(.854,.048,.009),vec3(1.04,.29,.026),.5+.4*n.y);
  base=fur;
  if(k==2){
   float t=p.x*4.72+.33*sin(6.*p.y+2.*p.x)+.08*sin(14.*p.y+4.*p.x);
   float w=.146+.072*sin(9.*p.x)-.25*max(0.,-p.y);
   base=mix(fur,ink,stripe(t,w));
   if(p.y<-.273)base=paper;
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
  if(k==4)base=uv.y>.36?ink:fur;
  if(k==6||k==19||k==14)base=paper;
  if(k==6&&length(fract(p.zy*19.)-.5)<.144&&p.x>.543)base=ink;
  if(k==7||k==8||k==10||k==17||k==18)base=ink;
  if(k==9)base=vec3(2.2,.57,.028);
  if(k>=11&&k<=13)base=mix(fur,ink,stripe(uv.y*2.12+.22*sin(uv.x*TAU),.122));
  if(k==15)base=uv.y>.86?ink:mix(fur,ink,stripe(uv.y*8.,.198));
  base=mix(ink,base,S(.08,.6,fold));
  if(T>34.&&k==2)base=mix(base,paper,.72*stripe(p.x*4.72+.33*sin(6.*p.y),.096)*S(34.,37.,T));
  if(T<4.&&world.x>1.66*S(3.55,4.,T)*2.-1.69)discard;
 }
 float vis=visible();
 float light=abs(dot(n,lamp));
 vec3 c=base*(vec3(.387,.32,.30)+vis*(.35+.73*light)*vec3(1.,.96,.91));
 c*=grain;
 hdr=vec4(c,1);
}
