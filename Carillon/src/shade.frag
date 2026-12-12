in vec3 world,normal,eye;
in vec2 tex;
flat in int mat;
flat in float pulse;
flat in float seed;
flat in float focus;
layout(binding=0) uniform sampler2DShadow shadowMap;
out vec4 hdr;
const vec3 gold=vec3(1,.49,.118),ice=vec3(.25,.68,1);
float rnd(vec2 p){vec3 h=fract(p.xyx*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
float noise2(vec2 p){
 vec2 u=fract(p),i=floor(p);u=u*u*(3.-2.*u);
 return mix(mix(rnd(i),rnd(i+vec2(1,0)),u.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),u.x),u.y);
}
float line(float x,float w){return 1.-S(w,w+max(.001,fwidth(x)),abs(x));}
vec3 glass(vec2 p){
 float r=length(p);
 float a=atan(p.y,p.x)/TAU+.5;
 float h=cos(12.*TAU*a);
 float f=fract(a*24.+.5)-.5;
 vec2 local=vec2(f*r*.262,r);
 float petal=length((local-vec2(0,2.2))*vec2(3.,1.));
 float band=r+.11*h;
 float node=length(vec2(f,r*2.-floor(r*2.)-.5));
 float lead=min(abs(fract(band*3.)-.5),abs(fract(f*2.+.15*sin(r*17.))-.5));
 vec3 col=mix(vec3(.04,.36,1.),vec3(.001,.07,.29),S(.1,.75,petal));
 if(mod(floor(band*3.)+floor(a*48.),5.)==0.)col=vec3(.81,.028,.016);
 if(petal<.45||abs(petal-.72)<.055||node<.114||r<.56)col=mix(gold,vec3(1,.87,.49),.5+.5*h);
 if(r>3.13){
  vec2 q=vec2(fract(p.x*.74)-.5,p.y);
  col=vec3(.008,.014,.026);
  if(abs(q.x)<.27&&q.y<1.9-abs(q.x)*2.)col=vec3(.09,.33,.53)*(.5+.5*sin(p.y*23.));
  lead=min(lead,abs(fract(p.x*6.)-.5));
 }
 float d=mod(T,.5);
 float flash=pulse;
 float on=step(.64,hash(floor(a*24.)+floor(T*2.)*11.));
 return col*(.58+.85*noise2(p*13.)+.22*noise2(p*77.))*(.035+S(6.,34.,T)*.34+flash*on*1.12)
       *(.09+.91*S(.018,.046,lead))*(.35+1.19*S(-2.,2.,p.y));
}
// Directional panorama of vertical pipe ranks and warm clerestory windows.
vec3 reflection(vec3 r,float rough){
 float y=r.y;
 float col=sin(31.*r.x+11.*r.z);
 float stripe=S(.14,.65+rough,col);
 float arch=S(.01,.04+rough,.31-abs(y-.026*col));
 vec3 env=vec3(.015,.021,.036)+ice*.12*max(0.,y);
 env+=mix(vec3(.58,.21,.045),ice,S(-.4,.15,r.z))*stripe*(.08+1.27*arch);
 env+=vec3(1,.79,.51)*S(.89,.992,sin(14.*r.x+9.*r.z))*arch*1.2;
 env+=vec3(.66,.78,1.)*S(.46,.85,y)*1.3;
 env+=gold*exp(-abs(y+.36)*23.)*(.4+.6*stripe)*2.;
 env+=vec3(1,.81,.49)*pow(max(0.,dot(r,sun)),42.)*17.;
 env+=ice*pow(max(0.,dot(r,normalize(vec3(.9,.21,.36)))),80.)*6.;
 return env;
}
void main(){
 if(pass==0)return;
 vec3 p=world,v=normalize(eye-p),n=normalize(normal);
 float z=distance(eye,p);
 if(dot(n,v)<0.)n=-n;
 float end=S(38.,44.,T);
 float defocus=clamp((z-focus)/z,-2.,2.)*(1.-.75*end);
 vec3 c;
 if(mat==8)c=glass(tex);
 else if(mat>=80){
  float a=length(tex-.5);
  if(a>.5)discard;
  c=gold*(mat>=81?14.:.3+2.*hash(seed))*pow(1.-a*2.,1.2);
 }else{
  vec2 m=p.xy+vec2(.381,.65)*p.z;
  float scale=length(p.xz)>19.?.042:1.;
  m*=scale;
  float patina=noise2(m*7.)*.57+noise2(m*29.)*.27+noise2(m*77.)*.16;
  float brush=noise2(m*vec2(8,530));
  float grain=noise2(m*211.);
  vec3 base=vec3(.66,.343,.094);
  float rough=.16;
  float details=1.;
  if(mat==2||mat==9){
   float x=tex.x*TAU,y=tex.y;
   float arabesque=sin(x*16.)*.034+sin(x*32.)*.019;
   float trim=line(y-.19,.012)+line(y-.26,.006)+line(y-.824,.006)+line(y-.909,.014)+line(y-.969,.006);
   float scroll=line(y-.365-arabesque,.006)+line(y-.365+arabesque,.006);
   float rib=S(.94,.99,cos(x*32.))*S(.42,.5,y)*(1.-S(.73,.81,y));
   float petals=line(length(vec2((fract(tex.x*16.)-.5)*.35,y-.642))-.116,.004);
   base=mix(vec3(.33,.137,.048),vec3(.97,.64,.22),sat(trim+scroll+rib+petals));
   base=mix(base,vec3(.028,.154,.138),S(.6,.84,patina)*.83);
   details=.55+.77*patina+.32*brush;
   n=normalize(n+.08*vec3(sin(x*32.),grain-.5,cos(x*32.))*S(.3,.7,y));
  }
  if(mat==3)base=vec3(.078,.079,.101);
  if(mat==4){base=vec3(1,.65,.22);rough=.015;}
  if(mat==5){base=vec3(.124,.099,.094)*(.44+.96*patina);rough=.89;}
  if(mat==7)base=vec3(.097,.125,.156);
  vec3 l=lightSpace(p);
  float shade=1.;
  if(max(abs(l.x),abs(l.y))<.997&&abs(l.z)<1.){
   vec3 sc=l*.5+.5;
   float s=0.;
   for(int i=0;i<4;i++)
    s+=texture(shadowMap,sc+vec3(vec2(i&1,i>>1)*.00088-.00044,-.0011));
   shade=mix(1.,.17+.83*s*.25,1.-S(.80,.99,max(abs(l.x),abs(l.y))));
  }
  vec3 r=reflect(-v,n);
  float edge=pow(1.-sat(dot(n,v)),3.);
  vec3 key=vec3(1,.68,.38)*(1.64*sat(dot(n,sun))*shade);
  vec3 fill=vec3(.12,.185,.24)*(.65+.35*n.y);
  vec3 env=reflection(r,rough)*(.32+.68*shade);
  c=base*(key+fill);
  c+=mix(base,vec3(.93,.74,.55),edge)*env*(1.-rough);
  c*=details*(.8+.36*grain);
  if(mat==9)c*=.74;
  c+=gold*pulse*(.16+1.63*edge);
  if(mat==9){
   float front=abs(length(p-vec3(44,-57,-7))-59.*(T-44.));
   c+=vec3(1.,.49,.092)*2.45*exp(-front*.21)*step(44.,T);
  }
  if(mat==6)c=gold*1.8;
  if(mat==4)c+=vec3(1,.58,.21)*(.32+edge*2.);
 }
 float fog=1.-exp(-.031*z*(1.-.97*end));
 c=mix(c,vec3(.016,.044,.073),fog);
 if(mat<80&&mat!=4&&mat!=9){
  float spot=length(vec2(p.x,p.y-fall(T)));
  c*=mix(.14+.86*(1.-S(1.,6.3,spot)),1.,S(30.,39.,T));
  if(mat!=8)c*=.39+.61*S(-3.,.1,p.z);
 }
 if(mat==4)c+=vec3(1,.61,.2)*.51;
 hdr=vec4(c,defocus);
}
