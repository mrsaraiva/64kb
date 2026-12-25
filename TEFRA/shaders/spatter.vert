// Clots on ballistic paths with drag, worked out from the vertex number alone.
vec3 path(vec3 p,vec3 w,float D,float s){
  float a=D*(1.-exp(-s/D));
  return p+w*a-vec3(0,9.81*D*(s-a),0);
}
void main(){
  uint i=uint(gl_VertexID/6);int c=gl_VertexID%6;
  vec2 q=vec2(c==1||c>3?1:-1,c==2||c==3||c==5?1:-1);
  if(c==3)q=vec2(-1,1);
  if(c==4)q=vec2(1,-1);
  uint h=pcg(i*4u+7u);
  float P=5.+3.*rnd(h),ph=rnd(h+1u)*P,n=floor((time-ph)/P),t0=ph+n*P,s=time-t0;
  h=pcg(h+uint(int(n)+64)*7919u);
  float a=rnd(h),b=rnd(h+1u),e=rnd(h+2u),r=rnd(h+3u),g=rnd(h+4u),x=rnd(h+5u)*2.-1.;
  bool curtain=(i%4u)==0u;
  int j=int(floor(3.5+3.2*x*sqrt(abs(x))));
  float z=curtain?x*84.:float(j-3)*24.+(e-.5)*2.,H=vent_height(j,t0);
  if(curtain)H=(2.+7.*r*r)*energy(t0)+H*.12;
  float D=2.+7.*g*g,sp=sqrt(19.62*H)*(.5+.62*sqrt(b))*(1.+.55/D);
  float ang=a*2.*PI,sl=curtain?.3*e:.02+.24*e*sqrt(e)*(.3+.7*r);
  vec3 w=sp*normalize(vec3(cos(ang)*sl,1,sin(ang)*sl));
  w.x+=.4;
  vec3 p0=vec3(fissure(z)+(b-.5)*1.5,shield(0.)-1.,z);
  vec3 ro;mat3 m;camera(ro,m);
  vec3 A=(path(p0,w,D,max(s-.008,0.))-ro)*m,B=(path(p0,w,D,s+.008)-ro)*m;
  vec2 asp=vec2(U.x/U.y,1)*LENS;
  vec2 sa=A.xy/A.z/asp*U.xy*.5,sb=B.xy/B.z/asp*U.xy*.5,d=sb-sa;   // pixels
  float len=length(d);
  d=len>1e-3?d/len:vec2(0,1);
  float size=.018+.10*pow(g,7.)+.022*r;
  float R=size/A.z/LENS*U.y*.5,W=max(R,.6);
  float T=cool(1430.-190.*r,mix(5e-11,.6e-11,sat(size*6.)),s*(1.+.6*e));
  float cov=min(1.,(R/W))*min(1.,R/W)*2.*W/(2.*W+len);
  if(s<0.||t0<12.||time>=58.||H<1.||A.z<.8||T<950.)cov=0.;
  vec2 pos=(sa+sb)*.5+(q.x*(W+len*.5))*d+q.y*W*vec2(-d.y,d.x);
  v=vec4(q,A.z,cov);
  k=vec4(lava(T)*exposure(),0);
  gl_Position=vec4(pos/(U.xy*.5),0,1);
  if(cov<=0.)gl_Position=vec4(2,2,2,1);
}
