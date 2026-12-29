// Shared world, botany, camera & optical helpers for Demo 40 · DOSSEL.
// Units: metres, seconds.
#ifndef ECO
#define ECO 0
#endif
#ifndef PS
#define PS 2
#endif

layout(location=0) uniform vec4 U;          // width, height, time, flip/bloom
layout(binding=0) uniform sampler3D t_noise;
layout(binding=1) uniform sampler3D t_canopy;
layout(binding=2) uniform sampler2D t_scene;
layout(binding=3) uniform sampler2D t_dist;
layout(binding=4) uniform sampler2D t_mist;
layout(binding=5) uniform sampler2D t_mdist;
layout(binding=6) uniform sampler2D t_comp;

layout(binding=8) uniform sampler2D t_relief;

layout(binding=9) uniform sampler3D t_shoots;
const float CL=.56,GRID_LITTER=.175;
const ivec3 GRID=ivec3(66,34,34);
// Rotate the voxel lattice away from the camera axes.
const mat3 M_DDA=mat3(
   .60233921, .61988306,-.50292397,
  -.15204678, .70760232, .69005847,
   .78362572,-.33918127, .52046782);

IO vec4 v;
IO vec4 k;

#define time U.z
// Camera poses hold at each end of a dissolve. The wind and sun keep moving.
float shot(){
  float edit=floor(U.w*.25);
  if(edit<1.)return time;
  return mod(U.w,4.)<2.?min(time,edit-.0001):max(time,edit);
}
const float PI=3.14159265,TAU=6.2831853,FAR=5200.;
const vec3 CMIN=vec3(-34.,0.,-34.),CMAX=vec3(34.,41.2,34.);
float LENS=.404;

float sat(float x){return clamp(x,0.,1.);}
float smoother(float x){x=sat(x);return x*x*x*(x*(x*6.-15.)+10.);}

// Exact bit-identical PCG hash matching score.asm and synth.c.
uint pcg(uint x){x=x*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return(x>>22u)^x;}
float rnd(uint x){return float(pcg(x)>>8u)*5.9604645e-8;}
uint cell2(ivec2 p){return pcg(uint(p.x)*73856093u^uint(p.y)*19349663u);}
uint cell3(ivec3 p){return pcg(uint(p.x)*73856093u^uint(p.y)*19349663u^uint(p.z)*83492791u);}

vec2 litterCenter(ivec2 id,uint h){
  return (vec2(id)+.15+.70*vec2(rnd(h),rnd(h+1u)))*GRID_LITTER;
}

float vn(vec2 p){
  vec2 i=floor(p),f=p-i;f*=f*f*(f*(f*6.-15.)+10.);
  ivec2 q=ivec2(i);
  return mix(mix(rnd(cell2(q)),rnd(cell2(q+ivec2(1,0))),f.x),
             mix(rnd(cell2(q+ivec2(0,1))),rnd(cell2(q+ivec2(1,1))),f.x),f.y);
}

// Morning sun direction: low golden northeast rays in Act I-III, warm golden-hour angle over Atlantic bay in Act IV.
vec3 sun_dir(){
  float s=smoother((time-46.)/16.);
  return normalize(vec3(mix(.52,.38,s),mix(.44,.19,s),-.74));
}

vec3 ray(mat3 m,vec2 uv){
  vec2 p=(uv*2.-1.)*LENS*vec2(U.x/U.y,1.);
  return normalize(m*vec3(p,1.));
}
vec2 project(mat3 m,vec3 d){
  d=d*m;
  return d.xy/(max(d.z,.01)*LENS*vec2(U.x/U.y,1.))*.5+.5;
}

float smin(float a,float b,float r){
  float h=sat(.5+.5*(b-a)/r);
  return mix(b,a,h)-r*h*(1.-h);
}
float seg3(vec3 p,vec3 a,vec3 b,out float h){
  vec3 e=b-a,w=p-a;
  h=sat(dot(w,e)/max(dot(e,e),1e-5));
  return length(w-e*h);
}

// Shared breeze gust envelope from events.inc (EV_GUST == 3).
float gust_env(){
  float g=0.;
  for(int i=0;i<NEV;i++){
    if(abs(EV[i].y-3.)<.5){
      float x=time-EV[i].x;
      if(x>0.&&x<4.)g+=EV[i].w*smoothstep(0.,.15,x)*exp(-x*.95)*(1.-smoothstep(3.,4.,x));
    }
  }
  return g;
}

vec2 drip_pos(int loc){
  if(loc==0)return vec2(-1.46,3.18);
  if(loc==1)return vec2(-1.74,3.38);
  if(loc==2)return vec2(-1.42,3.32);
  if(loc==3)return vec2(-1.62,3.06);
  return vec2(-1.52,3.26);
}

// Natural forest-floor micro-topography & organic shelving leaf-litter rainwater pool around (-1.52, 3.25).
const float PUDDLE_Y=.012;
float ground_h(vec2 q){
  float r=length(q);
  vec4 turf=textureLod(t_noise,vec3(q*.65,.1),0.);
  vec4 grit=textureLod(t_noise,vec3(q*3.5,.7),0.);
  float humus=.026*(turf.b-.5)+.012*(turf.a-.5)+.006*(grit.g-.5);
  float a=atan(q.y,q.x);
  float spur=pow(.5+.5*cos(a*5.+.4*sin(r*1.3)),4.)*exp(-r*.46)*smoothstep(.5,1.5,r);
  float h=.095+.085*(vn(q*.58)-.5)+.38*exp(-r*r/7.)+.32*spur;
  vec2 dp=(q-vec2(-1.52,3.25))/vec2(.72,.52);
  float shore=length(dp)+.25*(turf.r-.5)+.12*(turf.g-.5);
  return mix(-.041+.100*smoothstep(.26,1.55,shore),h,smoothstep(1.1,2.25,shore))+humus;
}

// GGX distribution with height-correlated Smith masking. Includes the incidence cosine.
float film(vec3 n,vec3 eye,vec3 light,float rough){
  vec3 h=normalize(eye+light);
  float nv=max(dot(n,eye),.015),nl=sat(dot(n,light)),nh=sat(dot(n,h));
  float a2=rough*rough*rough*rough;
  float b=1.+nh*nh*(a2-1.);
  float vis=.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
  float F=.021+.979*pow(1.-sat(dot(eye,h)),5.);
  return min(3.,nl*F*vis*a2/(PI*b*b));
}

float hg(float mu,float g){
  return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*mu,1.5));
}
vec3 transmit(vec3 n,vec3 rd,vec3 l,vec3 extinction,float thick){
  float back=sat(dot(-n,l)),mu=dot(rd,l);
  vec3 filter_c=exp(-extinction*thick/(.68+.32*back));
  return filter_c*(.14+.86*back)*(.39+1.3*hg(mu,.56)+.6*hg(mu,-.32));
}

vec2 trunk_axis(float y){
  return vec2(.22*sin(y*.085+.3),-.16*cos(y*.075));
}
float trunk_outer_r(float y,float a){
  float core=mix(1.36,.74,sat(y/25.5));
  float butt_h=sat(1.-y/5.8);
  float fin=pow(.5+.5*cos(a*5.+.55*sin(y*.55)+.35),5.);
  float butt=2.05*butt_h*butt_h*fin;
  float braid=.105*sin(a*9.+y*1.35)+.068*sin(a*16.-y*1.9)+.034*sin(a*29.+y*3.1);
  return (core+butt+braid)*smoothstep(26.8,24.2,y);
}

// 8 primary & secondary crown boughs radiating from the crown fork (y = 18..25.5 m) out to y = 27..37.5 m!
void bough_seg(int i,out vec3 a,out vec3 b,out float ra,out float rb){
  if(i==4){
    // Foreground framing mossy limb + crimson bromeliad perched ON TOP in lower-left of Money Shot (44.0 s)!
    a=vec3(-2.15,29.20,.30);
    b=vec3(-.35,29.75,-.20);
    ra=.24;rb=.10;
    return;
  }
  if(i==6){
    // Upper-right arching bough entering from off-screen right into dense backlit DDA foliage:
    a=vec3(4.0,30.0,-2.8);
    b=vec3(1.65,32.2,-2.6);
    ra=.28;rb=.10;
    return;
  }
  if(i==7){
    // Upper-left arching bough in Money Shot:
    a=vec3(-.45,26.2,-.30);
    b=vec3(-3.2,33.6,-3.2);
    ra=.36;rb=.10;
    return;
  }
  float yb=18.2+float(i)*1.45;
  vec2 c=trunk_axis(yb);
  float ang=float(i)*1.2566+.35;
  float len=11.5+1.6*sin(float(i)*1.9);
  float rise=8.5+1.4*float(i&1);
  a=vec3(c.x,yb,c.y);
  b=a+vec3(cos(ang)*len,rise,sin(ang)*len);
  ra=.46-.025*float(i);
  rb=.10;
}

// Canopy + Trunk/Bough Occlusion Volume baked into t_canopy (64^3 R8) at startup!
float crown_macro(vec3 p){
  if(p.y<0.||p.y>41.0)return 0.;
  vec4 n0=textureLod(t_noise,p/12.5,0.);
  vec4 n1=textureLod(t_noise,p/4.2+.37,0.);
  float billow=n0.r*.56+n1.g*.44;

  float d=0.;
  // 1. Solid Trunk Shadow Occluder:
  if(p.y<26.2){
    vec2 q=p.xz-trunk_axis(p.y);
    float tr=trunk_outer_r(p.y,atan(q.y,q.x));
    if(length(q)<tr)return .96;
  }
  if(p.y<4.5)return 0.;

  // 2. Hero Emergent Tree: lush botanical foliage bouquets along boughs!
  for(int i=0;i<8;i++){
    vec3 a,b;float ra,rb;
    bough_seg(i,a,b,ra,rb);
    for(int k=1;k<=3;k++){
      float fk=float(k)*.31;
      vec3 c=mix(a,b,fk)+vec3(0.,.7+.4*fk,0.);
      float rx=3.6+.7*sin(float(i*3+k)*2.1);
      vec3 q=(p-c)/vec3(rx,rx*.65,rx);
      d=max(d,1.12-length(q));
    }
  }

  // 360-deg ragged botanical foliage cathedral framing Act III Money Shot (NO cluster sitting on Bough 4 bromeliad!):
  vec3 w1=(p-vec3(-2.4,31.6,-1.9))/vec3(3.4,2.8,3.4);
  vec3 w2=(p-vec3( 2.4,31.8,-2.2))/vec3(2.8,2.5,3.0);
  vec3 w3=(p-vec3( .35,28.2,-4.0))/vec3(5.8,2.4,3.8);
  vec3 w4=(p-vec3( 2.0,29.3,-3.7))/vec3(3.4,2.6,3.4);
  vec3 w5=(p-vec3( 2.6,30.6,-6.2))/vec3(4.8,3.8,4.2);
  vec3 w6=(p-vec3(-2.2,30.2,-6.4))/vec3(4.8,3.8,4.2);
  d=max(d,max(max(max(1.22-length(w1),1.25-length(w2)),max(1.22-length(w3),1.22-length(w4))),
              max(1.20-length(w5),1.20-length(w6))));

  // Act IV Foreground Multi-Crown Cauliflower Architecture:
  // Sunlit foreground emergent lobes on lower-left & lower-right + deep shadowed inter-crown chasms framing the bay!
  if(p.y>24.0){
    vec3 c0=(p-vec3(-6.4,39.65,-5.4))/vec3(4.4,2.5,4.0);   // sunlit close left-foreground emergent crown!
    vec3 c1=(p-vec3(-8.2,38.8,-11.5))/vec3(4.6,2.4,4.4);  // mid-left olive sub-crown
    vec3 c2=(p-vec3( .35,34.0,-5.8))/vec3(3.4,1.7,3.4);   // deep dark central inter-crown valley!
    vec3 c3=(p-vec3( 6.3,39.45,-4.8))/vec3(4.3,2.4,3.9);   // sunlit close right-foreground emergent crown!
    vec3 c4=(p-vec3( 9.6,37.6,-11.8))/vec3(4.6,2.2,4.4);  // mid-right sunlit crown
    vec3 c5=(p-vec3(-3.8,36.2,-15.5))/vec3(4.2,2.1,4.0);  // midground left-center crown
    vec3 c6=(p-vec3( 3.6,36.4,-15.2))/vec3(3.8,2.0,3.6);  // midground right-center crown
    float dc=max(max(max(1.16-length(c0),1.12-length(c1)),max(1.04-length(c2),1.16-length(c3))),
                 max(max(1.12-length(c4),1.12-length(c5)),1.10-length(c6)));
    float skirt=1.-length((p-vec3(.35,31.4,-6.8))/vec3(6.6,4.3,5.1));
    skirt=max(skirt,1.1-length((p-vec3(0.,30.4,-13.6))/vec3(7.6,5.6,4.6)));
    vec3 base=(p-vec3(sign(p.x)*6.1,35.7,-5.3))/vec3(4.3,4.4,4.5);
    d=max(d,max(dc,max(skirt,1.-length(base))));
  }

  // 3. Surrounding Atlantic Forest canopy & mid-story crowns (y = 11.5..35.0 m so Act II trunk ascent has lush 3D DDA midground!):
  vec2 gc=floor(p.xz/10.5);
  for(int dz=-1;dz<=1;dz++)for(int dx=-1;dx<=1;dx++){
    ivec2 cid=ivec2(gc)+ivec2(dx,dz);
    if(cid.x==0&&cid.y==0)continue;
    uint h=cell2(cid+ivec2(71,37));
    vec2 tc=(vec2(cid)+.22+.56*vec2(rnd(h),rnd(h+1u)))*10.5;
    if(length(tc)<8.8)continue;
    float th=12.5+21.5*rnd(h+2u);
    float tr=4.1+2.3*rnd(h+3u);
    vec3 cq=(p-vec3(tc.x,th,tc.y))/vec3(tr,tr*.68,tr);
    d=max(d,1.08-length(cq));
  }

  // Cauliflower Worley billow carving creates deep botanical clefts & dark shadow pockets between sub-crowns!
  vec4 crowns=textureLod(t_noise,p/24.+.23,0.);
  float cut=smoothstep(34.,40.,p.y);
  float gaps=(crowns.r-.5)*1.78+(crowns.b-.5)*1.12;
  float support=smoothstep(.0,.22,d);
  d=support*sat((d+.78*(billow-.48)+cut*(gaps*.56-.035))*2.75)*smoothstep(41.1,40.1,p.y);

  float under_only=smoothstep(35.8,33.6,p.y);
  vec2 ga=(p.xz-vec2(-1.15,1.85))/vec2(2.75,2.65);
  float clear_climb=exp(-dot(ga,ga))*smoothstep(28.5,22.5,p.y);

  vec3 ms_c=vec3(-.15,30.45,.75);
  vec3 mq=(p-ms_c)/vec3(1.65,1.45,1.85);
  float clear_ms=exp(-dot(mq,mq));

  vec3 ls_beam=normalize(vec3(.52,.44,-.74));
  vec3 dp=p-vec3(-.32,30.28,.28);
  float along=dot(dp,ls_beam);
  vec3 perp=dp-ls_beam*along;
  float shaft=smoothstep(-2.6,.2,along)*smoothstep(26.,11.,along)*exp(-dot(perp,perp)/4.6);

  // Act II diagonal crepuscular god-ray shafts: one grazing the crimson bromeliad & right mossy trunk flutes,
  // one streaming diagonally across the foreground air & left lianas in trunk.jpg!
  vec3 dp2a=p-vec3(1.18,13.8,.45);
  float al2a=dot(dp2a,ls_beam);
  vec3 pp2a=dp2a-ls_beam*al2a;
  float shaft2a=smoothstep(-4.0,.5,al2a)*smoothstep(38.,22.,al2a)*exp(-dot(pp2a,pp2a)/3.4);

  vec3 dp2b=p-vec3(-1.35,14.4,1.35);
  float al2b=dot(dp2b,ls_beam);
  vec3 pp2b=dp2b-ls_beam*al2b;
  float shaft2b=smoothstep(-4.5,.5,al2b)*smoothstep(38.,22.,al2b)*exp(-dot(pp2b,pp2b)/3.0);

  // Act I dappled morning sunbeam shaft illuminating the ferns, mossy log & puddle bank!
  vec3 dp1=p-vec3(-1.25,.15,2.45);
  float al1=dot(dp1,ls_beam);
  vec3 pp1=dp1-ls_beam*al1;
  float shaft1=smoothstep(-2.0,.4,al1)*smoothstep(48.,32.,al1)*exp(-dot(pp1,pp1)/3.8);

  d*=sat(1.-1.48*max(max(under_only*max(clear_climb,clear_ms),shaft),max(max(shaft2a,shaft2b),shaft1)));
  return d;
}

float sample_canopy(vec3 p,float lod){
  vec3 u=(p-CMIN)/(CMAX-CMIN);
  float edge=min(min(u.x,u.z),1.-max(u.x,u.z));
  float surround=.52*smoothstep(.08,.22,u.y)*(1.-smoothstep(.76,.92,u.y));
  float d=mix(surround,textureLod(t_canopy,u,lod).r,smoothstep(0.,.09,edge));
  return d*smoothstep(0.,.03,u.y)*(1.-smoothstep(.945,1.,u.y));
}

float canopy_sun(vec3 p,vec3 l){
  float occ=0.,s=.42;
  // 9 exponential steps reach 43 m along sun ray (all the way through y = 20..38 m overhead canopy even from y = 0 m!),
  // while exiting early at q.y > 41.2 in Acts III-IV for zero wasted fetches!
  for(int i=0;i<9;i++){
    vec3 q=p+l*s;
    if(q.y>=CMAX.y)break;
    float ds=min(s*.45,2.6);
    occ+=sample_canopy(q,min(.25+float(i)*.48,4.))*ds;
    s*=1.78;
  }
  return exp(-occ*2.85);
}

float canopy_ao(vec3 p){
  float up1=sample_canopy(p+vec3(0.,1.8,0.),1.4);
  float up2=sample_canopy(p+vec3(0.,5.5,0.),2.7);
  float up3=sample_canopy(p+vec3(0.,12.,0.),4.0);
  float h_open=smoothstep(1.5,36.,p.y);
  return mix(.045,.95,sat(exp(-(up1*1.35+up2*1.65+up3*1.2))*(.22+.78*h_open)));
}

// Articulated Blue Morpho butterfly pose (active in Act III: 34.5..51.8 s).
void morpho_pose(float t,out vec3 pm,out mat3 bm,out float flap){
  float dt=t-44.;
  pm=vec3(.02-.28*dt+.08*sin(dt*.85),
          30.58+.14*dt+.05*sin(dt*1.6+.4),
          .62-.18*dt+.08*cos(dt*.75));
  pm+=vec3(-.443,-.13,.695)*exp(-dt*dt*.24);
  vec3 vel=vec3(-.28+.068*cos(dt*.85),.14+.08*cos(dt*1.6+.4),-.18-.06*sin(dt*.75));
  vec3 fw=normalize(vel);
  float bank=.68*exp(-dt*dt*.45)+.18*sin(dt*1.1);
  vec3 rt=normalize(cross(fw,vec3(0.,1.,0.)));
  vec3 up=cross(rt,fw);
  float cb=cos(bank),sb=sin(bank);
  vec3 r2=rt*cb+up*sb,u2=up*cb-rt*sb;
  float pitch=-.18*exp(-dt*dt*.45)+.08;
  float cp=cos(pitch),sp=sin(pitch);
  vec3 f3=fw*cp+u2*sp,u3=u2*cp-fw*sp;
  bm=mat3(r2,u3,f3);

  float glide_win=exp(-dt*dt*3.2);
  float wave=sin(dt*19.48);
  flap=mix(.18+.72*wave+.16*wave*wave,.22,glide_win);
}

// 8-shot cinematic camera choreography across 68.0 s (4 Acts, 4,080 frames @ 60 fps).
void camera(out vec3 ro,out mat3 m){
  float clock_t=shot();vec3 ta;float fov=44.,roll=0.,s;
  if(clock_t<9.){
    s=smoother(clock_t/9.);
    ro=mix(vec3(-2.12,.36,4.24),vec3(-1.76,.31,3.92),s);
    ta=mix(vec3(-1.32,.05,2.88),vec3(-1.16,.09,2.62),s);
    fov=41.;
  }else if(clock_t<16.){
    s=smoother((clock_t-9.)/7.);
    ro=mix(vec3(-1.42,.36,3.18),vec3(-1.75,1.05,3.38),s);
    ta=mix(vec3(-.85,.24,2.24),vec3(-.15,2.60,.40),s);
    fov=mix(38.,46.,s);
  }else if(clock_t<25.){
    s=smoother((clock_t-16.)/9.);
    ro=mix(vec3(-2.35,5.4,3.10),vec3(-2.25,13.6,2.90),s);
    ta=mix(vec3(.55,7.0,-.25),vec3(.65,15.3,-.45),s);
    fov=47.;roll=mix(-1.4,1.4,s);
  }else if(clock_t<34.){
    s=smoother((clock_t-25.)/9.);
    ro=mix(vec3(-1.90,16.2,2.85),vec3(-.95,27.2,2.35),s);
    ta=mix(vec3(.45,20.2,-.75),vec3(.15,29.8,-.95),s);
    fov=48.;
  }else if(clock_t<41.){
    s=smoother((clock_t-34.)/7.);
    vec3 pm;mat3 bm;float fl;
    morpho_pose(clock_t,pm,bm,fl);
    ro=mix(vec3(-.92,28.9,2.45),vec3(-.70,30.20,1.98),s);
    ta=mix(vec3(.18,29.9,-.90),pm+vec3(.08,.04,-.45),s*.85);
    fov=43.;
  }else if(clock_t<52.){
    s=smoother((clock_t-41.)/11.);
    ro=mix(vec3(-.72,30.25,2.02),vec3(-.46,30.95,1.32),s);
    ta=mix(vec3(.32,30.65,-1.45),vec3(.14,31.60,-2.25),s);
    fov=42.;roll=mix(1.,-1.2,s);
  }else if(clock_t<58.){
    s=smoother((clock_t-52.)/6.);
    ro=mix(vec3(-.20,35.4,2.35),vec3(.0,42.5,2.80),s);
    ta=mix(vec3(.65,38.0,-6.5),vec3(3.6,39.6,-32.0),s);
    fov=mix(48.,46.,s);
  }else{
    s=smoother((clock_t-58.)/10.);
    ro=mix(vec3(.0,42.5,2.80),vec3(.95,43.5,1.60),s);
    ta=mix(vec3(3.6,39.6,-32.0),vec3(4.8,40.6,-32.0),s);
    fov=46.;
  }
  LENS=tan(radians(fov)*.5);
  vec3 f=normalize(ta-ro),r=normalize(vec3(-f.z,0.,f.x)),u=cross(r,f);
  if(roll!=0.){
    float ca=cos(radians(roll)),sa=sin(radians(roll));
    vec3 nr=r*ca+u*sa;u=u*ca-r*sa;r=nr;
  }
  m=mat3(r,u,f);
}

// Photographic golden-hour Rayleigh + Mie coastal sky:
// Deep cobalt-cerulean zenith, warm apricot-gold horizon glow, smooth Mie aureole & true 0.27-deg soft solar core!
vec3 sky_radiance(vec3 rd){
  vec3 ls=sun_dir();
  float y=max(rd.y,0.),cd=dot(rd,ls),mu=sat(cd);
  // Rich deep cobalt zenith -> warm golden-peach horizon band:
  vec3 zen=vec3(.028,.115,.39),mid=vec3(.16,.30,.54),hor=vec3(.76,.56,.35);
  vec3 c=mix(hor,mid,smoothstep(0.,.22,y));
  c=mix(c,zen,pow(smoothstep(.10,.85,y),.65));
  // Warm golden-amber horizon band concentrated around the solar azimuth:
  c+=vec3(.78,.42,.14)*exp(-y*7.5)*pow(sat(.5+.5*dot(normalize(rd.xz+1e-5),normalize(ls.xz))),2.5);
  // Solar aureole.
  float ang2=max(2.-2.*cd,0.);
  c+=vec3(1.15,.64,.24)*pow(mu,6.)*.52;
  c+=vec3(2.4,1.55,.72)/(1.+ang2*140.)*.85;
  c+=vec3(6.5,4.8,2.9)/(1.+ang2*2600.);
  // Delicate 0.27-deg true angular solar disc (cos(0.27 deg) = 0.999989) melting softly into the Mie corona:
  c+=vec3(18.,14.,9.5)*smoothstep(.99982,.999985,cd);
  return c;
}
