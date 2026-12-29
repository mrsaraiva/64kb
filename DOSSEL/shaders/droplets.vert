// Pass 2 (VS): 65,536 procedural falling raindrops, leaf-drip beads & sunbeam-suspended mist/pollen bokeh!
// Worked out strictly from gl_VertexID (zero VBOs).
void main(){
  uint id=uint(gl_VertexID/6);int c=gl_VertexID%6;
  vec2 q=vec2(c==1||c>3?1.:-1.,c==2||c==3||c==5?1.:-1.);
  if(c==3)q=vec2(-1.,1.);
  if(c==4)q=vec2(1.,-1.);

  vec3 ro;mat3 m;camera(ro,m);
  uint h=pcg(id*5u+11u);
  bool mist_mote=(id%4u)!=0u;               // 75% floating sunbeam micro-droplets, 25% falling leaf drips

  vec3 wp;
  float len_y=.0,rad=.004;
  float period=mist_mote?(6.+4.*rnd(h)):(1.8+1.2*rnd(h));
  float cyc=floor((time+rnd(h+1u)*period)/period);
  float s=fract((time+rnd(h+1u)*period)/period)*period;
  uint hc=pcg(h+uint(int(cyc)+128)*7919u);

  // Stationary 3-D torus. Wrap a particle only where its weight is zero.
  vec3 anchor=ro+m[2]*5.5;
  vec3 span=vec3(14.,15.,16.);
  vec3 cell_off=mod(vec3(rnd(hc),rnd(hc+1u),rnd(hc+2u))*span-anchor,span)-.5*span;
  vec3 p0=anchor+cell_off;
  vec3 w=abs(cell_off/span);
  float envelope=1.-smoothstep(.38,.5,max(w.x,max(w.y,w.z)));

  if(mist_mote){
    // Suspended post-rain aerosol / pollen motes drifting lazily upward inside golden canopy sunbeams!
    float gust=gust_env();
    vec3 drift=vec3(.08*sin(time*.7+float(id)),.05*s+.03*sin(time*1.1+float(id)),-.06*cos(time*.6+float(id)));
    drift.x+=.12*gust;
    wp=p0+drift;
    rad=.0016+.0028*pow(rnd(hc+3u),3.);
  }else{
    // Fine falling water droplets shedding off wet leaves (motion-streaked translucent glints).
    wp=p0-vec3(0.,2.8*s*s/(1.+.55*s),0.);
    rad=.0022+.0020*rnd(hc+3u);
    len_y=.042*sat(s*2.5);
  }

  // Fade out above emergent crown (y > 39.5 m) and below forest floor.
  float env=sin(sat(s/period)*PI)*smoothstep(.1,1.2,wp.y)*smoothstep(41.,36.,wp.y);
  vec3 ls=sun_dir();
  float sun_v=canopy_sun(wp,ls);
  vec3 A=(wp+vec3(0.,len_y*.5,0.)-ro)*m;
  vec3 B=(wp-vec3(0.,len_y*.5,0.)-ro)*m;

  // Cull close lens-sticker circles (A.z < 1.35 m) and unlit motes outside sunbeams!
  env*=envelope*smoothstep(1.35,2.2,A.z)*(1.-smoothstep(14.,18.,A.z));
  if(mist_mote)env*=smoothstep(.11,.35,sun_v);
  if(env<=0.){
    v=vec4(0.);k=vec4(0.);
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }

  vec2 asp=vec2(U.x/U.y,1.)*LENS;
  vec2 sa=A.xy/A.z/asp*U.xy*.5,sb=B.xy/B.z/asp*U.xy*.5,d=sb-sa;
  float plen=length(d);
  d=plen>1e-3?d/plen:vec2(0.,1.);

  // Delicate optical defocus capped at subtle sparkle radius (NEVER big gray poker-chip stickers!):
  float coc=rad+.0035*sat(2.4-A.z);
  float R=min(coc/A.z/LENS*U.y*.5,5.5*(U.y/720.));
  float W=max(R,.75);
  float cov=env*min(1.,(R/W)*(R/W))*2.*W/(2.*W+plen);

  float fwd=.35+2.6*pow(sat(dot(normalize(wp-ro),ls)),5.);
  vec3 tint=mix(vec3(1.15,.94,.62),vec3(.82,1.02,1.22),rnd(hc+4u)*.25);
  vec3 rad_c=tint*(vec3(4.2,3.3,2.05)*sun_v*fwd+vec3(.08,.16,.28)*canopy_ao(wp)*sun_v);

  vec2 pos=(sa+sb)*.5+q.x*(W+plen*.5)*d+q.y*W*vec2(-d.y,d.x);
  v=vec4(q,A.z,cov);
  k=vec4(rad_c,mist_mote?1.:0.);
  gl_Position=vec4(pos/(U.xy*.5),0.,1.);
}
