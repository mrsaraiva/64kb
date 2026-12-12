// A small set of inscriptional capitals, carved in units of cap height.
float stem(vec2 p,float x,float h){
 p.x-=x;
 return min(max(abs(p.x)-.038,abs(p.y)-h),max(abs(p.x)-.118,abs(abs(p.y)-h)-.012));
}
float bowl(vec2 p){
 return abs(length(vec2(max(0.,p.x),p.y))-.228)*.86+max(0.,-p.x-.23);
}
float letter(vec2 p,int i){
 float d=10.;
 vec2 l=vec2(-.24,-.51),t=vec2(-.24,.51);
 if(i==0||i==5||i==7){
  d=stem(p,-.24,.5);
  if(i==7)d=min(d,seg(p,l,vec2(.298,-.5))-.027);
  if(i!=7)d=min(d,bowl(p-vec2(-.019,.266))-.037);
  else{
   d=min(d,seg(p,t,vec2(.301,.506))-.022);
   d=min(d,seg(p,vec2(-.26,.013),vec2(.203,.013))-.023);
   d=min(d,seg(p,vec2(.301,.506),vec2(.325,.397))-.021);
  }
 }else if(i==1){
  d=seg(p,vec2(-.36,-.5),vec2(0,.5))-.019;
  d=min(d,seg(p,vec2(.36,-.5),vec2(0,.5))-.041);
  d=min(d,seg(p,vec2(-.229,-.145),vec2(.23,-.145))-.018);
  d=min(d,seg(vec2(abs(p.x),p.y),vec2(.24,-.5),vec2(.453,-.5))-.014);
 }else if(i==2){
  d=min(stem(p,-.24,.5),seg(p,l,vec2(.295,-.503))-.023);
  d=min(d,seg(p,vec2(.302,-.5),vec2(.347,-.36))-.018);
 }else if(i==3)d=stem(p,0.,.5);
 else if(i==4){
  d=min(stem(p,-.404,.5),stem(p,.404,.5));
  d=min(d,seg(vec2(abs(p.x),p.y),vec2(.39,.5),vec2(0,-.395))-.032);
 }else if(i==6||i==8){
  if(p.y<0.)p=-p;
  d=max(abs(length((p-vec2(0,.254))*vec2(.96,1.))-.25)-.034,p.x-.192+.5*(.25-p.y));
  d=min(d,seg(p,vec2(-.16,.065),vec2(.008,-.01))-.039);
 }else{
  d=min(stem(p,0.,.5),seg(p,vec2(-.36,.5),vec2(.36,.5))-.024);
  d=min(d,seg(vec2(abs(p.x),p.y),vec2(.36,.5),vec2(.39,.391))-.018);
 }
 return d;
}
float number(vec2 p,int i){
 float d=abs(length(vec2(p.x,max(0.,abs(p.y)-.209)))-.277);
 if(i==0)return d;
 if(i==1)return min(abs(p.x),seg(p,vec2(-.15,.37),vec2(0,.5)));
 if(i==2){
  float arc=max(abs(length(p-vec2(0,.225))-.257),.225-p.y);
  return min(arc,min(seg(p,vec2(.26,.226),vec2(-.25,-.466)),seg(p,vec2(-.25,-.466),vec2(.26,-.466))));
 }
 if(i==3||i==8)return max(abs(length(vec2(p.x,abs(p.y)-.244))-.25),i==3?-.058-p.x:-1.);
 if(i==4)return min(min(seg(p,vec2(.15,.45),vec2(-.274,-.13)),seg(p,vec2(-.274,-.13),vec2(.28,-.13))),abs(p.x-.15));
 if(i==5)return min(min(seg(p,vec2(-.21,.46),vec2(.24,.46)),seg(p,vec2(-.21,.46),vec2(-.21,.025))),max(abs(length(p+vec2(0,.202))-.29),-p.x-.17));
 if(i==7)return min(seg(p,vec2(-.26,.46),vec2(.26,.46)),seg(p,vec2(.26,.46),vec2(-.163,-.46)));
 if(i==9)p=-p;
 return min(abs(length(p-vec2(0,-.211))-.273),seg(p,vec2(-.236,-.082),vec2(.083,.48)));
}
vec3 yearMark(vec3 c,vec2 p){
 int year=int[](1000,1040,1070,1100,1150,1200,1280,1370,1450,1550,1640,1710,
                 1770,1820,1845,1860,1880,1890,1890,1890,1890,1890,1900,1950,2000)
                 [clamp(int(floor(.5*T))-3,0,24)];
 vec2 q=vec2(p.x,p.y+.44);
 float d=max(abs(q.x)-.079,abs(q.y)-.030);
 d=max(d,abs(q.x)+abs(q.y)-.098);
 if(d<0.){
  c=d>-.002?paper:blue;
  for(int i=0;i<4;i++){
   vec2 r=(q-vec2((1.5-i)*.029,0))/.033;
   if(max(abs(r.x),abs(r.y))<.54)c=mix(c,paper,lace(number(r,year%10),.033));
   year/=10;
  }
  if(abs(abs(q.x)-.068)+abs(q.y)<.005)c=cinnabar;
 }
 return c;
}
vec3 title(vec3 c,vec2 p){
 vec2 q=(p+vec2(.423,.012))/.084;
 float d=10.;
 for(int i=0;i<10;i++){
  float offset=float[](-4.03,-3.17,-2.22,-1.51,-.63,.43,1.24,2.1,2.94,3.88)[i];
  d=min(d,letter(q-vec2(offset,0),i));
 }
 c=mix(c,blue,1.-S(0.,max(.008,12./res.z),d));
 vec2 w=vec2(abs(q.x),abs(q.y));
 if(w.x<4.4)c=mix(c,blue,lace(w.y-.97,.005));
 if(w.x<4.14)c=mix(c,blue,lace(w.y-1.036,.002));
 if(w.x<.89&&w.y>.86)c=paper;
 if(abs(w.x-.597)+abs(w.y-1.01)<.062)c=cinnabar;
 if(w.y>.74&&abs(w.x)+abs(w.y-1.004)<.227)c=cinnabar;
 if(w.y>.74&&abs(w.x)+abs(w.y-1.004)<.12)c=paper;
 return c;
}
