in vec2 uv;
layout(binding=1)uniform sampler2D img;
layout(binding=2)uniform sampler2D depth;
out vec4 color;
const vec3 paper=vec3(.968,.879,.707),blue=vec3(.031,.106,.151),cinnabar=vec3(.805,.19,.083);
vec3 ink(vec3 a){
 vec3 c=mix(paper,vec3(.925,.602,.214),sat(a.b));
 c=mix(c,cinnabar,sat(a.g));
 return mix(c,blue,sat(a.r));
}
float lace(float x,float w){return 1.-S(w,w+max(.00027,fwidth(x)*.72),abs(x));}
float seg(vec2 p,vec2 a,vec2 b){
 vec2 e=b-a;
 return length(p-a-e*sat(dot(e,p-a)/dot(e,e)));
}
float z(vec2 p){return .125/max(.0001,.996-texture(depth,p).x);}
float fb(vec2 p){
 float s=0.,d=.51;
 for(int i=0;i<5;i++){s+=noise2(p)*d;p=mat2(1.77,1.13,-1.13,1.77)*p+.86;d*=.49;}
 return s;
}
float cap(vec2 p,vec2 a,vec2 b,float r,float h){
 vec2 e=b-a;
 float t=sat(dot(e,p-a)/dot(e,e));
 return length(p-a-e*t)-mix(r,h,t);
}
float join(float x,float y,float k){
 return min(x,y)-pow(max(0.,k-abs(x-y)),2.)*.25/k;
}
float digit(vec2 p,vec2 a,vec2 b,float k,float r){
 vec2 mid=mix(a,b,.56)+vec2(k,0.);
 return join(cap(p,a,mid,r,r*.88),cap(p,mid,b,r*.88,r*.767),.003);
}
float hand(vec2 p){
 float palm=cap(p,vec2(.021,-.065),vec2(-.003,.064),.164,.2);
 palm=join(palm,cap(p,vec2(.02,-.176),vec2(.072,-.62),.122,.158),.047);
 // The roots of the fingers merge below the knuckles.
 for(int j=0;j<4;j++){
  vec2 a=vec2(-.148+.095*j,.155-.008*float(j*j));
  vec2 b=vec2[] (vec2(-.199,.457),vec2(-.031,.502),vec2(.139,.452),vec2(.262,.329))[j];
  palm=join(palm,digit(p,a,b,.009-.005*j,j==3?.042:.048),.016);
 }
 float thumb=cap(p,vec2(-.065,-.097),vec2(-.229,.008),.104,.063);
 thumb=join(thumb,cap(p,vec2(-.229,.008),vec2(-.325,.123),.062,.044),.011);
 return join(palm,thumb,.036);
}
float creases(vec2 p){
 float m=10.;
 for(int j=0;j<4;j++){
  vec2 a=vec2(-.148+.095*j,.155-.008*float(j*j));
  vec2 b=vec2[] (vec2(-.199,.457),vec2(-.031,.502),vec2(.139,.452),vec2(.262,.329))[j];
  vec2 e=normalize(b-a),q=vec2(dot(p-a,vec2(e.y,-e.x)),dot(p-a,e))/length(b-a);
  if(abs(q.x)<.103){
   float h=q.y-.49*q.x*q.x;
   m=min(m,length(b-a)*min(abs(h-.42),min(abs(h-.48),abs(h-.78))));
  }
 }
 m=min(m,seg(p,vec2(-.251,.011),vec2(-.206,.044)));
 m=min(m,seg(p,vec2(-.164,.164),vec2(.125,.121)));
 m=min(m,seg(p,vec2(.14,-.118),vec2(.087,-.243)));
 return m;
}
vec3 engraving(vec2 p){
 float d=hand(p);
 float r=length(p-vec2(0,.103));
 float a=atan(p.y-.103,p.x);
 vec3 c=paper;
 if(r<.318)c=mix(cinnabar,paper,.24*lace(fract(p.y*176.)-.5,.069));
 if(r>.328&&r<.502)c=mix(c,blue,lace(fract(a*15.28)-.5,.016)*(1.-S(.39,.495,r)));
 if(abs(r-.324)<.001)c=blue;
 if(d<.003){
  float h=fract((p.x-.38*p.y+.61*d)*115.)-.5;
  float tone=.15+.8*S(-.053,.001,d)+.27*sin(18.*p.x+4.*p.y);
  float cut=lace(h,.275*sat(tone));
  c=mix(paper,blue,max(cut,.8*S(-.018,.002,d)));
  c=mix(c,blue,lace(creases(p),.001));
  if(d>-.005)c=blue;
  if(p.y<-.274){
   float cuff=p.y+.98*p.x*p.x-.143*p.x;
   c=blue;
   if(abs(cuff+.31)<.029)c=mix(cinnabar,paper,lace(abs(fract(p.x*19.)-.5)+abs(cuff+.31)*13.-.35,.034));
   if(abs(abs(cuff+.31)-.039)<.003)c=paper;
   if(cuff<-.355)c=mix(c,paper,lace(fract((p.x+.48*p.y)*76.)-.5,.037));
  }
  // Continue the river into the wrist as a palm line.
  if(p.y<-.058&&p.y>-.265){
   float t=(-p.y-.058)/.207;
   float l=p.x-(-.028+.084*t-.027*sin(t*PI*1.71));
   if(abs(l)<.041*(1.-t))c=mix(blue,paper,.5*lace(fract((p.y+.008*sin(p.x*110.))*115.)-.5,.08));
  }
 }
 return c;
}
vec3 town(vec2 q,float zoom){
 float pressure=step(14.,T)*(1.-S(39.,41.,T))*exp(-7.*mod(T,2.));
 float storm=S(39.,43.,T)-S(46.,50.,T);
 vec2 w=q+vec2(.00089,.00057)*vec2(noise2(q*185.),noise2(q*161.));
 w+=storm*.006*vec2(fb(q*16.+T*.81)-.5,noise2(q*28.+T*.44)-.5);
 float level=log2(zoom);
 vec4 a=textureLod(img,w,level);
 vec2 slip=(.0007+.0017*pressure+.0013*storm)*vec2(1.,-.71);
 a.g=textureLod(img,w+slip,level).g;
 a.b=textureLod(img,w-slip,level).b;
 vec2 dx=vec2(.00055,0),dy=vec2(0,.00094);
 float e=max(abs(z(w+dx)-z(w-dx)),abs(z(w+dy)-z(w-dy)));
 a.x+=.79*S(.33,1.1,e)/zoom;
 a.x+=pressure*.065;
 if(storm>.0){
  vec2 rain=vec2((q.x+.142*q.y)*467.,q.y*6.+T*8.);
  a.x+=storm*(.5*step(.78,noise2(rain))-.37*step(.79,noise2(rain*1.83)));
 }
 vec3 c=ink(a.xyz);
 if(T<8.){
  float wood=sin(476.*q.y+fb(q*vec2(4.,8.))*123.+7.*sin(q.x*5.));
  vec3 block=mix(vec3(.046,.027,.019),vec3(.231,.121,.066),.31+.15*wood+.31*noise2(q*vec2(4,360)));
  float dist=18.785/max(.1,1.582-2.*q.y),x=dist-18.;
  float center=.5+.58*(2.75*sin(.23*x+.85)+1.04*sin(.432*x-.66)+.42)/dist;
  float progress=S(.27,3.67,T)*.668;
  float carve=lace(q.x-center,.0023)*(1.-S(progress,progress+.008,q.y));
  block=mix(block,paper,carve);
  block=mix(block,paper,.82*a.w*S(2.42,4.31,T)*(1.-S(progress,progress+.047,q.y)));
  float swipe=S(3.47,5.55,T)*1.36-.16;
  float y=q.y+.075*fb(q*8.);
  c=mix(block,c,1.-S(swipe,swipe+.03,y));
  c=mix(c,paper,.9*lace(y-swipe+.051,.038));
 }
 return c;
}
