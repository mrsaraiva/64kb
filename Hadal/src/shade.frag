in vec3 obj;
in vec2 uv;
flat in float seed,depth,fire;
flat in int k;
out vec4 hdr;
vec3 glow=vec3(.043,1.47,2.18);
vec3 sea(vec2 q){
 vec2 s=vec2(q.x+.25*q.y+.043*T,q.y);
 float rays=ns(s*vec2(7,.36))+.41*ns(s*vec2(26,.62))+.19*ns(s*vec2(72,.61));
 float f=exp(-.77*sq(q.x+.23)-.96*sq(q.y-.93));
 return vec3(.001,.002,.011)+vec3(.004,.102,.16)*f*(.31+.61*rays)*(.3+.7*pulse);
}
void main(){
 vec3 c=sea(obj.xy);
 if(k>=7){
  float d=length(uv);
  if(d>1.)discard;
  c+=fire*mix(glow,vec3(.69,.21,1.),hash(seed*.81)*.64)*exp(-4.*d*d);
 }else if(k==6){
  vec2 p=uv;
  float j=sin(T*2.12+seed),f=.56+.065*j;
  p.y-=.27;
  float d=length(vec2(p.x,p.y*1.28));
  float ang=atan(p.y,p.x);
  float lip=p.y+.121+.042*cos(p.x*32.);
  float bell=(1.-S(f-.01,f+.011,d))*S(-.031,.018,lip);
  float rib=pow(.5+.5*cos(17.*ang+.4*sin(9.*d+T)),5.);
  float l=bell*(.06+.17*rib+.5*exp(-96.*abs(d-f))+.56*exp(-44.*abs(lip)));
  float tent=0.;
  for(int i=-4;i<=4;i++){
   float y=-p.y;
   float x=float(i)*.102*(1.19-.65*y)+.082*y*sin(9.*y+T*1.39+i)+.096*y*sin(T*.89+4.*y);
   tent+=exp(-abs(p.x-x)*123.)*S(.071,.19,y)*(1.-S(.48+.44*hash(i+.34),1.22,y));
  }
  float heart=exp(-24.*length(p-vec2(0,.07)));
  if(bell+tent+heart<.013)discard;
  c+=fire*(glow*l+vec3(.39,.34,1.72)*tent*.55+vec3(3.1,.62,1.53)*(heart*4.+bell*.29*exp(-7.*d)));
 }else if(k!=0){
  vec3 n=normalize(cross(dFdx(obj),dFdy(obj)));
  float rim=pow(1.-abs(n.z),2.7);
  float spots=ns(obj.xy*72.)*ns(obj.xy*31.);
  float ventral=S(.0,.19,-obj.y);
  float grooves=sin(obj.z*156.+obj.y*12.+obj.x*7.);
  float light=max(0.,dot(n,normalize(vec3(.3,.94,.22))));
  c=vec3(.00042,.0011,.004)+vec3(.009,.055,.085)*(.23+.77*spots)*light*S(21.,30.,T);
  c+=vec3(.023,.092,.125)*ventral*(.4+.16*grooves)*S(24.,32.,T);
  c+=vec3(.014,.133,.215)*rim*(.31+spots);
  if(k==1&&obj.x>-.81)c*=.27+.73*S(.002,.012,abs(obj.y+.052-.057*sin(-obj.x*5.)));
  if(k==5)c=vec3(.046,.42,.68)*(.12+.88*light);
 }
 hdr=vec4(c,1);
}
