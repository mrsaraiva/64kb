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
 float clock=min(T,36.7);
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
 }else if(k==31){
  // Pleated bib between the cheek and shoulder
  float a=TAU*(float(id)+u)/18.;
  float w=.408+.09*sin(PI*u)-.077*v;
  vec3 q=vec3(-.196-.341*v,w*cos(a),w*sin(a));
  q.y-=.167*v;
  q.x+=.102*abs(2.*u-1.)*v;
  local=q;
  p=head+q;
 }else if(k<=10||k==17||k==18||k==19||k>=27){
  vec3 q=vec3(0);
  if(k==3)q=d*vec3(.499,.491,.52);
  if(k==4){
   float t=1.-v;
   q=vec3(-.136,.257,side*.31)+vec3(.14*t*cos(a)-.076*v,.358*v,side*.176*v+.176*t*sin(a));
   q.y+=.07*sin(clock*4.+id)*v;
  }
  if(k==5)q=vec3(.067,-.119,side*.31)+d*vec3(.347,.278,.249);
  if(k==6)q=vec3(.416,-.145,side*.131)+d*vec3(.204,.171,.167);
  if(k==7)q=vec3(.43,.063,side*.241)+d*vec3(.079,.066,.103);
  if(k==8)q=vec3(.588,-.063,0)+d*vec3(.079,.078,.131);
  if(k==9)q=vec3(.486,.07,side*.264)+d*vec3(.042,.047,.05);
  if(k==10){
   float j=float(id/2);
   q=link(vec3(.515,-.15,side*.156),vec3(.467+.056*j,-.31+.059*j,side*(.62+.04*sin(j))),.007,.001);
  }
  if(k==17){
   q=vec3(.407,.158,side*.235)+d*vec3(.072,.047,.152);
   q.y+=side*d.z*.073;
  }
  if(k==18)q=vec3(.513,.074,side*.272)+d*vec3(.018,.041,.021);
  if(k==19)q=vec3(.338,-.308,0)+d*vec3(.215,.118,.193);
  if(k==27){
   // White eye markings
   q=vec3(.369,.126,side*.226)+d*vec3(.083,.116,.139);
   q.y+=side*d.z*.058;
  }
  if(k==28)q=vec3(.522,.091,side*.276)+d*.011;
  if(k==29){
   float j=float(id/2);
   vec3 a=vec3(.154-.071*j,-.068-.097*j,side*.45);
   vec3 b=vec3(-.124-.088*j,-.18-.109*j,side*(.66-.057*j));
   q=mix(a,b,v)+vec3(.057,.129,.052)*(u-.5)*(1.-v);
   q.z+=side*.071*sin(PI*u)*(1.-v);
  }
  if(k==30){
   float l=1.-v;
   q=vec3(-.052,.285,side*.306)+vec3(-.141*v,.237*v,side*(.134*v+.101*l*(u-.5)));
   q.y+=.07*sin(clock*4.+id)*v;
  }
  local=q;
  q.xy=rot(-.087+.067*sin(clock*2.07))*q.xy;
  q.xz=rot(.215+.18*sin(clock*1.17)*(1.-leap))*q.xz;
  p=head+q;
 }else if(k<=14){
  float front=id<2?1.:-1.;
  float phase=stride+side*.67+(front<0.?2.53:0.);
  vec3 hip=root+vec3(.737*front,-.012,side*.252);
  float stepX=run*.64*sin(phase)+leap*front*.54;
  stepX+=S(33.,37.,T)*(.41*front+side*.33);
  float lift=run*.52*max(.0,cos(phase))+1.17*leap;
  vec3 paw=vec3(.812*front+stepX,.096+lift,side*.295);
  vec2 floorPos=rot(turn)*paw.xz;
  paw.y+=ridges(floorPos)*run;
  vec3 joint=mix(hip,paw,.47)+vec3(-front*(.21+.14*run*cos(phase)),.05,0);
  vec3 ankle=mix(joint,paw,.67)-X*.081;
  if(k==11)p=link(hip+.14*Y,joint,.284,.158);
  if(k==12)p=link(joint+.044*Y,ankle,.167,.113);
  if(k==13)p=link(ankle+.048*Y,paw,.123,.112);
  if(k==14)p=paw+.074*X+d*vec3(.224,.122,.157);
 }else if(k==15){
  float swing=.34*sin(clock*2.6-4.*v);
  vec3 q=root+vec3(-.918-1.29*v+.119*sin(v*TAU)+.176*pow(v,7.),.071+.46*v+.29*sin(v*TAU)+v*swing,.23*v*cos(clock*2.-v*3.));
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
 }else if(k==23||k==24){
  // Layered bamboo, cut from strips of differently toned paper.
  int j=k==23?id:id/16;
  float f=hash(float(j)+.257),g=hash(float(j)+3.37);
  float x=mod(f*18.-scroll+9.,18.)-9.;
  float z=-2.45-2.31*g;
  vec3 base=vec3(x,0.,z);
  float lean=.42*hash(j+.73)-.21;
  float growth=S(6.,10.,T)-S(28.,32.,T);
  float h=(2.34+2.18*f)*growth;
  vec3 stem=vec3(lean,1.,.02)*h;
  if(k==23){
   float w=.016+.049*hash(j+1.5);
   p=base+v*stem+vec3((u-.5)*w,.0,.0);
   p.x+=.057*sin(v*5.+j)+.017*sin(T*2.+j)*v*v;
  }else{
   float a=float(id%16)/16.;
   float l=.36+.59*floor(a*4.)*.25;
   vec3 branch=base+l*stem;
   branch.x+=.057*sin(l*5.+j)+.017*sin(T*2.+j)*l*l;
   vec3 r=vec3(.028*(u-.5)*sin(v*PI),v*(.19+.32*hash(id*.68)),.024*v);
   r.x+=.049*sin(v*PI);
   r.xy=rot(1.13+2.32*hash(id+.24)+.19*sin(T*2.1+j)+3.14*float(id%2))*r.xy;
   p=branch+r*growth;
  }
  p.y-=4.*(1.-growth);
  local=p;
 }else if(k==25){
  // Serrated paper fan along the distant edge of the stage.
  float x=(u-.5)*1.12;
  float h=1.-abs(x*1.79);
  float center=mod(id*1.08-scroll+8.,16.2)-8.;
  p=vec3(center+x,v*h*(.31+hash(id+.93)*.92)*run-.037,-3.61+.35*h*(1.-v));
  local=p;
 }else if(k==26){
  // Gold flecks that lift off at the feet
  float j=hash(id*.874);
  float f=fract(T*.8+j*.34+hash(id+.56)*.63);
  float r=.006+.023*hash(id+.72);
  vec3 q=vec3(1.14-f*3.14,.03+f*(1.-f)*2.64*hash(id+.33),.45*side+f*(hash(id+.43)-.5));
  p=q+vec3((u-.5)*r,.56*(v-.5)*r,.0)*run;
  p.y-=.37*(1.-run);
  local=p;
 }else if(k==16){
  float f=hash(id+.32),g=hash(id+.78);
  vec3 q=vec3((f-.5)*6.,.47+g*1.97,(hash(id+.056)-.5)*3.);
  q.y+=.32*sin(T*2.+id);
  q.x=mod(q.x+3.-scroll,6.)-3.;
  vec3 r=vec3((u-.5)*.253,.043*sin(PI*u),.161*(v-.5)*sin(u*PI));
  r.xy=rot(T*2.+id)*r.xy;
  p=q+r*(run*.63+spread);
 }else{
  float f=mod(float(id)*3.05-scroll+6.1,12.2)-6.1;
  vec2 q=vec2(f+(u-.5)*1.2,(v-.5)*4.);
  p=vec3(q.x,ridges(q)-.027,q.y);
 }
 if(k>=2&&k<20&&k!=16||k>=27){
  if(T<3.66&&pass==0){gl_Position=vec4(2);return;}
  if(k==2||k>=11&&k<=15)local=p-root;
  vec3 flatPos=vec3(.688*p.x+.111,.018+.0007*float(k),.728*(p.z*.16-p.y+1.12));
  flatPos.z+=S(32.,36.,T)*(.044*sin(p.x*3.)-.025*p.x);
  if(k==15)flatPos.z-=.39*v*v;
  vec3 r=p;
  r.xz=rot(turn)*r.xz;
  float group=(k>=3&&k<=10||k>=17)?3.:k>=11&&k<=14?7.+id:float(k);
  r+=spread*vec3(.84*sin(group*3.4),.56,.72*sin(group*1.3));
  float unfold=S(30.,36.,T);
  float fan=sin(unfold*PI);
  r.xy=rot(fan*.48*sin(group+T*.53))*r.xy;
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
