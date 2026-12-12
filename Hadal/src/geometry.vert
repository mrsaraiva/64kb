out vec3 obj;
out vec2 uv;
flat out float seed,depth,fire;
flat out int k;
float bend(float x){return (.04+.27*pow(x,3.))*sin(5.*x-1.33*T);}
vec3 swim(vec3 p){
 p.y+=bend(-p.x/3.);
 p.yz=rot(.27+.34*sin(T*.49)+rise*.89)*p.yz;
 p.xy=rot(.08+.09*sin(T*.36)+rise*.33)*p.xy;
 p*=.803+1.29*surge+.49*rise;
 return p+vec3(nose,.085+.069*sin(T*.77)+1.53*rise,-.03-.37*surge);
}
void main(){
 int i=gl_InstanceID;
 k=mesh.x;
 int cell=gl_VertexID/6,c=int[](0,1,2,2,1,3)[gl_VertexID%6];
 float u=float(cell%mesh.y+(c&1))/mesh.y,v=float(cell/mesh.y+(c>>1))/mesh.z;
 uv=vec2(u,v);seed=float(i);fire=0.;
 float a=TAU*v,side=i==0?-1.:1.;
 vec3 p=vec3(0);
 if(k==0)p=vec3((uv-.5)*vec2(3.556,2),.99);
 else if(k<6){
  if(k==1){
   float w=.336*pow(max(0.,sin(PI*pow(u,.61))),.61)*(1.-.37*u)+.041*S(.67,.99,u);
   w*=1.-.053*exp(-sq((u-.19)*25.));
   p=vec3(-u*3.,w*sin(a)-.062*sin(u*TAU),w*cos(a)*.86);
   p.y+=.046*exp(-sq((u-.22)*12.))*S(.0,.18,p.y);
  }
  if(k==2){
   float sweep=.36*pow(u,1.7);
   float w=(.185+.065*sin(PI*u))*sqrt(1.-u);
   p=vec3(-3.01-sweep+w*cos(a),.046*sin(a)*(1.-u)+.071*u*u+.14*u*sin(T*1.33+u),side*u*.77);
  }
  if(k==3){
   float w=.135*sqrt(1.-u)*(.86+.25*sin(PI*u));
   p=vec3(-.91-.78*u+w*cos(a),-.084-u*(.48+.17*sin(T*.67))+.113*sin(PI*u)+w*.3*sin(a),side*(.19+u*.66));
   p.x+=.012*sin(u*66.)*max(0.,cos(a));
  }
  if(k==4)p=vec3(-1.91-.19*u+.16*(1.-u)*cos(a),.146+.233*u,.062*(1.-u)*sin(a));
  if(k==5)p=vec3(-.602+.018*sin(PI*u)*cos(a),-.087+.015*cos(PI*u),side*(.271+.015*sin(a)*sin(PI*u)));
  obj=p;p=swim(p);
 }else{
  vec3 r=vec3(hash(i+.21),hash(i+32.13),hash(i+5.47));
  vec2 q=(r.xy-.5)*vec2(4.8,2.9);
  float z=r.z*1.68-.78;
  float t=T;
  q+=vec2(.09*sin(1.2+t*.39+i)-.009*t,.135*sin(t*.33+i*8.));
  float w=.0011+.0027*sq(hash(i+.18));
  fire=(.062+.62*sq(hash(i+.68)))*(.22+.78*pulse);
  if(k==12){
   float group=float(i/155);
   float t=T+group*5.;
   q=vec2(-3.01+.165*t,.42*sin(t*.31)+.28*sin(group*31.));
   q+=vec2(.93,.21)*(r.xy-.5);
   q.y+=.11*sin(5.*q.x+T)+.012*sin(T*8.+i);
   z=.67+.16*r.z;
   uv=(uv-.5)*2.;
   q+=rot(.21*sin(i+T*5.)+.32*cos(q.x*5.+T))*uv*(.011+.024*r.z);
  }else if(k==6){
   w=.024+.15*pow(r.z,6.);
   q.y+=.18*sin(t*.18+i);
   z=.68-.93*pow(r.z,8.);
   fire=.12+.91*exp(-sq((length(q)-.18*(T-3.))/.38))+.29*pulse;
   if(i==0){
    q=vec2(.107*sin(t*TAU/14.),.092*cos(t*TAU/8.)-.08);
    w=.67-.56*S(3.,12.,T)+.56*S(48.,56.,T);
    z=mix(-.86,.53,S(11.,17.,T)-S(47.,51.,T));fire=1.;
    q.x-=1.13*(S(9.,19.,T)-S(44.,54.,T));
   }
   if(i!=0)fire*=(.03+.61*pulse)*(.25+.63*r.z);
   uv=(uv-.5)*2.;
   q+=rot(.34*sin(T*.45+i))*uv*w;
  }else{
   if(k==8){
    // Two counter-rotating sheets of luminous plankton
    float h=i%2==0?1.:-1.;
    float spin=S(39.,51.,T);
    vec2 d=vec2(.046+.85*r.x,(.12+.43*r.x*r.x)*(r.y-.5));
    d=rot(h*(1.51*(1.-spin)+.09+spin*(21.*r.x+3.)+r.z*.64))*d;
    float strength=S(38.,45.,T);
    d.y+=.035*sin(d.x*8.+T+3.*r.z)+.021*sin(11.*d.y-T);
    d.x+=.037*sin(9.*d.y-T*.71);
    q=mix(q,vec2(h*.681,.08)+d*vec2(1.,.73),strength);
    fire*=.02+12.*S(39.,45.,T)*(1.-S(49.,54.,T));
   }
   if(k==9){
    float g=r.x*2.89;
    q=swim(vec3(-g,.311*pow(max(0.,sin(PI*pow(g/3.,.61))),.61)*(1.-.37*g/3.)-.062*sin(g*TAU/3.)+.016+.071*r.z,.0)).xy;
    q+=vec2(.097*r.y,.054*r.y*r.z)*sin(i*4.+T);
    fire*=4.*S(19.,26.,T)*(1.-rise);
    z=.12;
   }
   if(k==10){
    w=.006+.052*pow(r.z,8.);
    z=-.89;
    fire*=.143*(.5+.5*sin(i+T*1.31));
    q.y+=.29*sin(T*.4+i);
   }
   if(k==11){
    float h=i%2==0?1.:-1.;
    float f=.88*r.x;
    vec2 d=vec2(f,.19*(r.y-.5));
    d=rot(h*(8.+f*12.+T*1.7))*d;
    q=vec2(h*.68,.079)+d*vec2(1.,.72);
    fire*=1.29*S(41.,46.,T)*(1.-S(48.,53.,T));
   }
   if(k==8)fire*=.72;
   float d=distance(q,vec2(nose,0));
   q+=normalize(q-vec2(nose,0))*exp(-d*3.)*.22;
   fire*=1.+5.*exp(-sq((d-.44)*4.));
   uv=(uv-.5)*2.;
   q+=uv*w;
  }
  p=vec3(q,z);
 }
 depth=p.z;
 if(k==0||k>=6)obj=p;
 gl_Position=vec4(p.xy*vec2(.5625,1),clamp(p.z,-.98,.99),1);
 if(res.y>1280)gl_Position.xy+=vec2[](vec2(-.54,-.41),vec2(.54,-.27),vec2(0,.68))[tap]/vec2(res.yz);
}
