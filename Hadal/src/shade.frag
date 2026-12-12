in vec3 obj;
in vec2 uv;
flat in float seed,depth,fire;
flat in int k;
out vec4 hdr;
vec3 glow=vec3(.043,1.47,2.18);
float fb(vec2 q){
 float n=0.,w=.54;
 for(int i=0;i<4;i++){n+=w*ns(q);q=mat2(1.67,-1.26,1.26,1.67)*q;w*=.48;}
 return n;
}
float caustic(vec2 q){
 float s=T*.52;
 vec2 a=vec2(sin(q.x*1.22+s+sin(q.y*1.6)),cos(q.y*.89+s+cos(q.x)));
 float w=sin(q.x+a.y+cos(q.y*.76-.5*s))+sin(q.y+a.x+cos(q.x*.64+.45*s));
 return .031/(.085+abs(w))+.061/(.22+abs(sin(q.y*1.34+s+a.x)+cos(q.x*.87-s+a.y)));
}
vec3 sea(vec2 q){
 float y=1.32-q.y;
 float a=(q.x+.54-.19*sin(.26*T))/(y+1.42);
 vec2 st=vec2(a*18.,.073*T);
 float rays=ns(st)+.62*ns(st*2.9)+.37*ns(st*9.4)+.18*ns(st*25.);
 float fog=fb(q*vec2(1.8,3.2)+T*vec2(.051,.025));
 float f=exp(-3.16*sq(a)-1.22*y)*(.29+.38*S(14.,21.,T))*(1.-.94*S(38.,45.,T));
 vec3 water=vec3(.0007,.0021,.009)+vec3(.008,.016,.046)*fog;
 water+=vec3(.012,.389,.474)*f*(.1+.9*sq(rays))*(.3+.7*pulse);
 water+=vec3(.003,.097,.18)*exp(-2.7*sq(q.y-.06)-sq(q.x-.32))*pulse*(.14+fog);
 water+=vec3(.064,.017,.11)*pow(fog,3.)*exp(-sq(q.x-1.));
 return water*(.49+.51*pulse);
}
// Curved canals on the bell, a ring of oral arms and streaming filaments.
vec3 medusa(vec2 p){
 float t=T*(1.71+.57*hash(seed))+seed;
 float contraction=.5+.5*sin(t+.31*cos(t));
 float f=.504+.093*contraction;
 p.y-=.24;
 p.x+=.019*sin(8.*p.y+t);
 p.y*=.94+.21*contraction;
 vec2 q=vec2(p.x,p.y*1.13)/f;
 float scallop=.017*sin(37.*q.x+t*.23);
 float r=length(q);
 float z=sqrt(max(.0,1.-r*r));
 float x=atan(q.x,max(.002,z));
 float y=asin(clamp(q.y,-1.,1.));
 float angle=x*(1.52-.32*q.y)+.063*sin(7.*y+t);
 float ribs=abs(sin(angle*9.));
 float lip=q.y+.122+.097*z+scallop;
 float inside=(1.-S(.985,1.,r))*S(-.014,.012,lip);
 float fade=1.-S(.87,.997,r);
 vec3 blue=mix(vec3(.01,.87,1.8),vec3(.52,.12,1.8),hash(seed+3.));
 vec3 pearl=vec3(1.85,.21,.54);
 if(seed==0.)blue=vec3(.025,1.19,1.45);
 float spark=pow(.5+.5*cos(81.*angle),9.)*pow(.5+.5*sin(96.*y+17.*angle-t*4.),5.);
 float rim=exp(-64.*abs(1.-r));
 float vein=.045/(.053+ribs)*S(.1,.49,1.-q.y);
 float lace=exp(-74.*abs(lip))*(1.1+.47*sin(82.*x));
 vec3 c=blue*inside*(.012+.042*sq(z)+.37*vein+.13*pow(r,6.)+.49*spark);
 float organ=abs(length(vec2(.89*q.x,q.y-.093))-.214-.076*cos(4.*atan(q.y-.093,q.x)+.72*t));
 c+=inside*vec3(.96,.24,.47)*(.34*exp(-34.*organ)+.22*exp(-148.*organ));
 float vein2=sin(36.*angle+3.*sin(6.*angle+13.*y)+2.*sin(23.*y));
 c+=inside*blue*exp(-23.*abs(vein2))*.14;
 c+=vec3(.42,1.1,1.4)*(1.37*rim*S(-.015,.035,lip)+lace*fade);
 c+=vec3(.21,.58,1.)*inside*exp(-85.*abs(q.y-.61+.43*sq(q.x)))*.42;
 c+=pearl*inside*(.11*exp(-6.*abs(r-.33))+.13*pow(ribs,3.)*exp(-5.*r));
 c+=vec3(1.1,.37,.88)*exp(-47.*abs(q.y+.18-.14*z))*fade;
 float h=-p.y;
 if(h>.002){
  vec2 field=vec2(.0);
  int count=seed==0.?16:5;
  for(int i=-count;i<=count;i++){
   float j=float(i)/count;
   float g=hash(float(i)+seed);
   float sx=j*f*(.96-.57*h)+.16*h*sin(6.*h+t*.58+j*3.);
   sx+=.061*h*sin(14.*h+t*1.1+g*14.);
   float len=.55+.67*g;
   float dx=abs(sx-p.x);
   float point=S(.032,.116,h)*(1.-S(len-.31,len,h));
   float a=cos(52.*h+g*11.-3.*t);
   field.x+=point*exp(-dx*(seed==0.?376.:146.))*(.55+.34*a);
   field.y+=point*exp(-65.*dx)*pow(.5+.5*a,4.);
  }
  c+=field.x*blue*.49+field.y*pearl*.17;
  for(int i=0;i<5;i++){
   float j=i*1.257;
   float g=t+j+10.*h;
   float sx=.17*sin(j+.58*sin(g))+.071*sin(g*.61);
   float w=abs(p.x-sx)/(.036+.024*sin(g*2.));
   float l=sin(g*3.42+w*2.03);
   c+=mix(pearl,blue,.5+.5*cos(j))*exp(-w*1.38)*(.5+.42*l)*S(.001,.09,h)*(1.-S(.23,.74,h));
  }
 }
 c+=pearl*exp(-14.*length(p-vec2(0,.061)))*.69;
 return c*fire*(.45+.55*sq(sin(t*.51)))*(1.-S(.91,1.,abs(uv.y)));
}
void main(){
 vec3 c=vec3(0);
 if(k==0)c=sea(obj.xy);
 else if(k==12){
  vec2 p=uv;
  float tail=abs(p.y-.13*sin(10.*T+seed)*sq(p.x))-.55*max(0.,-p.x-.31);
  if(length(vec2(p.x*1.36,p.y*4.1))>1.&&tail>0.)discard;
  c=vec3(.004,.016,.033)+vec3(.019,.106,.134)*S(.05,.24,p.y)*(.5+.5*sin(seed+T*3.));
 }else if(k==6)c=medusa(uv);
 else if(k>=7){
  float d=dot(uv,uv);
  if(d>1.)discard;
  vec3 tone=mix(glow,vec3(.43,.114,1.),hash(seed*.81)*.69);
  if(k==8||k==11)tone=mix(tone,vec3(.54,.105,1.26),.87*hash(seed*.732));
  if(k==10)c=tone*fire*(.113+.071*exp(-sq((d-.81)*11.)))*(1.-S(.77,1.,d));
  else c=fire*tone*(.63*exp(-5.*d)+.037*exp(-2.6*d));
 }else{
  vec3 n=normalize(cross(dFdx(obj),dFdy(obj)));
  vec3 p=obj;
  float edge=pow(1.-abs(n.z),2.14);
  float spots=fb((p.xy+p.z*.52)*40.);
  float salt=ns((p.xy+p.z*.78)*380.);
  float underside=S(.006,.208,-p.y+.022*spots);
  float s=atan(p.z,-p.y-.062*sin(-p.x*TAU));
  float throat=sin(s*33.+.83*sin(p.x*10.)+.2*spots);
  float fold=S(.6,.97,throat);
  float light=sat(dot(n,normalize(vec3(-.38,.8,-.46))));
  float sheen=caustic(vec2(p.x+p.y*.35,p.z+p.y)*19.);
  float age=S(20.,30.,T);
  float scar=pow(sat(1.-abs(sin(168.*p.y+48.*p.x+spots*2.))*3.),2.)*S(.54,.72,spots);
  float glowline=exp(-sq((p.y-.21)*9.));
  vec3 skin=vec3(.003,.018,.034)*(.41+.64*salt+spots);
  if(k==1){
   float jaw=abs(p.y+.077-.072*sin(-p.x*4.45));
   vec3 belly=vec3(.067,.155,.169)*(.31+.71*spots)*(.78+.19*throat-.46*fold);
   skin=mix(skin,belly,underside*(1.-S(1.17,1.96,-p.x)));
   if(p.x>-.67)skin*=.12+.88*S(.0,.008,jaw);
   skin+=vec3(.064,.059,.056)*scar;
   float eye=length((p.xy-vec2(-.602,-.087))*vec2(.71,1.));
   skin*=.29+.71*S(.01,.047,eye);
   skin+=vec3(.017,.056,.057)*exp(-sq((eye-.027)*417.));
  }
  if(k==3||k==2)skin=mix(skin,vec3(.082,.168,.2),S(.35,.69,spots)*.71);
  c=skin*(.028+age*(.21+light*(.51+2.6*sheen)));
  c+=vec3(.012,.211,.289)*edge*(.24+.61*spots)*(.24+.91*light);
  c+=vec3(.036,.154,.191)*age*sheen*light*light*(.24+glowline);
  if(k==1){
   float dent=abs(sin(55.*p.x+ns(p.xy*10.)*3.));
   float fleck=S(.53,.71,spots)*S(.46,.79,salt);
   c+=vec3(.076,.142,.158)*fleck*age*(.15+light);
   c+=vec3(.013,.062,.081)*age*pow(sat(n.y),4.)*sheen;
   c+=vec3(.043,.102,.118)*exp(-sq((p.y+.093)*48.))*S(-.56,-.17,p.x)*(.3+.6*dent);
  }
  if(k==5){
   vec2 q=(p.xy-vec2(-.602,-.087))/.014;
   c=vec3(.003,.007,.013)+vec3(.16,.069,.018)*S(.27,.49,length(q));
   c+=vec3(1.,1.68,1.94)*exp(-61.*dot(q-vec2(.21,.32),q-vec2(.21,.32)));
  }
 }
 hdr=vec4(c,1);
}
