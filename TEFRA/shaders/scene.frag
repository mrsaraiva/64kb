// Terrain, fountains and sky at full size.
layout(location=0) out vec4 o;
layout(location=1) out vec2 o_dist;         // distance, reflectivity

const float POND=.42;

// Height under a point at height y. Boulders are at most 2.6 m tall.
float slack;                                // share of the clearance a step may take
float top(vec2 q,float y){
  float h,dry=1.;slack=.3;
  vec3 D=domain();
  vec2 uv=(q-D.xy)/D.z;
  if(max(abs(uv.x),abs(uv.y))<.488){vec4 s=textureLod(t_state,uv+.5,0.);h=s.y;dry=s.w;if(s.x<=0.){slack=.7;return h;}}
  else h=base(q,flow(q));
  return y<h+2.6&&dry>0.?h+rocks(q)*dry:h;
}

// Glow through the fountains along the ray. a: opacity.
vec4 fountains(vec3 ro,vec3 rd,float far,float jitter){
  vec4 s=vec4(0);
  for(int j=0;j<7;j++){
    int i=j;                                // the near end has the higher z
    i=6-j;
    float z=float(i-3)*24.,H=now(i);
    if(H<1.)continue;
    vec3 c=vec3(fissure(z),shield(0.)-.8,z);
    float R=2.5+.24*H,a=dot(rd.xz,rd.xz);
    vec2 w=ro.xz-c.xz;
    float b=dot(w,rd.xz),q=b*b-a*(dot(w,w)-R*R);
    if(q<0.)continue;
    q=sqrt(q);
    float t0=max((-b-q)/a,0.),t1=min((-b+q)/a,far);
    float y0=ro.y+rd.y*t0-c.y,y1=ro.y+rd.y*t1-c.y;
    if(t1<=t0||min(y0,y1)>H||max(y0,y1)<0.)continue;
    float v0=sqrt(19.62*H),dt=(t1-t0)/22.;
    for(int n=0;n<22;n++){
      vec3 p=ro+rd*(t0+(float(n)+jitter)*dt)-c;
      if(p.y<0.||p.y>H)continue;
      float r=length(p.xz),fall=sqrt(max(v0*v0-19.62*p.y,0.));
      float up=(v0-fall)/9.81,down=(v0+fall)/9.81;
      // Rising core: narrow, hot and fast. It tears into clots as it climbs.
      float hh=p.y/H,flight=v0/9.81;
      vec2 lean=hh*H*.10*(vec2(vn(vec2(time*.8-up*.6,i*9)),vn(vec2(time*.8-up*.6,i*9+4)))-.5);
      float wr=.45+.07*H*pow(hh+.01,.8);
      vec2 a2=(p.xz-lean)/wr;
      vec3 u=vec3(p.xz*.11,(up-time)*.30)+float(i)*.37;
      float n1=textureLod(t_noise,u,0.).a,n2=textureLod(t_noise,u*vec3(2.7,2.7,2.3),0.).a;
      float core=exp(-dot(a2,a2)*1.5)*smoothstep(.32+.26*hh,.48+.26*hh,n1*.5+n2*.5)*smoothstep(1.,.55,hh/(.62+.6*vn(p.xz*.8+float(i)*5.+time*.9))+.5*(n1-.4));
      // Falling sheet: wide, cooler and torn into streaks.
      float wf=(.4+.055*H)*down/flight*.8;
      vec3 g=vec3(p.xz*.13,(down-time)*.16)+float(i)*.53;
      float m=textureLod(t_noise,g,0.).a*.5+textureLod(t_noise,g*vec3(3.1,3.1,1.9),0.).a*.5;
      float x=r/wf,sheet=exp(-x*x*1.3)*smoothstep(.49,.66,m)*smoothstep(0.,.1,1.-hh);
      float ext=core*1.5*(1.-.7*hh)+sheet*.45;
      if(ext<.004)continue;
      float T=mix(1205.-75.*x-40.*(1.-hh),1430.-190.*hh-70.*dot(a2,a2),core/(core+sheet*.25+1e-4));
      float A=(1.-exp(-ext*dt))*(1.-s.a);
      s+=vec4(lava(max(T,900.))*exposure()*A,A);
    }
  }
  return s;
}

vec3 ranges(vec3 rd,vec3 c){
  float a=atan(rd.x,-rd.z),sg=sky_gain();
  for(int i=0;i<2;i++){
    float s=float(4+i*3),n=vn(vec2(a*s,i))*.5+vn(vec2(a*s*2.7,i+4))*.3+vn(vec2(a*s*7.1,i+8))*.13+vn(vec2(a*s*19.,i+9))*.05;
    float h=(i==0?.135:.075)*n+.005-rd.y;
    float snow=.35+.65*vn(vec2(a*s*23.,rd.y*190.));
    vec3 rc=(i==0?vec3(.75,1.35,2.7)*(.6+.8*snow):vec3(.3,.62,1.35)*(.45+snow))*sg;
    c=mix(c,rc,smoothstep(-.0006,.0006,h));
  }
  return c;
}

// One ray. Returns distance and reflectivity beside the colour.
vec3 shade(vec3 ro,vec3 rd,float t,float far,out vec2 dist){
  float EX=exposure();

  // March the height field, then bisect.
  float prev=t,limit=rd.y>0.?min(far,(30.-ro.y)/rd.y):far;
  bool hit=false;
  for(int i=0;i<100&&t<limit;i++){
    vec3 p=ro+rd*t;away=t*720./U.y;
    float h=p.y-max(top(p.xz,p.y),pond_at(p.xz));
    if(h<0.){hit=true;break;}
    prev=t;t+=max(h*slack,(slack<.5?.0012:.003)*t+1.5e-5*t*t);
  }
  // A ray that ran out of steps is skimming the ground.
  hit=hit||t<limit;
  vec3 c;
  float refl=0.;
  if(hit){
    float a=prev,b=t;
    vec3 p0=ro+rd*t,D0=domain();
    vec2 uv0=(p0.xz-D0.xy)/D0.z;
    bool near_rock=max(abs(uv0.x),abs(uv0.y))>=.488||textureLod(t_state,uv0+.5,0.).x>0.;
    for(int i=0;i<9;i++){
      t=(a+b)*.5;
      vec3 p=ro+rd*t;
      vec4 fp=flow(p.xz);
      float hp=base(p.xz,fp);
      if(near_rock){
        float dry_p=time>=12.?smoothstep(2.2,-.4,fp.y-fp.x):smoothstep(-.1,.4,fp.x);
        hp+=rocks(p.xz)*dry_p;
      }
      if(p.y<max(hp,pond_at(p.xz)))b=t;else a=t;
    }
    vec3 p=ro+rd*t;
    // foot: how far the pixel stretches over flat ground. Rocks stand up.
    float px=t*2.*LENS/U.y,foot=px/mix(max(-rd.y,.03),.7,smoothstep(.02,.12,rocks(p.xz))),e=clamp(foot*.7,.025,2.5);
    vec4 f=flow(p.xz);
    float fade=1./(1.+foot*3.);
    vec2 g=ground(p.xz,f,fade);
    vec2 gx=ground(p.xz+vec2(e,0),flow(p.xz+vec2(e,0)),fade),gz=ground(p.xz+vec2(0,e),flow(p.xz+vec2(0,e)),fade);
    vec3 n=normalize(vec3(g.x-gx.x,e,g.x-gz.x));
    float rim=f.x-f.y;                      // metres beyond the flow
    float bare=time>=12.&&f.z>0.?.9*sqrt(f.z)+2.8*(vn(p.xz/5.)-.5):0.;
    float aa=.04+.10*clamp(foot,0.,2.);
    float cover=.62+(vn(p.xz/27.)-.5)*.30*sat(2.2-foot/8.)+(vn(p.xz/6.3+9.)-.5)*.26*sat(2.-foot/2.)+(vn(p.xz/1.7)-.5)*.14*sat(2.-foot/.5);
    float wind=dot(n.xz,vec2(-.75,-.65));
    float ground_snow=smoothstep(.54,.76,n.y+.10*wind+.08*(cover-.5));
    // Crisp snow/rock boundary on actual 3D boulders (never fuzzy dark stains on flat snow).
    float rock_mask=smoothstep(.06,.16,g.y);
    float rock_snow=smoothstep(.80,.91,n.y+.08*wind+.14*(vn(p.xz*.42)-.45));
    float pw=pond_at(p.xz);
    float shore=pw>0.?smoothstep(pw+.03,pw+.26,p.y):1.;
    float melt_bank=time>=12.&&f.z>0.?smoothstep(.15,.85,rim-bare*.45)
                   :(f.z>0.?smoothstep(.02,.28+.25*smoothstep(4.,12.,time),f.x):1.);
    float td=time>=54.?title_sdf(p.xz):99.;
    if(td<3.)melt_bank*=smoothstep(.18,1.25,td);
    // Flat tundra holds continuous snowdrifts; bare basalt appears on rocks, steep ridges & melted banks.
    float bare_p=mix(1.,smoothstep(.34-aa,.38+aa,cover),smoothstep(.86,.68,n.y));
    float snow=shore*melt_bank*mix(ground_snow*bare_p,rock_snow,rock_mask);
    float wet=(time>=12.&&f.z>0.?smoothstep(bare+2.6,bare-.4,rim):(f.z>0.?smoothstep(.8,-.05,f.x):0.))
             +(pw>0.?1.-smoothstep(pw+.02,pw+.35,p.y):0.)+smoothstep(1.8,.05,td);
    wet=sat(wet)*(1.-snow);
    vec3 basalt=vec3(.048,.038,.036)*(.55+.85*vn(p.xz*2.6))*mix(1.,.50,wet);
    if(td<.15)basalt=vec3(.028,.026,.028)*(.65+.7*vn(p.xz*3.2));
    vec3 albedo=mix(basalt,vec3(.80,.84,.88),snow);

    // Light: the fountains, the flow through the pyramid, the plume and the sky.
    vec3 q=p+n*.2,fl=fountain_color()*fountain_fluence(q,4.);
    vec3 l=normalize(vec3(fissure(p.z*.75),26.,p.z*.72)-p);
    float sh=1.,s=.3;
    for(int i=0;i<13;i++){
      vec3 w=p+n*.04+l*s;
      sh=min(sh,.5+7.*(w.y-top(w.xz,w.y))/s);
      s*=1.48;
    }
    sh=sat(sh);
    float wrap=.12*snow;
    vec3 E=fl*PI*1.7*sat((dot(n,l)+wrap)/(1.+wrap))*(.12+.88*sh);
    float slope=(1.-n.y)*.5;
    vec2 way=n.xz/max(length(n.xz),1e-3);
    vec3 D=domain(),side=vec3(0);
    float tx=D.z/512.;
    for(int i=0;i<3;i++){
      float r=2.*pow(4.,float(i));
      vec2 suv=(p.xz+way*r-D.xy)/D.z;
      float inside_d=step(max(abs(suv.x),abs(suv.y)),.495);
      side+=inside_d*textureLod(t_light,suv+.5,min(log2(r/tx),9.)).rgb/3.;
    }
    // Close to the flow or title channels even flat snow sees the glowing rim.
    float near_rim=max(smoothstep(12.,0.,rim),smoothstep(6.,0.,td));
    E+=PI*side*(slope+.22*near_rim);
    vec2 auv=(p.xz-D.xy)/D.z;
    if(max(abs(auv.x),abs(auv.y))<.495)
      E+=PI*textureLod(t_light,auv*.6+.5,8.).rgb*.2*(.5+.5*n.y);
    float sg=sky_gain();
    vec3 air=(vec3(2.6,6.4,16.)*(.5+.5*n.y)+vec3(9.,6.,5.)*sat(dot(n,EAST)*.6+.1)*smoothstep(16.,46.,time))*sg;
    E+=air*EX*PI*(.55+.35*snow);
    // Snow throws light back onto the dark faces of the rocks.
    E+=(1.-n.y)*(air*EX*3.+fl*5.);
    c=albedo/PI*E;
    // Grains of ice catch the fountains one by one.
    ivec2 gi=ivec2(floor(p.xz*28.));
    float grain=rnd(cell(gi));
    c+=fl*sh*snow*30.*smoothstep(.994,1.,grain)*sat(1.-px*22.);
    // Wet rock and icy snow catch the fountains.
    vec3 hv=normalize(l-rd);
    float gloss=mix(mix(24.,70.,wet),18.,snow);
    c+=fl*sh*pow(sat(dot(n,hv)),gloss)*mix(.10+.5*wet,.10,snow)*(gloss+8.)*.02/(1.+px*8.)+air*EX*(.02+.10*wet)*(1.-snow)*pow(1.-sat(dot(n,-rd)),3.);

    float T=melt(p.xz,f,px);
    if(T>680.){
      float glow_w=smoothstep(680.,840.,T);
      c=mix(c,c*.32+lava(T)*EX*(.55+.45*n.y),glow_w);
    }
    if(pw>0.&&p.y<pw+.01&&rim>-.15){
      refl=1.;
      c=vec3(.004,.007,.010)*air*EX;
    }
    vec3 mist=sky(vec3(rd.x,.2,rd.z))*EX;
    c=mix(mist*.5,c,exp(-t*t/2e5));
  }else{
    t=FAR*4.;
    c=sky(rd);
    // Stars, fixed to the sky (fade as blue hour brightens).
    vec3 a=abs(rd);vec2 st=a.x>a.z?rd.zy/rd.x:rd.xy/rd.z;
    st*=130.;ivec2 id=ivec2(floor(st));uint h=cell(id+(a.x>a.z?500:0));
    if(rnd(h)<.05){
      vec2 w=(st-vec2(id)-.25-.5*vec2(rnd(h+1u),rnd(h+2u)))*U.y*.006;
      float r=rnd(h+3u);
      c+=vec3(.8,.9,1.)*14.*sky_gain()*r*r*r*exp(-dot(w,w))*sat(rd.y*2.5-.35)*(1.-.8*smoothstep(52.,64.,time));
    }
    c=ranges(rd,c)*EX;
  }
  dist=vec2(t,refl);
  return c;
}

void main(){
  vec3 ro;mat3 m;camera(ro,m);
  vec3 rd=ray(m,v.xy),c=shade(ro,rd,.5,FAR,o_dist);
  // Smooth the outlines: average three rays where the distance jumps. They
  // start just before the nearest surface among the neighbours.
  float d=o_dist.x,dx=abs(dFdx(d)),dy=abs(dFdy(d)),near=min(d-dx>0.?d-dx:d,d-dy>0.?d-dy:d);
  if(dx+dy>.12*near||fwidth(o_dist.y)>0.){
    vec2 x,q=vec2(.33,.14)/U.xy;
    float far=min((d+dx+dy)*1.1,FAR);
    for(int i=0;i<2;i++,q=-q){
      vec3 e=shade(ro,ray(m,v.xy+q),near*.96,far,x);
      c+=x.x>FAR&&far<FAR?c/float(i+1):e;
    }
    c/=3.;
  }
  vec4 fo=fountains(ro,rd,o_dist.x,rnd(cell(ivec2(gl_FragCoord.xy))));
  o=vec4(c*(1.-fo.a)+fo.rgb,1);
}
