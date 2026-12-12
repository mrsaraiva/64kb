// Monoline capitals in a 1 by 1.5 em grid.
float stroke(vec2 p,vec2 a,vec2 b){
 vec2 d=b-a;
 return length(p-a-d*sat(dot(p-a,d)/dot(d,d)));
}
float title(vec2 p){
 p=(p-vec2(.507,.737))*vec2(41.8,23.5125);
 int k=int(floor(p.x/1.84+3.));
 p.x-=1.84*(float(k)-2.5);
 float x=p.x,y=p.y;
 vec2 a=vec2(-.48,.7),b=vec2(.48,.7),c=-b,d=-a;
 float f=4.,w=.048;
 if(k==0){
  if(y<0.)p=-p;
  vec2 q=p-vec2(0,.35);
  f=length(q*vec2(.76,1.))-.35;
  if(q.x>0.&&q.y<.062)f=min(length(q-vec2(.456,.062)),length(q-vec2(0,-.35)));
  f=abs(f);
 }else if(k==1){
  f=min(min(stroke(p,a,c),stroke(p,a,b)),min(stroke(p,c,d),stroke(p,vec2(-.48,.02),vec2(.29,.02))));
 }else if(k==2){
  f=min(stroke(p,a,c),stroke(p,vec2(-.48,-.02),vec2(.06,-.02)));
  f=min(f,stroke(p,a,vec2(.06,.7)));
  f=min(f,stroke(p,vec2(-.056,-.02),d));
  if(x>.06)f=min(f,abs(length(p-vec2(.06,.34))-.36));
 }else if(k==3){
  f=min(stroke(p,a,b),stroke(p,vec2(0,.7),vec2(0,-.7)));
 }else if(k==4){
  f=min(stroke(vec2(abs(x),y),vec2(.55,-.7),vec2(0,.7)),stroke(p,vec2(-.36,-.22),vec2(.36,-.22)));
  float t=clamp(x,-.263,.263);
  f=min(f,length(p-vec2(t,1.016-.081*sin(11.3*t))));
 }else if(k==5)f=abs(length(p*vec2(1.206,1.))-.707);
 return 1.-S(w-12./res.y,w+12./res.y,f);
}
