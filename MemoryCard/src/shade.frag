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
C black=C(.043,.027,.09),peach=C(1,.6,.25),blue=C(.19,.88,1.);
bool old;
// 3 by 5 lettering in five octal rows
bool glyph(V q,int bits){
 ivec2 a=ivec2(floor(q));
 if(a.x<0||a.x>2||a.y<0||a.y>4)return false;
 return ((bits>>(14-3*a.y-a.x))&1)==1;
}
void caption(V q){
 int text[9]=int[](0x78887,0x69996,0x9db99,0xf4444,0xe444e,0x9db99,0x99996,0xf8e8f,0xe1202);
 ivec2 a=ivec2(floor(q));
 if(a.x<0||a.x>=45||a.x%5==4||a.y<0||a.y>4)return;
 if(((text[a.x/5]>>(19-4*a.y-a.x%5))&1)==1)c=C(1,.95,.67);
}
void dateStamp(V q){
 int a[8]=int[](026227,075711,075711,075757,071747,075557,071747,075757);
 int i=int(floor(q.x/4.));
 if(i>=0&&i<4&&glyph(V(mod(q.x,4.),q.y),a[i+(old?4:0)]))c=C(1,.88,.6);
}
void child(V a,bool one){
 float u=a.x,v=a.y;
 C hair=one?black:C(.29,.087,.056);
 C shirt=one?C(.16,.36,.63):C(.95,.37,.13);
 if(oval(a-V(0,37),26.,33.)){
  c=shirt*(.86+.14*cos(u*.23));
  if(mod(v,10.)<2.)c+=.16;
 }
 if(oval(a,20.,22.))c=C(.84,.39,.22);
 if(oval(a+V(0,4),22.,22.)||(!one&&oval(a-V(0,12),23.,16.))){
  c=hair+.058*noise2(floor(a)*V(.41,.12));
  if(v< -16.+.02*u*u)c+=peach*.25;
 }
 if(!one&&oval(a-V(-18,4),11.,10.))c=hair;
 if(one&&rect(a-V(0,-15),22.,5.))c=C(.77,.16,.2);
}
void room(){
 float lamp=old?S(79.,80.,t):1.;
 float n=noise2(p*V(.035,.48));
 c=C(.49,.25,.19)+.07*n+.04*cos(x*.29);
 if(y>150.)c=C(.28,.105,.1)+.11*n;
 if(x<91.&&y<110.){
  c=mix(C(.84,.16,.18),C(1,.94,.44),y*.01);
  if(length(p-V(49,57))<21.)c=C(1,1,.75);
  if(y>82.-25.*rnd(V(floor(x/11.))))c=C(.43,.17,.26);
  if(mod(y,10.)<3.||mod(x,44.)<4.||y>105.)c=C(.32,.13,.13);
 }
 // A framed mountain print and a shelf of cartridge cases
 if(rect(p-V(270,38),32.,26.))c=black;
 if(rect(p-V(270,38),28.,22.))c=y>28.+abs(x-264.)*.76?C(.24,.23,.34):peach;
 if(rect(p-V(168,24),53.,3.))c=black;
 if(rect(p-V(168,12),46.,9.))c=mod(x,7.)<2.?black:C(.44,.21,.18)+.22*cos(C(0,2,4)+floor(x/7.));
 // Desk fan
 V f=p-V(56,110);
 if(rect(f-V(0,30),3.,31.)||rect(f-V(0,55),20.,3.))c=black;
 if(length(f)<29.){
  V r=rot(old?0.:t*6.)*f;
  for(int j=0;j<3;j++){
   if(oval(r-V(13,0),13.,7.))c=C(.36,.53,.48);
   r=rot(2.094)*r;
  }
  if(mod(length(f),5.)<1.||length(f)>27.||abs(f.x)<1.)c=black;
 }
 if(rect(p-V(164,157),74.,25.))c=C(.28,.115,.081)+.09*n;
 if(rect(p-V(164,151),64.,11.))c=black;
 V a=p-V(165,88);
 if(rect(a,65.,49.)){
  c=C(.17,.13,.18)+.055*n;
  if(abs(a.y)>46.)c+=.09;
  if(a.x>49.&&mod(a.y,4.)<2.)c=black;
  if(length(a-V(56,40))<2.)c=C(1,.2,.12);
 }
 V q=a+V(5,1);
 q*=1.+.043*dot(q/V(55,42),q/V(55,42));
 if(rect(q,54.,43.)){
  c=black;
  if(rect(q,50.,39.)){
   if(!old){
    c=mix(C(.14,.07,.48),C(.89,.21,.53),q.y*.02+.5);
    if(q.y>10.*sin(q.x*.14+t)+6.)c=C(.15,.09,.32);
    if(length(q-V(20,-12))<10.)c=peach;
    if(q.y>11.)c=mod(q.y+t*28.,6.)<1.?blue:C(.08,.07,.24);
    if(oval(q-V(18.*sin(t*2.),3.),8.,4.))c=blue;
   }else{
    c+=C(.05,.14,.29)*lamp+blue*exp(-abs(q.y)*.31)*sin(lamp*3.14159);
    if(t>80.){
     caption((q+V(44,6))/2.);
     if(abs(q.y-12.)<1.&&abs(q.x)<8.&&fract(t)<.67)c=blue;
    }
   }
   c*=.9+.1*cos(y*3.14);
  }
 }
 // Controller cords, system, memory card and soda can
 for(int j=-1;j<=1;j+=2){
  if(abs(x-160.-float(j)*(y-148.)*.79-6.*sin(y*.13))<1.4&&y>150.)c=black;
 }
 if(rect(p-V(160,164),29.,10.))c=C(.58,.54,.53)-step(166.,y)*.24;
 if(oval(p-V(160,159),15.,4.))c=black+.24;
 if(rect(p-V(160,172),9.,6.))c=C(.83,.74,.59);
 if(rect(p-V(160,171),6.,3.))c=mix(black,blue,lamp);
 if(length(p-V(137,166))<2.)c=C(.1,1,.34)*lamp;
 if(!old&&rect(p-V(246,174),7.,14.))c=abs(y-174.)>11.?C(.86):C(.78,.05,.065)+.26*cos(x*.41);
 if(old)c=mix(c,C(.05,.092,.21)+c.bgr*.49,.88);
 c+=blue*lamp*.185*exp(-length(a)*.012);
 if(old){
  float hand=S(74.,78.,t)*(1.-S(79.,82.,t));
  V tip=V(138,166)+V(-171,82)*(1.-hand);
  ink(p,tip-V(140,-82),tip+V(-25,3),15.,C(.48,.26,.23));
  ink(p,tip+V(-32,5),tip,4.,C(.85,.49,.32));
 }
 if(!old){
  child(p-V(106,164.+2.*sin(t*3.)),true);
  child(p-V(213,158.+3.*sin(t*2.)),false);
 }
 if(y>206.+5.*cos(x*.043)){
  c=old?C(.29,.26,.34)+.055*cos(x*.15):C(.44,.103,.13)+.1*cos((x+y)*.25)*cos((x-y)*.25);
 }
 if(!old)c+=peach*.32*S(.46,.57,fract((y-.38*x)*.082))*(1.-x/320.);
 for(int i=0;i<2;i++){
  V b=p+V(t*4.,-t*float(i+1)*3.);
  V h=floor(b/31.);
  if(length(mod(b,31.)-V(15)+12.*sin(V(rnd(h+1.7),rnd(h+3.))*21.))<.8)c+=peach*.67;
 }
}
float cross2(V a,V b){return a.x*b.y-a.y*b.x;}
void tri(V a,V b,V d,C hue){
 float det=cross2(b-a,d-a);
 if(abs(det)<.1)return;
 V uv=V(cross2(p-a,d-a),cross2(b-a,p-a))/det;
 if(min(uv.x,uv.y)>=0.&&uv.x+uv.y<=1.)c=hue*(.68+.29*uv.x+.16*uv.y+.13*rnd(floor(uv*32.)));
}
void flight(){
 bool space=t>=44.;
 float sway=sin(t*.78);
 V a=p-V(160,101);
 float r=length(a);
 if(space){
  c=C(.021,.02,.115)+C(.46,.13,.68)*pow(mist(p*.012+t*.04),3.);
  V ray=a/(r+.01);
  float id=floor(atan(a.y,a.x)*98.);
  if(fract((210./(r+1.)+t*2.+rnd(V(id)))*.24)<.014&&rnd(V(id))>.74)c+=.7;
  V b=p-V(215.-(t-44.)*4.,70);
  float l=length(b);
  c+=C(.83,.21,.43)*exp(-abs(l-53.)*.084);
  if(l<53.)c=mix(C(.98,.48,.19),C(.15,.055,.29),sat(.55+.009*(b.x+b.y)+.18*sin(b.y*.52+1.4*noise2(b*.2))));
  V ring=rot(.29)*b;
  float radius=length(ring*V(1,5));
  if((ring.y>0.||l>53.)&&radius<102.&&radius>66.)c=mix(c,peach,.49+.26*cos(radius*2.));
 }else{
  c=mix(C(.09,.36,.85),C(1,.79,.48),sat(y*.009));
  c+=.34*S(.55,.72,mist(V(x*.013+t*.21,y*.066)));
  if(length(a-V(69,-47))<22.)c=C(1,1,.79);
  if(y>100.)c=C(.08,.32,.49)+.16*noise2(V(x*.1,y+t*16.));
 }
 for(int j=17;j>=1;j--){
  float z=float(j)-mod(t*3.,1.)+.22;
  float k=float(j)+floor(t*3.);
  float s=160./z;
  for(int i=-1;i<=1;i+=2){
   float n=rnd(V(k,i));
   V mid=floor(V(160.+s*(float(i)*(3.+n*4.)+2.*sin(k*.34)),101.+s*(space?n*6.-3.:2.)));
   float w=s*(space?.62:2.8);
   V top=floor(mid+V(.32,-.8-n*1.7)*w);
   V bottom=mid+V(0,.32*w);
   C hue=space?C(.54,.31,.46):C(.06,.35,.37);
   hue=mix(hue,C(.48,.44,.68),sat(z*.048));
   tri(mid-V(w,0),bottom,top,hue*1.52);
   tri(mid+V(w,0),bottom,top,hue*.72);
   if(!space)tri(top,mix(top,mid-V(w,0),.25),mix(top,mid+V(w,0),.25),C(1));
  }
 }
 // A folded twin-engine fighter banks with the canyon
 V b=rot(sway*.43)*(a-V(48.*sway,64.+7.*sin(t*2.)));
 for(int i=-1;i<=1;i+=2){
  V h=b*V(i,1);
  if(h.x>0.&&h.x<54.&&h.y>h.x*.86-27.&&h.y<h.x*.19+12.)c=h.x>37.?C(1,.16,.21):C(.83,.88,.96)-.25*step(3.,h.y);
  if(rect(h-V(12,10),6.,9.))c=black;
  c+=blue*1.6*exp(-length((h-V(12,19))*V(1,.48))*.21);
 }
 if(oval(b,8.,20.))c=abs(b.x)<5.?C(.08,.13,.32):C(.88);
 if(abs(r-16.)<1.&&abs(a.x*a.y)>55.)c=blue;
}
void main(){
 t=float(frame)/60.;
 old=t>=68.;
 V q=floor(gl_FragCoord.xy);
 at(q);
 if(t<20.||old){
  float zoom=old?S(81.,87.,t):S(13.,20.,t);
  V target=old?V(160,87):V(160,171);
  at(floor(mix(q,target,zoom*(old?.65:.98))));
  room();
  if(t<5.||(old&&t<73.))dateStamp((q-V(18,18))/2.);
 }else flight();
 float cut=min(abs(t-20.),abs(t-44.));
 c=mix(c,C(.93,.98,1),1.-S(0.,.89,cut));
 c*=S(0.,1.85,abs(t-68.));
 finish(90.);
}
