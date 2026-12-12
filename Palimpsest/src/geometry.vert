out vec3 world;
out vec2 uv;
flat out int mat;
flat out float seed;
float u,v,a;
vec3 p;
const vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
float river(float z){return 2.75*sin(.23*z+.85)+1.04*sin(.432*z-.66)+.42;}
float width(float z){return 2.06+.29*cos(.32*z)+max(0.,-z*.19);}
float land(vec2 q){
 float x=q.x,z=q.y;
 float d=abs(x-river(z))-width(z)+.25*sin(1.3*x+z);
 float mound=exp(-.053*dot(q-vec2(-5,7),q-vec2(-5,7)));
 float hills=1.12+.43*sin(.41*x+.12*z)+.28*cos(.45*z-.8)+.21*cos(.9*x+.68*z);
 return -.61+S(-1.,.86,d)*(hills+1.61*mound+.16*max(0.,abs(x)-9.)+.06*max(0.,z-20.));
}
void hide(){gl_Position=vec4(2,2,2,1);}
vec2 square(float f){float b=TAU*f+PI*.25;return 1.41421356*vec2(cos(b),sin(b));}
void block(vec3 q,vec3 size,float angle,vec2 top){
 vec2 h=square(u)*size.xz*mix(vec2(1),top,v);
 p=q+Y*size.y*v;
 p.xz+=rot(angle)*h;
}
void cylinder(vec3 q,float r,float h,float r2){
 p=q+Y*h*v+vec3(cos(a),0,sin(a))*mix(r,r2,v);
}
void blob(vec3 q,vec3 r,float detail){
 p=q+r*vec3(cos(a)*sin(PI*v),cos(PI*v),sin(a)*sin(PI*v))*(1.+detail*(rnd(vec2(mod(u,1.),v)+seed)-.5));
}
vec3 ground(vec2 q){return vec3(q.x,land(q),q.y);}
vec2 ramp(float f){return vec2(-6.,8.)+vec2(6.3,6.)*vec2(cos(TAU*f),sin(TAU*f));}
vec3 stack(int j){return ground(vec2(7.2+hash(j*17.4)*8.,5.7+hash(j*1.7)*16.));}
float stackH(int j){return 3.8+hash(9.7*j)*2.9;}
void main(){
 int k=mesh.x,i=gl_InstanceID;
 int cell=gl_VertexID/6,c=int[](0,1,2,2,1,3)[gl_VertexID%6];
 u=float(cell%mesh.y+(c&1))/mesh.y;
 v=float(cell/mesh.y+(c>>1))/mesh.z;
 a=u*TAU;uv=vec2(u,v);seed=float(i);mat=k;
 if(k==80){
  gl_Position=vec4(uv*2.-1.,.99999,1);
  world=vec3(uv,0);return;
 }
 if(k==0){
  vec2 q=vec2((u-.5)*96.,v*69.-13.);
  p=ground(q);
 }else if(k==1){
  vec2 q=vec2((u-.5)*96.,v*69.-13.);
  p=vec3(q.x,4.15*flood()*(1.-S(14.,41.,q.y))-.11+.026*sin(q.y*6.+T*1.43+q.x*.91),q.y);
 }else if(k<=4){
  vec2 lot=vec2(i%42-21,i/42-5);
  float r=rnd(lot+.829),h=rnd(lot+11.);
  vec2 pos=(lot+.22*vec2(r,h))*vec2(1.33,1.48);
  pos.x+=.55*sin(pos.y*.32);pos.y+=.36*sin(pos.x*.61);
  float shore=abs(pos.x-river(pos.y))-width(pos.y);
  float d=length((pos-vec2(-3,6))*vec2(.94,.8));
  float birth=8.+min(d,22.)*.99+r*9.+max(0.,pos.x)*.25;
  if(d<5.)birth=7.+floor(h*4.);
  birth=min(39.,floor(birth/2.)*2.);
  if(shore<.88||length((pos-vec2(-5,7))*vec2(1,1.38))<2.56||
   abs(pos.y-2.)<.72||abs(pos.y+3.86)<1.1||abs(mod(lot.x,7.))<.1||
   abs(mod(lot.y+2.,6.))<.1||pos.y< -4.8&&abs(pos.x)<6.){hide();return;}
  vec3 q=ground(pos);
  float rise=S(birth,birth+.37,T);
  float tall=S(23.+r*11.,23.6+r*11.,T)*(1.-.72*S(44.,48.,T));
  bool lost=q.y<1.22&&h<.88;
  if(lost&&T>46.){
   float rebirth=50.+floor(6.*r);
   rise=.027+(h<.48?.94*S(rebirth,rebirth+.61,T):0.);
   if(rise<.05){if(k>2){hide();return;}mat=42;}
  }
  if(rise<=0.){hide();return;}
  float height=rise*(.83+h*.55+tall*(.4+h*1.46));
  float theta=(r-.5)*.43+.15*cos(pos.y*.41);
  vec2 w=vec2(.45+.13*r,.52+.11*h);
  if(k==2)block(q-.43*Y,vec3(w.x,height+.43,w.y),theta,vec2(1));
  if(k==3)block(q+height*Y,vec3(w.x+.065,rise*(.38+.4*r),w.y+.062),theta,vec2(.005,.78));
  if(k==4){
   if(h<.45){hide();return;}
   block(q+Y*height+X*.213,vec3(.071,.86*rise,.07),theta,vec2(1.));
  }
 }else if(k<=8||k==31){
  vec3 q=vec3(-5.2,1.55,7.1);
  float s=S(5.,6.2,T);
  float ext=S(17.9,19.,T);
  if(k==5){
   if(i<4){
    int j=i%2;
    vec3 w=j==0?vec3(1.72,2.,.69):vec3(.68,2.,1.42);
    float h=i<2?2.42:.98;
    w.y=h;
    block(q+Y*(i<2?0.:2.42),w,0.,i<2?vec2(1):j==0?vec2(1,.01):vec2(.01,1));
    if(i>=2)mat=3;
   }else{
    vec3 foot=q+vec3(-1.55+.62*(i%6),0,i<10?-.7:.7);
    block(foot,vec3(.095,2.32,.185),0.,vec2(.72,.29));
   }
  }else if(k==31){
   vec3 h=q+Y*(5.47+ext*2.35);
   block(h+Y*(i==0?-.12:.24),i==0?vec3(.034,.64,.034):vec3(.197,.045,.031),0.,vec2(1));
  }else{
   int j=k==8?i/6:i;
   float r=j==0?.72:j<3?.432:.265;
   float h=j==0?3.89+1.6*ext:j<3?3.95:2.61;
   vec3 w=q+(j==0?vec3(0):j<3?vec3(-1.38,0,j==1?-.51:.51):vec3(1.59*cos(j*.897),0,1.12*sin(j*.897)));
   float f=j==0?1.:ext;
   if(k==6)cylinder(w,r,h,r*.96);
   if(k==7)cylinder(w+h*Y,r*1.21,j==0?1.74+.78*ext:1.49,.018);
   if(k==8){
    float b=TAU*float(i%6)/6.;
    cylinder(w+Y*(h-.36)+r*vec3(cos(b),0,sin(b)),.099,1.12,.003);
   }
   p=mix(w,p,f);
  }
  p.y=1.55+(p.y-1.55)*s;
 }else if(k<=12){
  int j=k==12?i/4:k==9?i:i*6;
  float f=float(j)/84.;
  vec2 w=ramp(f);
  if(w.x>-1.6||abs(w.y-2.)<.32){hide();return;}
  float g=S(15.+6.*f,15.6+6.*f,T);
  if(T>33.&&w.y<4.5)g*=1.-S(33.,34.,T);
  vec3 q=ground(w)-.47*Y;
  if(k==9)block(q,vec3(.26,1.78,.21),TAU*f,vec2(1));
  if(k==10)cylinder(q,.49,2.8,.49);
  if(k==11)cylinder(q+Y*2.8,.57,1.,.03);
  if(k==12)block(q+1.7*Y+Z*(float(i%4)-1.5)*.13,vec3(.18,.25,.049),TAU*f,vec2(1));
  p.y=mix(q.y,p.y,g);
 }else if(k<=15){
  float r=rnd(vec2(i,37)),h=rnd(vec2(i,73));
  vec2 w=(vec2(r,h)-vec2(.5,.2))*vec2(68.,48.);
  if(k==15)w=(vec2(r,h)-vec2(.5,.25))*vec2(74.,42.);
  float shore=abs(w.x-river(w.y))-width(w.y);
  if(shore<.56||abs(w.y-2.)<.56||abs(w.y+3.86)<.78||length(w-vec2(-5,7))<2.78){hide();return;}
  float size=.25+hash(i*4.51)*.78;
  if(w.y< -3.)size*=.62;
  if(shore>1.05&&abs(w.x)<19.)size*=1.-.85*S(13.+h*13.,19.+h*13.,T);
  vec3 q=ground(w);
  if(k==13)cylinder(q,.082*size,size*2.23,.035);
  if(k==14)blob(q+Y*1.84*size,vec3(.28,1.26,.28)*size,.59);
  if(k==15)blob(q+Y*.48*size,vec3(.84,.92,.84)*size,.57);
 }else if(k<=19){
  int j=k==16?i:k==19?i/55:i/17;
  float z=j==0?2.:-3.86;
  float h=j==0?1.84:2.21;
  float f=S(j==0?14.:31.,j==0?16.:33.,T);
  if(j==1&&T>45.){
   if(k!=17&&k!=18){hide();return;}
   if(abs(i%17-8)<3){hide();return;}
   f*=.62;
  }
  if(f<.01){hide();return;}
  vec3 q=vec3(river(z),h,z);
  if(k==16)block(q,vec3(13.,.192,.472),0.,vec2(1.));
  if(k==17){
   p=q+vec3((i%17-8)*1.52+.63*cos(PI*u),mix(-1.27+1.13*sin(PI*u),.014,v),-.42);
  }
  if(k==18)block(q+vec3((i%17-8.5)*1.52,-2.6,0),vec3(.131,2.6,.429),0.,vec2(1.));
  if(k==19)block(q+vec3((i%55-27)*.46,.19,-.366),vec3(.056,.18,.06),0.,vec2(.82));
  p.y=mix(-1.,p.y,f);
 }else if(k<=23){
  float x=(T-36.)*3.31;
  vec3 q=vec3(x,2.56,-3.86);
  if(T<32.6||T>43.){hide();return;}
  if(k==20){
   block(q+vec3(-1.21*(i%11),i<11?0.:.55,0),vec3(.568,i<11?.56:.086,.29),0.,vec2(1));
   if(i>=11)mat=4;
  }
  if(k==21){
   float g=.161;
   p=q+vec3(-1.21*(i/4)-.41+.27*(i%4)+g*cos(a)*v,g*sin(a)*v,-.301);
  }
  if(k==22){
   if(i==0)cylinder(q+vec3(.97,.3,0),.086,.54,.165);
   if(i==1)block(q+X*.72,vec3(.55,.42,.24),0.,vec2(1));
   if(i==2)block(q+vec3(.68,-.07,0),vec3(.68,.12,.27),0.,vec2(1));
  }
  if(k==23){
   float d=mod(.74*T+float(i)/32.,1.);
   blob(q+vec3(.92-6.6*d,1.+2.27*d+.17*sin(i*5.),0),vec3(.23+.57*d)*S(0.,.17,1.-d),.6);
  }
 }else if(k<=25){
  int j=k==24?i:i/10;
  vec3 q=stack(j);
  float f=S(27.+j*.88,28.+j*.88,T);
  if(k==25)f*=1.-S(40.,44.,T);
  if(j%3!=0)f*=1.-S(43.,45.,T);
  float h=f*stackH(j);
  if(f<.01){hide();return;}
  if(k==24)cylinder(q,.336,h,.18);
  else{
   float d=mod(.22*T+.1*float(i%10),1.);
   blob(q+vec3(-5.*d,h+.34+2.4*d,.14),vec3(.3+.47*d)*f*S(0.,.24,1.-d),.54);
  }
 }else if(k<=28){
  float x=-1.+2.*S(5.,15.,T)-2.*S(53.,63.,T);
  float z=-1.21+.23*sin(T*.91)-1.87*S(51.,56.,T);
  vec3 q=vec3(river(z)+1.95*x,.032+.026*sin(3.*T),z);
  if(T>17.&&T<51.){hide();return;}
  if(k==26)cylinder(q,.63,.19,.84);
  if(k==26){p.z=q.z+(p.z-q.z)*.36;p.y+=.168*pow(abs(sin(a+1.571)),6.);}
  if(k==27)cylinder(q+.1*Y,.026,1.45,.018);
  if(k==28)p=q+vec3(.029+.85*u*(1.-v),.31+1.13*v,.13*sin(PI*u)+.05*sin(T*4.+u*8.));
  p.y-=1.78*(S(15.3,17.,T)-S(51.,52.8,T));
 }else if(k<=30){
  float s=i%2==0?1.:-1.;
  vec3 q=ground(vec2(river(-1.)+s*3.5,-1.));
  q.y=.22;
  if(k==29)cylinder(q+X*s*(i/2-4)*.255,.061,.53,.069);
  if(k==30)block(q+vec3(0,i<2?.22:-.42,0),vec3(1.2,.12,.4),0.,vec2(1));
 }else if(k<=33){
  float r=hash(i*8.3),h=hash(i*1.36);
  vec3 q=ground(vec2((r-.5)*32.,h*8.-10.));
  if(q.y<.04){hide();return;}
  if(k==32)cylinder(q,.09,.46*hash(i*.913),.003);
  else blob(q,vec3(.55,.33,.44)*hash(i*.53),.46);
 }
 if(k==34||k==35){
  if(T<32.6||T>43.){hide();return;}
  vec3 hub=vec3((T-36.)*3.31+.48+.33*(i%3),2.545,-4.19);
  p=hub+vec3(cos(a),sin(a),0)*v*.16;
  if(k==35){p=hub+vec3(cos(a+T*20.7),sin(a+T*20.7),-.02)*v*.124;}
 }
 world=p;
 vec3 d=p-vec3(0,9.,-18.);
 float z=d.z;
 if(pass==0)gl_Position=vec4(light(p),1.);
 else gl_Position=vec4(1.16*d.x,2.062*d.y+.582*z,.992*z-.25,z);
 if(pass!=0&&res.y>1280)gl_Position.xy+=gl_Position.w*vec2[](vec2(-.51,-.49),vec2(.59,-.26),vec2(-.08,.75))[tap]/vec2(res.yz);
}
