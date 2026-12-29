// Stateless procedural particle vertex shader (48,000 slots; selective emission per act so air stays crystal-clean!).
// Act I: windblown spindrift snow crystals · Act II: helical moulin waterfall spray
// Act III: scheduled Minnaert ceiling drops + splashes + sparse falling water streaks · Act IV: subtle diamond dust.

vec3 particle_pos(int id,float t,out vec4 col,out float rad){
  col=vec4(0.);rad=0.;

  // 1. Hero Minnaert Ceiling Drops & Crown Splashes (ids 0 .. DROPS*9 - 1), locked to events.inc!
  if(id<DROPS*9){
    int slot=id/9,sub=id%9;
    vec3 ev=DROP[slot];
    float thit=ev.x;
    vec2 xz=drop_xz(int(ev.y));
    float H=cave_dims(xz.y).y*.92;
    if(sub==0){
      float dur=sqrt(2.*H/9.81);
      float s=thit-t;
      if(s<0.||s>dur)return vec3(0.,-999.,0.);
      float y=H-.5*9.81*(dur-s)*(dur-s);
      col=vec4(.55,1.05,1.45,.95);
      rad=.013;
      return vec3(xz.x,y,xz.y);
    }else{
      float dt=t-thit;
      if(dt<0.||dt>.38)return vec3(0.,-999.,0.);
      uint h=pcg(uint(slot*37+sub*13));
      float ang=float(sub)*(2.*PI/8.)+.3*rnd(h);
      float sp=.55+.45*rnd(h+1u);
      float vy=1.35+.55*rnd(h+2u);
      float y=vy*dt-4.905*dt*dt;
      if(y<0.)return vec3(0.,-999.,0.);
      col=vec4(.45,.95,1.35,(1.-dt/.38)*.85);
      rad=.008;
      return vec3(xz.x+cos(ang)*sp*dt,y,xz.y+sin(ang)*sp*dt);
    }
  }

  uint h=pcg(uint(id)*747796405u+19u);
  float r0=rnd(h),r1=rnd(h+1u),r2=rnd(h+2u),r3=rnd(h+3u);

  // 2. Act I (0..16 s): Low katabatic spindrift snow & glinting ice crystals skimming the sastrugi (~4,500 active)
  if(t<16.){
    if(id>4500)return vec3(0.,-999.,0.);
    float P=1.8+1.8*r0;
    float ph=t/P+r1,k_cyc=floor(ph),f=ph-k_cyc;
    uint hc=pcg(h+uint(int(k_cyc)+1024)*313u);
    float z_cam=-34.+2.48*(t-ramp(t-10.7,4.2));
    vec2 xz=vec2((rnd(hc)-.5)*20.,z_cam+1.8+22.*rnd(hc+1u));
    vec2 wind=vec2(.82,.57)*(3.8+2.4*r2);
    xz+=wind*(f-.5)*P;
    float base=roof_y(xz);
    float y=base+.03+.85*pow(r3,2.2)+.12*sin(t*3.5+float(id));
    float env=sin(f*PI);
    float tw=.25+2.8*pow(.5+.5*sin(t*(9.+8.*r0)+float(id)*1.7),10.);
    col=vec4(vec3(1.5,1.25,.95)*tw,env*.48);
    rad=.006+.005*r2;
    return vec3(xz.x,y,xz.y);
  }

  // 3. Act II (16..34 s): Delicate moulin waterfall spray hugging the curved chute wall (smooth Gaussian spread, zero box slab!)
  if(t<34.){
    if(id>3200)return vec3(0.,-999.,0.);
    float P=1.1+1.0*r0;
    float ph=t/P+r1,k_cyc=floor(ph),f=ph-k_cyc;
    uint hc=pcg(h+uint(int(k_cyc)+2048)*197u);
    float y_cam=t<25.?mix(18.6,10.6,smoother((t-16.)/9.)):mix(10.6,1.85,smoother((t-25.)/9.));
    float g_spread=(rnd(hc)+rnd(hc+4u)-1.);
    float y0=y_cam+1.5+5.5*g_spread;
    float dt=f*P;
    float y=y0-3.4*dt-4.0*dt*dt;
    if(y<.3||y>20.4)return vec3(0.,-999.,0.);
    vec3 mc=moulin_axis(y);
    float h_dep=clamp(20.-y,0.,20.);
    float chute_a=-1.35+h_dep*.38;
    // Smooth bell-curve angular spread hugging the outer fluted wall (never cutting across the open central vortex!)
    float bell=(rnd(hc+1u)+rnd(hc+2u)-1.)*.55;
    float ang=chute_a+bell;
    float wall_r=moulin_rad(y,ang);
    float rr=wall_r-.12-.55*pow(rnd(hc+3u),1.8);
    float fade_y=smoothstep(.3,3.5,y)*(1.-smoothstep(18.5,20.4,y))*(1.-abs(bell)/.58);
    vec3 tint=beer_ice(.5+h_dep*.52)*1.85;
    col=vec4(tint,sin(f*PI)*.52*sat(fade_y));
    rad=.007+.006*r2;
    return mc+vec3(sin(ang)*rr,0.,cos(ang)*rr);
  }

  // 4. Act III (34..52 s): Sparse, crisp gravity-streaked water drops falling from scalloped ceiling tips (240 active — zero snow-static!)
  if(t<52.){
    if(id>300)return vec3(0.,-999.,0.);
    float P=1.8+1.6*r0;
    float ph=t/P+r1,k_cyc=floor(ph),f=ph-k_cyc;
    uint hc=pcg(h+uint(int(k_cyc)+4096)*251u);
    float z=8.+50.*rnd(hc);
    vec2 cd=cave_dims(z);
    float x=cave_x(z)+(rnd(hc+1u)-.5)*cd.x*1.3;
    float dt=f*P;
    float y=cd.y*.90-4.905*dt*dt;
    if(y<0.)return vec3(0.,-999.,0.);
    col=vec4(.32,.90,1.30,.75*smoothstep(0.,.06,f));
    rad=.009;
    return vec3(x,y,z);
  }

  // 5. Act IV (52..70 s): Subtle, sparse polar diamond-dust glints outside the portal (only 220 active so sky & arch stay pristine!)
  if(id>280)return vec3(0.,-999.,0.);
  float z=73.5+22.*fract(r0+.008*t);
  float x=(r1-.5)*16.+.45*sin(t*.25+float(id)*.3);
  float y=.45+5.2*r2+.25*cos(t*.32+float(id)*.5);
  float tw=pow(.5+.5*sin(t*(5.+7.*r3)+float(id)*2.1),14.);
  float ag=aurora_gain();
  vec3 ac=mix(vec3(.18,1.10,.42),vec3(.68,.30,1.12),r3)*ag;
  col=vec4(ac*2.6*tw,.42*smoothstep(52.,55.,t)*smoothstep(73.5,75.,z)*(1.-smoothstep(94.,95.5,z)));
  rad=.006;
  return vec3(x,y,z);
}

void main(){
  int id=gl_VertexID/6,c_idx=gl_VertexID%6;
  vec2 quad=vec2(c_idx==1||c_idx==4||c_idx==5?1.:-1.,c_idx>=2&&c_idx!=4?1.:-1.);

  vec4 col0,col1;float rad0,rad1;
  vec3 p0=particle_pos(id,max(time-1./240.,0.),col0,rad0);
  vec3 p1=particle_pos(id,min(time+1./240.,69.98),col1,rad1);
  if(p0.y<-900.||p1.y<-900.||col0.a<1e-3){gl_Position=vec4(2.,2.,2.,1.);v=vec4(0.);k=vec4(0.);return;}

  vec3 ro;mat3 m;camera(ro,m);
  vec3 v0=(p0-ro)*m,v1=(p1-ro)*m;
  if(v0.z<.35||v1.z<.35){gl_Position=vec4(2.,2.,2.,1.);v=vec4(0.);k=vec4(0.);return;}

  float visibility=smoothstep(.4,1.9,v0.z);
  if(id>=DROPS*9){
    visibility*=smoothstep(.0,.52,abs(time-16.))*smoothstep(.0,.52,abs(time-34.))*smoothstep(.0,.52,abs(time-52.));
  }
  vec2 aspect=vec2(U.y/U.x,1.)/LENS;
  vec2 s0=v0.xy/v0.z*aspect,s1=v1.xy/v1.z*aspect;
  vec2 dir=s1-s0;
  float len=length(dir);
  visibility*=1.-smoothstep(.085,.28,len);
  vec2 tang=len>1e-5?dir/len:vec2(0.,1.);
  vec2 perp=vec2(-tang.y,tang.x);

  float r_true=rad0/v0.z/LENS;
  float r_ndc=max(r_true,1.25/U.y);
  float area_scale=min(r_true/r_ndc,1.);
  float stretch=1.+len/(2.*r_ndc);

  vec2 center=(s0+s1)*.5;
  vec2 pos=center+tang*(quad.y*(r_ndc+.5*len))+perp*(quad.x*r_ndc);

  v=vec4(quad,length(.5*(v0+v1)),1.);
  k=vec4(col0.rgb*exposure()*(visibility*col0.a*area_scale*area_scale/stretch),col0.a);
  gl_Position=vec4(pos,0.,1.);
}
