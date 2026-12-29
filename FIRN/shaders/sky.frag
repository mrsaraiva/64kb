// Equirectangular HDR sky & spherical-shell geomagnetic Aurora Borealis dome (1024x512, unit 1).
// Used for omni-directional water & rough ice mipmapped reflections; direct sky rays add full-res 4K aurora in scene.frag!
out vec4 o;

void main(){
  float az=(v.x-.5)*2.*PI,el=(v.y-.5)*PI;
  vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));

  float dg=day_gain(),ag=aurora_gain();
  vec3 sd=sun_dir();
  float y=max(d.y,0.),mu=max(dot(d,sd),0.);

  // Deep polar night sky (#030816) vs crisp Arctic low-sun blue-gold daytime sky.
  vec3 zenith=mix(vec3(.0022,.0055,.017),vec3(.12,.36,.92),dg);
  vec3 horiz=mix(vec3(.0065,.015,.038),vec3(.78,.88,1.02),dg);
  vec3 c=mix(horiz,zenith,pow(y,.48));
  c+=dg*(vec3(2.3,1.40,.70)*pow(mu,6.)*exp(-y*2.2)+vec3(1.1,.85,.62)*pow(mu,2.2)*.32+vec3(28.,21.,13.)*pow(mu,420.));
  c=mix(north_light(d),c,dg)+eval_aurora(d,ag);

  if(d.y<0.){
    vec3 bounce=mix(vec3(.002,.008,.018)+ag*vec3(.006,.042,.022),vec3(.42,.54,.70),dg);
    c=mix(c,bounce,1.-smoothstep(-.25,0.,d.y));
  }

  o=vec4(c,1.);
}
