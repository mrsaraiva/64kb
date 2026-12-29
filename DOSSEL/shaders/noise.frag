// Startup Bake 0: Tiling 128^3 RGBA8 3D noise (64^3 in ?eco).
// r: coarse Worley billows, g: fine Worley cells, b: smooth FBM value, a: fine FBM value.
layout(location=0) out vec4 o;

uint h3(ivec3 p,int n){
  p=(p%n+n)%n;
  return pcg(uint(p.x)+pcg(uint(p.y)+pcg(uint(p.z+n*128))));
}
float worley3(vec3 p,int n){
  p*=float(n);ivec3 i=ivec3(floor(p));p-=vec3(i);
  float a=1.;
  for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
    uint h=h3(i+ivec3(x,y,z),n);
    vec3 r=vec3(float(x),float(y),float(z))+vec3(rnd(h),rnd(h+1u),rnd(h+2u))-p;
    a=min(a,dot(r,r));
  }
  return 1.-sqrt(a);
}
float val3(vec3 p,int n){
  p*=float(n);ivec3 i=ivec3(floor(p));p-=vec3(i);p*=p*(3.-2.*p);
  float s=0.;
  for(int c=0;c<8;c++){
    ivec3 e=ivec3(c&1,(c>>1)&1,c>>2);
    vec3 w=mix(1.-p,p,vec3(e));
    s+=w.x*w.y*w.z*rnd(h3(i+e,n));
  }
  return s;
}
void main(){
  vec3 p=vec3(v.xy,(U.z+.5)/128.);
  float a=worley3(p,4),b=worley3(p,8),c=worley3(p,16),d=worley3(p,32);
  o=vec4(a*.55+b*.28+c*.17,
         b*.22+c*.44+d*.34,
         val3(p,4)*.50+val3(p,8)*.30+val3(p,16)*.20,
         val3(p,16)*.55+val3(p,32)*.45);
}
