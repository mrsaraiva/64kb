out vec3 world,normal,eye;
out vec2 tex;
flat out int mat;
flat out float pulse;
flat out float seed;
void tube(vec3 q,vec3 w,float r,float h){
 vec3 z=normalize(w-q),x=normalize(cross(z,abs(z.z)<.91?Z:X));
 vec3 m=x*cos(a)+cross(z,x)*sin(a);
 p=mix(q,w,v)+m*mix(r,h,v);
 n=normalize(m+z*(r-h)/length(w-q));
}
void oval(vec3 q,vec3 rad){
 vec3 m=vec3(cos(a)*sin(b),cos(b),sin(a)*sin(b));
 p=q+m*rad;n=normalize(m/rad);
}
void ring(vec3 q,float radius,float thick,float angle){
 vec3 m=vec3(cos(angle),sin(angle),0);
 n=m*cos(a)+Z*sin(a);
 p=q+m*radius+n*thick;
}
void drum(vec3 q,float r,float d){
 float f=sin(b);
 p=q+vec3(cos(a)*r*f,sin(a)*r*f,cos(b)*d);
 n=normalize(vec3(cos(a)*f*d,sin(a)*f*d,cos(b)*r));
}
float radius(float f){
 return (.365+.135*f+.5*pow(f,5.))*sqrt(sat(f*12.))+.034*S(.88,.94,f)+.027*exp(-abs(f-.18)*90.);
}
void bell(vec3 q,float scale,float angle,float f){
 vec3 m=vec3(sin(angle),0,cos(angle));
 float h=1.30;
 float r=radius(f);
 n=normalize(m+Y*((radius(f+.001)-radius(max(0.,f-.001)))/(.002*h)));
 p=q+scale*(m*r-Y*(h*f));
}
void hide(){gl_Position=vec4(2,2,2,1);}
void main(){
 int k=mesh.x,i=gl_InstanceID;
 if(pass==0&&(k==15||k>=30)){hide();return;}
 int cell=gl_VertexID/6,corner=int[](0,1,2,2,1,3)[gl_VertexID%6];
 u=float(cell%mesh.y+(corner&1))/mesh.y;
 v=float(cell/mesh.y+(corner>>1))/mesh.z;
 a=u*TAU;b=v*PI;
 mat=1;pulse=0.;seed=float(i+189*k);tex=vec2(u,v);
 camera();
 float t=T;
 if(k<3){
  int l=i%3,j=i/3;
  int key=score[j][l];
  if(key==0){hide();return;}
  float dt=t-(.5*j+(l==1?.25:0.));
  vec3 q=at(j,l);
  float size=.355+.0038*(74.-abs(float(key)));
  pulse=dt<0.?0.:exp(-5.*dt);
  float wobble=.094*pulse*sin(dt*43.);
  if(k==0){
   bell(q-Y*.165,size,a,v);
   p.xy=rot(wobble)*(p-q).xy+q.xy;n.xy=rot(wobble)*n.xy;
   mat=2;
  }
  if(k==1)oval(q-Y*(.134+.018*pulse*sin(36.*dt)),vec3(.103,.056,.103));
  if(k==2){tube(q-Y*.194,q-Y*.194-1.64*Z,.052,.052);mat=3;}
 }else if(k==3){
  vec3 q=ball(i);
  oval(q,vec3(.081));mat=4;
 }else if(k==4){
  vec3 q=track(v*S(.8,3.6,3.));
  n=normalize(vec3(cos(a),cos(a)*.83,sin(a)));
  p=q-.082*Y+.049*(2.*i-1.)*Z+.018*n;
 }else if(k==5||k==6){
  vec3 q=track(0.)+vec3(-.36,.23,0);
  mat=5;
  if(k==5){
   if(i==0)oval(q+vec3(-.35,-.43,0),vec3(.46,.78,.43));
   if(i==1)oval(q+Y*.16,vec3(.36,.39,.32));
   if(i==2||i==3){tube(q+Y*(i==2?.13:-.32),q+.58*X+Y*(i==2?.12:-.46),.19,.011);mat=1;}
   if(i==4||i==5){oval(q+vec3(.18,.24,(i==4?1.:-1.)*.26),vec3(.046));mat=6;}
   if(i>=6)tube(q+Y*.42,q+vec3(-.36,.84,.18*(i-7)),.095,.003);
  }else{
   float w=float(i%15)/14.,s=i<15?1.:-1.;
   tube(q+vec3(-.31,-.32,w*.38*s),q+vec3(-1.52+.84*w,.61-1.84*w,s*(.2+.44*w)),.15,.004);
   mat=i%4==0?1:5;
  }
 }else if(k<10){
  int j=i%6;
  float x=(j<2?0.:j<4?-2.32:2.32)+(j%2==0?.69:-.69);
  vec3 q=vec3(x,5.,j<2?-1.44:-2.19);
  if(k==7){tube(q,q-61.*Y,.081,.081);mat=3;}
  if(k==8)oval(q-.83*Y*float(i/6),vec3(.113,.043,.113));
  if(k==9){q+=vec3((i<6?.18:-.18),0,-.06);tube(q,q-61.*Y,.014,.014);}
 }else if(k<18){
  float s=i%2==0?1.:-1.;
  if(k==10){
   vec3 q=vec3(s*(5.38+.35*cos(i/2*2.4)),8.,-6.+float(i/12)*1.55+.31*sin(i/2*2.4));
   tube(q,q-Y*68.,.21,.21);mat=5;
  }
  if(k==11){
   float z=-6.+float(i/18)*.48;
   vec3 q=vec3(s*5.3,1.-float(i/2%9)*7.,z);
   float ang=v*1.34;
   vec3 m=vec3(s*cos(ang),sin(ang),0.);
   n=m*cos(a)+Z*sin(a);
   p=q+7.*(m-X*s)+.17*n;
   mat=5;
  }
  if(k==12||k==13){
   int j=i/2%24;
   vec3 q=vec3(4.88*s,4.3-7.*(i/48)-.2*abs(j-11),-5.5+.42*j);
   if(k==12){tube(q,q-Y*7.,.182,.182);mat=j%3==0?1:7;}
   else oval(q,vec3(.193,.32,.193));
  }
  int layer=k==14?i/4:k==15?i:i/24;
  vec3 w=vec3(0,3.-7.*layer,-6.7);
  float ang=TAU*float(i%24)/24.;
  if(k==14)ring(w,.51+.88*(i%4),.057,v*TAU);
  if(k==15){p=w+vec3((u-.5)*13.,(v-.5)*7.02,-.096);n=Z;mat=8;tex=p.xy-w.xy;
   for(int l=0;l<3;l++){
    float d=t-(l==1?.25:0.);
    int j=max(0,int(floor(d*2.)));
    if(score[j][l]!=0&&abs(at(j,l).y-w.y)<4.2)
     pulse+=exp(-6.*(d-.5*j));
   }}
  if(k==16){
   ring(vec3(0),1.,.05,TAU*v);
   p.xy=rot(ang)*(p.xy*vec2(.84,.28)+vec2(2.19,0));
   n.xy=rot(ang)*n.xy;p+=w;
  }
  if(k==17){vec3 m=vec3(cos(ang),sin(ang),0);tube(w+m*.4,w+m*3.2,.032,.062);}
 }else if(k<27){
  float s=i%2==0?1.:-1.;
  if(k==18||k==19){
   int j=k==18?i/19:i;
   vec3 q=vec3(j%2==0?3.86:-3.86,5.-10.*(j/2),-.37);
   if(k==19){tube(q,q-Y*9.87,.387,.387);mat=3;}
   else{
    q-=Y*(.5*(i%19)+.27);
    vec3 m=vec3(cos(seed+t),0,sin(seed+t));
    tube(q+m*.37,q+m*.57,.066,.035);
   }
  }
  if(k>=20&&k<=22){
   int j=k==21?i/8:i;
   float r=1.18,angle=(j%2==0?1.:-1.)*t*.51+float(j/2)*.2;
   vec3 q=vec3((j%2==0?1.:-1.)*3.77,4.-4.22*(j/2),.21);
   if(k==20){
    float g=a+angle;
    vec3 m=vec3(cos(g),sin(g),0);
    float outR=r+.15*step(.49,fract(u*32.+.125));
    float f=cos(v*TAU);
    p=q+m*mix(.92,outR,.5+.5*f)+Z*.116*sin(v*TAU);
    n=normalize(m*f+Z*sin(v*TAU));
   }else if(k==21){
    float g=angle+TAU*(i%8)/8.;
    vec3 m=vec3(cos(g),sin(g),0);
    tube(q+m*.13,q+m*1.04,.12,.069);
   }else {drum(q,.324,.265);mat=3;}
  }
  if(k==23){
   vec3 q=vec3(s*4.93,4.-2.53*(i/2),-2.61);
   tube(q,vec3(s*.71,q.y-1.28,-2.62),.07,.04);mat=3;
  }
  if(k==24){
   vec3 q=vec3(s*4.71,5.-7.*(i/12),-5.6+float(i/2%6)*1.71);
   tube(q,q+Y*1.97,.22,0.);
  }
  if(k==25||k==26){
   int j=k==25?i:i/5;
   vec3 q=vec3(s*4.63,2.-7.*(j/12),-5.6+float(j/2%6)*1.71);
   if(k==25)tube(q,q+Z*1.71,.093,.093);
   else{q.z+=.34*(i%5);tube(q,q-Y*1.3,.052,.052);}
  }
 }else if(k==27){
  vec3 q=track(0.)+vec3(-.36,.23,0);
  float side=i%2==0?1.:-1.;
  if(i<2){
   vec3 axis=normalize(vec3(.59,.17,.84*side)),m=normalize(cross(Y,axis));
   vec3 d=cos(TAU*v)*m+sin(TAU*v)*cross(axis,m);
   n=axis*sin(a)+d*cos(a);
   p=q+vec3(.18,.24,.255*side)+.069*d+.014*n;
  }else{
   float g=float(i/2-1)/11.;
   vec3 top=q+vec3(-.23,-g*.76,.37*side*(1.-g*.41));
   tube(top,top+vec3(-.35,-.31+.18*g,.018*side),.086,.006);mat=i%6<2?1:7;
  }
 }else if(k==28){
  int j=i/8;
  float g=(j%2==0?1.:-1.)*t*.51+float(j/2)*.2+TAU*((i%8)+.5)/8.;
  vec3 q=vec3((j%2==0?1.:-1.)*3.77,4.-4.22*(j/2),.338);
  drum(q+vec3(cos(g),sin(g),0)*1.066,.052,.034);mat=3;
 }else if(k==29){
  vec3 q=vec3(0,3.-7.*(i/12),-6.57);
  float g=TAU*(i%12)/12.;
  ring(q+.79*vec3(cos(g),sin(g),0),.22,.036,TAU*v);
 }else if(k<80){
  vec3 q=vec3(0,20,0);
  float wave=max(0.,t-44.);
  pulse=step(44.,t)*exp(-2.*wave);
  float aperture=.535*(1.-S(.62,.86,1.-v));
  if(k==30||k==31){
   float g=k==30?mix(aperture,TAU-aperture,u):(i==0?1.:-1.)*aperture;
   bell(q,70.,g,v);mat=9;
   if(k==31){n=vec3(cos(g)*cos(a),sin(a),-sin(g)*cos(a));p+=n*1.12;mat=1;}
  }
  if(k==32)ring(q+Y*(i*.84+4.),8.-.48*i,.87,TAU*v);
  // The great bell's pendulum rises behind the pipes to the right wall.
  float swing=1.12*S(42.4,44.,t)*cos(3.9*wave)*exp(-wave*.85);
  vec3 anchor=vec3(0,-37,-7.2);
  vec3 end=anchor+45.*vec3(sin(swing),-cos(swing),0);
  if(k==33){oval(end,vec3(7.,9.,7.));mat=4;}
  if(k==34)tube(anchor,end,1.35,1.35);
  if(k==39){
   vec3 r=vec3(0,39.+float(i)*11.,0.);
   ring(r,6.2,1.34,TAU*v);
   if(i%2==0){p.xz=rot(1.31)*p.xz;n.xz=rot(1.31)*n.xz;}
   p.y+=(v-.5)*1.4;
  }
  if(k==40){
   float g=(i+.5)*TAU/16.;
   vec3 pt=vec3(64.*sin(g),-71,64.*cos(g));
   tube(pt,pt+vec3(0,-7.56,0),.64,.064);
  }
  if(k==37){
   float g=(i+.5)*TAU/8.;
   tube(q+vec3(sin(g)*19.,-6.,cos(g)*19.),q+4.*Y,2.35,1.52);
  }
  if(k==38){
   float g=(i+.5)*TAU/64.;
   vec3 pt=vec3(sin(g)*70,-70,cos(g)*70);
   oval(pt,vec3(1.02));
  }
  if(k==35||k==36){
   float g=(i+.5)*TAU/16.;
   vec3 pt=vec3(sin(g)*64,-71,cos(g)*64);
   if(k==35)tube(pt,pt-Y*8.,.32,.32);
   else oval(pt-8.*Y,vec3(1.34));
  }
  p.xy=rot(pulse*.029*sin(11.*wave))*(p-q).xy+q.xy;
 }else{
  float f=hash(i*7.21);
  vec3 q=vec3(hash(i*3.24)-.5,hash(i*8.712)-.5,hash(i*1.451)-.5);
  float size=.003+.009*f*f;
  p=q*vec3(11,68,10)-24.*Y+vec3(sin(t*.58+i),sin(t*.41+i*3),0)*.34;
  if(k==82){
   float dt=t-44.;
   if(dt<0.){hide();return;}
   float g=TAU*f;
   p=vec3(0,-70,0)+vec3(sin(g),0,cos(g))*(68.+dt*28.*(.3+q.z+.6));
   p.y+=dt*(.26+q.y)*56.-18.*dt*dt;
   size=(.15+.56*f)*(1.-S(1.,3.7,dt));
  }
  if(k==81){
   int l=i%3;
   float d=T-(l==1?.25:0.);
   int j=int(floor(d*2.))-i/120;
   if(j<0||score[j][l]==0){hide();return;}
   d-=.5*j;
   p=at(j,l)+q*2.72*d+Y*(.71*d-2.5*d*d);
   size*=1.-S(.1,.77,d);
  }
  p+=(R*(u-.5)+U*(v-.5))*size*3.;
  n=Z;mat=k;
 }
 vec3 d=p-cam;
 float z=dot(d,F);
 if(pass==0)gl_Position=vec4(lightSpace(p),1);
 else gl_Position=vec4(zoom*vec2(.5625*dot(d,R),dot(d,U)),z*1.00025-.08,z);
 if(pass!=0&&clockRes.y>1280)gl_Position.xy+=gl_Position.w*vec2[](vec2(-.54,-.41),vec2(.54,-.27),vec2(0,.68))[tap]/vec2(clockRes.yz);
 world=p;normal=n;eye=cam;
}
