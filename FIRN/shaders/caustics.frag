// 512x512 Projected meltwater caustic network & skylight coupling field (unit 2).
// True focal-distance Hessian Jacobian (focal H ~ 8.5 m * curvature dxx ~ 0.06 -> sharp cellular caustic webs!).
out vec4 o;

void main(){
  vec2 q=vec2((v.x-.5)*28.,v.y*86.-4.);
  float e=.05;
  float h0=water_eta(q,0.);
  float hx1=water_eta(q+vec2(e,0.),0.),hx0=water_eta(q-vec2(e,0.),0.);
  float hz1=water_eta(q+vec2(0.,e),0.),hz0=water_eta(q-vec2(0.,e),0.);
  vec2 grad=vec2(hx1-hx0,hz1-hz0)/(2.*e);
  float dxx=(hx1+hx0-2.*h0)/(e*e),dzz=(hz1+hz0-2.*h0)/(e*e);
  // Real wave-focusing cusp intensity at ceiling distance ~4.5 m
  vec2 a=vec2(e,e),b=vec2(e,-e);
  float dxz=(water_eta(q+a,0.)+water_eta(q-a,0.)-water_eta(q+b,0.)-water_eta(q-b,0.))/(4.*e*e);
  float det=(1.-7.8*dxx)*(1.-7.8*dzz)-sq(7.8*dxz);
  float caust=1.8*exp(-abs(det)*9.5);

  float cup=1.45*exp(-sq((q.y-21.5)/8.5))+1.40*exp(-sq((q.y-43.0)/8.0))
           +1.15*exp(-sq(q.y/7.5))+1.05*smoother((q.y-52.)/18.);
  o=vec4(grad.x,grad.y,caust,cup);
}
