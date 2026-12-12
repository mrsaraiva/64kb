flat out float focus;
vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
float u,v,a,b;
vec3 p,n,cam,R,U,F;
float zoom;
vec3 at(int i,int l){
 float t=.5*i+(l==1?.25:0.);
 float s=sign(float(score[i][l]));
 return vec3((l==0?0.:l==1?-2.32:2.32)+s*.69,fall(t),l==0?.2:-.55);
}
vec3 track(float f){return vec3(-1.35+2.*f,4.9-1.98*f-.33*f*f,.2);}
vec3 ball(int l){
 if(l==0&&T<4.){
  if(T<3.)return track(S(.8,3.6,T));
  float t=T-3.;
  return mix(track(S(.8,3.6,3.)),at(8,0),t)+Y*(1.63*t*(1.-t));
 }
 float t=T-(l==1?.25:0.);
 int i=int(floor(t*2.)),j=i+1;
 while(i>=0&&score[i][l]==0)i--;
 while(j<96&&score[j][l]==0)j++;
 if(i<0||j>=96){
  int k=i<0?j:i;
  float d=t-.5*k;
  if(abs(d)>.75)return vec3(900);
  return at(k,l)+vec3(0,abs(d)*3.-d*d,3.*d);
 }
 float f=(t-.5*i)*2./(j-i);
 return mix(at(i,l),at(j,l),f)+Y*(min(4.6,1.68*(j-i)*(j-i))*f*(1.-f));
}
void camera(){
 float t=T,wide=S(9.,16.,t)-S(18.,25.,t)+S(27.,35.,t);
 float end=S(36.,45.,t),lift=S(38.,45.,t);
 float pan=.57*sin(t*.55)+.29*cos(t*.21);
 pan=mix(pan,.14*sin(t*.49),wide);
 pan=mix(pan,0.,S(35.,39.,t));
 vec3 target=vec3(.35*sin(t*1.8)*(1.-wide),fall(t)+.24,-.24);
 target=mix(target,ball(0)-.16*Y,.94*(1.-S(3.,7.,t))+.55*(S(7.,10.,t)-S(10.,13.,t)));
 target+=vec3(-.37,.21,0)*(1.-S(1.,2.9,t));
 target=mix(target,vec3(-2.21,fall(t)-.11,-.42),S(17.,22.,t)-S(23.,26.,t));
 target=mix(target,vec3(2.25,fall(t)+.24,-.48),S(23.,27.,t)-S(27.,32.,t));
 target=mix(target,vec3(0,-28,0),lift);
 float dist=2.13+1.79*S(4.,8.,t)+6.28*wide-1.32*(S(18.,22.,t)-S(26.,30.,t))+217.*end*end;
 float yaw=mix(pan,0.,end);
 float pitch=mix(.33*cos(.51*t)-.045,-.073,lift);
 cam=target+dist*vec3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
 float shake=T<44.?0.:.014*exp(-3.*(T-44.))*sin(50.*T);
 F=normalize(target-cam+dist*shake*Y-64.*S(41.,46.,t)*X);
 R=normalize(cross(F,Y));
 U=cross(R,F);
 float roll=.075*sin(t*.52)*(1.-end);
 R=R*cos(roll)+U*sin(roll);
 U=cross(R,F);
 zoom=2.36;
 focus=dist;
}
