out vec3 world,local,shadow;
out vec2 uv;
flat out int k,id;
float u,v,a,b;
vec3 p;
vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
vec3 shell(){
 return vec3(cos(a)*sin(b),cos(b),sin(a)*sin(b));
}
vec3 link(vec3 from,vec3 to,float r,float h){
 vec3 axis=normalize(to-from),right=normalize(cross(axis,Z));
 vec3 n=cos(a)*right+sin(a)*cross(axis,right);
 return mix(from,to,v)+n*mix(r,h,v)*(.81+.28*sin(b));
}
float ridges(vec2 q){
 float l=mod(q.x+scroll,3.05)-1.525;
 return run*.38*max(0.,1.-abs(l+.26*q.y)*3.7-abs(q.y)*.44);
}
void main(){
 k=mesh.x;id=gl_InstanceID;
 int cell=gl_VertexID/6,c=int[](0,1,2,2,1,3)[gl_VertexID%6];
 u=float(cell%mesh.y+(c&1))/mesh.y;
 v=float(cell/mesh.y+(c>>1))/mesh.z;
 uv=vec2(u,v);a=u*TAU;b=v*PI;
 float side=id%2==0?1.:-1.;
 float h=run*(.17+.17*cos(stride))+.04*sin(3.*T)*fold;
 float bob=1.06+h+.63*leap;
 vec3 root=Y*bob;
 vec3 head=root+vec3(1.15,.257+.047*sin(stride+.5)*run,.0);
 float spread=max(.0,sin(PI*fold));
 vec3 d=shell();
 if(k==80){
  vec2 m=uv*2.-1.;
  gl_Position=vec4(m,.999999,1);world=vec3(m,0);local=world;return;
 }
 if(k==0){
  vec2 q=(uv-.5)*vec2(17.,11.);
  p=vec3(q.x,ridges(q)-.021,q.y);
 }else if(k==1){
  vec2 q=(uv-.5)*3.65;
  float f=S(4.,8.,T)-S(31.,37.,T);
  p=vec3(q.x,.003+f*(.41+.56*abs(q.x)+.16*sin(q.y*3.)),q.y*(1.-.89*f));
  p.x*=1.-.82*f;
  p.y-=2.4*S(.78,1.,f);
 }else if(k==2){
  float x=v*2.-1.;
  float w=sqrt(max(0.,1.-pow(abs(x),4.)))*(.92-.13*cos(5.*x));
  p=root+vec3(x*1.19,.48*cos(a)*w+.091*x,.416*sin(a)*w);
  p.y+=.15*run*(1.-x*x)*sin(stride);
 }else if(k<=10||k==17||k==18||k==19){
  vec3 q=vec3(0);
  if(k==3)q=d*vec3(.499,.491,.52);
  if(k==4){
   float t=1.-v;
   q=vec3(-.158,.257,side*.31)+vec3(.14*t*cos(a)-.076*v,.358*v,side*.176*v+.176*t*sin(a));
   q.y+=.07*sin(T*4.+id)*v;
  }
  if(k==5)q=vec3(.067,-.119,side*.31)+d*vec3(.347,.278,.249);
  if(k==6)q=vec3(.416,-.145,side*.131)+d*vec3(.204,.171,.167);
  if(k==7)q=vec3(.409,.063,side*.241)+d*vec3(.078,.054,.084);
  if(k==8)q=vec3(.588,-.063,0)+d*vec3(.079,.078,.131);
  if(k==9)q=vec3(.471,.07,side*.264)+d*vec3(.037,.035,.039);
  if(k==10){
   float j=float(id/2);
   q=link(vec3(.515,-.15,side*.156),vec3(.467+.056*j,-.31+.059*j,side*(.62+.04*sin(j))),.007,.001);
  }
  if(k==17){
   q=vec3(.361,.158,side*.235)+d*vec3(.072,.047,.152);
   q.y+=side*d.z*.073;
  }
  if(k==18)q=vec3(.501,.074,side*.272)+d*vec3(.016,.032,.014);
  if(k==19)q=vec3(.338,-.308,0)+d*vec3(.215,.118,.193);
  local=q;
  q.xy=rot(-.087+.067*sin(T*2.07))*q.xy;
  q.xz=rot(.215+.18*sin(T*1.17)*(1.-leap))*q.xz;
  p=head+q;
 }else if(k<=14){
  float front=id<2?1.:-1.;
  float phase=stride+side*.67+(front<0.?2.53:0.);
  vec3 hip=root+vec3(.737*front,-.018,side*.252);
  float stepX=run*.64*sin(phase)+leap*front*.54;
  float lift=run*.52*max(.0,cos(phase))+1.17*leap;
  vec3 paw=vec3(.812*front+stepX,.096+lift,side*.295);
  vec3 joint=mix(hip,paw,.47)+vec3(-front*(.21+.14*run*cos(phase)),.05,0);
  vec3 ankle=mix(joint,paw,.67)-X*.081;
  if(k==11)p=link(hip+.14*Y,joint,.284,.158);
  if(k==12)p=link(joint+.044*Y,ankle,.167,.113);
  if(k==13)p=link(ankle+.048*Y,paw,.123,.112);
  if(k==14)p=paw+.074*X+d*vec3(.224,.122,.157);
 }else if(k==15){
  float swing=.23*sin(T*2.6-4.*v);
  vec3 q=root+vec3(-.918-1.28*v+.117*sin(v*TAU),.071+.46*v+.29*sin(v*TAU)+v*swing,.23*v*cos(T*2.-v*3.));
  p=q+vec3(cos(a)*.041,cos(a)*.084,sin(a)*.089)*(1.-.43*v);
 }else if(k==21||k==22){
  float t=clamp(T-.6,0.,2.999);
  float y=-.31+.67*S(.0,1.04,fract(t));
  vec3 tip=vec3((.14-.16*floor(t)-.04*sin(y*18.))*3.65,.036,3.65*y);
  tip.y+=8.*(1.-S(.06,.66,T)+S(3.54,4.3,T))+.19*pow(abs(2.*fract(t)-1.),8.);
  vec3 shaft=vec3(.32,.41,-.28);
  if(k==21)p=link(tip,tip+shaft*.71,.018,.096);
  else p=link(tip+shaft*.71,tip+shaft*5.,.082,.069);
  local=p;
 }else if(k==16){
  float f=hash(id+.32),g=hash(id+.78);
  vec3 q=vec3((f-.5)*6.,.47+g*1.97,(hash(id+.056)-.5)*3.);
  q.y+=.32*sin(T*2.+id);
  q.x=mod(q.x+3.-scroll,6.)-3.;
  vec3 r=vec3((u-.5)*.28,.071*sin(PI*u),.164*(v-.5));
  r.xy=rot(T*2.+id)*r.xy;
  p=q+r*(run*.63+spread);
 }else{
  float f=mod(float(id)*3.05-scroll+6.1,12.2)-6.1;
  vec2 q=vec2(f+(u-.5)*1.2,(v-.5)*4.);
  p=vec3(q.x,ridges(q)-.027,q.y);
 }
 if(k>=2&&k<20&&k!=16){
  if(T<3.66&&pass==0){gl_Position=vec4(2);return;}
  if(k==2||k>=11&&k<=15)local=p-root;
  vec3 flatPos=vec3(.741*p.x+.192,.018+.002*float(k),.74*(p.z*.23-p.y+1.12));
  vec3 r=p;
  r.xz=rot(turn)*r.xz;
  float group=(k>=3&&k<=10||k>=17)?3.:k>=11&&k<=14?7.+id:float(k);
  r+=spread*vec3(.63*sin(group*3.4),.56,.72*sin(group*1.3));
  p=mix(flatPos,r,fold);
 }
 if(k==0||k==1||k==16||k==20)local=p;
 world=p;shadow=light(p);
 if(pass==0){gl_Position=vec4(shadow,1.);return;}
 float elev=mix(1.47,.164,tilt)+.077*sin(T*.7)*tilt;
 vec3 aim=vec3(-.16*tilt,tilt*1.025+.42*leap,0);
 vec3 eye=aim+vec3(0,sin(elev),cos(elev))*(6.5-.58*tilt-.34*leap);
 vec3 delta=p-eye,F=normalize(aim-eye);
 float z=dot(delta,F),lens=2.61+.15*tilt;
 gl_Position=vec4(.5625*lens*delta.x,lens*dot(delta,cross(X,F)),z*.998-.021,z);
 if(res.y>1280)gl_Position.xy+=gl_Position.w*vec2[](vec2(-.56,-.48),vec2(.56,-.27),vec2(.0,.69))[tap]/vec2(res.yz);
}
