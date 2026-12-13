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
// Finned sky whale, seen from the port side.
void cetacean(V a,float phase,float scale,C skin){
 a/=scale;
 a.y+=sin(phase+a.x*.034)*3.;
 float v=a.x,u=a.y;
 float r=sqrt(max(0.,1.-pow(abs((v-18.)/64.),2.)))*23.;
 r=max(r,9.-abs(v+30.)*.16);
 float m=mist(floor(a)*.17);
 V fluke=a+V(86,0);
 if(abs(fluke.y)<20.&&abs(fluke.x+.75*abs(fluke.y))<8.-.33*abs(fluke.y))c=skin;
 if(abs(u)<r&&v>-91.){
  c=skin*(1.15-.4*u/r+.32*m);
  if(u>r*.29)c+=C(.23,.19,.18)*(.7+.23*sin(u*1.6-v*.18));
  if(v>46.&&abs(u-r*.28)<.8)c=skin*.5;
  if(oval(a-V(41,3),2.,1.8))c=gold;
  if(abs(u/r-.08)<.04&&fract(v*.16)<.3)c+=C(.24,.67,.73);
 }
 V fin=rot(.66+.32*sin(phase))*(a-V(24,9));
 if(oval(fin-V(-22,0),27.,6.))c=skin*1.45;
}
void island(V a,float z,float id){
 V q=a/z;
 if(abs(q.x)>114.||q.y< -137.||q.y>192.)return;
 C bg=c;
 float u=q.x,v=q.y,l=abs(u);
 float n=mist(floor(q)*.13+id);
 float grass=-6.*noise2(V(u*.075,id));
 // Arch bridge between the keep and the mill
 if(v<1.&&v> -21.&&l<87.){
  V arch=V(mod(u,16.)-8.,min(v+10.,0.));
  if(length(arch)>6.)c=mix(C(.44,.27,.33),C(1,.8,.55),n);
  if(v< -19.)c=gold;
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
   if(b.y< -17.&&b.y> -h&&abs(b.x)<w){
    c=(b.x<0.?C(1,.81,.58):C(.54,.38,.43))*(.9+.16*n);
    if(mod(b.y,9.)<4.&&mod(b.x,5.)<2.)c=mix(deep,gold,night);
    if(mod(b.y,18.)<1.)c*=.62;
   }
   if(abs(b.x)<w+2.&&b.y< -h&&b.y> -h-22.+abs(b.x)*2.)
    c=(b.x<0.?C(.97,.34,.16):C(.41,.1,.21))*(.8+.25*fract(b.y*.28));
   if(j==0){
    if(abs(u)<.7&&v< -h&&v> -h-35.)c=deep;
    if(u>0.&&u<17.&&abs(v+h+31.+sin(u*.31-t*4.)*2.)<4.-u*.17)c=C(1,.22,.08);
   }
   if(v>20.&&v<(id==7.?163.:60.+seed*127.)&&abs(b.x+sin(v*.078+k)*5.+v*.05)<(1.-v/210.)*5.)c=deep*(1.+n);
  }
 }
 for(int j=-1;j<=1;j+=2){
  V b=q-V(68*j,-31);
  for(int k=0;k<4;k++){
   V sail=rot(t*1.4+float(k)*1.5708)*b;
   if(sail.x>0.&&sail.x<22.&&abs(sail.y)<.8+sail.x*.124)c=sail.y<0.?deep:C(1,.95,.77);
  }
  if(length(b)<3.)c=gold;
  float w=u-49.*float(j);
  if(abs(w)<4.&&v>3.)c=mix(c,C(.58,.94,1.)+.23*sin(floor(w)*4.+floor(v*.1-t*5.)),(1.-v/192.)*.88);
 }
 if(any(notEqual(c,bg)))c=mix(haze,c*(1.-night*.52),min(1.,z*1.4));
}
void dirigible(V a){
 C wood=C(.31,.11,.12),wire=C(.15,.08,.15);
 for(int i=-2;i<=2;i++){
  float k=float(i);
  ink(a,V(k*12.,7),V(k*7.,29),.65,wire);
 }
 if(a.x< -24.&&a.x> -42.&&abs(a.y)<16.-(42.+a.x)*.75)c=abs(a.y)>13.?gold:wood;
 float d=length(a/V(37,17));
 if(d<1.){
  float f=fract(a.y*.14);
  c=mix(C(.84,.13,.07),C(1,.84,.48),step(.5,f))*(1.-.3*d-.022*a.y+.19*f);
  if(mod(a.x+.011*a.x*a.y,14.)<1.3)c=wood;
  if(d>.94)c=gold;
 }
 V b=a-V(0,27);
 if(rect(b,11.,5.))c=mod(b.x,5.)<3.?gold:wood;
 if(abs(b.x)<21.-b.y*.8&&b.y>2.&&b.y<10.)c=b.y<4.?gold:wood*(1.+.4*mod(b.y,2.));
 if(oval(b+V(23,0),1.6,9.*abs(sin(t*22.))))c=gold;
 if(length(a-V(17,33))<1.8)c=C(1);
}
void main(){
 t=float(frame)/60.;
 at(floor(gl_FragCoord.xy));
 float down=S(57.,73.,t),lift=1.-S(79.,95.,t);
 night=S(33.,49.,t)*(1.-S(59.,75.,t));
 float cloud=mist(V((x+t*4.)*.009,y*.024));
 haze=mix(C(1,.78,.55),C(.29,.16,.43),night);
 c=mix(mix(C(.065,.32,.68),C(.033,.018,.13),night),haze,sat(y*.005+cloud*.27));
 V sun=p-V(216,66);
 c+=gold*.38*exp(-length(sun)*.025);
 if(length(sun)<31.)c=C(1,.99,.76);
 if(down<.5&&length(sun+V((48.-t)*5.,0))<30.)c=C(.043,.023,.12);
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
  island(p-V(202.-(t-78.)*2.,-21.+18.*lift),.86,7.);
  cetacean(p-V(190.-(t-81.)*2.,137.+7.*sin(t*.6)),t*.7,1.65,C(.12,.19,.37));
 }
 float fog=S(.31,.74,cloud+(y-178.+down*43.)*.004);
 c=mix(c,mix(haze,C(1,.96,.87),cloud)*(1.-night*.45),fog*(.87-.61*down));
 island(p-V(452.-t*9.,146.+8.*sin(t*.3)-down*400.),1.06,4.);
 float veil=S(57.,66.,t)*(1.-S(66.,73.,t));
 c=mix(c,C(.62,.67,.9)+cloud*.33,veil);
 dirigible((p-V(78.+22.*sin(t*.17),135.+31.*sin(t*.31)+32.*veil))/(1.-.42*down+.28*cos(t*.24)));
 for(int j=0;j<3;j++){
  V b=p+V(t*(39.+float(j)*14.),0);
  V cell=floor(b/42.);
  if(length(mod(b,42.)-V(21)+16.*sin(V(rnd(cell),rnd(cell+3.))*42.+t))<.9)c+=gold*.64;
 }
 finish(96.);
}
