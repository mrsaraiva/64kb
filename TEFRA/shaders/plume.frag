// Ash and steam at half size. Lit from below by the pyramid and the fountains.
layout(location=0) out vec4 o;              // light, transmittance
layout(location=1) out vec2 o_dist;

float ash(vec3 p,bool fine){
  if(time<12.)return 0.;
  float y=p.y;
  // Plume climbs from 12 s after rupture, reaches full 240 m ceiling by Act III,
  // and detaches/thins from the ground after the fountains fail at 52 s.
  float top_y=min(14.+245.*(1.-exp(-(time-12.)/9.2)),240.);
  float bot_y=6.+62.*smoothstep(52.5,60.,time);
  if(y<bot_y||y>top_y)return 0.;
  float w=8.+.20*y,x=p.x-fissure(p.z)*exp(-y/90.)-.017*pow(y,1.5)-8.*exp(-y/60.);
  float s=x/w;
  if(abs(s)>1.6)return 0.;
  float vents=.5+.5*cos(p.z*PI/12.);
  float body=1.-s*s*.8-.55*(1.-vents)*exp(-y/75.);
  body-=smoothstep(62.,104.,abs(p.z)+6.*sin(y*.05+p.z));
  body-=1.15*smoothstep(58.,8.,y)-.25*vents*exp(-y/40.);
  body-=smoothstep(top_y-22.,top_y,y);
  if(time>52.)body-=.85*smoothstep(52.,62.,time);
  vec3 q=vec3(x,y-9.*time,p.z);
  q.xz+=4.*sin(vec2(.045,.052)*q.y+p.zx*.03);
  float n=textureLod(t_noise,q/104.,0.).r;
  float d=(body-2.5*(1.-n)+1.08)*2.4;
  if(d<=0.)return 0.;
  // Fine billows eat the edges and leave the core alone.
  if(fine){
    n=textureLod(t_noise,q/37.+.3,0.).g*.7+textureLod(t_noise,q/13.+.7,0.).g*.3;
    d-=.35+4.2*(.5-n)*(1.-.5*sat(d));
  }
  return sat(d*1.6)*smoothstep(bot_y,bot_y+10.,y);
}
// Act I overcast arctic stratus deck (y = 26..84 m): turns eerie orange from
// below before the fissure unzips, then parts and clears by Act III.
float overcast(vec3 p){
  float fade=1.-smoothstep(13.,24.,time);
  if(fade<=0.||p.y<26.||p.y>86.)return 0.;
  vec3 q=vec3(p.x-1.6*time,p.y*1.8,p.z-.7*time);
  float n=textureLod(t_noise,q/120.,0.).r*.65+textureLod(t_noise,q/42.+.3,0.).g*.35;
  float prof=sin(sat((p.y-26.)/60.)*PI);
  return sat((n-.36)*2.5)*prof*fade;
}
vec2 steam(vec3 p){
  // Measure height above the actual terrain/pond stored in t_state.y.
  vec3 D=domain();
  vec2 uv=(p.xz-vec2(.32,.07)*max(p.y-1.,0.)-D.xy)/D.z+.5;
  if(max(abs(uv.x-.5),abs(uv.y-.5))>.495)return vec2(0);
  vec4 st=textureLod(t_state,uv,0.);
  float y=p.y-max(st.y,pond_at(p.xz));
  if(st.z<.01||y<-.25||y>13.)return vec2(0);
  vec3 u=vec3(p.x-1.3*time,y*1.1-2.1*time,p.z);
  float n=textureLod(t_noise,u/17.,0.).r*.65+textureLod(t_noise,u/6.2+.4,0.).g*.35;
  float wisp=smoothstep(.30,.72,n)*smoothstep(-.2,.35,y)*exp(-max(y,0.)/3.2);
  return vec2(st.z*wisp,max(y,0.));
}

void main(){
  vec3 ro;mat3 m;camera(ro,m);
  vec3 rd=ray(m,v.xy);
  float far=1e4;
  // The nearest of the four full pixels decides where the ray stops.
  ivec2 c=ivec2(gl_FragCoord.xy)*2;
  far=texelFetch(t_dist,c,0).x;
  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float EX=exposure(),sg=sky_gain(),T=1.,depth=0.,weight=0.;
  vec3 L=vec3(0),fc=fountain_color(),D=domain();

  // White meltwater steam hugs the snow line and pond (albedo 0.99, clearly whiter than ash).
  vec3 amb=vec3(5.5,7.4,11.5)*sg*EX;
  float end=min(far,rd.y>0.?min((22.-ro.y)/rd.y,250.):250.);
  float t=.4+.8*jitter;
  for(int i=0;i<50&&t<end&&T>.02;i++){
    float dt=.45+.026*t;
    vec3 p=ro+rd*t;
    vec2 st=steam(p);
    float d=st.x*.52;
    if(d>.001){
      float a=(1.-exp(-d*dt))*T;
      vec4 g=glow(p.xz,max(st.y+2.,4.));
      vec2 luv=(p.xz-D.xy)/D.z;
      vec3 near_lava=max(abs(luv.x),abs(luv.y))<.495?textureLod(t_light,luv+.5,2.4).rgb*exp(-st.y/1.8):vec3(0);
      vec3 l=normalize(vec3(fissure(p.z*.8),18.,p.z*.8)-p);
      float ph=.78+.85*pow(.5+.5*dot(rd,l),3.);
      float luma=dot(fc,vec3(.55,.35,.10));
      vec3 white_vent=vec3(1.,.74,.52)*luma*g.a*2.2;
      vec3 under=(.9*near_lava+.75*g.rgb)*vec3(1.,1.15,1.35);
      vec3 e=(white_vent+under)*ph+amb*(1.1+.5*smoothstep(0.,3.,st.y));
      L+=a*e;T-=a;depth+=a*t;weight+=a;
    }
    t+=dt;
  }

  // Act I overcast arctic cloud ceiling: glows volcano-orange from below before rupture.
  if(time<24.&&rd.y>.01){
    float c0=max((26.-ro.y)/rd.y,1.),c1=min((86.-ro.y)/rd.y,min(far,600.));
    if(c1>c0){
      float cdt=(c1-c0)/22.;
      float ct=c0+cdt*jitter;
      // Subterranean pre-rupture glow warms the clouds above the fissure ridge from 1.2 s onward.
      float pre_glow=smoothstep(1.0,5.2,time)*(1.-smoothstep(12.,15.,time));
      for(int i=0;i<22&&ct<c1&&T>.02;i++){
        vec3 p=ro+rd*ct;
        float d=overcast(p)*.055;
        if(d>.0006){
          float a=(1.-exp(-d*cdt))*T;
          float df=p.x-fissure(clamp(p.z,-70.,70.))-10.;
          float under_band=exp(-df*df/750.)*exp(-(p.z-8.)*(p.z-8.)/1400.);
          vec4 G=glow(p.xz,p.y);
          float folds=smoothstep(68.,26.,p.y);
          vec3 magma=vec3(1.,.19,.025)*(.022*pre_glow*under_band*folds*EX*28.+1.1*dot(G.rgb,vec3(.5,.35,.15)));
          magma+=(.6*G.rgb+fc*G.a*.85)*exp(-(p.y-26.)/38.);
          vec3 night_sky=vec3(.75,1.4,3.2)*sg*EX*(.22+.78*smoothstep(26.,84.,p.y));
          L+=a*(magma+night_sky);T-=a;depth+=a*ct;weight+=a;
        }
        ct+=cdt;
      }
    }
  }

  // Ash.
  if(time>=12.){
    vec3 lo=(vec3(-30,6,-108)-ro)/rd,hi=(vec3(112,240,108)-ro)/rd,a0=min(lo,hi),a1=max(lo,hi);
    float t0=max(max(a0.x,a0.y),max(a0.z,1.)),t1=min(min(a1.x,a1.y),min(a1.z,far));
    float dt=max((t1-t0)/64.,1.5);
    t=t0+dt*jitter;
    int clear=9;
    for(int i=0;i<150&&t<t1&&T>.012;i++){
      vec3 p=ro+rd*t;
      float d=ash(p,true);
      if(d<.004){t+=clear>5?dt:dt/3.;clear++;continue;}
      if(clear>5){clear=0;t-=dt*.667;continue;}
      clear=0;
      vec3 src=vec3(fissure(p.z),8.,p.z*.93),l=normalize(src-p);
      float tau=.115*(ash(p+l*2.,true)*4.+ash(p+l*6.,false)*7.+ash(p+l*16.,false)*13.+ash(p+l*34.,false)*20.);
      float through=1./(1.+.8*tau)*exp(-.3*tau);
      float g=dot(rd,l),phase=.75+.75*pow(.5+.5*g,4.);
      float rim=exp(-.115*(ash(p+EAST*4.+vec3(0,3,0),false)*14.+ash(p+EAST*22.+vec3(0,8,0),false)*24.));
      vec4 G=glow(p.xz,p.y);
      vec3 e=(.5*G.rgb+fc*G.a)*through*phase*.85;
      e+=vec3(2.6,3.8,6.6)*sg*EX*(.10+.9*rim)*.35;
      float a=(1.-exp(-d*.3*dt/3.))*T;
      L+=a*e;T-=a;depth+=a*t;weight+=a;
      t+=dt/3.;
    }
  }
  o=vec4(L,T);
  o_dist=vec2(weight>0.?depth/weight:far,0);
}
