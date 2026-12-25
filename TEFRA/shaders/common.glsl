// The scene, shared by every pass. Units: metres, seconds, kelvin, cd/m^2.
layout(location=0) uniform vec4 U;          // width, height, time, flip
layout(binding=0) uniform sampler3D t_noise;
layout(binding=1) uniform sampler2D t_state;
layout(binding=2) uniform sampler2D t_light;
layout(binding=3) uniform sampler2D t_scene;
layout(binding=4) uniform sampler2D t_dist;
layout(binding=5) uniform sampler2D t_plume;
layout(binding=6) uniform sampler2D t_pdist;
layout(binding=7) uniform sampler2D t_comp;
layout(binding=9) uniform sampler2D t_glow;
IO vec4 v;
IO vec4 k;

#define time U.z
const float PI=3.14159265,FAR=900.;
const float GLOW=.4;                        // octaves between two heights of t_glow
const float VENT[7]=float[7](14.,22.,34.,45.,38.,24.,16.);
float LENS=.5095;

float sat(float x){return clamp(x,0.,1.);}
float smoother(float x){x=sat(x);return x*x*x*(x*(x*6.-15.)+10.);}

// Field square for the current shot: center x, center z, side length (m).
vec3 domain(){
  if(time>=7.&&time<12.)return vec3(3.1,8.,32.);
  if(time>=58.)return vec3(-85.,2.,128.);
  return vec3(0.,0.,256.);
}

// Integer hash: the same bits on every GPU.
uint pcg(uint x){x=x*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return(x>>22u)^x;}
float rnd(uint x){return float(pcg(x)>>8u)*5.9604645e-8;}
uint cell(ivec2 p){return pcg(uint(p.x)+pcg(uint(p.y)));}
float vn(vec2 p){
  vec2 i=floor(p),f=p-i;f*=f*f*(f*(f*6.-15.)+10.);
  ivec2 q=ivec2(i);
  return mix(mix(rnd(cell(q)),rnd(cell(q+ivec2(1,0))),f.x),
             mix(rnd(cell(q+ivec2(0,1))),rnd(cell(q+ivec2(1,1))),f.x),f.y);
}

// Black body as linear sRGB luminance, fitted to Planck and the CIE curves.
vec3 lava(float T){
  float u=1000./T,r=exp((.40845*u-23.65742)*u+25.70635);
  return r*vec3(1.,max((.24498*u-.72003)*u+.50639,0.),0.);
}
float cool(float T0,float rate,float age){return pow(1./(T0*T0*T0)+rate*age,-1./3.);}

// Fixed film exposure curve across all 9 shots (PLAN.md EV table, tuned to avoid clipping).
float film_ev(){
  if(time<7.)return mix(-1.1,-.1,sat(time/7.));
  if(time<12.)return mix(1.2,6.2,sat((time-7.)/5.));
  if(time<20.)return mix(6.2,10.5,sat((time-12.)/3.));
  if(time<26.)return 11.5;
  if(time<32.)return 10.6;
  if(time<40.)return 10.;
  if(time<52.)return time<44.?mix(10.,9.75,sat((time-40.)/4.)):mix(9.75,9.5,sat((time-44.)/8.));
  if(time<58.)return mix(9.6,7.1,sat((time-52.)/6.));
  return mix(5.8,4.5,sat((time-58.)/3.5));
}
float exposure(){
  return .18/(.125*exp2(film_ev()-1.6));
}
// Sky and ambient daylight progression: nautical night (-10 deg) -> twilight (44 s) -> blue hour (-4 deg).
// Normalized to 1.0 at 44 s so Shot 7 keeps its exact lookdev balance.
float sky_gain(){
  if(time<12.)return mix(.0009,.018,smoother(time/12.));
  if(time<40.)return mix(.035,1.,smoother((time-12.)/24.));
  if(time<52.)return 1.;
  if(time<58.)return mix(1.,.30,smoother((time-52.)/6.));
  return mix(.24,.15,sat((time-58.)/5.));
}

vec3 ray(mat3 m,vec2 uv){
  vec2 p=(uv*2.-1.)*LENS*vec2(U.x/U.y,1);
  return normalize(m*vec3(p,1));
}
vec2 project(mat3 m,vec3 d){
  d=d*m;
  return d.xy/(max(d.z,.01)*LENS*vec2(U.x/U.y,1))*.5+.5;
}

float seg(vec2 p,vec2 a,vec2 b){
  vec2 e=b-a,w=p-a;
  return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.));
}
// Signed distance to the five 14 m lava channels spelling TEFRA around (-85, 2).
float title_sdf(vec2 q){
  vec2 p=vec2(q.x+85.,2.-q.y);
  if(abs(p.x)>48.||abs(p.y)>11.)return 99.;
  p+=.20*(vec2(vn(q*.9),vn(q*.9+13.))-.5)+.07*(vec2(vn(q*2.8),vn(q*2.8+29.))-.5);
  int k=clamp(int(floor((p.x+42.)/16.8)),0,4);
  vec2 g=vec2(p.x-(-33.6+float(k)*16.8),p.y);
  float d=99.;
  if(k==0){
    d=min(seg(g,vec2(-5.1,6.4),vec2(5.1,6.4)),seg(g,vec2(0,-6.6),vec2(0,6.4)));
  }else if(k==1){
    d=min(min(seg(g,vec2(-4.5,-6.6),vec2(-4.5,6.4)),seg(g,vec2(-4.5,6.4),vec2(4.5,6.4))),
          min(seg(g,vec2(-4.5,.1),vec2(3.3,.1)),seg(g,vec2(-4.5,-6.6),vec2(4.7,-6.6))));
  }else if(k==2){
    d=min(seg(g,vec2(-4.5,-6.6),vec2(-4.5,6.4)),
          min(seg(g,vec2(-4.5,6.4),vec2(4.5,6.4)),seg(g,vec2(-4.5,.1),vec2(3.3,.1))));
  }else if(k==3){
    d=min(seg(g,vec2(-4.5,-6.6),vec2(-4.5,6.4)),
          min(seg(g,vec2(-4.5,6.4),vec2(.9,6.4)),seg(g,vec2(-4.5,.2),vec2(.9,.2))));
    if(g.x>.9)d=min(d,abs(length(g-vec2(.9,3.3))-3.1));
    d=min(d,seg(g,vec2(.3,.2),vec2(4.7,-6.6)));
  }else{
    d=min(min(seg(g,vec2(-5.1,-6.6),vec2(-.25,6.5)),seg(g,vec2(5.1,-6.6),vec2(.25,6.5))),
          min(seg(g,vec2(-.25,6.5),vec2(.25,6.5)),seg(g,vec2(-3.,-1.6),vec2(3.,-1.6))));
  }
  return d-1.12;
}

// Eruption.
float energy(float t){return smoothstep(12.,15.,t)*(1.-smoothstep(52.,57.5,t));}
float fissure(float z){return 5.*sin(z/37.)+2.*sin(z/13.+1.);}
float vent_height(int i,float t){
  float h=energy(t)*VENT[i]*(.78+.22*vn(vec2(.9*t,i*17)));
  for(int e=0;e<BURSTS;e++){
    vec3 b=BURST[e];float x=t-b.x;
    if(x>0.&&(b.y==7.||int(b.y)==i))
      h+=b.z*(b.y==7.?.4+VENT[i]/75.:1.)*(x<.8?smoother(x/.8):exp(-(x-.8)/1.6));
  }
  return h;
}
float shield(float d){return 7.*exp(-d*d/1500.);}

// Where the lava is. x: metres outside the fissure edge, y: reach of the flow
// on this side, z: seconds since this part opened, w: the long tongue's channel.
vec4 flow(vec2 q){
  float d=q.x-fissure(q.y),z=abs(q.y);
  if(abs(d)>66.||z>96.)return vec4(abs(d),0,0,0);
  // Pre-rupture hairline crack (Act I: 3.2 - 12 s) warms and widens around z = -6..22.
  float crack=smoothstep(3.0,9.0,time)*(1.-smoothstep(11.8,13.,time));
  float pre_len=smoothstep(0.,4.,14.+18.*smoothstep(3.5,11.8,time)-abs(q.y-7.));
  float wob=d+.16*(vn(vec2(q.y*1.6,5.))-.5)*crack*smoothstep(0.,2.5,abs(q.y-7.8));
  float front=time>=12.?90.*(1.-exp(-(time-12.)/2.2)):0.;
  float open=time>=12.?smoothstep(0.,6.,front-z):0.;
  float close=1.-.75*smoothstep(52.,57.5,time);
  float age=time>=12.?max(time-12.+2.2*log(max(1.-(z+3.)/90.,1e-3)),0.):0.;
  // Flow stops spreading once vents shut down at 52 s, keeping the west title plain untouched.
  float spread_age=min(age,40.+2.*smoothstep(52.,60.,time));
  float w=(.22+.26*smoothstep(3.8,11.8,time))*crack*pre_len*(.75+.4*vn(vec2(q.y*2.1,9.)))
         +2.4*open*close*(.7+.3*vn(vec2(q.y/9.,3)));
  float a=abs(mix(d,wob,crack))-w,side=d<0.?0.:50.;
  float lobe=vn(vec2(q.y/13.+a*.02,side));
  // One long tongue runs towards the camera.
  float m=(q.y-54.-.0055*a*a-5.*sin(d*.10))/(6.5+.05*a);
  m=d<0.?exp(-m*m):0.;
  lobe=.35+1.4*lobe*lobe+4.*m;
  float edge=vn(q/3.1)*.7+vn(q/1.1)*.3-.5;
  float reach=min(open*(3.1*sqrt(spread_age)*lobe+edge*2.6),36.+24.*m);
  float act=max(age*step(.01,open),max(time-3.0,0.)*step(.05,crack*pre_len));
  return vec4(a,reach,act,m*m);
}

// Second minus first Voronoi distance, and the hash of the cell.
vec2 cracks(vec2 p){
  ivec2 i=ivec2(floor(p));vec2 f=p-vec2(i);
  float a=9.,b=9.,id=0.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
    uint h=cell(i+ivec2(x,y));
    vec2 r=vec2(x,y)+vec2(rnd(h),rnd(h+1u))-f;
    float d=dot(r,r);
    if(d<a){b=a;a=d;id=rnd(h+2u);}else b=min(b,d);
  }
  return vec2(sqrt(b)-sqrt(a),id);
}

// Surface temperature of the flow and title channels; zero outside them.
float melt(vec2 q,vec4 f,float px){
  if(time>=54.){
    float td=title_sdf(q);
    if(td<.06){
      float fill=smoothstep(54.,56.8,time);
      float edge=smoothstep(-.95,.05,td);
      // Burns orange-gold at 58 s (~1090 K), ember cracks at 61 s, pure black basalt (<780 K) by 64 s.
      float elapsed=max(time-54.,0.),chill=max(time-59.,0.);
      float age=elapsed+chill*chill*.85+8.5*edge*smoothstep(54.8,59.5,time);
      vec2 cr=cracks(q*1.15+.25*vn(q*2.2));
      float joint=(1.-smoothstep(.02,.08+px*.4,cr.x))*(1.-edge*.75);
      float Tt=cool(1285.,8.5e-11,age+.7*cr.y)-32.*vn(q*2.4);
      float Tjoint=cool(1335.,7.5e-11,max(time-54.5,0.)+chill*chill*.65);
      Tt=mix(Tt,Tjoint,joint*.78);
      return Tt*fill*smoothstep(.06,-.07-px*.3,td);
    }
  }
  if(time<12.){
    // Widen by half a pixel footprint at grazing angles so Shot 1's hairline crack never sub-pixel aliases out.
    float reach_px=f.x-px*1.6;
    if(f.z<=0.||reach_px>.06)return 0.;
    float warm=mix(1100.,1310.,smoother((time-3.5)/8.3));
    vec2 cr=cracks(q*2.6+vec2(0,-time*.25));
    float vein=1.-smoothstep(.04,.22,cr.x);
    return (warm-90.*(1.-vein)*smoothstep(7.2,11.,time)+80.*vn(vec2(q.y*2.3-time*.7,time*.5)))
          *smoothstep(.06,-.12-px*1.4,reach_px)*smoothstep(3.4,4.3,time);
  }
  float s=f.x/max(f.y,.1);
  if(s>1.||f.z<=0.)return 0.;
  float side=q.x<fissure(q.y)?-1.:1.;
  // Two advected copies hide each other's reset. Dividing by the length of the
  // weights keeps the contrast constant.
  float a=fract(time/9.+vn(q/23.)),b=fract(a+.5),wa=1.-abs(2.*a-1.),wb=1.-wa;
  vec2 u=vec2(side*(.35+1.1*sat(1.-s)),0.)*9.;
  float warp=vn(q*.9)*.5;
  vec2 A=cracks((q-u*(a-.5))*vec2(.42,.55)+warp),B=cracks((q-u*(b-.5))*vec2(.42,.55)+warp+37.);
  float n=1./sqrt(wa*wa+wb*wb),m=.32;
  float gap=max((wa*(A.x-m)+wb*(B.x-m))*n+m,0.),id=(wa*(A.y-.5)+wb*(B.y-.5))*n+.5;
  float rope=.5+.5*sin(f.x*5.+6.*vn(q*.7)+3.*vn(q*2.));
  // After 52 s the vents stop feeding fresh 1450 K lava, so the whole sheet cools down.
  float stop=max(time-52.,0.);
  float age=max(f.x,0.)*.62/(.4+.045*f.y)*(1.-.8*f.w)+id*(7.-4.*f.w)+stop*1.4;
  float crust=cool(1450.,5.6e-11,age+1.)-60.*rope;
  float width=(.05+.2*exp(-max(f.x,0.)*.12)+.16*f.w*(1.-s))*smoothstep(1.,.82,s)*(1.-.55*sat(stop/10.));
  float open=1.-smoothstep(width*.3,width+px*.4,gap);
  float hot_crack=cool(1390.-190.*s,4.e-11,stop*1.3);
  float T=mix(crust,hot_crack,open);
  float vent_T=cool(1330.+100.*vn(q*.6+vec2(0,time*1.7)),5.e-11,stop*1.8);
  T=mix(T,vent_T,smoothstep(1.5,-.5,f.x));
  // Cooled viscoelastic margin with occasional glowing pahoehoe toe breakouts.
  float toe=smoothstep(.68,.88,vn(q*.42+vec2(0,time*.04)))*exp(-pow((s-.91)/.055,2.));
  return (T+190.*toe*(1.-sat(stop/6.)))*smoothstep(1.01,.93,s)-260.*smoothstep(.80,.98,s);
}

// Boulders: angular, stepped basalt blocks with craggy cleavage faces (not pyramids or domes).
// One per cell, kept strictly inside it, so no neighbour search is needed.
float boulder(vec2 q,float size){
  vec2 p=q/size;ivec2 i=ivec2(floor(p));
  vec2 cc=(vec2(i)+.5)*size;
  // Omit whole boulder cells on Shot 2's macro crack and Shot 9's TEFRA pad (never squash a rock flat).
  if(length(cc-vec2(3.1,8.))<3.5+size*.5)return 0.;
  if(max(abs(cc.x+85.)-44.-size*.5,abs(cc.y-2.)-9.5-size*.5)<0.)return 0.;
  uint h=cell(i+977);
  float r=rnd(h+2u);r=.042+.175*r*r*r;
  vec2 c=p-vec2(i)-.32-.36*vec2(rnd(h),rnd(h+1u));
  float d2=dot(c,c);
  if(d2>r*r*1.75)return 0.;
  // Warp cleavage coordinates so faces fracture organically instead of flat polygons.
  vec2 w=c+r*(.28*(vec2(vn(p*2.6),vn(p*2.6+19.))-.5)+.11*(vec2(vn(p*6.8+7.),vn(p*6.8+41.))-.5));
  float a=rnd(h+6u)*6.28;
  vec2 ax=vec2(cos(a),sin(a));
  // Sub-horizontal stepped basalt cap + secondary terrace ledge (prevents pyramid peaks).
  float shelf=.14*r*smoothstep(-.04*r,.05*r,dot(w,ax)-r*(.15*rnd(h+3u)-.05));
  float t=r*(.34+.34*rnd(h+3u))+dot(w,vec2(rnd(h+4u),rnd(h+5u))-.5)*.38-shelf;
  float k=r*.045;
  for(int n=0;n<5;n++){
    float b=a+float(n)*1.2566+.5*rnd(h+7u+uint(n));
    float pl=(r*(.68+.34*rnd(h+13u+uint(n)))-dot(w,vec2(cos(b),sin(b))))*(1.05+1.35*rnd(h+19u+uint(n)));
    float e=max(k-abs(t-pl),0.)/k;
    t=min(t,pl)-e*e*k*.25;
  }
  float crag=((.5-abs(vn(p*6.5+float(h&63u))-.5))*.68+(.5-abs(vn(p*14.+11.)-.5))*.32)*r*.28;
  float body=max(t+crag*smoothstep(0.,r*.22,t),0.);
  float skirt=r*.10*exp(-d2/(r*r*.85))*smoothstep(0.,r*.08,body);
  return size*(body+skirt);
}
float away=0.;                              // view distance, at 720 lines
// Small stones sink into the snow before they shrink to a pixel.
float rocks(vec2 q){
  float sink=away*.0028;
  float m=sat(1.8-away/44.),s=sat(1.7-away/20.),r=boulder(q,8.)*sat(1.9-away/180.);
  if(m>0.)r=max(r,boulder(q+31.,3.1)*smoothstep(.42,.58,vn(q/14.))*m);
  if(s>0.)r=max(r,boulder(q*mat2(.8,.6,-.6,.8),1.3)*smoothstep(.54,.68,vn(q/9.+5.))*s);
  return max(r-sink,0.);
}
// The ground without its boulders. Lava melts a sunken trench beside the meltwater pond.
float base(vec2 q,vec4 f){
  float d=q.x-fissure(q.y),r=length(q);
  float bed=shield(d)+.68+1.8*(vn(q/33.)-.5)+.9*(vn(q/11.)-.5)+.32*(vn(q/4.3)-.5);
  // A gentle basin beside the foreground flow tongue that collects meltwater (POND = 0.42).
  vec2 ph=(q-vec2(-32.,88.5))/vec2(19.,11.5);
  float basin=exp(-dot(ph,ph)*(1.0+.75*vn(q/7.)));
  bed=mix(bed,.10-.35*basin,smoothstep(.07,.38,basin));
  bed+=smoothstep(110.,420.,r)*20.*vn(q/90.);
  // Wind-carved snowpack melts near the lava AND tapers gently to the pond shoreline.
  vec2 s=q*mat2(.8,.6,-.6,.8);
  float drift=.72*(1.-abs(2.*vn(s/vec2(15.,5.5)+.7*vn(q/9.))-1.))+.14*(1.-abs(2.*vn(s/vec2(5.,1.7))-1.));
  float rim=f.x-f.y,bare=time>=12.&&f.z>0.?.9*sqrt(f.z)+2.8*(vn(q/5.)-.5):0.;
  float dry_bed=mix(1.,smoothstep(.38,.82,bed),smoothstep(.05,.35,basin));
  float melt_trench=time>=12.&&f.z>0.?smoothstep(max(bare*.3,0.),bare+2.4,rim)
                   :(f.z>0.?smoothstep(-.05,.75+.45*smoothstep(4.,12.,time),f.x):1.);
  float pack=(.74+drift)*dry_bed*melt_trench;
  float inside=f.y-f.x;
  float lobe=time>=12.&&f.z>0.?(.42*smoothstep(-.2,2.0,inside)+.11*exp(-pow((inside-1.5)/1.2,2.))):0.;
  float h=mix(bed,max(bed,.50),time>=12.?smoothstep(-.4,1.8,inside):0.)+pack+lobe;
  // Five 14 m channels spell TEFRA from 54 s, melting snow and setting into raised black basalt.
  if(time>=54.){
    float tf=smoothstep(54.,57.2,time),td=title_sdf(q);
    if(td<3.){
      h-=pack*(1.-smoothstep(.15,2.1,td))*tf;
      h+=tf*(.74*smoothstep(.20,-.50,td)+.12*smoothstep(.05,-.3,td)*(1.-abs(2.*vn(q*2.5)-1.)));
    }
  }
  float throat=time>=12.?1.9*smoothstep(.5,-1.5,f.x)*step(.1,f.z)
              :.42*smoothstep(6.8,11.5,time)*smoothstep(.35,-.15,f.x)*step(.1,f.z);
  return h-throat;
}
// Water surface height: 0.42 m inside the meltwater basin beside the tongue, -99 elsewhere.
float pond_at(vec2 q){
  vec2 ph=(q-vec2(-32.,88.5))/vec2(26.,16.);
  return dot(ph,ph)<1.?.42:-99.;
}

// All 9 shots (68 s, 0..4079 frames at 60 fps). Quintic smoothstep per shot.
void camera(out vec3 ro,out mat3 m){
  vec3 ta;float fov=54.,roll=0.,s;
  if(time<7.){
    s=smoother(time/7.);
    ro=mix(vec3(-27,14.2,39),vec3(-22,12.8,32),s);
    ta=mix(vec3(2.8,9.2,6),vec3(3.0,8.7,8),s);fov=42.;
  }else if(time<12.){
    s=smoother((time-7.)/5.);
    ro=mix(vec3(1.55,10.7,11.6),vec3(2.05,9.9,10.2),s);
    ta=mix(vec3(3.05,8.25,7.8),vec3(3.02,8.10,7.3),s);fov=32.;
  }else if(time<20.){
    s=smoother((time-12.)/8.);
    ro=mix(vec3(-20,11.8,34),vec3(-46,22.,58),s);
    ta=mix(vec3(1.5,9.5,10),vec3(3,20,-18),s);
    fov=mix(48.,54.,s);roll=mix(0.,1.5,s);
  }else if(time<26.){
    s=smoother((time-20.)/6.);
    ro=mix(vec3(-27,9.6,15),vec3(-25,9.8,9),s);
    ta=mix(vec3(1.5,13.,2),vec3(1.,15.,0),s);fov=32.;
  }else if(time<32.){
    s=smoother((time-26.)/6.);
    ro=mix(vec3(-4.5,11.5,62),vec3(-3.5,10.7,30),s);
    ta=mix(vec3(4.2,7.6,34),vec3(2.4,7.9,2),s);
    fov=46.;roll=mix(-2.,1.,s);
  }else if(time<40.){
    s=smoother((time-32.)/8.);
    ro=mix(vec3(-88,12.,18),vec3(-78,16.5,84),s);
    ta=mix(vec3(4,34,0),vec3(6,44,-10),s);fov=52.;
  }else if(time<52.){
    s=smoother((time-40.)/12.);
    ro=mix(vec3(-65,8.2,116),vec3(-59,7.4,108),s);
    ta=vec3(12,mix(48.,50.,s),-20);fov=54.;
  }else if(time<58.){
    s=smoother((time-52.)/6.);
    ro=mix(vec3(-50,12.,70),vec3(-34,43.,40),s);
    ta=mix(vec3(2,17,0),vec3(0,7,4),s);fov=mix(50.,44.,s);
  }else{
    s=smoother((time-58.)/10.);
    ro=mix(vec3(-85,62.,56),vec3(-85,56.,49),s);
    ta=vec3(-85,1.8,2);fov=40.;
  }
  // Guarantee >= 0.65 m clearance above terrain & boulders in every shot.
  if(time<40.||time>=52.){
    float gy=base(ro.xz,flow(ro.xz))+rocks(ro.xz);
    ro.y=max(ro.y,gy+.70);
  }
  LENS=tan(radians(fov)*.5);
  vec3 f=normalize(ta-ro),r=normalize(vec3(-f.z,0,f.x)),u=cross(r,f);
  if(roll!=0.){float ca=cos(radians(roll)),sa=sin(radians(roll));vec3 nr=r*ca+u*sa;u=u*ca-r*sa;r=nr;}
  m=mat3(r,u,f);
}
// Detail that only shading needs. x: height, y: boulder height.
vec2 ground(vec2 q,vec4 f,float detail){
  float inside=smoothstep(-.4,2.2,f.y-f.x),rock=rocks(q)*(1.-inside);
  float r1=1.-abs(2.*vn(q*1.5)-1.),r2=1.-abs(2.*vn(q*4.3+7.)-1.),r3=1.-abs(2.*vn(q*10.5)-1.);
  float rough=r1*.55+r2*.30+r3*.15;
  float snow_d=.09*vn(q*1.3)+.028*vn(q*5.)+.008*vn(q*17.);
  float surf=mix(snow_d,.22*rough,smoothstep(0.,.16,rock));
  float pahoehoe=.12*rough+.055*sin(f.x*4.5+5.5*vn(q*.7)+2.8*vn(q*2.));
  return vec2(base(q,f)+rock+detail*mix(surf,pahoehoe,inside),rock);
}

// The field pass leaves the current height of each vent in the first texels.
float now(int i){return texelFetch(t_state,ivec2(i,0),0).w;}
// Fluence of the fountains, each a glowing vertical line.
float fountain_fluence(vec3 p,float near){
  float s=0.;
  for(int i=0;i<7;i++){
    float z=float(i-3)*24.,H=now(i)*.8,y=p.y-6.;
    float d=length(vec2(p.x-fissure(z),p.z-z)+near);
    d=max(d,near);
    s+=((H-y)/sqrt(d*d+(H-y)*(H-y))+y/sqrt(d*d+y*y))/d;
  }
  return max(s,0.);
}
vec3 fountain_color(){return vec3(1.,.21,.035)*4300./(2.*PI)*exposure();}   // radiance x radius, cd/m

// Light at height h over q. See glow.frag.
vec4 glow(vec2 q,float h){
  vec3 D=domain();
  float k=clamp(log2(h/4.)/GLOW,0.,14.99),i=floor(k);
  q=clamp((q-D.xy)/D.z*64.+32.,.5,63.5);
  vec4 a=textureLod(t_glow,(q+64.*vec2(mod(i,8.),floor(i/8.)))/vec2(512,128),0.);i++;
  return mix(a,textureLod(t_glow,(q+64.*vec2(mod(i,8.),floor(i/8.)))/vec2(512,128),0.),k-i+1.);
}

// Sky from nautical night (-10 deg at 0 s) through twilight (44 s) to blue hour (-4 deg at 68 s).
const vec3 EAST=vec3(-.05,0,-.9987);
vec3 sky(vec3 d){
  float y=max(d.y,0.),e=.5+.5*dot(normalize(d.xz),EAST.xz),sg=sky_gain();
  float dawn_band=smoothstep(16.,46.,time);
  vec3 c=(vec3(.8,2.2,5.6)*exp(-y*2.)+vec3(.2,.42,1.3))*sg;
  e*=e*e;
  c+=e*dawn_band*sg*(vec3(80.,27.,8.)*exp(-y*9.)+vec3(5.,9.,12.)*exp(-y*4.));
  return c;
}
