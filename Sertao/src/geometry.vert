out vec3 world,norm;
out vec2 uv;
flat out vec3 eye,sun,moon,L;
flat out float focus,seed;
flat out int mat;
out vec3 shadow;
flat out vec3 lampEye;

const vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
vec3 p,n,F,R,U,aim,origin;
float u,v,a,b,lens,span;
int k,i;
float r(float x){return hash(float(i)*.947+x);}
vec3 rand3(float f){return vec3(hash(f+.2),hash(f+11.),hash(f+77.))-.5;}
bool macro=T>=45.&&T<65.;
vec3 cactus=vec3(-3.32,0,2.11),bud;
vec3 land(vec2 q){return vec3(q.x,elev(q),q.y);}
vec3 project(vec3 q){
 vec3 d=q-eye;
 return vec3(lens*vec2(dot(d,R)*.5625,dot(d,U)),dot(d,F));
}
void camera(){
 float t=T;
 // East, up, south. Direction keys from Quixada, 4-5 October 2026.
 sun=normalize(vec3(-.993,.09,.073));
 sun=mix(sun,vec3(-.997,.006,.081),S(1.,17.,t));
 sun=mix(sun,vec3(-.994,-.059,.088),S(17.,24.,t));
 sun=mix(sun,vec3(-.97,-.222,.10),S(24.,31.,t));
 sun=mix(sun,vec3(-.107,-.98,.167),S(31.,38.,t));
 sun=mix(sun,vec3(.805,-.578,.133),S(38.,45.,t));
 sun=mix(sun,vec3(.984,-.15,.097),S(45.,65.,t));
 sun=mix(sun,vec3(.996,-.028,.088),S(65.,69.,t));
 sun=mix(sun,vec3(.996,.036,.081),S(69.,74.,t));
 sun=normalize(mix(sun,vec3(.99,.124,.073),S(74.,80.,t)));
 moon=normalize(mix(vec3(.929,-.041,-.367),vec3(.829,.389,-.403),S(42.,45.,t)));
 moon=normalize(mix(moon,vec3(.557,.712,-.428),S(45.,65.,t)));
 bud=cactus+Y*(elev(cactus.xz)+1.45)+vec3(.14,0,-.191);
 origin=vec3(-2,1,0);span=14.;
 lens=2.21;
 float sweep=1.17*S(0.,9.,t)*(1.-S(74.,80.,t));
 eye=vec3(.4,2.04,-.52+sweep);
 aim=eye+vec3(-12.,.84,.12);
 focus=15.;
 if(t>=9.&&t<19.){
  float h=S(9.,19.,t);
  eye=bud+vec3(1.85,-.35+.26*h,-1.33-.48*h);
  aim=bud+vec3(.27,-.094,.33)*(1.-h);
  lens=6.92;
  focus=mix(1.872,length(eye-bud),S(10.,16.,t));
 }
 if(t>=19.&&t<31.){
  eye=vec3(-2,2.16, -5.8+.16*(t-19.));
  aim=vec3(13.,3.49,.17);
  focus=18.;lens=2.98;
 }
 if(t>=31.&&t<45.){
  eye=vec3(-1.88,1.41,-.54);
  aim=eye+vec3(.015,.367,1.);
  focus=60.;lens=1.78;
 }
 if(macro){
  origin=vec3(0);span=3.2;
  float h=S(45.,57.,t);
  aim=vec3(-.39-.67*h,.32,.44);
  eye=vec3(-3.2+3.42*h,1.22-.49*h,7.2+.5*h);
  lens=4.72-1.11*h;
  focus=length(aim-eye)-.36;
  // Macro axes point east along +Z, north along -X.
 }
 if(t>=65.&&t<74.){
  float h=S(65.,74.,t);
  eye=bud+vec3(-2.1,-.33,-.8+.38*h);
  aim=eye+vec3(1.,.078,.124-.194*h);
  lens=3.16;focus=mix(2.14,20.,S(66.,71.,t));
 }
 L=sun.y<-.12?moon:sun;
 if(macro)L=normalize(moon.zyx);
 F=normalize(aim-eye);R=normalize(cross(F,Y));U=cross(R,F);

}
vec3 lightPos(vec3 q){
 vec3 z=normalize(L),x=normalize(cross(z,Y));
 vec3 d=(q-origin)/span;
 return vec3(dot(d,x),dot(d,cross(z,x)),-dot(d,z)*.45);
}
vec3 polar(float g){return vec3(cos(g),0,sin(g));}
vec3 basis(vec3 w,vec3 e,float turn){
 vec3 d=normalize(e-w);
 vec3 f=normalize(cross(d,abs(d.z)<.92?Z:X));
 return cos(turn)*f+sin(turn)*cross(d,f);
}
void rod(vec3 q,vec3 e,float a0,float a1){
 n=basis(q,e,a);
 p=mix(q,e,v)+n*mix(a0,a1,v);
}
void oval(vec3 q,vec3 w){
 vec3 d=vec3(cos(a)*sin(b),cos(b),sin(a)*sin(b));
 n=normalize(d/w);p=q+d*w;
}
// Evaluate child roots on the parent's curved centreline.
vec3 wood(vec3 start,vec3 end,float t,float id){
 vec3 d=end-start;
 return start+t*d+length(d)*sin(PI*t)*(.24*rand3(id+4.)+.083*rand3(id+9.)*sin(9.*t));
}
void leaf(vec3 base,float h){
 vec3 d=polar(seed*2.4+.38*sin(T*1.7+seed));
 vec3 side=cross(d,Y);
 float w=(u-.5)*sin(v*PI);
 p=base+h*(d*v+side*w*.49+Y*(v*(r(3.)-.25)-.56*v*v+.23*abs(w)));
 n=normalize(Y+(.5*v-r(3.))*d-side*w);
}
void wall(vec3 q,vec3 w,float top){
 vec3 d=1.414214*polar(a+.785398);
 p=q+vec3(d.x*w.x,v*w.y,d.z*w.z*mix(1.,top,v));
 n=vec3(0);
}
void hide(){gl_Position=vec4(2,2,2,1);}
void main(){
 i=gl_InstanceID;k=mesh.x;
 int cell=gl_VertexID/6,c=int[](0,1,2,2,1,3)[gl_VertexID%6];
 u=float(cell%mesh.y+(c&1))/mesh.y;
 v=float(cell/mesh.y+(c>>1))/mesh.z;
 a=u*TAU;b=v*PI;
 mat=k;seed=float(i);uv=vec2(u,v);n=vec3(0);p=vec3(0);
 camera();lampEye=lightPos(eye);
 if(k==80){
  vec2 m=uv*2.-1.;
  gl_Position=vec4(m,.999999,1.);
  world=F+(R*m.x*1.777778+U*m.y)/lens;return;
 }
 if(k==41){
  float j=float(i%18),layer=float(i/18);
  float g=TAU*(j+.375*layer)/18.+.063*r(.3);
  vec3 axis=normalize(vec3(-.73,.19,.71));
  vec3 d=basis(vec3(0),axis,g);
  float f=S(45.5+layer*1.9+r(11.),53.+1.28*layer+r(1.),T);
  float h=1.035+.227*r(3.)-.132*layer;
  float curl=(1.47-.29*layer+.23*r(2.))*f;
  float theta=.29+.131*sin(j*5.4)*v+curl*(.51+.9*v)-.58*v*(1.-f);
  float w=(u-.5)*(.37+.085*r(9.))*pow(max(.0,sin(PI*v)),.69);
  vec3 side=cross(axis,d);
  vec3 base=axis*.81+vec3(0,.145,0);
  p=base+d*(.17+.019*layer+h*v*sin(theta*.76)+w*w*1.7)+axis*(h*v*cos(theta*.67))+w*side;
  float ripple=.018*sin(v*28.+j)+.011*cos(v*53.+j);
  float lip=sq(u*2.-1.);
  p+=d*(ripple*abs(w)*5.+lip*.014*sin(45.*v+seed)+v*v*.054*sin(seed));
  p+=side*w*.046*sin(v*59.+seed);
  p+=side*.045*sin(8.*v+j)*v;
  n=normalize(-d*cos(theta)+axis*sin(theta)+side*w*3.+d*lip*.21*sin(v*47.+seed)+side*.08*sin(w*96.+v*4.));
  uv.x=w;
 }else if(k>=42&&k<=45){
  vec3 axis=normalize(vec3(-.73,.19,.71)),d=basis(vec3(0),axis,a);
  vec3 q=axis*.81+Y*.145;
  if(k==44)rod(q,q+axis*1.124,.024,.016);
  else{
   float g=i*2.39996;
   vec3 m=basis(vec3(0),axis,g);
   float bloom=S(49.,56.,T);
   float bend=.082*S(58.,60.,T)*(1.-S(62.,63.,T))*sin(T*7.+i);
   vec3 tip=q+axis*(.62+.39*r(.82))+m*(.13+bloom*.31*r(.21)+bend);
   if(k==42){
    rod(q+m*.09,tip,.006,.004);
    p-=m*.096*sin(PI*v);
   }
   if(k==43)oval(tip,vec3(.014,.022,.014));
   if(k==45)rod(q+axis*1.09,q+axis*1.17+m*.063,.012,.007);
  }
 }else if(k==46||k==47){
  float g=k==46?a:TAU*float(i/6%8)/8.;
  n=polar(g);
  p=vec3(.89,0,-.36)+n*(.82+.079*cos(8.*g));
  n=normalize(n+polar(g+1.571)*.66*sin(8.*g));
  p.y=k==46?v*11.-6.:float(i/48)*.182-5.;
  if(k==47){
   vec3 d=normalize(n+rand3(i*1.187)*1.85);
   rod(p,p+d*(.152+.23*r(.54)),.009,.0003);
  }
 }else if(k==48||k==49){
  vec3 q=vec3(-.73,.19,.71);
  if(k==48){
   rod(vec3(.31,-.13,.071),q*.96+Y*.16,.112,.193);
   p.y-=.056*sin(PI*v);
  }else{
   float f=float(i)/36.;
   vec3 root=mix(vec3(.31,-.13,.071),q*.96+Y*.16,f);
   vec3 m=basis(vec3(0),q,24.*i);
   rod(root+.102*m,root+.35*m+.23*q,.057,.002);
  }
 }else if(k>=50&&k<=57){
  float t=T;
  float h=S(56.4,59.3,t)-S(62.3,64.8,t);
  vec3 head=vec3(-1.86-.132*cos(6.*t)-3.91*(1.-h),.585+.084*sin(t*8.)+.88*S(62.,65.,t),1.47+.13*sin(t*4.));
  vec3 D=normalize(vec3(1.,.22+.13*sin(t*5.),-.117));
  vec3 wing=head-D*.31;
  float flap=sin(128.*t+.68*sin(11.*t));
  if(k==50||k==56){
   int j=k==50?i:i%3;
   vec3 q=j==0?head:j==1?wing:head-D*.79;
   vec3 rad=j==0?vec3(.151,.13,.162):j==1?vec3(.271,.185,.195):vec3(.428,.125,.129);
   if(k==50)oval(q,rad);
   else{
    vec3 m=normalize(rand3(i*3.4));
    q+=m*rad;
    rod(q,q+.042*m-.046*X,.007,.0001);
   }
   p.xy=rot(atan(D.y,D.x))*(p-q).xy+q.xy;
  }
  if(k==51){
   float side=i%2==0?-1.:1.;
   float back=i<2?0.:1.;
   float g=.29+flap*1.07-.44*v*cos(128.*t)-back*.23;
   float span=(1.02-.42*back)*v;
   float w=pow(max(0.,sin(PI*v)),.68)*(.46+.18*back);
   vec3 m=vec3(0,sin(g),side*cos(g));
   p=wing+m*span+X*((u-.5)*w-.21*v*v+.12*v-.31*back);
   p.y+=.12*sq(u-.5)+.11*u*flap;
   n=normalize(vec3(.12,cos(g),-side*sin(g)));
  }
  if(k==52)oval(head+vec3(.075,.014,(i==0?1.:-1.)*.129),vec3(.055,.073,.048));
  if(k==53){
   rod(head,head+vec3(.31,.31,(i==0?1.:-1.)*.27),.008,.003);
   p.y+=.078*sin(v*PI);
  }
  if(k==54){
   rod(wing,wing+vec3(.126*(i/2-1),-.33,(i%2==0?1.:-1.)*.14),.011,.005);
   p.x+=.13*sin(v*PI);
  }
  if(k==55){
   vec3 e=mix(head+vec3(.19,-.22,0),vec3(-.93,.36,.93),S(58.1,59.96,t)-S(62.,63.22,t));
   rod(head+vec3(.091,-.066,0),e,.013,.004);
   p.y-=.166*sin(PI*v);
  }
  if(k==57){
   vec3 q=i<49?head+normalize(rand3(i*2.87))*.153:wing+vec3(-.13,.138,.096)+rand3(seed)*.085;
   oval(q,vec3(.009)*max(.001,S(60.,61.,T)));
  }
 }else if(k==58){
  vec3 q=rand3(float(i)*3.034)*vec3(8.,4.1,6.);
  if(i<138){
   float t=T-59.65-2.39*r(.3);
   if(t<0.||t>1.8){hide();return;}
   vec3 drift=rand3(seed);
   vec3 dust=vec3(-1.46,.48,1.28)+.49*drift;
   dust+=t*(drift*.52+vec3(-.34,.21-.33*t,.12));
   dust.y+=.051*sin(10.*t+seed);
   oval(dust,vec3(.0055*max(.001,sin(PI*t/1.8))));
   mat=57;
  }else oval(q+vec3(.62*sin(seed+T*.7),.151*T-8.,0),vec3(.003));
 }else if(k==59){
  vec3 q=rand3(float(i)*1.345)*vec3(13.,5.,1.);
  oval(q-Z*(2.+r(1.5)*5.),vec3(.009+.064*sq(r(.27))));
 }else if(k==0){
  p=land((uv-.5)*vec2(80,64));
 }else if(k==1){
  vec4 h=vec4[](vec4(-116,-47,29,25),vec4(-116,68,30,12),vec4(-145,-78,34,19),vec4(-178,7,38,5),vec4(105,47,33,22),vec4(132,1,29,14),vec4(86,-26,19,8),vec4(100,-72,32,23),vec4(-48,108,39,29),vec4(23,136,44,19),vec4(72,105,35,28),vec4(-193,97,48,26))[i];
  float w=(1.-v)*PI*.5;
  vec2 q=h.xy+polar(a).xz*sin(w)*h.z*(.79+.21*ns(polar(a).xz*2.+i));
  float y=h.w*pow(max(.0,cos(w))+.00001,.67)-2.;
  q+=vec2(.21,-.16)*y;
  y+=ns(q*.16)*1.31+ns(q*.64)*.63;
  float fold=ns(q*.082+3.)+.46*ns(q*.25);
  y*=.72+.43*fold;
  q+=vec2(1.,-.6)*fold*2.1;
  if(i==0)y-=11.*exp(-.072*sq(q.y+49.+.14*y));
  p=vec3(q.x,y,q.y);
 }else if(k==2){
  p=vec3(-16.+(u-.5)*31.,0,(v-.5)*21.);
  n=Y;
 }else if(k==3){
  vec2 q=vec2(-3.+r(1.)*6.,r(5.)*14.-7.);
  float d=.013+.096*pow(r(.8),4.);
  if(i<18){
   q=vec2(-4.61+.93*r(1.),-.22+r(4.)*1.12);
   d=.16+r(.8)*.48;
  }
  oval(land(q),vec3(d,d*(.21+r(3.)*.56),d*.77));
  vec2 chip=(p.xz+p.y*.47)/d;
  p.y+=d*(.24*ns(chip*2.)+.115*ns(chip*6.)-.086);
  p.xz+=d*.096*(ns(chip*3.)-.5);
  n=vec3(0);
 }else if(k==4||k==25){
  vec2 q=(rand3(float(i/9)+19.).xz)*vec2(64,52);
  if(k==25)q=q*.178+vec2(.93,.18);
  q+=rand3(seed*1.61).xz*.44;
  vec3 o=land(q);
  if(o.y<.49||path(q)<.41){hide();return;}
  float h=.066+.43*sq(r(.82));
  vec3 lean=rand3(seed)*1.3+X*sin(2.1*T+q.x+q.y)*.14;
  rod(o-.057*Y,o+h*(Y+lean),.009,.0002);
  p+=h*sin(v*PI)*(.15*Y-.29*lean);
 }else if(k<=9){
  int j=k==5?i:k==6?i/9:k==7?i/81:k==8?i/162:i/4*5/162;
  float m=float(j);
  vec2 q=rand3(m*1.41).xz*vec2(68,53);
  if(j<5)q=vec2[](vec2(-4.,-3.6),vec2(2.,7.),vec2(-2.,4.6),vec2(12.,-3.),vec2(8.,8.))[j];
  else if(length(q)<6.||abs(q.y-1.4)<4.7&&q.x>0.||abs(q.y)<6.&&q.x<0.){hide();return;}
  vec3 root=land(q);
  if(root.y<.25){hide();return;}
  float h=(j<5?2.94:.69+3.5*hash(m+.37));
  vec3 end=root+h*(.31*Y+.32*rand3(m));
  vec3 prev=root-.18*Y;
  float rad=.024;
  int branch=k==9?i/4*5:i;
  float id=m;
  for(int l=0;l<4;l++){
   if(l==k-5||l==3)break;
   int t=k>=8?branch/2:i;
   if(l==0&&k>6)t/=9;
   float f=float(l==2?branch:t)+l*21.;
   prev=wood(prev,end,.39+.58*hash(f+.11),id);
   id=f;
   vec3 d=normalize(end-prev);
   end=prev+h*(.34-.061*l)*normalize(.71*d+rand3(f*3.14)*1.71+.07*Y);
   rad*=.412;
  }
  if(k==9)leaf(wood(prev,end,1.-.085*float(i%4),id),.037+.064*r(.787));
  else{
   n=basis(prev,end,a);
   p=wood(prev,end,v,id)+n*h*rad*mix(1.14,k==8?.06:.47,v);
  }
  float wind=sin(1.91*T+root.x+.7*root.z);
  p.x+=.013*wind*sq(p.y-root.y);
 }else if(k==62){
  // A small flock crosses the distant ridge, alternating flaps and glides.
  int j=i/5;
  float t=T-4.6;
  if(T>=9.){hide();return;}
  float m=float(j);
  vec3 d=normalize(vec3(.46,.07,1.)),side=cross(Y,d);
  vec3 o=vec3(-32,8.9,0)+d*(8.8*t-.87*m)+rand3(m*5.77)*vec3(8,2.7,4);
  o.y+=.6*sin(1.46*t+.71*m);
  float phase=T*(28.+4.*hash(m)) + m*3.2;
  float amp=S(-.53,.2,sin(3.8*t+m));
  if(i%5==0)oval(o,vec3(.062,.057,.185));
  else if(i%5==3)oval(o+d*.154+Y*.032,vec3(.048,.047,.061));
  else if(i%5==4)p=o-d*(.09+.205*v)+side*(u-.5)*(.067+.13*v)-Y*.038*v;
  else{
   float g=.23+amp*.93*sin(phase-.87*v)+.22*sin(m+2.*t)*(i%5==1?1.:-1.);
   p=o+.43*v*(Y*sin(g)+side*cos(g)*(i%5==1?1.:-1.));
   p+=d*((u-.5)*.19*(1.-pow(v,3.))-.126*v*v+.044*sin(v*PI));
  }
  mat=28;
 }else if(k==60){
  // Clay ridge caps and the uneven lime bedding beneath.
  float z=-2.56+.359*i+.406*v;
  p=vec3(16.+.15*cos(a*.5),4.84+.142*sin(a*.5)+.03*v+.027*r(1.)+.019*sin(3.*z),z);
  mat=17;
 }else if(k==61){
  // Timber battens and iron straps on the split door.
  float z=i<4?1.85:1.52;
  wall(vec3(13.148,1.16+.371*(i%4)+.41*float(i%4>1),z),vec3(.026,.073,i<4?.443:.155),1.);
  mat=i<4?18:28;
 }else if(k==40){
  // Macambira rosettes. Outer leaves curl back toward the soil.
  float j=float(i/27);
  vec2 q=rand3(j*7.14+.3).xz*vec2(39,29);
  if(j<5.)q=vec2[](vec2(-3.68,-1.74),vec2(-5.,2.59),vec2(9.,-1.98),vec2(10.8,4.4),vec2(6.,-3.2))[int(j)];
  vec3 root=land(q);
  if(root.y<.56||path(q)<.83||length(q)<2.7||abs(q.y-1.85)<2.&&q.x>7.){hide();return;}
  float h=.27+.59*hash(j+.84),age=float(i%27)/27.;
  float g=seed*2.4+r(1.)*.29;
  vec3 d=polar(g);
  float w=(u-.5)*(.079+.058*age)*(1.-pow(v,1.71));
  float bend=age*1.38+.14*r(.2);
  p=root+h*(d*(.026+v*sin(bend)*(.65+.38*v))+cross(d,Y)*w+
   Y*(v*(1.06-.42*age)-bend*.49*v*v+.51*abs(w)-.06+.025*sin(8.*v+seed)));
  p.y+=.023*v*v*sin(2.1*T+q.x);
  uv.x=abs(2.*u-1.);
 }else if(k==10||k==20){
  int j=k==20?0:i/7,t=k==20?0:i%7;
  vec3 o=j==0?land(cactus.xz):land(vec2[](vec2(0),vec2(5,5),vec2(11,-4),vec2(-12,-11),vec2(-2,6),vec2(16,8),vec2(-9,9),vec2(3,-7),vec2(7,6))[j]);
  float g=k==20?float(i/6%8)*.785398:a;
  float z=k==20?float(i/48)*.036:v*3.23;
  float width=.13+.014*cos(g*8.);
  if(t>0){
   float h=1.52+.55*sin(float(t)*3.83+float(j));
   vec3 arm=polar(2.4*t+j*.78+(t==5?.97:.0));
   float elbow=min(v*4.,1.)*1.571;
   o+=Y*(.38+t*.223)+arm*(.31+.043*t)*sin(elbow);
   z=h*max(0.,v-.25)+.24*(1.-cos(elbow));width*=.72;
   n=polar(g);
   vec3 nn=n+(Y*(-cos(elbow))+arm*(sin(elbow)-1.))*dot(n,arm);
   n=nn;
   p=o+Y*z+nn*width*sqrt(1.-.998*pow(v,24.));
  }
  if(k==10)width*=sqrt(1.-.998*pow(v,32.));
  if(t==0){n=polar(g);p=o+Y*z+n*width;}
  if(k==10)n=normalize(n+polar(g+1.57)*.78*sin(8.*g)+Y*pow(v,36.));
  if(k==20)rod(p,p+normalize(n+rand3(i*1.84)*1.98)*(.018+.041*r(.75)),.0018,.0001);
 }else if(k==11||k==12){
  int j=k==11?i:i/3;
  vec2 q=vec2(-2.72+j*2.24,2.54+.15*sin(j*2.));
  vec3 o=land(q),e=land(vec2(q.x+2.24,2.54+.15*sin(j*2.+2.)));
  if(k==11){
   rod(o-.31*Y,o+Y*(1.66+.22*r(.11)),.074,.059);
   p.x+=.024*sin(v*8.+i)+.078*v;
   p.y-=.048*pow(v,16.)*ns(vec2(u*11.,seed));
  }else{
   rod(o,e,.004,.004);
   p+=X*.052+Y*(.47+.477*(i%3)-.104*sin(v*PI));
  }
 }else if(k<=19){
  vec3 o=vec3(16,.74,1.85);
  float z=float(i)-1.;
  if(k==13){
   // Uneven daub over the wattle, four sides of the house
   float g=PI*.5*i;
   vec2 d=vec2(cos(g),sin(g));
   vec2 q=(d+d.yx*(2.*u-1.))*vec2(2.74,4.);
   vec2 m=vec2(u*8.,v*2.8);
   float relief=.078*(ns(m*2.)-.5)+.047*(ns(m*9.)-.5);
   relief+=.008*sin(m.y*35.+ns(m*3.)*6.)+.045*(ns(m*1.27)-.39);
   p=o+vec3(q.x,2.8*v,q.y);
   p.xz+=d*relief;
  }
  if(k==14){wall(o+Y*2.8,vec3(4.39,1.3,3.22),0.);p.xz=o.xz+(p-o).zx;}
  if(k==15){
   vec3 q=o+vec3(-2.76,0,(2.*z+1.)*3.96);
   rod(q,q+Y*2.83,.092,.073);
   p.x+=.022*sin(9.*v+seed);
  }
  if(k==16)wall(o+vec3(-2.8,i==1?.21:1.33,z*2.46),vec3(.027,i==1?2.08:.89,.45),1.);
  if(k==17){
   // Overlapping curved tiles in alternating channels and caps
   float side=i%2==0?-1.:1.;
   float t=(float(i/2%10)+v*1.13+.08*r(3.))*.1;
   float w=4.37-.196*float(i/20)+.008*sin(seed);
   p=o+vec3(side*t*3.29,4.14-1.32*t,w);
   p.z+=cos(a*.5)*.104;
   p.y+=.082*sin(a*.5)+.036*v+.025*r(1.)+.021*sin(w*3.);
  }
  if(k==18&&i==12)oval(vec3(13.137,1.981,2.18),vec3(.042,.043,.046));
  else if(k==18){
   int j=i/4;
   float h=j==1?2.08:.89;
   vec3 q=o+vec3(-2.86,j==1?.21:1.33,(j-1)*2.46);
   if(i%4<2)wall(q+Z*(i%2==0?-.477:.477),vec3(.047,h,.046),1.);
   else wall(q+Y*(i%4==2?h:-.084),vec3(.06,.085,.569),1.);
  }
  if(k==19)wall(o+vec3(-2.812,1.33,-2.46+(i==0?-.73:.73)),vec3(.046,.89,.219),1.);
 }else if(k==21||k==22||k==34){
  vec3 d=normalize(vec3(.71,.32,-.73));
  float bloom=S(38.,56.,T);
  if(k==34){
   vec3 h=basis(vec3(0),d,2.4*i);
   float layer=float(i%4);
   float reach=.106+.017*layer;
   vec3 q=bud-d*(.085-.031*layer);
   p=q+d*reach*v+h*(.019+.018*sin(v*PI)+v*(.022+.055*bloom))+.036*sin(v*PI)*cross(d,h)*(u-.5);
  }else if(k==21){
   vec3 h=basis(vec3(0),d,2.4*i);
   float w=(u-.5)*.069*pow(max(0.,sin(PI*v)),.69);
   float layer=float(i%3);
   float y=.204-.018*layer+.026*r(3.);
   float curl=.033+.057*layer+1.3*bloom+.049*sin(i*2.341);
   p=bud+d*y*v*cos(curl*v)+h*(.052*sin(PI*v)+w*w*11.+.127*v*sin(curl*v)+.009*layer)+cross(d,h)*w;
   n=normalize(h+cross(d,h)*w*13.+d*(v-.48)*1.6);
  }else rod(bud-.192*d,bud,.019,.029);
 }else if(k==23||k==24){
  // Second growth around the shore
  float j=float(i/16);
  vec2 q=rand3(j*2.17).xz*vec2(58,48);
  if(distance(q,vec2(-2.,-5.1))<3.||abs(q.y)<3.1&&q.x>-5.&&q.x<19.||length(q)<4.){hide();return;}
  vec3 o=land(q);
  if(o.y<.42){hide();return;}
  float h=.29+1.34*hash(j+.29);
  vec3 d=rand3(seed*1.72);
  vec3 tip=o+h*vec3(d.x,.62+d.y,d.z);
  if(k==23)rod(o-.11*Y,tip,.013,.0001);
  else leaf(tip,.053+h*.095);
 }else if(k==27){
  wall(vec3(13.07,3.424,1.85),vec3(.075,.116,4.31),1.);
 }else if(k==28){
  // A second layer of hills, well beyond the scrub
  float g=a+.37;
  vec2 q=polar(g).xz*226.;
  p=vec3(q.x,-4.+v*(8.+12.*ns(q*.021)+5.*ns(q*.068)+2.*ns(q*.31)),q.y);
 }else if(k==29||k==39){
  // Extra dry seed heads
  vec2 q=rand3(float(i/18)+29.).xz*vec2(22,14);
  vec3 o=land(q);
  if(o.y<.58||path(q)<.51||length(q)<1.5){hide();return;}
  vec3 d=rand3(seed);
  vec3 tip=o+vec3(d.x,.55+d.y*.6,d.z)*(.45+.41*r(2.))+X*sin(2.31*T+q.x)*.048;
  if(k==29){
   rod(o-.08*Y,tip,.004,.0002);
   p+=X*.061*sin(v*PI)*d.z;
  }else{
   float t=.024+.084*r(3.);
   vec3 stem=normalize(tip-o);
   p=tip+t*(stem*v+basis(o,tip,a)*(.083*sin(PI*v)+.029*sin(v*9.42)));
  }
 }else if(k==30){
  // Moth clears the flower
  float t=T-65.;
  if(t<0.||t>3.5){hide();return;}
  vec3 o=bud+vec3(.15+t*1.62,.24+t*.26,-.36-t*1.28);
  if(i==0)oval(o,vec3(.016,.014,.072));
  else{
   float flap=sin(128.*T);
   p=o+vec3((i==1?1.:-1.)*v*.106,.114*flap*v,(u-.5)*.052*sin(v*PI));
  }
 }else if(k==31){
  // Lichen-grey stones at the roots of the scrub
  vec2 q=rand3(float(i/4)*1.16).xz*vec2(58,42)+rand3(seed*2.13).xz*.8;
  vec3 o=land(q);
  if(o.y<.1||path(q)<.47||length(q-vec2(16,2))<5.4){hide();return;}
  float d=.032+.29*pow(r(.08),3.);
  oval(o,vec3(d,d*.58,d*.68));
  p.y+=.26*d*sin(a*3.)*sin(b);n=vec3(0);
 }else if(k==32){
  wall(vec3(13.12,2.07,-.61+.22*(i-1)),vec3(.02,.89,.017),1.);
 }else if(k==33){
  // Areoles and spine tufts along the main branches
  int j=i/5;
  float g=.785398*(j%8);
  float f=float((j/8)%28)/28.;
  int t=j/224+1;
  vec3 arm=polar(2.4*t+(t==5?.97:.0));
  float h=1.52+.55*sin(float(t)*3.83);
  vec3 q=land(cactus.xz)+arm*(.31+.043*t)+Y*(.62+t*.223+.72*h*f)+polar(g)*.102*sqrt(1.-.998*pow(.25+.72*f,24.));
  rod(q,q+normalize(polar(g)+rand3(seed)*1.51)*(.013+.036*r(.13)),.0013,.0001);
 }else if(k==36||k==37){
  // Slender rods emerge where the earthen coat thins.
  vec3 q=vec3(13.279,.91,-2.14),e;
  if(k==36){
   q.y+=.174*i;
   e=q+7.98*Z;
  }else{
   q.z+=.302*i;
   e=q+2.59*Y;
  }
  rod(q,e,.021+r(.12)*.013,.023);
  p.x+=.033*sin(10.*v+seed)+.019*sin(26.*v+seed);
  p+=.038*sin(15.*v+seed)*(k==36?Y:Z);
  p.x+=.074*S(1.48,3.25,p.y)+.047*(ns(p.zy*1.82)-.47);
 }else if(k==38){
  vec3 q=vec3(12.94,3.491,-2.39+.383*i);
  rod(q,q+vec3(.73,.29,0),.049,.064);
 }else if(k==35){
  // Two twists of wire where the fence meets the post
  vec3 q=land(vec2(-2.72,2.54));
  float h=.47+.477*float(i/2);
  vec3 d=polar(v*TAU*2.);
  float y=(h+.31)/(1.97+.22*hash(.11));
  vec3 o=q+vec3(.024*sin(y*8.)+.078*y,h+.012*v,0.);
  p=o+d*(.076+.003*cos(a))+Y*.003*sin(a);
 }else if(k==26){
  p=rand3(seed*1.347)*vec3(7,4,8)+vec3(-2.+sin(.41*T+seed),2.+.28*sin(T+seed),0);
  p+=.003*(R*(u-.5)+U*(v-.5));
 }else{hide();return;}

 if(k==10||k==20||k==33){
  vec3 d=p-vec3(cactus.x,0,cactus.z);
  float h=p.y-bud.y;
  p.xz+=.021*sin(vec2(4.2,3.1)*h)+.076*h*d.xz*exp(-dot(d.xz,d.xz));
 }
 world=p;norm=n;shadow=lightPos(p);
 vec3 pt=project(p);
 if(pass==0)gl_Position=vec4(shadow,1.);
 else if(pass==1)gl_Position=vec4(atlas(p)*vec3(1,1,-1)/spanGI,1.);
 else gl_Position=vec4(pt.xy,pt.z*.99998-.009,pt.z);
 if(pass==2&&res.y>1280)gl_Position.xy+=gl_Position.w*vec2[](vec2(-.54,-.41),vec2(.54,-.27),vec2(0,.68))[tap]/vec2(res.yz);
}
