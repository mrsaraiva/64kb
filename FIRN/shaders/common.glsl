// Shared physical world, glacier optics, camera & SDFs for #39 · FIRN.
// Units: metres, seconds. 70.0 s · 4,200 frames @ 60 fps.
layout(location=0) uniform vec4 U;          // width, height, time, flip/bloom
layout(binding=0) uniform sampler3D t_noise;
layout(binding=1) uniform sampler2D t_sky;
layout(binding=2) uniform sampler2D t_caust;
layout(binding=3) uniform sampler2D t_scene;
layout(binding=4) uniform sampler2D t_dist;
layout(binding=5) uniform sampler2D t_mist;
layout(binding=6) uniform sampler2D t_mdist;
layout(binding=7) uniform sampler2D t_comp;
layout(binding=9) uniform sampler2D t_terrain;
IO vec4 v;
IO vec4 k;

#define time U.z
const float PI=3.14159265,FAR=420.;
// Six effective visible bands (m^-1), paired around the R/G/B response peaks.
// This is an approximation to the absorption spectrum of bubbly glacier ice.
const vec3 ICE_LONG=vec3(.674,.134,.029),ICE_SHORT=vec3(.286,.054,.013);
float LENS=.5317;

float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float smoother(float x){x=sat(x);return x*x*x*(x*(x*6.-15.)+10.);}
float smin(float a,float b,float r){
  float h=sat(.5+.5*(b-a)/r);
  return mix(b,a,h)-r*h*(1.-h);
}
float smax(float a,float b,float r){return -smin(-a,-b,r);}

// Unsigned PCG permutation shared by native and WebGL.
uint pcg(uint x){x=x*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return(x>>22u)^x;}
float rnd(uint x){return float(pcg(x)>>8u)*5.9604645e-8;}
uint cell(ivec2 p){return pcg(uint(p.x)+pcg(uint(p.y)*131u));}
float vn(vec2 p){
  vec2 i=floor(p),f=p-i;f*=f*f*(f*(f*6.-15.)+10.);
  ivec2 q=ivec2(i);
  return mix(mix(rnd(cell(q)),rnd(cell(q+ivec2(1,0))),f.x),
             mix(rnd(cell(q+ivec2(0,1))),rnd(cell(q+ivec2(1,1))),f.x),f.y);
}

vec3 beer_ice(float d){d=max(d,0.);return .5*(exp(-ICE_LONG*d)+exp(-ICE_SHORT*d));}
float hg_phase(float mu,float g){
  float g2=g*g;
  return (1.-g2)/(4.*PI*pow(max(1.+g2-2.*g*mu,1e-4),1.5));
}

// Equirectangular sky dome UV (always sampled via textureLod to avoid atan seam derivatives).
vec2 sky_uv(vec3 d){
  d=normalize(d);
  return vec2(atan(d.x,d.z)*(.5/PI)+.5,asin(clamp(d.y,-1.,1.))/PI+.5);
}
vec3 sample_sky(vec3 d,float lod){return textureLod(t_sky,sky_uv(d),lod).rgb;}

// Solar & nocturnal progression: low cross-lighting Arctic golden sun in Act I -> twilight -> polar night in Act IV.
vec3 sun_dir(){
  float el=mix(.23,-.15,smoother((time-13.)/28.));
  float az=-.83+.15*sat(time/30.);
  return normalize(vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el)));
}
float day_gain(){return 1.-smoother((time-15.)/25.);}
float aurora_gain(){
  float g=smoother((time-45.)/8.);
  for(int i=0;i<FLARES;i++){
    float x=time-FLARE[i].x;
    if(x>0.)g+=FLARE[i].z*.34*(x<.8?smoother(x/.8):exp(-(x-.8)/3.4));
  }
  return g;
}

float exposure(){
  return .48+.075*smoother(time/16.)+.99*smoother((time-16.)/16.)
        +.335*smoother((time-32.)/20.)+.07*smoother((time-52.)/8.);
}

// --- Unified 3D Glacier Coordinates ---
float stream_x(float z){
  float t=1.-smoothstep(-4.2,.4,z);
  return t*(.58*sin(z*.15+.5)+.22*sin(z*.33));
}
vec3 moulin_axis(float y){
  float h=clamp(20.-y,0.,20.);
  float r=1.85*smoothstep(0.,4.0,h)*(1.-smoothstep(13.5,19.6,h));
  float a=h*.36;
  return vec3(r*sin(a),y,r*(1.-cos(a)));
}
float moulin_rad(float y,float phi){
  float h=clamp(20.-y,0.,20.);
  float r=3.20+1.55*smoothstep(17.2,20.6,y)+.95*(1.-smoothstep(1.6,5.4,y))+.30*sin(h*.72);
  float ca=phi-(-1.35+h*.38);
  float chute=.62*exp(-sq(atan(sin(ca),cos(ca))/.44));
  return r+chute+.24*sin(6.*phi+h*.85)+.13*sin(11.*phi-h*1.25);
}
float cave_x(float z){
  float u=clamp(z,0.,72.)*(2.*PI/72.);
  return 2.65*sin(u)+1.0*sin(2.*u);
}
vec2 cave_dims(float z){
  float cup1=exp(-sq((z-21.5)/5.0)),cup2=exp(-sq((z-43.0)/4.6));
  float flare=smoother((z-55.)/18.);
  float w=4.35+.82*sin(z*.18)+1.35*exp(-sq((z-35.5)/6.5));
  float h=4.65+.62*sin(z*.15+.7)+2.55*cup1+2.25*cup2;
  w=mix(w,5.55,flare);
  h=mix(h,5.25,flare);
  return vec2(w,h);
}

// Hero Minnaert drop world XZ coordinates matching EV_DROP slots 0..3.
vec2 drop_xz(int slot){
  float z=slot==0?14.5:(slot==1?22.8:(slot==2?39.5:48.5));
  float off=slot==0?.42:(slot==1?-.24:(slot==2?-.42:.24));
  return vec2(cave_x(z)+off,z);
}

// Random-access bilinear noise. Remap the cell fraction for C1 interpolation.
float noise2(vec2 p){
  vec2 f=fract(p);
  vec3 texel=vec3(floor(p)+f*f*(3.-2.*f)+.5,.5);
  return textureLod(t_noise,texel/float(textureSize(t_noise,0).x),0.).g;
}
// Analytical meltwater elevation eta(q) — shared by caustics.frag AND per-pixel reflections.
float waves(vec2 q,float drops_on,float span){
  vec2 f1=q*vec2(1.75,2.15)-vec2(.25,time*2.2);
  vec2 f2=q*vec2(2.75,1.85)+vec2(time*.60,-time*1.75);
  vec2 f3=q*vec2(4.30,3.50)-vec2(time*.95,time*2.7);
  float w=.017*sin(f1.x+1.5*vn(f1*.42))+.013*sin(f1.y*1.35+1.3*vn(f2*.48))
         +.008*sin(f2.x*1.85-f2.y*1.25)+.0045*sin(f3.x+f3.y);
  if(drops_on>.5){
    for(int i=0;i<DROPS;i++){
      float dt=time-DROP[i].x;
      if(dt>0.&&dt<3.6){
        float r=length(q-drop_xz(int(DROP[i].y)));
        float front=dt*1.65;
        float env=exp(-abs(r-front)*3.2)*exp(-dt*.85)*smoothstep(0.,.04,dt)*(1.-smoothstep(2.7,3.6,dt))/(1.+.45*r);
        w+=.020*DROP[i].z*sin((r-front)*22.)*env;
      }
    }
  }
  // Oblique deep-water components and gravity-capillary ripples.
  vec2 k=vec2(5.46,8.27);
  float amp=.0023;
  for(int i=0;i<5;i++){
    float freq=length(k);
    float omega=sqrt(freq*(9.81+.000074*freq*freq));
    w+=amp*(1.-smoothstep(.6,3.,freq*span))*sin(dot(k,q)-omega*time+2.8*noise2(q*.64+float(i)));
    k=mat2(-.47,1.71,-1.71,-.47)*k;
    amp*=.43;
  }
  return w;
}



float water_eta(vec2 q,float drops_on){return waves(q,drops_on,.14);}
vec2 waterSlope(vec2 q,float span){
  vec2 d=vec2(clamp(.32*span,.006,.087),0.);
  return vec2(waves(q+d,1.,span)-waves(q-d,1.,span),
              waves(q+d.yx,1.,span)-waves(q-d.yx,1.,span))/(2.*d.x);
}
float ridge(float a){return 1.-abs(a*2.-1.);}
float schlick(float nv,float f0){return f0+(1.-f0)*pow(1.-sat(nv),5.);}
// Trowbridge-Reitz D and height-correlated Smith visibility, including N.L.
float ggx(vec3 n,vec3 eye,vec3 l,float alpha,float f0){
  vec3 h=normalize(eye+l);
  float nl=sat(dot(n,l)),nv=max(dot(n,eye),.001);
  float a2=alpha*alpha,dd=1.+sq(sat(dot(n,h)))*(a2-1.);
  float vis=.5/max(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2),.001);
  return nl*schlick(dot(eye,h),f0)*vis*a2/(PI*dd*dd);
}
// Thin-sheet quadrature in range instead of altitude. Each folded sheet
// intersects the view ray at a known horizontal range (km). Integrate its
// thickness analytically by widening the altitude profiles. The field leans
// toward magnetic zenith, so striations share a vanishing point.
vec3 eval_aurora(vec3 d,float gain){
  if(gain<.001||d.y<.038)return vec3(0.);
  float slope=d.y/max(.018,length(d.xz));
  float az=atan(d.x-.085*d.y,d.z-.19*d.y);
  vec3 emission=vec3(0.);
  for(int i=0;i<3;i++){
    float j=float(i);
    float a=az+j*5.218+time*(.015-.004*j);
    float t=time*.092+7.4*j;
    float bend=.039*sin(a*8.+t)+.016*sin(a*21.-t)+.005*sin(55.*a-t);
    float u=a+bend;
    float range=272.+142.*j+78.*sin(4.*u-t*.47)+45.*cos(11.*u+t)
               +24.*sin(23.*u-.24*t)+16.*(noise2(vec2(57.*u,t))-.5);
    float h=slope*range;
    h+=range*range/(12742.+2.*h);
    float fold=sq(.5+.5*sin(8.*u+t*.67));
    float rays=.45*noise2(vec2(a*83.,t))+.33*noise2(vec2(a*212.,t*1.67))
              +.22*noise2(vec2(a*428.,t*.88));
    float arc=.13+.87*noise2(vec2(u*7.2,t*.31));
    float envelope=(.16+fold*.73+arc)*arc*(.34+2.45*sq(rays));
    float green=smoothstep(97.-j*3.,111.+j*3.,h)*exp(-max(0.,h-112.)/37.);
    float red=smoothstep(149.,219.,h)*exp(-max(0.,h-216.)/64.);
    float violet=exp(-sq((h-103.)/(6.+j*2.)));
    // O I 557.7 and 630.0 nm, N2+ 427.8 nm, mapped to display primaries.
    vec3 rgb=green*vec3(.032,1.,.39)+red*vec3(.27,.022,.12)+violet*vec3(.132,.057,.34);
    emission+=rgb*envelope*exp(-.0022*range);
  }
  return emission*gain*.43;
}

vec3 north_light(vec3 d){
  float y=max(0.,d.y);
  return vec3(.0007,.0018,.0085)+vec3(.021,.059,.137)*exp(-y*6.8)
        +vec3(.092,.054,.045)*exp(-y*16.);
}

vec2 wind(vec2 q){return mat2(.86,-.51,.51,.86)*q;}
float sastrugi(vec2 q){
  vec2 w=wind(q);
  w.y+=1.35*noise2(w*vec2(.11,.29))+.21*noise2(w*vec2(.49,.82)+11.);
  float r=ridge(noise2(w*vec2(.105,.45)));
  float f=ridge(noise2(w*vec2(.34,1.34)+15.));
  float g=ridge(noise2(w*vec2(.92,3.9)+27.));
  return .42*r*r+.19*f*f+(.026+.052*f)*g-.24;
}

// Smooth macro plateau level (keeps >= 5.5 m of blue ice over cupolas so skylights glow vivid cyan instead of white!).
float plateau_base(vec2 q){
  float cup=3.1*exp(-sq((q.y-21.5)/6.2))*exp(-sq((q.x-cave_x(21.5))/5.8))
           +2.9*exp(-sq((q.y-43.0)/5.8))*exp(-sq((q.x-cave_x(43.0))/5.8));
  return 20.0+.65*sin(q.x*.06+.4)+.40*cos(q.y*.05)-cup-2.1*smoother((q.y-46.)/28.);
}

// Glacier upper plateau roof height (~20 m).
float firnHeight(vec2 q){
  float base=plateau_base(q);
  float snow=sastrugi(q);
  if(q.y>7.)return base+snow;
  float u=q.x-stream_x(q.y);
  float w=1.18+.18*sin(q.y*.26+1.1)+.23*(noise2(vec2(q.y*.22,4.2))-.5);
  float sw=abs(u)+.27*(noise2(q*vec2(.82,.50))-.5)+.14*(noise2(q*vec2(2.4,1.65)+19.3)-.5)+.05*(noise2(q*6.2+41.7)-.5);
  float wall=(1.-smoothstep(.70,1.46,sw/w))*(1.-smoothstep(1.,5.,q.y));
  float u_th=u-.26*sin(q.y*.29+.7)-.25*(noise2(vec2(q.y*.38,9.1))-.5);
  float thal=(.58+.38*noise2(vec2(q.y*.34,2.7)))*exp(-sq(u_th)/.34);
  float trench=(wall*.94+thal)*(1.-smoothstep(-1.,2.8,q.y));
  float apron=1.95*smoothstep(-5.6,-2.9,q.y)*(1.-smoothstep(.75,1.75,abs(u)))*(1.-smoothstep(-1.,3.,q.y));
  return base+snow*(1.-.83*wall)-trench-3.1*exp(-dot(q,q)/7.8)-apron;
}

// World-space caches of static fields. Crossfade into the analytic
// continuation before the last texel, independent of the viewpoint.
float cacheWeight(vec2 uv){
#ifdef NO_TERRAIN
  return 0.;
#endif
  vec2 e=abs(uv-.5);
  return 1.-smoothstep(.45,.498,max(e.x,e.y));
}
vec2 roofUV(vec2 q){return (q+vec2(23.,38.))/vec2(46.,56.);}
float roof_y(vec2 q){
  vec2 uv=roofUV(q);
  float f=cacheWeight(uv);
  float h=20.+textureLod(t_terrain,uv,0.).x;
  if(f==1.)return h;
  return mix(firnHeight(q),h,f);
}

// Cut the bank back locally at the water line. Its top remains an overhang.
float mill(vec3 p){
  if(p.z>-3.||p.y<18.||abs(p.x)>2.6)return 0.;
  float u=p.x-stream_x(p.z);
  float z=p.y-plateau_base(vec2(stream_x(p.z),p.z))+.62+.22*smoothstep(-22.,-2.8,p.z);
  return (.16+.26*noise2(p.xz*vec2(2.,.82)))*exp(-sq((z-.032)*8.))*
         smoothstep(.54,1.,abs(u))*(1.-smoothstep(-5.,-3.,p.z));
}

// Folded annual summer dust varves & volcanic tephra strata across the 3D glacier mass.
vec2 strata_field(vec3 p){
  vec4 nz=textureLod(t_noise,p*vec3(.032,.048,.026),0.);
  vec4 nf=textureLod(t_noise,p*.13,0.);
  float shear=3.2*exp(-max(p.y,0.)*.18)*sin(p.z*.10+1.1);
  float psi=p.y+.82*sin(p.z*.19+p.x*.27)+.67*sin(p.x*.28-p.z*.08)+shear*.56+.38*(nz.b-.5)+.055*(nf.b-.5);
  float ash=mod(psi+1.75,3.6)-1.8;
  float year=mod(psi,.49)-.245;
  float dust=.72*exp(-sq(ash/.044))+.35*exp(-sq((ash-.085)/.018))+.24*exp(-sq(year/.015));
  return vec2(dust*(.36+1.18*nf.a),psi);
}

// Calved grounded ice blocks (bergy bits) resting in the proglacial lagoon outside the portal (z > 74 m).
float bergy_sdf(vec3 p){
  float bounds=max(max(76.-p.z,p.z-117.),max(abs(p.x)-18.,p.y-2.4));
  if(bounds>1.)return bounds;
  // The negative-X cluster ends below z=94.3 and the positive cluster
  // starts beyond z=95. Empty space between them is safe to skip.
  float clearLeft=max(max(p.x+2.38,p.z-94.3),76.-p.z);
  float clearRight=max(max(2.38-p.x,95.-p.z),p.z-117.);
  float room=min(clearLeft,clearRight);
  if(room>.45)return room;
  float d=8.;
  vec4 nw=textureLod(t_noise,p*vec3(.36,.67,.39),0.);
  float cut=.18*exp(-sq((p.y-.082)/.135));
  for(int i=0;i<6;i++){
    float fi=float(i);
    float side=i<3?-1.:1.;
    float bx=side*(5.1+4.0*mod(fi,3.)+1.45*sin(fi*2.1));
    float bz=77.5+7.0*fi+1.8*cos(fi*1.7)+(i==1?7.:0.);
    vec3 q=p-vec3(bx,.26,bz);
    // Each clipped block fits inside a horizontal cylinder. Outside
    // that bound use a lower distance estimate, never a hit candidate.
    float bound=length(q.xz)-2.68;
    if(bound>.35){d=min(d,bound);continue;}
    float a=fi*1.1+.4,ca=cos(a),sa=sin(a);
    q.xz=mat2(ca,sa,-sa,ca)*q.xz;
    q.xz+=(nw.ba-.5)*.14;
    q.y+=.09*(nw.r-.68)+.055*(nw.b-.5);
    vec3 rad=vec3(1.23+.39*mod(fi,2.),.97+.49*sin(fi*1.9+.5),1.54+.32*cos(fi));
    vec3 b=abs(q)-rad;
    float box=max(max(b.x,b.z),b.y);
    box=max(box,dot(q,vec3(.63,.74,.24))-rad.y*.77);
    box=max(box,dot(q,vec3(-.42,.79,-.45))-rad.y*1.08);
    box=max(box,dot(q,vec3(-.86,.29,.42))-rad.x*.91);
    box=max(box,dot(q,vec3(.24,.49,-.83))-rad.z*.83);
    box=max(box,dot(q,vec3(-.13,.96,.24))-rad.y*.85);
    // The two walls of an open crevasse diverge toward the crown.
    float slit=abs(q.x+.38*q.z-.14*q.y+.21)-.18*q.y+.018;
    box=max(box,-slit);
    d=min(d,box);
  }
  return mix(d+cut-.055,bounds,smoothstep(0.,1.,bounds));
}

// Signed distance to the entire 3D solid glacier ice mass (< 0 inside ice, > 0 in air/water).
float glacier_sdf(vec3 p,float detail){
  float berg=bergy_sdf(p);
  if(p.z>80.)return min(berg,p.z-76.);

  float ry=p.y>14.8?roof_y(p.xz):19.5;
  float d_top=p.y-ry+mill(p);
  float term_z=p.z>67.?72.5+2.0*sin(p.x*.12)+1.0*cos(p.x*.31+.6)+.07*(p.y-6.)
              +.55*(vn(vec2(p.x*.42,p.y*.20))-.5):74.;
  float d_front=p.z-term_z;
  float d_ice=smax(d_top,d_front,.48);

  // 1. Helical moulin shaft void (exact bound: for p.z >= 13.5, moulin is > 6 m outside cave smin radius 1.35!).
  float d_void=99.;
  if(p.z<13.5&&p.z> -7.){
    vec3 mc=moulin_axis(p.y);
    vec2 md=p.xz-mc.xz;
    float phi=atan(md.x,md.y);
    float mr=moulin_rad(p.y,phi);
    d_void=smax(length(md)-mr,-1.5-p.y,1.2);
  }

  // 2. Englacial vaulted cathedral cave void (exact bound: for p.y >= 11.5, tube > +4 m outside moulin smin radius 1.35!).
  if(p.y<11.5&&p.z>-5.5){
    vec2 cd=cave_dims(p.z);
    float warp=.38*sin(p.y*.58+p.z*.11)+.24*cos(p.x*.45-p.z*.09);
    float dx=p.x-cave_x(p.z)+warp;
    float qx=abs(dx)/cd.x+.15*sq(sat(p.y/cd.y));
    float qy=(p.y-.22*cd.y)/(.78*cd.y);
    float tube=(sqrt(qx*qx+max(qy,0.)*max(qy,0.)+.22*min(qy,0.)*min(qy,0.))-1.)*min(cd.x,.78*cd.y);
    tube=smax(tube,-2.2-p.z,1.2);
    d_void=smin(d_void,tube,1.35);
  }

  d_ice=smax(d_ice,-d_void,.42);

  // 3. Translucent sculpted ice fin / buttress pillar inside the cave around z = 35.5 m!
  if(abs(p.z-35.5)<9.&&p.y<10.){
    vec3 fp=p-vec3(cave_x(35.5)+1.30,2.4,35.5);
    fp.x+=.30*sin(p.y*.75)+.24*sin(p.z*.85);
    vec2 e=vec2(fp.x/.48,fp.z/2.25);
    float fin=(length(e)-1.)*.48;
    fin=max(fin,max(abs(fp.z)-4.1,p.y-7.6));
    d_ice=smin(d_ice,fin,.62);
  }

  // Evaluate the bounded displacement only near the glacier surface.
  if(detail>0.&&abs(d_ice)<.85){
    float sub=1.-smoothstep(ry-.65,ry-.12,p.y);
    vec4 n1=textureLod(t_noise,p*vec3(.23,.28,.172),0.),n2=textureLod(t_noise,p*vec3(.52,.63,.435)+.37,0.);
    float sc=(.25*(n1.r-.70)+.087*(n2.r-.68)+.162*(n1.b-.5))*sub;
    sc+=sub*.042*(textureLod(t_noise,p*1.32,0.).r-.67);
    float snow_grain=(.030*(n2.b-.5)+.012*(n2.a-.5))*(1.-sub);
    if(p.y>17.2&&p.z<2.5){
      float wy0=plateau_base(vec2(stream_x(p.z),p.z))-.68;
      float rim_band=exp(-sq((p.y-wy0)/.24))*(1.-smoothstep(1.05,2.1,abs(p.x-stream_x(p.z))));
      snow_grain+=rim_band*(.055*(n1.r-.42)+.018*(n2.a-.5));
    }
    d_ice+=detail*(sc+snow_grain)*(1.-smoothstep(.36,.85,abs(d_ice)));
  }

  return min(d_ice,berg);
}

// Subglacial dark rock/moraine bed height — organic curving lagoon shoreline coves out to horizon (no straight rails!).
float bedHeight(vec2 q){
  float inner=0.;
  if(q.y<76.){
    // Smooth circular plunge basin under the moulin (z <= 2) flowing seamlessly into cave stream banks (zero step walls!)
    float basin=smoothstep(-1.5,5.5,q.y);
    float bank=abs(q.x-cave_x(q.y))-(3.70+.72*sin(q.y*.22)+.26*sin(q.y*.91));
    float h=mix(-2.4,-.38+.58*smoothstep(-.9,1.8,bank),basin);
    float cob=.10*vn(q*1.9)+.045*vn(q*5.4);
    float grooves=.077*noise2(q*vec2(1.9,.75))+.036*noise2(q*5.8);
    inner=h+(grooves+.085*(noise2(q*.67)-.5))*(1.-smoothstep(-.32,-.08,h))*basin+
          cob*smoothstep(-.35,.15,h)*basin;
    if(q.y<68.)return inner;
  }
  // Outside portal (z >= 72): wide open proglacial lagoon with organic receding moraine peninsulas near the cave mouth
  float spread=5.5+.62*(q.y-72.)+4.5*(vn(q*.055)-.35)+2.2*(vn(q*.14+7.)-.5);
  float shore=abs(q.x)-spread;
  // Submerge distant gravel bars smoothly so the lagoon opens into a wide fjord toward the mountains!
  float fade_far=1.-smoother((q.y-102.)/38.);
  float h=mix(-1.86,.24,smoothstep(-5.,3.4,shore)*fade_far);
  float cob=.09*vn(q*1.8)+.04*vn(q*5.2);
  return mix(inner,h+cob*smoothstep(-.30,.15,h),smoothstep(68.,76.,q.y));
}

// Meltwater surface height: gentle downstream slope + V-notched horseshoe waterfall rollover into the moulin throat!
float channelHeight(vec3 p){
  if(p.z>1.||p.z< -60.)return 0.;
  float u=p.x-stream_x(p.z);
  float draw=.22*smoothstep(-22.,-2.8,p.z);
  float lip=max(0.,p.z+4.64+.34*u*u+.074*noise2(p.xz*2.8));
  float side=23.*smoothstep(1.55,2.56,abs(u));
  float upper=plateau_base(vec2(stream_x(p.z),p.z))-.62-draw-1.16*lip*lip-side;
  return max(upper,0.);
}

vec2 bedUV(vec2 q){return (q+vec2(18.,6.))/vec2(36.,100.);}
float bed_y(vec2 q){
  vec2 uv=bedUV(q);
  float f=cacheWeight(uv);
  float h=textureLod(t_terrain,uv,0.).y;
  if(f==1.)return h;
  return mix(bedHeight(q),h,f);
}
float water_y(vec3 p){
  if(p.z>1.||abs(p.x)>3.5)return 0.;
  vec2 uv=roofUV(p.xz);
  float f=cacheWeight(uv);
  float h=max(0.,20.+textureLod(t_terrain,uv,0.).z);
  if(f==1.)return h;
  return mix(channelHeight(p),h,f);
}

// One flight. All passes use the same optical centre, lens and attitude.
// Integral of a smoothstep velocity ramp, with no stop at segment joins.
float ramp(float x,float width){
  float u=sat(x/width);
  return width*u*u*u*(1.-.5*u)+max(x-width,0.);
}
void camera(out vec3 ro,out mat3 m){
  float t=time;
  float bend=smoother((t-8.)/7.);
  float z=-34.+2.48*(t-ramp(t-10.7,4.2));
  float sx=stream_x(z);
  vec3 start=vec3(sx+mix(-1.43,-.23,bend),plateau_base(vec2(sx,z))+1.32-.65*bend,z);
  float y=20.95-1.28*(ramp(t-14.,3.)-ramp(t-29.,3.));
  float theta=1.12+.34*(20.-y);
  vec3 plunge=moulin_axis(y)+vec3(sin(theta),0.,cos(theta))*.82;
  ro=mix(start,plunge,smoother((t-13.2)/5.2));
  float cruise=ramp(t-29.8,3.);
  float cz=2.06*cruise+1.64*ramp(t-40.,5.)-3.7*ramp(t-50.2,6.3);
  // Ease into the portal without clipping the side wall at the final bend.
  float emergence=smoother((t-50.)/7.);
  cz=mix(cz,65.6+smoother((t-57.)/13.),emergence);
  float across=smoother((t-40.)/5.);
  vec3 cave=vec3(cave_x(cz)-.95-.47*across,1.68-.26*across,cz);
  cave.xy=mix(cave.xy,vec2(-.20+.28*smoother((t-57.)/13.),1.58),emergence);
  float vault=smoother((t-28.7)/4.);
  ro=mix(ro,cave,vault);

  // Specify yaw independently of pitch, even when looking down the bore.
  float yaw=atan(stream_x(z+14.)+.28-start.x,14.);
  float pitch=mix(-.16,-1.22,smoother((t-9.6)/6.7));
  yaw=mix(yaw,.33*sin((t-15.)*.52),smoother((t-10.)/5.));
  pitch+=.09*sin((t-16.)*.55)*smoother((t-16.)/3.);
  float turn=smoother((t-25.6)/6.55);
  float heading=atan(cave_x(cz+13.)+.56-cave.x,13.);
  yaw=mix(yaw,mix(heading,.009,emergence),turn);
  pitch=mix(pitch,.106-.037*across+.043*emergence,turn);
  float roll=.14*sin((t-16.)*.55)*smoother((t-13.)/5.)*(1.-turn);
  float fov=45.+19.*bend-8.*turn-8.*across+13.*emergence;
  LENS=tan(radians(fov)*.5);
  vec3 f=vec3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
  vec3 r=vec3(-cos(yaw),0.,sin(yaw)),u=cross(r,f);
  m=mat3(r*cos(roll)+u*sin(roll),u*cos(roll)-r*sin(roll),f);
}

vec3 ray(mat3 m,vec2 uv){
  vec2 p=(uv*2.-1.)*LENS*vec2(U.x/U.y,1.);
  return normalize(m*vec3(p,1.));
}
vec2 project(mat3 m,vec3 d){
  d=d*m;
  return d.xy/(max(d.z,.01)*LENS*vec2(U.x/U.y,1.))*.5+.5;
}

// Three angular relief maps with oblique spurs that branch below each crest.
// Differentiate the sloping snow fields to light their east and west faces.
float massif(vec2 q,float span){
  float a=.53,v=0.;
  for(int i=0;i<7;i++){
    v+=a*mix(ridge(noise2(q)),.62,smoothstep(.25,1.1,span));
    span*=2.03;
    q=mat2(1.84,-.86,.86,1.84)*q+13.18;
    a*=.51;
  }
  return v;
}
vec3 mountains(vec3 rd,vec3 sky_c,float EX){
  if(rd.y>.235||rd.y<-.06)return sky_c;
  float a=atan(rd.x,rd.z),y=rd.y;
  float day=day_gain(),px=LENS/U.y;
  vec3 c=sky_c;
  for(int i=0;i<3;i++){
    float j=float(i),seed=1.72+14.63*j,sc=(.164-.049*j)*mix(.70,1.,day);
    float top=sc*(.03+massif(vec2(a*(4.5+1.3*j)+seed,seed),px*11.));
    top*=.68+.39*noise2(vec2(a*2.5+3.13*j,3.2));
    top*=mix(.54+.46*smoothstep(.04,.5,abs(a+.12)),1.,day);
    float h=top-y;
    if(h< -px)continue;
    vec2 q=vec2(a*8.,y*5.)+seed;
    q.x+=.22*noise2(q*2.)+.28*sin(q.y*3.);
    float e=max(.008,px*9.);
    float slope=(massif(q+vec2(e,0.),px*21.)-massif(q-vec2(e,0.),px*21.))/e;
    float strata=ridge(noise2(vec2(q.x*4.,q.y*36.+q.x*8.+1.2*sin(q.x*2.))));
    float snow=smoothstep(.05,.54,.66-.13*abs(slope)+.32*strata-.72*h/sc);
    float sunny=smoothstep(-1.8,2.1,slope+.62*sin(q.x*5.));
    vec3 rock=mix(vec3(.055,.048,.058),vec3(.85,.93,1.),snow);
    vec3 mc=rock*mix(vec3(.22,.38,.78),vec3(3.95,2.72,1.76),sunny);
    vec3 night=rock*vec3(.013,.026,.049)*(.18+.78*sunny);
    mc=mix(night,mc,day);
    vec3 air=mix(vec3(.026,.062,.112),vec3(1.3,1.55,2.1),day);
    float haze=(.71-.21*j)*exp(-max(y,0.)*5.5)*mix(.28,1.,day);
    haze+=(1.-day)*(.1+.12*noise2(vec2(a*8.,seed)))*exp(-max(y,0.)*72.);
    haze=mix(haze,.83,day*(1.-smoothstep(-.024,.018,y)));
    c=mix(c,mix(mc,air,haze)*EX,smoothstep(-px,px,h));
  }
  return c;
}

