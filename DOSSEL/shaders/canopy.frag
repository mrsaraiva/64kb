// Startup Bake 1: 64^3 R8 Canopy Density Volume over CMIN..CMAX ([-34,34] x [0,41.2] x [-34,34] m).
// Encodes foliar crown clusters of the emergent giant fig/jequitiba and neighbor Atlantic Forest trees,
// carving out the sunlit camera ascent & Money Shot sunbeam gallery so god rays pierce cleanly.
layout(location=0) out vec4 o;

void main(){
  vec3 uvw=vec3(v.xy,(U.z+.5)/64.);
  vec3 p=mix(CMIN,CMAX,uvw);
  float d=crown_macro(p);
  o=vec4(sat(d),0.,0.,1.);
}
