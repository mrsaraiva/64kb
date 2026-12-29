// Startup 128^3 tiling 3D noise texture (unit 0).
// r: smooth inverted Worley F1 (concave Voronoi dishes for ice scallops & sastrugi)
// g: uncorrelated scalar lattice for fast filtered terrain noise
// b: smooth 3-octave FBM value noise (macro glacier folds, aurora curtains)
// a: fine 3-octave FBM detail noise (frost roughness, dirt varve grain, ray striations)
out vec4 o;

uint h3(ivec3 p,int n){
  p=(p%n+n)%n;
  return pcg(uint(p.x)+pcg(uint(p.y)+pcg(uint(p.z+n*131))));
}

float nearestSquared(vec3 p,int n){
  p*=float(n);ivec3 i=ivec3(floor(p));p-=vec3(i);
  float a=4.;
  for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
    uint h=h3(i+ivec3(x,y,z),n);
    vec3 r=vec3(x,y,z)+vec3(rnd(h),rnd(h+1u),rnd(h+2u))-p;
    a=min(a,dot(r,r));
  }
  return a;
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
  // Negative squared distance gives nearly planar bisectors and concave cups.
  float scallop=sat(1.-1.14*nearestSquared(p,6));
  float lattice=rnd(h3(ivec3(gl_FragCoord.xy,U.z),128));
  float fb1=val3(p,4)*.52+val3(p,8)*.31+val3(p,16)*.17;
  float fb2=val3(p,12)*.48+val3(p,24)*.34+val3(p,48)*.18;
  o=vec4(scallop,lattice,fb1,fb2);
}
