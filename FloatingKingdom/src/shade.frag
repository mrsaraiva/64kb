layout(location=0)uniform int frame;
out vec4 color;
#define V vec2
#define C vec3
#define S smoothstep
float t,x,y;
V p;
C c;
float sat(float a){return clamp(a,0.,1.);}
float hash(float n){return fract(52.982*fract(n*.06711056+n*.00583715));}
float rnd(V a){
 vec3 q=fract(a.xyx*.1031);q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise2(V a){
 V b=floor(a),f=fract(a);f=f*f*(3.-2.*f);
 return mix(mix(rnd(b),rnd(b+V(1,0)),f.x),mix(rnd(b+V(0,1)),rnd(b+1.),f.x),f.y);
}
float mist(V a){return noise2(a)*.54+noise2(a*2.1)*.27+noise2(a*4.3)*.14+noise2(a*9.)*.05;}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
bool rect(V a,float w,float h){return abs(a.x)<=w&&abs(a.y)<=h;}
bool oval(V a,float w,float h){return length(a/V(w,h))<1.;}
float line(V a,V b,V d){V j=d-b;return length(a-b-j*sat(dot(a-b,j)/dot(j,j)));}
void ink(V a,V b,V d,float r,C col){if(line(a,b,d)<r)c=col;}
void at(V a){p=a;x=a.x;y=a.y;}
void finish(float seconds){
 V uv=gl_FragCoord.xy/V(320,240);
 float d=fract(dot(floor(gl_FragCoord.xy),V(.5,.25)));
 c*=1.-.36*dot(uv-.5,uv-.5);
 c*=S(0.,1.4,t)*(1.-S(seconds-2.,seconds-.15,t));
 color=vec4(floor(clamp(c,0.,1.)*31.+d)/31.,1);
}
C gold=C(1,.76,.36),deep=C(.095,.095,.24),haze;
float night;
void dab(V a,float w,float h,C col){if(oval(a,w,h))c=col;}
// Delayed flexion along the peduncle, short rostrum and a pleated throat.
void cetacean(V a,float phase,float scale,C skin){
 a/=scale;
 if(abs(a.x)>121.||abs(a.y)>84.)return;
 C before=c;
 float v=a.x;
 float wave=sin(phase+v*.029);
 float tail=1.-S(-93.,-17.,v);
 a.y+=wave*(1.7+tail*14.);
 float u=a.y;
 float n=mist(floor(a*2.)*.079);
 float r=26.*sqrt(max(0.,1.-pow(abs((v-26.)/58.),2.)));
 r=max(r,4.+19.*S(-86.,7.,v));
 if(v>8.)r=26.*sqrt(max(0.,1.-pow(abs((v-20.)/64.),2.)));
 float y0=-3.5*S(-70.,-5.,v);
 u-=y0;
 V fluke=rot(.16+.41*cos(phase-2.6))*(a+V(86,0));
 float tip=abs(fluke.y);
 if(tip<25.&&abs(fluke.x+.78*tip-3.*sin(tip*.21))<8.-.31*tip)
  c=mix(skin,C(.18,.63,.68),tip*.026)*(.87+.33*n);
 if(v< -18.&&v> -41.&&u<0.&&u> -24.+1.6*abs(v+31.))c=skin;
 if(v> -91.&&abs(u)<r){
  float q=u/r;
  C hide=mix(C(.04,.074,.23),C(.15,.41,.56),sat(.46-.62*q+.21*n));
  hide+=C(.041,.052,.12)*(n*2.-.74);
  if(q< -.86)hide+=C(.28,.39,.35)*S(.86,1.,-q);
  float jaw=.19-.00014*pow(abs(v-30.),2.);
  if(q>jaw){
   float groove=(q-jaw)*9.+v*.055;
   hide=mix(C(.32,.39,.59),C(.87,.81,.68),.21+.7*n);
   if(fract(groove)<.21)hide*=.62;
   hide*=1.-.49*q;
  }
  if(v>43.&&abs(q-jaw)*r<.86)hide=deep*.52;
  if(q<jaw-.09&&n>.59)hide+=C(.1,.14,.16);
  c=hide;
  float spots=u+4.+sin(v*.094)*2.3;
  if(v<34.&&abs(spots)<1.7&&mod(v,6.)<2.2)c+=C(.31,.97,.84)*(.64+.35*sin(v*.13+phase*2.));
  if(v<29.&&abs(spots+4.)<.61&&mod(v,4.)<1.)c+=C(.37,.81,.87);
  V eye=V(v-40.,u-.54);
  dab(eye,5.,3.,deep);
  dab(eye,3.,2.2,gold);
  dab(eye-V(.6,0),1.6,2.,deep);
  dab(eye-V(1,-1),.76,.67,C(1));
  c+=gold*.21*exp(-length(eye)*.27);
 }
 V fin=rot(.91+.27*sin(phase-.71))*(a-V(24,4));
 float s=-fin.x/57.;
 if(s>0.&&s<1.){
  float h=fin.y-6.*sin(s*4.5);
  float w=(8.+5.*sin(s*4.))*(1.-s*s);
  if(abs(h)<w){
   c=mix(C(.056,.115,.26),C(.13,.51,.65),.46+.46*h/w);
   if(h>w-1.6)c+=C(.45,.42,.22);
   if(abs(h)<.7&&fract(s*12.)<.36)c+=.23;
  }
 }
 if(scale<.4&&any(notEqual(c,before)))c=mix(c,skin,.55);
}
void island(V a,float z,float id){
 V q=a/z;
 if(abs(q.x)>114.||q.y< -137.||q.y>192.)return;
 C bg=c;
 float u=q.x,v=q.y,l=abs(u);
 float n=mist(floor(q)*.13+id);
 float ruins=step(4.5,id);
 float grass=-6.*noise2(V(u*.075,id));
 // Arch bridge between the keep and the mill
 if(v<1.&&v> -21.&&l<87.){
  V arch=V(mod(u,16.)-8.,min(v+10.,0.));
  if(length(arch)>6.)c=mix(C(.44,.27,.33),C(1,.8,.55),n);
  if(v< -19.)c=gold;
  if(length(arch)>6.&&length(arch)<7.5)c=deep;
  if(length(arch)>7.5&&mod(v,4.)<.85)c*=.81;
 }
 if(v>grass&&l<94.-v*.96+16.*n){
  float cut=fract(u*.053+floor(v*.21)*.031);
  c=mix(C(.105,.075,.21),C(.62,.32,.29),sat(n*.9+cut*.27-u*.004-v*.012));
  if(cut<.07)c*=.6;
  if(v<grass+8.+n*5.)c=mix(C(.05,.22,.23),C(.86,.8,.25),n);
 }
 for(int j=-5;j<=5;j++){
  float k=float(j),seed=rnd(V(k,id));
  V b=q-V(k*15.,0);
  if(abs(b.x)<14.){
   float h=32.+seed*40.-abs(k)*4.+(j==0?43.:0.);
   float w=5.+4.*seed;
   if(id==4.&&j==0){h=81.;w=11.;}
   if(id==4.&&abs(j)==3)h=67.;
   if(id==4.&&abs(j)==2)h=44.;
   if(id==2.||id==3.)h*=.74+.24*cos(k*2.);
   if(ruins>0.)h*=.69;
   if(b.y< -17.&&b.y> -h&&abs(b.x)<w){
    c=(b.x<0.?C(1,.81,.58):C(.54,.38,.43))*(.9+.16*n);
    if(mod(b.y,9.)<4.&&mod(b.x,5.)<2.)c=mix(deep,gold,night);
    if(mod(b.y,18.)<1.)c*=.62;
    if(abs(b.x)>w-1.)c*=.68;
    if(b.y< -h+3.)c=gold*.71;
    if(id==4.&&j==0){
     V clockFace=b+V(0,h-16.);
     dab(clockFace,8.6,8.6,deep);
     dab(clockFace,7.1,7.1,gold);
     ink(clockFace,V(0),V(-3,-3),.91,deep);
     ink(clockFace,V(0),rot(t*.26)*V(0,-6),.7,deep);
    }
   }
   bool dome=id==4.&&abs(j)==3;
   if(dome){
    V roof=b+V(0,h);
    if(oval(roof,w+1.7,14.)&&roof.y<0.)c=mix(C(.08,.24,.36),C(.24,.72,.67),.5-.45*sin(roof.x*.91));
    if(abs(roof.x)<.87&&roof.y> -22.&&roof.y< -12.)c=deep;
    dab(roof+V(0,22),1.9,1.9,gold);
   }
   if(!dome&&ruins<.5&&abs(b.x)<w+2.&&b.y< -h&&b.y> -h-22.+abs(b.x)*2.)
    c=(b.x<0.?C(.97,.34,.16):C(.41,.1,.21))*(.8+.25*fract(b.y*.28));
   if(ruins>.5&&b.y< -h&&b.y> -h-5.*rnd(V(floor(u*.44),id))&&abs(b.x)<w)c=C(.49,.32,.39);
   if(!dome&&ruins<.5&&abs(b.x)<w+2.&&b.y< -h&&b.y> -h-23.+abs(b.x)*2.&&mod(b.y,5.)<1.)c=mix(c,gold,.47);
   if(j==0){
    if(abs(u)<.7&&v< -h&&v> -h-35.)c=deep;
    if(u>0.&&u<17.&&abs(v+h+31.+sin(u*.31-t*4.)*2.)<4.-u*.17)c=C(1,.22,.08);
   }
   float root=b.x+sin(v*.078+k)*5.+v*.05;
   if(id==7.&&v>83.&&v<176.&&abs(root+8.*sin(k+.057*v))<1.2)c=C(.24,.14,.22);
   if(id==7.&&v>100.&&v<173.&&abs(root)<1.8)c=C(.36,.27,.24);
   float width=(1.-v/210.)*5.;
   if(v>20.&&v<(id==7.?184.:60.+seed*127.)&&abs(root)<width){
    c=mix(deep,C(.47,.23,.29),sat(.44-root*.11+n*.19));
    if(abs(root+.63*width)<.7)c+=gold*.27;
    if(v<51.+n*42.)c*=.61;
    if(id==7.&&abs(root)<.95)c+=C(.09,.61,.7)*pow(.5+.5*cos(v*.1+t*3.+k),5.);
   }
  }
 }
 for(int j=-1;j<=1;j+=2){
  V b=q-V(68*j,-31);
  if(v> -28.&&v<1.&&abs(b.x)<6.+b.y*.14)c=C(.76,.54,.37);
  if(l>12.&&v> -15.&&v<7.){
   float k=mod(u,13.)-6.5;
   float height=4.+8.*rnd(V(floor(u/13.),id));
   float d=length(V(k,v+height*.29));
   if(d<height*.49+n*4.)c=mix(C(.047,.22,.23),C(.96,.84,.24),sat(.14+n*.81-v*.041-k*.05));
  }
  for(int k=0;k<4;k++){
   V sail=rot(t*1.4+float(k)*1.5708)*b;
   if(sail.x>0.&&sail.x<22.&&abs(sail.y)<.8+sail.x*.124)c=sail.y<0.?deep:C(1,.95,.77);
  }
  if(length(b)<3.)c=gold;
  float w=u-49.*float(j);
  if(id!=7.&&abs(w)<9.&&v>3.&&v<138.&&fract(v*.048-t*1.7+n)<.12)c+=C(.19,.24,.27);
  if(id!=7.&&abs(w)<4.&&v>3.)c=mix(c,C(.58,.94,1.)+.23*sin(floor(w)*4.+floor(v*.1-t*5.)),(1.-v/192.)*.88);
 }
 if(any(notEqual(c,bg)))c=mix(haze,c*(1.-night*.52),min(1.,z*1.4));
}
void dirigible(V a){
 if(abs(a.x)>74.||abs(a.y)>51.)return;
 C wood=C(.34,.115,.084),wire=C(.12,.048,.15),ivory=C(1,.91,.64);
 // The tail feathers carry a pennant and a pair of steering planes
 if(a.x< -39.&&a.x> -72.){
  float k=-a.x-39.;
  float v=a.y+10.+sin(k*.29-t*6.)*(1.+k*.087);
  if(abs(v)<3.-.077*k)c=abs(v)<.65?gold:C(.91,.12,.086);
 }
 if(a.x< -23.&&a.x> -44.&&abs(a.y)<19.-(44.+a.x)*.69){
  c=abs(a.y)>16.?gold:wood;
  if(abs(a.x+39.)<1.3)c=ivory;
 }
 for(int i=-2;i<=2;i++){
  float k=float(i);
  ink(a,V(k*14.,7),V(k*8.,28),.6,wire);
  ink(a,V(k*13.,11),V(k*7.-5.,28),.39,wood);
 }
 float u=a.x/39.;
 float h=sqrt(max(.0001,1.-u*u));
 float v=a.y/(18.*h);
 if(abs(u)<1.&&abs(v)<1.){
  float seam=(v+1.)*4.;
  float band=fract(seam);
  C silk=mix(C(.88,.094,.07),ivory,step(.5,fract(seam*.5)));
  c=silk*(1.04-.35*v-.47*u*u-.17*pow(abs(2.*band-1.),3.));
  if(abs(v)<.23)c=C(.57,.063,.066)*(.84-.35*v);
  if(abs(abs(v)-.23)<.052)c=gold;
  if(abs(v)>.91)c=wire;
  if(abs(v+.42)<.08&&abs(u-.28)<.46)c+=.15;
  if(abs(u)>.91)c=gold*(1.-v*.51);
  float rib=mod(a.x/(1.-.17*v*v)+8.,16.);
  if(rib<1.7)c=rib<.87?wire:gold;
  if(abs(a.y)<2.2&&abs(a.x)<30.&&mod(a.x+2.,8.)<3.)c=gold;
 }
 V b=a-V(0,27);
 if(abs(b.x)<21.&&b.y> -4.&&b.y<8.-.015*b.x*b.x){
  c=wood*(1.3-.072*b.y);
  if(mod(b.y,3.)<.82)c*=.57;
  if(abs(b.y-1.)<.82)c=gold;
 }
 if(rect(b,12.,5.))c=mod(b.x,5.)<3.?ivory:wood;
 if(rect(b+V(0,6),15.,1.3))c=wire;
 if(rect(b-V(0,5),18.,1.))c=gold;
 if(rect(b-V(0,8),10.,2.))c=wire;
 ink(b,V(16,3),V(26,-5),1.,wood);
 ink(b,V(-25,0),V(-16,2),1.4,wire);
 V prop=rot(sin(t*17.)*.22)*(b+V(25,0));
 dab(prop,1.7,10.*abs(sin(t*17.)),ivory);
 dab(prop,2.3,2.,gold);
 // Pilot and fluttering scarf
 dab(b-V(17,-7),2.45,2.9,wire);
 dab(b-V(18,-7),1.3,1.3,ivory);
 ink(b,V(17,-4),V(17,-1),1.9,deep);
 if(b.x>6.&&b.x<17.&&abs(b.y+4.+sin(b.x*.52+t*6.))<1.)c=C(1,.26,.08);
 c+=gold*.65*exp(-length(b-V(22,0))*.34);
 dab(b-V(22,0),1.2,1.8,C(1));
}
void main(){
 t=float(frame)/60.;
 at(floor(gl_FragCoord.xy));
 float down=S(57.,73.,t);
 night=S(33.,49.,t)*(1.-S(59.,75.,t));
 float cloud=mist(V((x+t*4.)*.009,y*.024));
 haze=mix(C(1,.78,.55),C(.29,.16,.43),night);
 c=mix(mix(C(.065,.32,.68),C(.033,.018,.13),night),haze,sat(y*.005+cloud*.27));
 V sun=p-V(216,66);
 c+=gold*.38*exp(-length(sun)*.025);
 if(length(sun)<31.)c=C(1,.99,.76);
 c=mix(c,haze,down*.42);
 float disk=length(sun+V((48.-t)*6.,0));
 if(disk<30.)c=mix(c,C(.043,.023,.12),S(32.,43.,t)*(1.-S(54.,64.,t)));
 float corona=exp(-abs(t-48.)*1.6);
 if(length(sun)>30.)c+=gold*corona*(1.+.33*sin(atan(sun.y,sun.x)*27.))*exp(-abs(length(sun)-31.)*.086);
 if(rnd(p)>.997)c+=night;
 c=mix(c,haze,S(.57,.75,cloud)*.71);
 for(int j=0;j<3;j++){
  float z=.24+float(j)*.22;
  island(p-V(mod(420.-t*z*19.+float(j)*133.,480.)-80.,99.+float(j)*31.-down*395.),z,float(j+2));
 }
 for(int j=0;j<5;j++){
  float k=float(j);
  cetacean(p-V(216.+(t-47.+k*1.8)*9.,70.+k*7.+8.*sin(t+k)),t+k,.13-.0018*min(t,54.),deep);
 }
 if(down>.2){
  float rise=330.*(1.-down);
  float drift=176.-(t-81.)*2.3;
  float swell=6.*sin(t*.61);
  island(p-V(drift+8.,rise-20.+swell),.86,7.);
  V whale=p-V(drift,rise+139.+swell);
  // The saddle follows the same heave as the whale, binding the living roots.
  float back=whale.y+39.-.0028*whale.x*whale.x;
  if(abs(whale.x)<62.&&abs(back)<8.){
   c=mix(deep,C(.46,.24,.18),.44+.33*sin(whale.x*.39));
   if(abs(back+5.)<1.||abs(back)<1.)c=gold;
   if(mod(whale.x,11.)<2.)c=deep;
  }
  cetacean(whale,t*.91,1.59,C(.12,.19,.37));
 }
 float fog=S(.31,.74,cloud+(y-178.+down*43.)*.004);
 c=mix(c,mix(haze,C(1,.96,.87),cloud)*(1.-night*.45),fog*(.87-.61*down));
 island(p-V(452.-t*9.,146.+8.*sin(t*.3)-down*400.),1.06,4.);
 // Wisps pass between distant towers and the gondola.
 float veil=S(57.,65.,t)*(1.-S(65.,72.,t));
 float wisps=mist(V((x+t*11.)*.014,(y+down*345.)*.026));
 c=mix(c,mix(haze,C(1),wisps),S(.51,.71,wisps+(y-198.)*.005)*.67);
 c=mix(c,C(.54,.59,.79)+wisps*.43,veil);
 V ship=p-V(71.+22.*sin(t*.17)+47.*down,133.+26.*sin(t*.31)+32.*veil+44.*down);
 dirigible(rot(.061*cos(t*.31)-.22*veil)*ship/(1.-.39*down+.28*cos(t*.24)));
 for(int j=0;j<3;j++){
  V b=p+V(t*(39.+float(j)*14.),0);
  V cell=floor(b/42.);
  if(length(mod(b,42.)-V(21)+16.*sin(V(rnd(cell),rnd(cell+3.))*42.+t))<.9)c+=gold*.64;
 }
 finish(96.);
}
