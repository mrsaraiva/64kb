// Primary pass. Trace solids, foliage, wing membranes, litter and the coastal height field.
layout(location=0) out vec4 o;
layout(location=1) out vec2 o_dist;         // x: hit distance, y: tag (1.0 + 10 * water depth, 0..0.6 = silhouette ID)

// Tapered rachis, curled tips and alternating lobed pinnae.
float fern_cluster(vec3 p,vec3 c,float yaw,out float ramenta){
  vec3 q=p-c;
  ramenta=0.;
  if(dot(q,q)>.19)return length(q)-.405;
  float radial=length(q.xz);
  float bound=max(q.y-.39,radial-.22);
  if(bound>.02)return bound;
  float cy=cos(yaw),sy=sin(yaw);
  q.xz=mat2(cy,-sy,sy,cy)*q.xz;
  float d=9.,best_ram=0.;
  for(int i=0;i<5;i++){
    float fa=float(i)*2.40+.12;
    float sc=i==0?1.04:(i==1?.86:(i==2?.68:(i==3?.75:.52)));
    vec3 w=q/sc;
    w.xz=mat2(cos(fa),-sin(fa),sin(fa),cos(fa))*w.xz;
    float h=clamp(w.y/.34,0.,1.12);
    float bow=.14+.053*float(i);
    float guard=max(abs(w.z)-.097,max(w.y-.362,abs(w.x-bow*h*h)-.132));
    if(guard>.018){d=min(d,guard*sc*.60);continue;}
    float bend=bow*h*h;
    // Grooved tapered rachis stem with fuzzy mahogany ramenta scales along lower base:
    float scale_fuzz=.0007*sin(w.y*210.)*sat(1.-h*1.15);
    if(w.y>-.02&&w.y<.34){
      float stem_r=mix(.0058,.0034,sat(h))+scale_fuzz;
      vec3 sp_s=vec3(w.x-bend,w.y-clamp(w.y,0.,.308),w.z);
      float groove=.0012*exp(-abs(w.z)*380.)*step(0.,w.x-bend);
      float ds=(length(sp_s)-stem_r+groove)*sc;
      if(ds<d){
        d=ds;
        best_ram=smoothstep(.20,.02,w.y)+.50*smoothstep(0.,.006,w.x-bend)*sat(1.-h*1.1);
      }
    }
    // In the tangent frame the tip winds clockwise, continuous with the stalk.
    vec2 tx=normalize(vec2(1.,-2.*bow*.302/(.34*.34)));
    vec2 sp=mat2(tx.x,-tx.y,tx.y,tx.x)*(w.xy-vec2(bow*.789,.302))-vec2(.027,0.);
    float r=length(sp);
    if(r<.045&&i<3){
      float ang=atan(-sp.y,sp.x);
      float pitch=.010;
      float u_turn=(.027+pitch*.5-r)/pitch-ang/TAU;
      float k_near=floor(u_turn+.5);
      float d_sp=9.;
      for(int kt=-1;kt<=1;kt++){
        float theta=ang+TAU*(k_near+float(kt));
        // Spiral starts smoothly at theta = PI (left tangent of coil = top of rachis stem!) and winds 2.25 turns inward:
        if(theta>3.05&&theta<17.2){
          float s_t=(theta-PI)/14.1;
          float r_target=.027*(1.-.82*s_t);
          float r_tube=mix(.0035,.0021,s_t);    // thinner than pitch/2 so open spiral gaps stay razor-clear!
          float tucked=(.00085*sin(theta*17.)+.00045*sin(theta*41.))*(1.-s_t);
          float dt_s=length(vec2(r-r_target-tucked,w.z*(1.+.4*s_t)))-r_tube;
          d_sp=min(d_sp,dt_s);
        }
      }
      d_sp*=sc;
      if(d_sp<d){
        d=d_sp;
        best_ram=.26*smoothstep(.018,.033,r);
      }
    }
    // Intersect the nearest three alternating pinnae on each side.
    if(w.y>.040&&w.y<.304){
      float az_s=abs(w.z);
      float arch_y=.48*az_s-2.4*az_s*az_s;
      float y_root=w.y-arch_y+.003*sign(w.z)+.0015*sin(140.*w.z+fa);
      if(y_root>.038&&y_root<.300){
        float freq=68.;
        float base_idx=floor(y_root*freq);
        float d_pin=9.,best_u=1.;
        for(int dk=-1;dk<=1;dk++){
          float idx=base_idx+float(dk);
          float yc=(idx+.5)/freq;
          if(yc<.042||yc>.296)continue;
          float s_frond=sat((yc-.042)/.254);
          float py=y_root-yc;
          float span=(.082+.014*sin(idx*23.+fa))*pow(sat(sin(s_frond*PI)),.58)*(1.14-.54*s_frond);
          float u_pin=sat(az_s/max(span,1e-4));
          float sweep_x=bow*(yc/.34)*(yc/.34)-.19*az_s+2.8*az_s*az_s;
          float blade_w=.0063*(1.-.85*u_pin*u_pin)*sat(span*42.);
          blade_w*=.86+.14*sin(az_s*850.+idx);
          float dx_b=w.x-sweep_x;
          float twist=.50+.37*sin(idx*1.23+fa)+2.*w.z;
          float rot_x=dx_b*cos(twist)+py*sin(twist),rot_y=-dx_b*sin(twist)+py*cos(twist);
          vec3 lp=vec3(max(abs(rot_x)-blade_w,0.),rot_y,max(az_s-span,0.));
          float lf=(length(lp)-.00085)*sc*.80;
          if(lf<d_pin){d_pin=lf;best_u=u_pin;}
        }
        if(d_pin<d){
          d=d_pin;
          best_ram=-.1-best_u;
        }
      }
    }
  }
  d=min(d,max(.008,radial-.19)+max(0.,q.y-.37));
  ramenta=best_ram;
  return d;
}

// Four staggered whorls. A radial section runs from a vertical sheath into
// a curved strap. Compensate the distance estimate for its local gradient.
float bromeliad_one(vec3 p,vec3 c,vec3 up_n,float sc,out float heart){
  vec3 q=(p-c)/sc;
  float r2=dot(q,q);
  heart=0.;
  if(r2>.54)return (sqrt(r2)-.70)*sc;
  vec3 u=normalize(up_n);
  vec3 rt=normalize(cross(vec3(1.,0.,0.),u));
  vec3 l=vec3(dot(q,rt),dot(q,u),dot(q,cross(rt,u)));
  float rad=length(l.xz);
  float ang=atan(l.z,l.x);
  float d=length(vec3(l.xz*.85,l.y+.033))-.092+.013*sin(ang*11.)*cos(rad*45.);
  heart=-.5;
  // Water stays horizontal even in tilted tanks.
  float tank=max(rad-.057,abs(q.y-.12)-.006);
  if(tank<d){d=tank;heart=-2.;}
  for(int w=0;w<4;w++){
    float f=float(w),period=TAU/(9.-f);
    float az=ang+.39*f+.31*sin(rad*6.+f)*rad;
    float da=mod(az+.5*period,period)-.5*period;
    float seed=sin((az-da)*3.+f*5.);
    float L=(.49-.116*f)*(1.+.15*seed);
    float s=sat((rad-.036)/L);
    float top=.21+.025*seed+.021*f;
    float fall=.407-.113*f+.027*cos(az-da);
    float arch=.022+top*(1.-exp(-s*4.6))-fall*s*s-.022*(3.-f);
    float slope=(4.6*top*exp(-s*4.6)-2.*fall*s)/L;
    float width=(.049-.007*f)*(1.-.99*pow(s,1.42))*(1.+.12*seed);
    width*=1.+.024*sin(rad*303.+seed*66.);
    float v=rad*da/max(.002,width);
    float lip=min(1.,abs(v));
    arch+=width*(.32*lip*lip+.24*v/(1.+abs(v))*sin(seed*6.+s*4.))+.0035*sin(20.*s+seed*4.)*lip;
    float side=max(rad*abs(da)-width,0.);
    float sheet=(l.y-arch)*inversesqrt(1.+slope*slope);
    float bd=length(vec2(sheet,side))-(.0034-.0018*s);
    bd=max(bd,max(rad-L-.036,.036-rad));
    if(bd<d){
      d=bd;
      // Encode whorl, blade length and signed lateral position for shading.
      heart=f*1000.+floor(s*300.)*3.+1.5+clamp(v,-1.2,1.2);
    }
  }
  return d*sc;
}

vec3 trunk_ledge(float y,float az){
  vec2 tc=trunk_axis(y);
  float r=trunk_outer_r(y,az)+.082;
  return vec3(tc.x+cos(az)*r,y,tc.y+sin(az)*r);
}

// Centenary fluted trunk, fallen mossy nurse-log (Act I), 8 boughs, understory lianas, ferns & bromeliads.
float map_solid(vec3 p,out int mat,out float aux){
  mat=1;aux=0.;
  float d=p.y>1.1?p.y-.95:p.y-ground_h(p.xz);

  // Fallen branch, broken knot and understory trunks.
  if(shot()<16.){
    if(p.y<1.1){
      float hlog,hstub;
      vec3 lp=p;
      lp.y-=.06*sin(p.x*2.6+.4)-.035*cos(p.z*3.5);
      lp.z+=.14*sin(p.x*1.7);
      // Tapered crooked fallen limb sinking naturally into the leaf litter on the right:
      float dlog=seg3(lp,vec3(-2.85,.17,2.10),vec3(-.38,.05,1.88),hlog)-(.125-.055*hlog+.016*sin(hlog*19.));
      float dstub=seg3(lp,vec3(-1.65,.15,2.02),vec3(-1.42,.31,2.22),hstub)-(.042-.022*hstub);
      dlog=smin(dlog,dstub,.035);
      if(dlog<.25){
        float la=atan(lp.y-.12,lp.z-1.95);
        float furrow=.018*sin(la*13.+p.x*4.)+.026*(textureLod(t_noise,p*3.6,0.).b-.5);
        dlog-=furrow;
        if(dlog<d){d=smin(d,dlog,.045);mat=2;aux=.28;}
      }
    }
    // 3 Background Understory Forest Trunks & Buttresses receding into humid mist (eliminates flat black void!):
    if(p.y<6.5&&p.z<.4){
      vec2 t1=p.xz-vec2(-2.7,-1.4),t2=p.xz-vec2(2.3,-2.8),t3=p.xz-vec2(-4.4,-5.2);
      float dt1=length(t1)-(.48+.32*exp(-max(p.y,0.)*.8)+.04*sin(atan(t1.y,t1.x)*7.+p.y));
      float dt2=length(t2)-(.55+.38*exp(-max(p.y,0.)*.7)+.05*sin(atan(t2.y,t2.x)*6.-p.y));
      float dt3=length(t3)-(.72+.45*exp(-max(p.y,0.)*.6));
      float dbg=min(min(dt1,dt2),dt3);
      if(dbg<d){d=dbg;mat=2;aux=0.;}
    }
  }

  // 1. Hero Trunk + 5 Buttress Roots + Deep Multi-Octave Craggy Bark & Strangler Fig Flutes:
  if(p.y<27.0){
    vec2 tc=trunk_axis(p.y);
    vec2 q=p.xz-tc;
    float r=length(q);
    if(r<4.2){
      float a=atan(q.y,q.x);
      float outer=trunk_outer_r(p.y,a);
      float b1=textureLod(t_noise,vec3(q*1.16,p.y*.28),0.).b-.5;
      float b2=textureLod(t_noise,vec3(q*2.62,p.y*.55),0.).r-.5;
      float b3=textureLod(t_noise,vec3(q*6.,p.y*1.12),0.).a-.5;
      float bark=.12*b1+.031*b2+.008*b3;
      float dt=(r-(outer+bark))*.66;
      dt=max(dt,p.y-25.8);
      if(dt<d){d=dt;mat=2;aux=0.;}
    }else d=min(d,r-3.85);
  }

  // Eight bent boughs with three octaves of bark relief.
  if(p.y>15.&&p.y<38.2){
    for(int i=0;i<8;i++){
      vec3 a,b;float ra,rb;
      bough_seg(i,a,b,ra,rb);
      float h;
      vec3 bp=p;
      float t_est=sat(dot(p-a,b-a)/dot(b-a,b-a));
      bp.y-=.35*sin(t_est*PI)+.08*sin(t_est*9.4+float(i));
      bp.xz+=.11*vec2(sin(t_est*7.2+float(i)*2.),cos(t_est*6.1+float(i)))*sin(t_est*PI);
      float db=seg3(bp,a,b,h)-mix(ra,rb,h)*(1.+.08*sin(h*15.+float(i)));
      if(db<.45){
        float nb_lo=textureLod(t_noise,p*.52,0.).b-.5;
        float nb_md=textureLod(t_noise,p*2.1,0.).r-.5;
        float nb_hi=textureLod(t_noise,p*6.2,0.).a-.5;
        db-=.048*nb_lo+.024*nb_md+.009*nb_hi;
        if(db<d+.22){
          d=smin(d,db,.22);
          mat=2;aux=0.;
        }
      }else d=min(d,db-.06);
    }
  }

  // Paired twisting lianas.
  if(p.y>.55&&p.y<25.){
    for(int i=0;i<4;i++){
      float fi=float(i);
      float s_h=sat((p.y-1.)/22.);
      // Diagonal catenary drape arching outward from upper boughs & spiraling gently around the understory:
      float ang=-.85+fi*.78+.55*sin(s_h*2.6+fi)+.22*s_h;
      float rad=1.85+1.35*s_h+.48*sin(s_h*PI*1.7+fi*2.1);
      vec2 base_xz=trunk_axis(p.y)+vec2(cos(ang),sin(ang))*rad;
      float sway=.11*sin(time*.95+fi*1.7+p.y*.18)*smoothstep(2.,16.,p.y);
      // Organic crooked kinks & sweeping curves along the vine:
      base_xz+=vec2(sway,.6*sway)+.42*vec2(sin(p.y*.34+fi*1.9),cos(p.y*.29+fi*1.3))+.11*vec2(sin(p.y*1.15+fi),cos(p.y*1.05));
      vec2 Twist=vec2(cos(p.y*3.8),sin(p.y*3.8))*(.011+.004*sin(p.y*1.3));
      float knot=1.+.25*pow(.5+.5*sin(p.y*2.7+fi),6.);
      float dl=min(length(p.xz-base_xz-Twist)-.025*knot,length(p.xz-base_xz+Twist)-.016*knot);
      dl=max(dl,max(1.-p.y,p.y-23.2));
      if(dl<d){d=dl;mat=2;aux=.5;}
    }
  }

  // 4. Act I Fern Fiddleheads (brotos de samambaia):
  if(p.y<1.1&&shot()<16.){
    float bb=0.;
    for(int j=0;j<3;j++){
      vec2 loc=j==0?vec2(-.98,2.55):(j==1?vec2(-1.87,2.78):vec2(.68,1.78));
      float bound=length(p.xz-loc)-.235;
      if(bound>d)continue;
      float df=bound;
      if(bound<.035){
        float sc=j==0?1.09:(j==1?.86:.71);
        vec3 base=vec3(loc.x,ground_h(loc)-.009,loc.y);
        df=fern_cluster(base+(p-base)/sc,base,j==0?.35:(j==1?2.27:-.7),bb)*sc;
      }
      if(df<d){d=df;mat=3;aux=bb;}
    }
  }

  // Epiphytic rosettes along the trunk and upper branch.
  if(p.y>7.&&p.y<33.){
    for(int j=0;j<4;j++){
      vec3 pos,axis;
      float size,hr;
      if(j==0){pos=trunk_ledge(12.3,1.28);axis=vec3(.32,1.,.28);size=1.15;}
      else if(j==1){pos=trunk_ledge(14.6,1.68);axis=vec3(-.46,1.,.82);size=1.38;}
      else if(j==2){pos=trunk_ledge(16.2,2.62);axis=vec3(-.38,1.,.25);size=1.05;}
      else{
        vec3 a,b;float ra,rb;
        bough_seg(4,a,b,ra,rb);
        pos=mix(a,b,.75)+vec3(0.,.35*sin(.75*PI)+mix(ra,rb,.75)-.02,0.);
        axis=vec3(.12,1.,.49);size=.81;
      }
      if(abs(p.y-pos.y)-.72*size>d)continue;
      float db=bromeliad_one(p,pos,axis,size,hr);
      if(db<d){d=db;mat=4;aux=hr;}
    }
  }
  return d;
}

// A tetrahedral stencil needs four field samples and no preferred axis.
vec3 calc_solid_normal(vec3 p,int material){
  int m;float a;
  if(material==1){
    vec2 e=vec2(.002,0.);
    return normalize(vec3(ground_h(p.xz-e.xy)-ground_h(p.xz+e.xy),.004,
                          ground_h(p.xz-e.yx)-ground_h(p.xz+e.yx)));
  }
  vec3 grad=vec3(0.);
  float eps=material==3?.00029:(material==4?.00078:.0024);
  for(int j=0;j<4;j++){
    vec3 e=2.*vec3((j+1)>>1&1,j&1,j>>1)-1.;
    grad+=e*map_solid(p+e*eps,m,a);
  }
  return normalize(grad+vec3(0.,1e-7,0.));
}

// Finite eight-period stack, averaged over a distribution of scale tilts.
// Disorder attenuates the high-order autocorrelation terms.
vec3 stack_response(float opd){
  vec3 phi=TAU*(opd/vec3(493.,458.,422.)-1.);
  vec3 peak=vec3(1.);
  for(int k=1;k<=7;k++){
    float f=float(k);
    peak+=2.*(1.-f/8.)*exp(-.073*f*f)*cos(f*phi);
  }
  vec3 x=(opd-vec3(493.,458.,422.))/vec3(31.,41.,35.);
  return exp(-x*x)*peak*.22;
}
vec3 morpho_bragg(vec3 n,vec3 eye,vec3 light,vec3 tangent,vec2 uv,float footprint){
  vec3 h=normalize(eye+light);
  float alignment=dot(tangent,h);
  float blaze=exp(-alignment*alignment*8.);
  float c=sat(dot(n,eye));
  float s2=1.-c*c;
  float optical=2.*(95.*sqrt(2.4336-s2)+103.*c);
  float fibers=vn(vec2(uv.x*34.,uv.y*138.));
  float taper=1.-.062*smoothstep(.44,1.,uv.x)+.022*(fibers-.5);
  // Scales at different orientations contribute even off the specular axis.
  vec3 band=stack_response(mix(511.,optical,.48)*taper);
  float phase=uv.x*790.+9.*sin(uv.y*11.)+5.*fibers;
  float scales=vn(vec2(uv.x*235.,uv.y*417.));
  float silk=1.+(.14*sin(phase)+.40*(fibers-.5)+.82*(scales-.5))*exp(-footprint*166.);
  vec3 col=vec3(.004,.75,1.38)*band.x+vec3(.006,.16,1.04)*band.y+vec3(.036,.013,.48)*band.z;
  return (col*(.27+.64*blaze+.27*c)+vec3(.002,.014,.106))*silk;
}

float morpho_veins(float u,float v,out float arch){
  float z=v-.38*u+.21*u*u+.003*sin(v*41.+u*13.);
  vec2 dc=vec2((u-.225)/.229,(z-.075+.017*sin(13.*u))/(.071+.16*u));
  float loopD=abs(length(dc)-1.)*.10;
  vec2 fan=vec2(u-.17,z+.01);
  float phase=atan(fan.y,fan.x)*11.+.63*sin(6.*u)+u;
  float rad=abs(sin(phase))*length(fan)*.091;
  float gate=smoothstep(.96,1.01,length(dc));
  float fork=abs(sin(phase+1.33*smoothstep(.46,.93,u)))*.078;
  if(z>.08&&u>.46)rad=min(rad,fork+.0015);
  float vein=min(loopD,mix(.013,rad,gate));
  float costa=abs(v-(.25+.57*sin(pow(u,.72)*2.36)));
  arch=sin(phase*2.)*gate*smoothstep(.11,.35,u);
  return (1.-smoothstep(.0009,.0065,min(costa,vein)))*smoothstep(.02,.08,u);
}

// Articulated body and cambered wing intersections.
bool trace_morpho(vec3 ro,vec3 rd,float t_max,out float t_hit,out vec3 col_out,out float tag_out){
  t_hit=t_max;col_out=vec3(0.);tag_out=0.;
  if(shot()<34.||shot()>=52.)return false;
  vec3 pm;mat3 bm;float flap;
  morpho_pose(time,pm,bm,flap);

  vec3 oc=ro-pm;
  float b=dot(oc,rd),c=dot(oc,oc)-.088;
  if(b*b-c<0.)return false;
  float sq=sqrt(b*b-c);
  if(-b+sq<=0.||-b-sq>=t_max)return false;

  vec3 lro=oc*bm,lrd=rd*bm;
  bool hit=false;
  vec3 ls=sun_dir()*bm;

  // Start on the near side of the body so the wing planes cannot bury the head.
  float t_body=max(.01,-b-.094);
  for(int k=0;k<26;k++){
    vec3 bp=lro+lrd*t_body;
    vec3 ap=vec3(abs(bp.x),bp.y,bp.z);
    float h;
    float abdomen=seg3(bp,vec3(0.,-.005,-.058),vec3(0.,.003,.011),h);
    float rib=.0006*cos(bp.z*645.);
    float db=abdomen-(.0032+.0038*h+rib);
    vec3 chest=bp-vec3(0.,.004,.017);
    db=min(db,length(chest*vec3(1.,1.,.55))-.010);
    db=min(db,length(bp-vec3(0.,.006,.036))-.0081);
    vec3 eye=ap-vec3(.0058,.007,.039);
    db=min(db,length(eye)-.0046);
    ap.y-=.005*sin(clamp((ap.z-.038)*68.,0.,PI));
    float ha;
    float rod=seg3(ap,vec3(.004,.008,.039),vec3(.027,.026,.086),ha);
    db=min(db,rod-.00068-.00072*smoothstep(.78,.98,ha));
    for(int j=0;j<2;j++){
      float x=float(j);
      vec3 knee=vec3(.016,-.013,.024-.024*x);
      db=min(db,seg3(ap,vec3(.004,0.,.018-.012*x),knee,h)-.00084);
      db=min(db,seg3(ap,knee,vec3(.021,-.029,.035-.038*x),h)-.00056);
    }
    if(db<.00027){
      t_hit=t_body;hit=true;tag_out=.47;
      vec3 bn=normalize(vec3(chest.xy,chest.z*.17));
      if(length(eye)<.005)bn=normalize(vec3(eye.x*sign(bp.x),eye.yz));
      float hair=vn(bp.xz*vec2(2930.,1150.));
      float sheen=sat(bn.y)*smoothstep(-.046,.02,bp.z)*smoothstep(.039,.022,bp.z);
      col_out=vec3(.004,.003,.005)*(.44+hair)+vec3(.006,.073,.167)*sheen*hair*hair+vec3(.036,.030,.016)*smoothstep(.66,.96,hair);
      col_out+=vec3(.18,.14,.09)*film(bn,-lrd,ls,.44);
      break;
    }
    t_body+=max(db*.80,.00032);
    if(t_body>min(-b+.097,t_max))break;
  }

  // 2. Left & Right Cambered Wings:
  const float SPAN=.152,CHORD=.102;
  for(int side=-1;side<=1;side+=2){
    float s=float(side);
    float ang=flap;
    vec3 hinge=vec3(s*.004,0.,0.);
    vec3 wx=vec3(cos(ang)*s,sin(ang),0.);
    vec3 wz=vec3(0.,0.,1.);
    vec3 nw0=vec3(-sin(ang)*s,cos(ang),0.);
    // Solve a cambered quadratic patch exactly. Fixed-point projection
    // against the rest plane diverges when a flapping wing turns edge-on.
    vec3 origin=lro-b*lrd-hinge;
    vec2 start=vec2(dot(origin,wx)/SPAN,origin.z/CHORD);
    vec2 delta=vec2(dot(lrd,wx)/SPAN,lrd.z/CHORD);
    vec2 bend=vec2(.024,.0064);
    float A=dot(delta*delta,bend),B=dot(lrd,nw0)+2.*dot(start*delta,bend);
    float C=dot(origin,nw0)+dot(start*start,bend);
    float det=B*B-4.*A*C;
    if(det<0.)continue;
    float root=-.5*(B+(B<0.?-1.:1.)*sqrt(det));
    for(int sheet=0;sheet<2;sheet++){
      float den=sheet==0?root:A;
      if(abs(den)<1e-9)continue;
      float tw=(sheet==0?C:root)/den-b;
      if(tw<=.01||tw>=t_hit)continue;
      vec3 wp=lro+lrd*tw-hinge;
      float u=dot(wp,wx)/SPAN;
      float v=dot(wp,wz)/CHORD;
      if(u<-.02||u>1.04||v<-1.05||v>.98)continue;
      float us=sat(u);

      // The two outlines overlap at the hinge. Round the acute forewing apex.
      float top=.26+.65*sin(pow(us,.72)*2.27);
      float lower=-.20+.52*us*us*us;
      float outer=1.-.54*(v-.67)*(v-.67)+.012*sin(v*41.);
      float d_fw=smin(smin((top-v)*.78,outer-u,.123),(v-lower)*.72,.095);
      vec2 hp=vec2((u-.322+.074*v)*1.39,v+.309);
      float theta=atan(hp.y,hp.x);
      float d_hw=.598+.015*sin(theta*19.)+.007*cos(theta*36.)-length(hp);
      bool in_fw=d_fw>d_hw;
      float d_edge=min(max(d_fw,d_hw),u+.006);
      if(d_edge<=0.)continue;
      float cell_arch;
      float vein_m=morpho_veins(us,v,cell_arch);
      float rad_a=in_fw?atan(v-.33,u-.36):theta;
      // Curved dorsal normal + silky inter-vein membrane billowing + subtle 3D vein ridge relief:
      vec3 n_d=normalize(nw0+.46*(us-.37)*wx+(.26*v+.115*cell_arch)*wz+.04*vein_m*wz);
      vec3 ridge_t=normalize(wx*.88+wz*(v*.35));

      float face=dot(lrd,normalize(nw0+.316*us*wx+.125*v*wz));
      bool dorsal=face<0.;
      vec3 w_world=pm+(bm*(wp+hinge));
      float sun_vis=canopy_sun(w_world,sun_dir());
      float sky_occ=canopy_ao(w_world);
      vec3 sun_E=vec3(3.4,2.95,2.25)*(.25+.90*sun_vis);
      vec3 sky_E=vec3(.28,.46,.82)*(.35+.65*sky_occ);

      vec3 wc;
      if(dorsal){
        vec3 bragg=morpho_bragg(n_d,-lrd,ls,ridge_t,vec2(us,v),tw/(SPAN*U.y));
        // Organic matte velvet-black border that feathers inward along the dark radial veins + dark costa edge!
        float border_w=.066+.016*vein_m+.069*smoothstep(.4,.96,us)*smoothstep(.02,.52,v);
        border_w+=.018*vn(vec2(us,v)*45.);
        float black_b=1.-smoothstep(border_w-.018,border_w+.012,d_edge);
        float phase=rad_a*(in_fw?3.7:3.02)+.37;
        float shape=vn(vec2(phase*3.,d_edge*35.));
        float spotA=length(vec2((d_edge-.036)*1.32,(fract(phase)-.5)*.164))+.024*(shape-.42);
        float spotB=length(vec2((d_edge-.081),(fract(phase+.32)-.5)*.119));
        float spots=1.-smoothstep(.012,.022,spotA);
        spots+=(1.-smoothstep(.009,.017,spotB))*smoothstep(.69,.84,us)*smoothstep(.1,.5,v);
        spots*=smoothstep(.09,.27,us)*(.48+.52*shape);
        spots+=.68*(1.-smoothstep(.002,.011,d_edge))*smoothstep(.48,.94,sin(phase*TAU));
        spots=sat(spots);
        vec3 disc=bragg*(sun_E+sky_E*1.35)*(.32+.95*smoothstep(.03,.69,us));
        // Dark chitin venation with faint specular edge catch:
        vec3 vein_col=vec3(.008,.012,.028)*(sun_E*.3+sky_E)+vec3(.05,.25,.55)*pow(sat(dot(n_d,normalize(ls-lrd))),16.)*.25;
        disc=mix(disc,vein_col,vein_m*.82);
        // Matte velvet-black chitin margin (true low albedo 0.0045 so it stays deep jet-black against bright blue!):
        vec3 matte_blk=vec3(.0045,.0042,.0060)*(sun_E*sat(dot(n_d,ls))+sky_E*1.2);
        matte_blk+=vec3(.025,.020,.030)*pow(1.-sat(dot(n_d,-lrd)),3.);
        vec3 ivory_sp=vec3(.88,.86,.80)*(sun_E*.42+sky_E*.95);
        wc=mix(disc,mix(matte_blk,ivory_sp,spots),black_b);
      }else{
        vec3 vn_n=-n_d;
        vec3 base_b=mix(vec3(.08,.048,.028),vec3(.18,.11,.062),smoothstep(0.,.22,d_edge))*(1.-.45*vein_m);
        float oc1=length(vec2(us-.52,v-.18)),oc2=length(vec2(us-.42,v+.44));
        float od=min(oc1,oc2);
        vec3 eye=mix(vec3(.012),vec3(.72,.48,.12),smoothstep(.026,.036,od)*(1.-smoothstep(.050,.062,od)));
        eye+=vec3(.85)*smoothstep(.012,.004,length(vec2(us-.51,v-.17)));
        base_b=mix(base_b,eye,1.-smoothstep(.056,.068,od));
        wc=base_b*(sun_E*sat(dot(vn_n,ls))*.55+sky_E*.85)+vec3(.14,.09,.04)*sun_E*sat(dot(-vn_n,ls))*.30;
      }

      t_hit=tw;
      col_out=mix(vec3(.008,.009,.013),wc,smoothstep(0.,.135,abs(face)));
      tag_out=.44+.02*s;
      hit=true;
    }
  }
  return hit;
}

// Every node is inside the rotated cell. Include wind displacement in the
// remaining radius before sizing the lamina. No camera-relative occupancy.

float woodHit(vec3 rayOrigin,vec3 rd,vec3 a,vec3 b,float radius,out vec3 normal){
  vec3 axis=b-a;
  float len=length(axis);
  axis/=len;
  vec3 v=rayOrigin-a;
  vec3 dr=rd-axis*dot(rd,axis),w=v-axis*dot(v,axis);
  float A=dot(dr,dr),B=dot(dr,w),D=B*B-A*(dot(w,w)-radius*radius);
  if(D<0.||A<1e-7)return FAR;
  float t=(-B-sqrt(D))/A;
  float along=dot(v+rd*t,axis);
  if(along<0.||along>len)return FAR;
  normal=normalize(w+t*dr);
  return t;
}

bool trace_dda_leaves(vec3 ro,vec3 rd,float t_min,float t_max,
                      out float best,out vec3 n_out,out vec3 uv_leaf,out uint h_out){
  best=t_max;
  vec3 iw=mix(vec3(-1.),vec3(1.),step(vec3(0.),rd))/max(abs(rd),1e-7);
  vec3 a=(vec3(-24.,4.,-24.)-ro)*iw,b=(vec3(24.,41.8,24.)-ro)*iw;
  vec3 lo=min(a,b),hi=max(a,b);
  float tc=max(t_min,max(max(lo.x,lo.y),lo.z));
  float stop=min(t_max,min(min(hi.x,hi.y),hi.z));
  if(stop<=tc)return false;
  vec3 origin=M_DDA*ro,dir=M_DDA*rd;
  vec3 side=step(vec3(0.),dir);
  ivec3 stepCell=ivec3(2.*side-1.);
  vec3 inv=vec3(stepCell)/max(abs(dir),1e-7);
  ivec3 id=ivec3(floor((origin+dir*tc)/CL));
  vec3 edge=((vec3(id)+side)*CL-origin)*inv;
  vec3 stride=abs(CL*inv);
  float gust=gust_env();
  // A box chord is <=78 m. A unit ray crosses <=sqrt(3)/CL cells/m.
  for(int i=0;i<248;i++){
    if(tc>=stop)break;
    int links=int(texelFetch(t_shoots,clamp(id+GRID,ivec3(7,0,0),ivec3(127)),0).r*255.+.5);
    if(links!=0){
      vec3 cc=(vec3(id)+.5)*CL*M_DDA;
      uint h=cell3(id);
      float margin=smoothstep(31.,39.,cc.y);
      vec3 offset=(vec3(rnd(h+1u),rnd(h+2u),rnd(h+3u))-.5)*.19;
      float wave=sin(time*1.35+dot(cc,vec3(.75,.32,.65)));
      float sw=wave*(.006+.007*gust+.012*margin);
      vec3 twig=offset+vec3(sw,.24*sw,-.5*sw);
      float az0=rnd(h+5u)*TAU;
      vec3 axis=normalize(vec3(cos(az0),.78+.62*rnd(h+6u),sin(az0)));
      // Work in a frame near the cell to keep small quadratic roots accurate.
      float center=dot(cc-ro,rd);
      vec3 org=ro+rd*center-cc;
      vec3 wn;
      vec3 root=twig-axis*.082;
      // Each occupied face has a common port. Its endpoints meet exactly
      // even when the two growing tips move independently in the wind.
      for(int iFace=0;iFace<6;iFace++){
        if((links&(1<<iFace))==0)continue;
        ivec3 e=ivec3(0);
        e[iFace%3]=iFace<3?-1:1;
        uint joint=cell3(2*id+e);
        vec3 jitter=vec3(rnd(joint),rnd(joint+1u),rnd(joint+2u))-.5;
        vec3 port=(.5*vec3(e)+(1.-abs(vec3(e)))*.49*jitter)*CL*M_DDA;
        vec3 axisToPort=normalize(port-root);
        float t=woodHit(org,rd,root-axisToPort*.005,port+axisToPort*.012,.0057,wn)+center;
        if(t>t_min&&t<best){
          best=t;n_out=wn;uv_leaf=vec3(0.,0.,-1.);h_out=h;
        }
      }
      float tw=woodHit(org,rd,root,twig+axis*.073,.0056,wn)+center;
      if(tw>t_min&&tw<best){
        best=tw;n_out=wn;uv_leaf=vec3(0.,0.,-1.);h_out=h;
      }
      float kind=textureLod(t_noise,cc/16.,0.).r;
      float shoot=.91+.22*rnd(h+30u);
      for(int k=0;k<(ECO==1?6:9);k++){
        uint hk=h+uint(k)*23u+7u;
        float rank=float(k)/8.;
        vec3 node=twig+axis*(rank*.133-.065);
        float az=az0+float(k)*2.39996+.6*(rnd(hk)-.5)+sw*3.;
        float tilt=-.31+.65*rank+.63*(rnd(hk+1u)-.38)+sw*4.;
        vec3 x=vec3(cos(az)*cos(tilt),sin(tilt),sin(az)*cos(tilt));
        vec3 y=vec3(-sin(az),0.,cos(az));
        y=normalize(y+cross(y,x)*(.78*(rnd(hk+2u)-.5)+sw*3.));
        vec3 z=cross(y,x);
        // Bound the curved blade by a sphere centred at half length.
        // Intersect this growing envelope against all six faces.
        vec3 off=M_DDA*node,forward=.5*(M_DDA*x);
        vec3 limit=min((.5*CL-off)/(.535+forward),(.5*CL+off)/(.535-forward));
        float len=min((.201+.134*rnd(hk+4u))*shoot,min(limit.x,min(limit.y,limit.z)));
        float breadth=.181+.126*kind+.051*rnd(hk+6u);
        // z = bend*u*(1-u) + cup*v^2 + twist*v*(u-.4)
        mat3 basis=mat3(x,y,z);
        vec3 r=(org-node)*basis/len,d=rd*basis;
        float bend=.31+.36*rnd(hk+9u),cup=.31+.37*kind,twist=.51*(rnd(hk+7u)-.5);
        float A=d.y*(cup*d.y+twist*d.x)-bend*d.x*d.x;
        float B=bend*d.x*(1.-2.*r.x)+2.*cup*d.y*r.y+twist*(d.y*(r.x-.4)+r.y*d.x)-d.z;
        float C=bend*r.x*(1.-r.x)+r.y*(cup*r.y+twist*(r.x-.4))-r.z;
        float det=B*B-4.*A*C;
        if(det<0.)continue;
        float rootQ=-.5*(B+(B<0.?-1.:1.)*sqrt(det));
        for(int j=0;j<2;j++){
          float den=j==0?rootQ:A;
          if(abs(den)<1e-8)continue;
          float dt=(j==0?C:rootQ)/den;
          float t=center+dt*len;
          if(t<=t_min||t>=best)continue;
          vec2 st=r.xy+dt*d.xy;
          float u=st.x;
          if(u<0.||u>1.||abs(st.y)>.41)continue;
          float s=sat((u-.085)/.915);
          float width=breadth*pow(max(0.,4.*s*(1.-s)),.72)*(1.15-.39*s);
          width*=1.-.6*smoothstep(.68,.96,s);
          float px=2.*LENS*t/(len*U.y);
          float edgeWave=.047*sin(s*23.+float(k))+.023*sin(s*89.)*(1.-smoothstep(.009,.031,px));
          width=width*(1.+edgeWave)+.011*(1.-smoothstep(.07,.15,u));
          if(abs(st.y)>width)continue;
          float across=st.y/max(width,.00001);
          vec3 normal=z-x*(bend*(1.-2.*u)+twist*st.y)-y*(2.*cup*st.y+twist*(u-.4));
          best=t;
          n_out=normalize(normal+.075*across*y*sin(s*16.+float(k)));
          uv_leaf=vec3(s,across,len);
          h_out=hk;
        }
      }
      if(best<t_max)return true;
    }
    if(edge.x<min(edge.y,edge.z)){tc=edge.x;edge.x+=stride.x;id.x+=stepCell.x;}
    else if(edge.y<edge.z){tc=edge.y;edge.y+=stride.y;id.y+=stepCell.y;}
    else{tc=edge.z;edge.z+=stride.z;id.z+=stepCell.z;}
  }
  return false;
}

// Integrate a local cone of occluders instead of a binary second hit.
float local_leaf_shadow(vec3 p,vec3 l){
  return exp(-1.15*sample_canopy(p+l*.31,.12)-.76*sample_canopy(p+l*.86,.64));
}

vec3 shade_leaf(vec3 p,vec3 rd,vec3 nl,vec3 uvp,uint hk,float dist_t){
  vec3 ls=sun_dir();
  float density=sample_canopy(p,.14);
  float ao=pow(canopy_ao(p),1.19)*exp(-.78*density);
  float sh=canopy_sun(p,ls)*local_leaf_shadow(p,ls);
  float kind=textureLod(t_noise,p/17.,0.).r;
  float splash=textureLod(t_noise,p/6.7,0.).r;
  sh*=.47+.59*smoothstep(.2,.64,splash);
  if(uvp.z<0.)return vec3(.065,.032,.012)*(.32*ao+sh*3.*sat(dot(nl,ls)));
  float u=uvp.x,vv=abs(uvp.y);
  float top=1.-smoothstep(-.09,.09,dot(nl,rd));
  vec3 n=dot(rd,nl)<0.?nl:-nl;
  float nv=sat(dot(n,-rd));
  float px=2.*LENS*dist_t/(U.y*uvp.z*(.34+.66*nv));
  float age=rnd(hk+3u);
  float young=smoothstep(.48,.91,.63*age+.37*splash);
  float rib=exp(-vv/(.027+px*2.6))*.027/(.027+px*2.6);
  float ph=TAU*(u*9.5-vv*1.42-vv*vv*.54+.06*sin(u*28.));
  float lateral=pow(.5+.5*cos(ph),14.)*(1.-smoothstep(.009,.057,px))*(1.-vv);
  float vein=sat(rib+.60*lateral);
  vec3 base=mix(vec3(.007,.057,.015),vec3(.074,.132,.017),smoothstep(.28,.74,kind+.22*(age-.5)));
  base=mix(base,vec3(.235,.325,.035),young);
  base=mix(base,base*vec3(1.38,1.24,1.09)+vec3(.016,.026,.012),1.-top);
  base+=vein*vec3(.062,.068,.012);
  float axil=.54+.46*smoothstep(.02,.69,u);
  vec3 sun=vec3(5.7,4.51,2.64)*sh*axil;
  vec3 sky=vec3(.22,.33,.56)*ao*axil;
  vec3 diff=base*(sun*sat(dot(n,ls))+sky*(.6+.4*n.y)+vec3(.034,.085,.016)*ao);
  vec3 extinction=mix(vec3(2.81,1.42,3.58),vec3(1.18,.95,3.12),young);
  float thickness=1.08+.91*vein-.33*young;
  vec3 trans=transmit(n,rd,ls,extinction,thickness)*sun*.86;
  trans+=exp(-extinction*thickness)*sky*sat(-n.y)*.31;
  float rough=mix(.61,.32,top)+.14*vein+.17*smoothstep(.014,.19,px);
  vec3 coat=sun*film(n,-rd,ls,rough)*mix(.12,.56,top);
  coat+=sky*(.019+.24*pow(1.-nv,5.))*sat(n.y+.35)*mix(.21,1.,top);
  vec3 bounce=(base+vein*vec3(.061,.069,.023))*vec3(.41,.64,.61)*(.09+.52*splash)*axil*(1.-.52*density);
  bounce*=.69+.48*sat(n.y+.36)+.46*sat(dot(n,ls));
  return diff+trans+coat+bounce;
}

// Solve the ray against each bent lamina in its own principal frame.
// z(u,v) = base + tilt.u + curl.(u*u). Keep either root, including overturned edges.
vec3 litter(vec3 bed,vec3 rd,vec3 ls,inout vec3 n,out float rise,out float wet,float px){
  vec2 q=bed.xz;
  vec4 soil=textureLod(t_noise,vec3(q*7.,.41),0.);
  vec4 grit=textureLod(t_noise,vec3(q*16.,.12),max(0.,log2(1350.*px)));
  float clump=smoothstep(.47,.73,vn(q*8.)+.5*(soil.b-.48)+.28*(grit.g-.5));
  vec3 alb=mix(vec3(.049,.026,.013),mix(vec3(.018,.08,.012),vec3(.17,.29,.028),soil.g),clump);
  alb*=.20+2.3*soil.r*grit.a;
  n=normalize(n+vec3(grit.r-.5,0.,grit.g-.5)*1.6);
  wet=.39;
  float best=0.,shade=1.;
  vec2 suv=vec2(0.);
  uint seed=0u;
  // Moss cushions. Intersect upright ellipsoids in the clumps between leaves.
  if(clump>.21){
    for(int i=0;i<5;i++){
      vec2 cell=floor(q*93.+float(i)*.37);
      uint h=cell2(ivec2(cell)+i*33);
      vec2 tip=(cell+.5+.66*(vec2(rnd(h),rnd(h+1u))-.5)-float(i)*.37)/93.;
      vec3 r=vec3(1.,.47,1.);
      vec3 w=vec3(q.x-tip.x,-.001,q.y-tip.y)*r,dir=rd*r;
      float rad=(.00072+.00162*rnd(h+2u))*clump*smoothstep(.21,.52,clump)*(1.-smoothstep(.0015,.004,px));
      float b=dot(w,dir),det=b*b-dot(dir,dir)*(dot(w,w)-rad*rad);
      if(det>0.){
        float t=(-b-sqrt(det))/dot(dir,dir);
        if(t<best){
          n=normalize((w+t*dir)*r);
          alb=mix(alb,vec3(.143,.218,.025)*(.5+grit.a),rnd(h+4u)*.77);
          wet=.26;
          best=t;
        }
      }
    }
  }
  // Small flattened stream pebbles.
  for(int j=0;j<4;j++){
    ivec2 cell=ivec2(floor(q*14.-.5))+ivec2(j%2,j/2);
    uint stone=cell2(cell);
    if(rnd(stone+2u)>.32)continue;
    vec2 center=(vec2(cell)+.32+.36*vec2(rnd(stone+1u),rnd(stone+4u)))/14.;
    float radius=.006+.016*rnd(stone);
    vec3 ratio=vec3(1.,2.,1.35);
    vec3 off=(bed-vec3(center.x,ground_h(center)-.001,center.y))*ratio,dr=rd*ratio;
    float b=dot(off,dr),det=b*b-dot(dr,dr)*(dot(off,off)-radius*radius);
    if(det>0.){
      float t=(-b-sqrt(det))/dot(dr,dr);
      if(t>best)continue;
      best=t;
      n=normalize((off+dr*best)*ratio+.003*(grit.rgb-.5));
      alb=vec3(.095,.076,.052)*(.28+1.6*soil.b)*(.55+.84*grit.b);
    }
  }
  const float grid=GRID_LITTER;
  // Swept segment plus the largest possible blade on either side.
  // The 5x5 stencil reaches >=.376 m from its midpoint in both axes.
  vec3 bedN=n,bedAlb=alb;
  float bedWet=wet,bedT=best;
  ivec2 home=ivec2(floor((q-.174*rd.xz)/grid));
  for(int j=0;j<25;j++){
    ivec2 id=home+ivec2(j%5-2,(j/5)%5-2);
    vec2 cellMid=(vec2(id)+.5)*grid;
    vec2 local=q-cellMid;
    vec2 sweep=local-rd.xz*clamp(dot(local,rd.xz)/max(dot(rd.xz,rd.xz),.0001),0.,.348);
    if(dot(sweep,sweep)>.077&&dot(local,local)>.112)continue;
    for(int layer=0;layer<3;layer++){
      uint h=cell2(id+layer*157);
      vec2 center=litterCenter(id,h);
      vec2 dif=q-center;
      vec2 foot=dif-rd.xz*clamp(dot(dif,rd.xz)/max(dot(rd.xz,rd.xz),.0001),0.,.348);

      float size=.071+.079*rnd(h+3u);
      if(length(foot)>size*1.13&&length(dif)>size*1.3+.044)continue;
      float a=rnd(h+2u)*TAU;
      mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
      vec2 axes=size*vec2(1.,.28+.26*rnd(h+4u));
      vec2 uv=rot*dif/axes,du=rot*rd.xz/axes;
      ivec3 addr=ivec3(2*layer,id+64);
      float z;
      if(all(lessThan(abs(id),ivec2(64)))){
        z=(texelFetch(t_shoots,addr,0).r+256.*texelFetch(t_shoots,addr+ivec3(1,0,0),0).r)*(255./60000.)-.125;
      }else z=ground_h(center);
      float ht=z-bed.y+.002+.018*rnd(h+6u);
      vec2 curl=size*(vec2(rnd(h+7u),rnd(h+8u))-.38)*vec2(.28,.19);
      vec2 slope=size*(vec2(rnd(h+9u),rnd(h+10u))-.5)*.19;
      vec2 shUV=uv+rot*ls.xz/axes*max(0.,ht)*1.65;
      shade*=1.-.48*(1.-smoothstep(size*1.05,size*1.3+.044,length(dif)))*smoothstep(.003,.017,ht)*smoothstep(1.24,.45,dot(shUV,shUV));
      float A=dot(curl,du*du),B=dot(2.*curl*uv+slope,du)-rd.y,C=dot(uv,curl*uv+slope)+ht;
      float disc=B*B-4.*A*C;
      if(disc<0.)continue;
      float root=-.5*(B+(B<0.?-1.:1.)*sqrt(disc));
      for(int k=0;k<2;k++){
        if((k==0&&abs(root)<1e-10)||(k==1&&abs(A)<1e-10))continue;
        float t=k==0?C/root:root/A;
        if(t>best||t<-.348)continue;
        vec2 st=uv+du*t;
        if(abs(st.x)>1.||abs(st.y)>1.28)continue;
        float s=st.x;
        float y=st.y-.13*sin(3.4*s+float(h&15u))-.06*s*s;
        float width=pow(max(0.,1.-s*s),.66)*(1.-.26*s);
        vec2 xy=bed.xz+t*rd.xz;
        float rag=vn(xy*86.);
        float rotSpot=vn(xy*41.+float(h&31u));
        width*=1.+.22*(rag-.5)-.36*smoothstep(.65,.91,rotSpot);
        if(abs(y)>width||rotSpot+.22*rag>1.088)continue;
        seed=h;
        best=t;
        suv=vec2(s,y);
        vec2 grad=((2.*curl*st+slope)/axes)*rot;
        n=normalize(vec3(-grad.x,1.,-grad.y));
        if(dot(n,rd)>0.)n=-n;
      }
    }
  }
  rise=best*rd.y;
  if(seed!=0u){
    vec2 xy=q+best*rd.xz;
    float age=rnd(seed+5u),u=suv.x,y=abs(suv.y);
    vec4 leaf=textureLod(t_noise,vec3(xy*3.7,float(seed&31u)*.13),0.);
    vec4 fiber=textureLod(t_noise,vec3(xy*11.,.31),max(0.,log2(900.*px)));
    float rib=exp(-y*44.);
    float phase=(u-.52*y-.16*y*y+.047*leaf.a)*26.;
    float branch=pow(max(0.,cos(phase)),20.)*(1.-y);
    float spot=smoothstep(.57,.76,fiber.g*.5+leaf.a*.5);
    branch+=.21*pow(max(cos(phase*2.+y*21.),0.),10.);
    alb=mix(vec3(.040,.013,.006),vec3(.22,.060,.012),smoothstep(.08,.55,age));
    alb=mix(alb,vec3(.28,.143,.045),smoothstep(.47,.82,age));
    alb=mix(alb,vec3(.072,.095,.013),smoothstep(.81,.99,age));
    alb*= (.22+leaf.b*1.04+.58*fiber.a)*(.46+leaf.r)* (1.-.78*spot);
    alb+=vec3(.163,.088,.033)*(rib+.42*branch)*(.55+leaf.g);
    float a=rnd(seed+2u)*TAU;
    vec2 veinGrad=vec2(-sin(a),cos(a))*sign(suv.y)*(.46*rib+.07*sin(phase));
    n.xz+=veinGrad+.49*(leaf.rg-.5)+.28*(fiber.ba-.5);
    n=normalize(n);
    float resolved=(1.-smoothstep(.23,.348,-best))*(1.-smoothstep(.006,.014,px));
    n=normalize(mix(bedN,n,resolved));
    alb=mix(bedAlb,alb,resolved);
    wet=mix(bedWet,.52+.4*leaf.a,resolved);
    rise=mix(bedT,best,resolved)*rd.y;
  }
  return alb*mix(shade,1.,smoothstep(0.,.032,rise))*(.62+.38*smoothstep(0.,.013,rise));
}

float pano_height(vec2 xz,out float bay,out float gap,out float species){
  float z=max(-xz.y,8.);
  vec2 uv=vec2((xz.x/z+1.08)/2.52,(log2(z)-3.)/9.5);
  vec4 data=textureLod(t_relief,uv,0.);
  gap=data.b;
  species=data.a;
  bay=smoothstep(-75.,150.,xz.x+.16*(z-75.))*smoothstep(48.,145.,z);
  float elevation=dot(data.xy,vec2(256.,1.))*(255./80.)-24.;
  return mix(20.,elevation,smoothstep(10.,27.,z));
}

// 4-Tap Raymarched Sun Shadow across Act IV Canopy Crowns, Serra do Mar Ravines & Island!
float pano_shadow(vec3 p,vec3 ls){
  float sh=1.,s=8.;
  for(int i=0;i<4;i++){
    vec3 q=p+ls*s;
    float bo,cg,sp;
    float h=pano_height(q.xz,bo,cg,sp);
    sh=min(sh,sat(.5+3.2*(q.y-h)/s));
    s*=2.4;
  }
  return .12+.88*sh;
}

vec3 distant_world(vec3 ro,vec3 rd,float t_start,float t_limit,out float t_eff){
  vec3 ls=sun_dir();
  vec3 sky=sky_radiance(rd);
  t_eff=FAR;
  if(t_limit<FAR*.5)return vec3(0.);

  vec3 bg=sky;
  if(shot()>=52.&&rd.y<.32){
    float t=10.,prev=t;
    const float SEA_Y=2.;
    bool hit_v=false;
    for(int i=0;i<615;i++){
      if(t>4600.)break;
      vec3 p=ro+rd*t;
      float bay_o,cg,sp;
      float lh=pano_height(p.xz,bay_o,cg,sp);
      float hs=max(lh,SEA_Y);
      if(p.y<=hs){
        hit_v=true;break;
      }
      prev=t;
      // Short steps near silhouettes and an analytic sea intersection outside the atlas.
      if(p.x>180.&&rd.x>0.&&-p.z>1170.)break;
      if(p.y>60.&&t<140.){t=140.;continue;}
      float max_s=max(1.,t*.018);
      t+=min(max((p.y-hs)*.20,.051+.0028*t),max_s);
    }
    float t_inf_sea=rd.y<-.0003?(ro.y-SEA_Y)/(-rd.y):-1.;
    if(!hit_v&&t_inf_sea>0.&&t_inf_sea<40000.){
      hit_v=true;prev=t_inf_sea;t=t_inf_sea;
    }
    if(hit_v){
      float ta=prev,tb=t,bay_o=1.,cg=1.,sp=.5,lh=-18.;
      if(tb<=4600.){
        for(int b=0;b<7;b++){
          t=(ta+tb)*.5;
          vec3 p=ro+rd*t;
          lh=pano_height(p.xz,bay_o,cg,sp);
          if(p.y<=max(lh,SEA_Y))tb=t;else ta=t;
        }
        t=(ta+tb)*.5;
      }
      vec3 p=ro+rd*t;
      if(t<=4600.)lh=pano_height(p.xz,bay_o,cg,sp);
      if(t_eff>=FAR)t_eff=min(t,FAR);

      if(lh<SEA_Y){
        // Sunlit Atlantic Ocean Bay:
        float wave_fade=1./(1.+t*.0013);
        vec2 slope=vec2(0.);
        float footprint=t*.82/U.y;
        for(int j=0;j<6;j++){
          float f=float(j),k=.32*exp2(f);
          vec2 axis=vec2(cos(f*2.4),sin(f*2.4));
          float phi=dot(p.xz,axis)*k+time*sqrt(9.81*k)+vn(p.xz*k*.09)*4.;
          slope+=axis*cos(phi)*(.018+.004*f)/(1.+footprint*k);
        }
        slope+=.085*wave_fade/(1.+footprint*.84)*(vec2(vn(p.xz*.41+time*.2),vn(p.xz*.26-time*.3))-.5);
        vec3 sn=normalize(vec3(slope.x,1.,slope.y));
        float fr=.021+.979*pow(1.-sat(dot(sn,-rd)),5.);
        vec3 refl=sky_radiance(reflect(rd,sn));
        float glit=film(sn,-rd,ls,.29+.11*smoothstep(.4,2.,footprint))*1.60;
        float surf_line=smoothstep(-1.8,1.88,lh)*(.55+.45*sin(lh*5.5+time*1.8))*(1.-smoothstep(3500.,4400.,t));
        vec3 water_base=mix(vec3(.007,.048,.125),vec3(.045,.19,.21),smoothstep(-7.,1.7,lh));
        bg=mix(water_base,.64*refl,fr*.81)+vec3(2.8,1.90,.88)*glit+vec3(.72,.78,.82)*surf_line*.60;
      }else{
        float eps=max(.265,t*.00142),bo2,cg2,sp2;
        float hx=pano_height(p.xz+vec2(eps,0.),bo2,cg2,sp2);
        float hz=pano_height(p.xz+vec2(0.,eps),bo2,cg2,sp2);
        float f_fade=1.-smoothstep(60.,390.,t);
        float hmx=pano_height(p.xz-vec2(eps,0.),bo2,cg2,sp2);
        float hmz=pano_height(p.xz-vec2(0.,eps),bo2,cg2,sp2);
        vec3 tn=normalize(vec3(hmx-hx,2.*eps,hmz-hz));
        // LOD follows projected texel size including foreshortening.
        float cone=2.*LENS*t/(U.y*(.48+.52*abs(dot(rd,tn))));
        float lod=max(0.,log2(58.*cone));
        vec3 q=p;
        q.xz+=vec2(.037,.019)*sin(dot(p.xz,vec2(.82,.54))+time*1.65)*f_fade;
        vec3 tuft=textureLod(t_noise,q*.17,max(0.,lod-1.5)).rgb;
        float bough=textureLod(t_noise,q*.081,max(0.,lod-2.6)).r;
        vec4 spray=textureLod(t_noise,q*.58,max(0.,lod-1.15));
        float leaf_var=spray.g;
        tn=normalize(tn+vec3(0.,.56,0.)*f_fade+f_fade*(1.48*(tuft-.5)+1.11*(spray.bga-.5)));
        tn=normalize(tn+.48*(textureLod(t_noise,p*.033,0.).rgb-.5));
        vec3 c_em=vec3(.008,.045,.017);
        vec3 c_ol=vec3(.052,.094,.018);
        vec3 c_au=vec3(.155,.185,.018);
        vec3 f_col=mix(c_em,c_ol,smoothstep(.25,.65,sp+.22*(leaf_var-.5)));
        f_col=mix(f_col,c_au,smoothstep(.66,.94,sp)*smoothstep(.35,.85,leaf_var));
        // Deep dark inter-crown & inter-leaf-tuft AO crevices:
        float ao_crown=(.24+.76*cg)*mix(1.,.41+1.04*smoothstep(.26,.71,leaf_var),f_fade);
        f_col*=ao_crown*mix(1.,.43+1.12*smoothstep(.26,.69,bough),f_fade);

        // Exposed dark wet Serra do Mar gneiss/granite cliff outcrops & rocky sea-cliff base on island:
        vec2 seam=vec2(p.x*.058+p.z*.042,(p.y-.29*p.x+.13*p.z)*.153);
        float rock_streak=.68*vn(seam)+.32*vn(seam*2.6);
        float strata=smoothstep(.31,.71,rock_streak+.2*(vn(p.xz*.33)-.5));
        float cliff_mask=(1.-smoothstep(.53,.86,tn.y+.21*(rock_streak-.5)))*smoothstep(95.,220.,t);
        cliff_mask=max(cliff_mask,smoothstep(9.,2.2,p.y)*smoothstep(365.,510.,t)*.88);
        vec3 rock_col=mix(vec3(.050,.038,.032),vec3(.25,.211,.175),strata)*(.65+.5*vn(p.xz*.22));
        f_col=mix(f_col,rock_col,cliff_mask);

        float t_sh=pano_shadow(p+tn*1.5,ls);
        vec3 rockBounce=vec3(.125,.123,.113)*(.42+.58*strata)*cliff_mask;
        f_col+=rockBounce*.17;
        float ndl=sat(dot(tn,ls))*t_sh;
        // Golden thin-leaf backlit rim translucency + wet cuticle glints on midground crowns!
        float rim=pow(sat(dot(rd,ls)),3.2)*smoothstep(520.,32.,t)*t_sh*(1.-cliff_mask)*(.4+.9*leaf_var);
        vec3 hv=normalize(ls-rd);
        float wet_glint=pow(sat(dot(tn,hv)),42.)*t_sh*f_fade*(1.-cliff_mask)*.12;
        bg=f_col*(vec3(5.6,4.3,2.55)*(ndl+.42*rim)+vec3(.16,.25,.43)*(.38+.62*tn.y)*ao_crown+rockBounce)+vec3(1.1,.92,.62)*wet_glint*ao_crown;

        // Layered Valley Mist Strata tucked into Serra do Mar ravines & coastal coves:
        float m_noise=vn(p.xz*.012-vec2(time*.02,0.))*.6+vn(p.xz*.034+vec2(0.,time*.015))*.4;
        float mist_low=exp(-pow(max(p.y-23.,0.)/14.,2.))*smoothstep(75.,380.,t)*(1.-bay_o*.75)*smoothstep(.30,.76,m_noise);
        float mist_mid=exp(-pow(abs(p.y-88.)/28.,2.))*smoothstep(350.,1400.,t)*(1.-bay_o)*smoothstep(.32,.78,m_noise);
        float mist_amt=sat(mist_low*.35+mist_mid*.44);
        vec3 mist_lit=mix(vec3(.30,.44,.66),vec3(1.20,.92,.58),(.25+.75*t_sh)*pow(sat(dot(rd,ls)*.5+.5),2.));
        bg=mix(bg,mist_lit,mist_amt);
      }
      // Layered Rayleigh blue + golden Mie atmospheric perspective across distance (500 m -> 4,500 m):
      float mu=sat(dot(rd,ls));
      float altitude=(p.y-ro.y)/124.;
      float column=abs(altitude)<.001?1.:(1.-exp(-altitude))/altitude;
      vec3 beta=vec3(.00019,.00022,.00027);
      vec3 T=exp(-t*column*beta);
      vec3 air=vec3(.2,.31,.53)*(.76+.24*mu*mu)+vec3(.63,.39,.17)*min(1.4,hg(mu,.68));
      bg=mix(air,bg,T);
    }
  }else if(shot()<52.){
    // Full-Hemisphere 360-deg Multi-Layered Rainforest Canopy & Understory Cathedral!
    // (Wraps all the way overhead to rd.y = +0.98 — completely eliminates flat beige horizon wall & white horizon leaks!)
    float a=atan(rd.x,-rd.z);
    if(shot()<16.){
      // Act I Deep Humid Forest Floor Understory: dark misty buttress trunks, palm silhouettes & dappled sunbeams!
      float trk=smoothstep(.38,.52,vn(vec2(a*5.5,1.2)))*smoothstep(.55,.05,rd.y);
      float fronds=vn(vec2(a*18.,rd.y*22.))*0.55+vn(vec2(a*42.,rd.y*48.))*0.45;
      float beam=pow(sat(dot(normalize(vec2(rd.x,rd.z)),normalize(vec2(ls.x,ls.z)))),4.)*smoothstep(-.05,.45,rd.y);
      float fleck=smoothstep(.76,.90,fronds)*smoothstep(.04,.35,rd.y);
      vec3 deep_under=mix(vec3(.004,.014,.005),vec3(.014,.036,.010),fronds)*(1.-.65*trk);
      bg=deep_under+vec3(.16,.24,.09)*beam*.32+vec3(.85,.72,.35)*fleck*(.3+.7*beam);
    }else{
      // Acts II & III Upper Canopy Cathedral: deep velvety rainforest shadow depth + crisp distant leaf-spray silhouettes!
      vec2 sp_uv=rd.xz/max(rd.y+.62,.28);
      float macro_c=vn(sp_uv*3.2)*.55+vn(sp_uv*8.5+7.)*.45;
      float fine_l=vn(sp_uv*28.+13.)*.52+vn(sp_uv*64.+31.)*.32+vn(sp_uv*135.+59.)*.16;
      float leaf_sil=smoothstep(.34,.44,macro_c*.45+fine_l*.55);
      float sun_align=sat(dot(rd,ls));
      // In Act II mid-trunk (time < 33s), lower horizon angles look into deep dark forest trunks & foliage,
      // with sky pinholes opening strictly higher overhead (rd.y > 0.20) so the foreground mossy trunk pops!
      float h_gate=mix(smoothstep(.16,.38,rd.y),smoothstep(-.02,.16,rd.y),smoothstep(28.,36.,time));
      float gap_th=mix(.20,.54,pow(sun_align,4.5))*h_gate;
      float sky_pin=(1.-smoothstep(gap_th-.035,gap_th+.025,macro_c*.38+fine_l*.62))*h_gate;
      float sun_fleck=smoothstep(.74,.88,fine_l)*(.15+.85*pow(sun_align,3.))*h_gate;
      // True deep AgX shadow values (0.0012..0.0055) so background never turns into a flat bright apple-green wall!
      float far_trk=smoothstep(.42,.56,vn(vec2(a*6.5,2.4)))*smoothstep(.35,-.05,rd.y);
      vec3 dark_fol=mix(vec3(.0010,.0042,.0014),vec3(.0045,.0135,.0030),leaf_sil)*(1.-.65*far_trk)
                   +vec3(.06,.09,.010)*sun_fleck*(1.-sky_pin);
      vec3 gap_sky=mix(vec3(.16,.32,.62),vec3(1.55,1.18,.68),pow(sun_align,4.));
      bg=mix(dark_fol,gap_sky,sky_pin);
    }
  }
  return bg;
}

// Trace and shade one primary or AA ray.
vec3 trace_ray(vec3 ro,vec3 rd,float t_start,float t_far,out vec2 dist_tag){
  float t=t_start,t_solid=t_far;
  int s_mat=0;float s_aux=0.;
  bool hit_s=false;
  float s_lim=min(t_far,58.);
  for(int i=0;i<164;i++){
    if(t>=s_lim)break;
    int m;float a;
    float d=map_solid(ro+rd*t,m,a);
    // Sub-millimetre hit threshold on fern pinnae (m == 3) resolves individual 5mm leaflets without fusing gaps!
    float cone=t*2.*LENS/U.y;
    float eps=m==3?.00021+.092*cone:(m==1?.00021:(m==4?.00029+.092*cone:.00086+.33*cone));
    if(d<eps){
      t_solid=t;s_mat=m;s_aux=a;hit_s=true;break;
    }
    t+=d*((m==3||m==4)&&d<.075?.48:.72);
  }

  float t_mor;vec3 c_mor;float tag_mor;
  bool hit_m=trace_morpho(ro,rd,t_solid,t_mor,c_mor,tag_mor);
  float near_lim=hit_m?t_mor:t_solid;

  float t_leaf;vec3 n_leaf,uv_leaf;uint h_leaf;
  bool hit_l=trace_dda_leaves(ro,rd,t_start,near_lim,t_leaf,n_leaf,uv_leaf,h_leaf);

  vec3 ls=sun_dir();
  vec3 c;
  float final_t=FAR,tag=0.;

  if(hit_l){
    final_t=t_leaf;
    tag=.15+.20*rnd(h_leaf);
    c=shade_leaf(ro+rd*t_leaf,rd,n_leaf,uv_leaf,h_leaf,t_leaf);
  }else if(hit_m){
    final_t=t_mor;
    tag=tag_mor;
    c=c_mor;
  }else if(hit_s){
    final_t=t_solid;
    vec3 p=ro+rd*t_solid;
    vec3 n=calc_solid_normal(p,s_mat);
    float s_vol=s_mat==1?0.:canopy_sun(p+n*.08,ls);
    float s_loc=local_leaf_shadow(p+n*.04,ls);
    float sh=pow(s_vol,1.25)*s_loc;
    float ao=pow(canopy_ao(p+n*.15),1.25);
    vec3 sun_E=vec3(5.8,4.65,2.85)*sh;
    vec3 sky_E=vec3(.16,.32,.62)*ao;

    if(s_mat==1){
      float rise,wet;
      vec3 alb=litter(p,rd,ls,n,rise,wet,t_solid*2.*LENS/U.y);
      p+=rd*(rise/min(-.001,rd.y));
      final_t=length(p-ro);
      float depth=PUDDLE_Y-p.y;
      if(depth>0.){
        final_t=(PUDDLE_Y-ro.y)/rd.y;
        tag=1.+depth*10.;
      }else tag=.05;
      vec2 g=p.xz-ls.xz*p.y/ls.y;
      float fleck=vn(g*2.1+vec2(1.,.42))*.56+vn(g*5.1)*.29+.15*vn(g*15.);
      float pool=exp(-dot(g-vec2(-1.22,2.83),g-vec2(-1.22,2.83))*2.);
      vec3 key=vec3(5.4,3.77,1.81)*smoothstep(.43,.72,fleck+.15*pool);
      vec3 fill=vec3(.51,.52,.54)*(.52+.48*sat(n.y));
      float rootDist=min(length(p.xz-vec2(-.98,2.55)),length(p.xz-vec2(-1.87,2.78)));
      float stalkShadow=length((p.xz-vec2(-1.02,2.60))*vec2(1.,.58));
      key*=.16+.84*smoothstep(.034,.13,stalkShadow);
      float contact=.064+.936*smoothstep(.029,.121,rootDist);
      float shore=smoothstep(-.034,.004,depth);
      c=alb*(fill+key*(.08+sat(dot(n,ls))))*contact;
      vec3 submerged=c*exp(-vec3(58.,78.,94.)*max(depth,0.))*(.34+.16*vn(p.xz*24.+time*.49));
      c+=film(n,-rd,ls,mix(.45,.32,wet))*key*wet*.14*contact;
      c+=vec3(.046,.070,.095)*wet*(.06+.48*pow(1.-sat(dot(n,-rd)),4.))*(.4+.6*shore);
      c=mix(c,submerged,smoothstep(-.001,.004,depth));
    }else if(s_mat==2){
      tag=.08;
      float lod=max(0.,log2(t_solid*495./U.y));
      float filt=smoothstep(.45,2.4,lod);
      vec3 warp=textureLod(t_noise,p*vec3(.71,.28,.71),0.).rgb-.5;
      vec3 wood=p*vec3(2.3,.38,2.3)+warp*.24;
      vec4 grain=textureLod(t_noise,wood,max(0.,lod-1.34));
      vec4 flake=textureLod(t_noise,wood*3.1,lod);
      vec4 fleck=textureLod(t_noise,p*5.,lod);
      float fissure=abs(grain.b+.28*flake.b-.64);
      float crack=max(.83*exp(-fissure*mix(47.,22.,filt))*(1.-.41*filt),smoothstep(.42,.74,1.-(.64*grain.g+.36*flake.g)));
      float cavity=.16+.84*(1.-crack);
      vec4 patchy=textureLod(t_noise,p*.54,0.);
      float colony=.50*patchy.r+.30*grain.b+.2*fleck.a;
      float moss=smoothstep(.45-.045*filt,.64+.045*filt,colony+.23*n.y+.095*warp.b);
      float crust=smoothstep(.52-.055*filt,.65+.055*filt,patchy.g*.64+grain.r*.23+fleck.a*.13)*(1.-moss);
      vec3 bark=mix(vec3(.034,.018,.009),vec3(.177,.095,.046),.5*grain.b+.5*flake.a)*cavity;
      vec3 lich=mix(vec3(.105,.134,.087),vec3(.37,.35,.24),fleck.b);
      vec3 velvet=mix(vec3(.008,.042,.009),vec3(.146,.237,.024),smoothstep(.22,.71,fleck.g+.32*warp.g));
      vec3 alb=mix(mix(bark,lich,crust),velvet,moss)*(.36+1.21*fleck.a);
      if(s_aux>.4)alb*=vec3(.75,.8,.66);
      n=normalize(n+.38*(grain.rgb-.5)+.37*(flake.rgb-.5)+moss*.52*(fleck.gbr-.5));
      vec3 key=normalize(vec3(.82,.42,.55));
      float shafts=smoothstep(.34,.72,.54*patchy.b+.31*grain.b+.15*fleck.b+.19*sin(p.y*2.-p.x));
      float facing=sat(dot(n,key));
      vec3 warm=vec3(3.35,2.27,1.24)*(.11+.89*shafts);
      float contact=1.;
      if(p.y>7.&&p.y<19.){
        float d=min(length(p-trunk_ledge(14.6,1.68)),min(length(p-trunk_ledge(12.3,1.28)),length(p-trunk_ledge(16.2,2.62))));
        contact=.17+.83*smoothstep(.12,.69,d);
      }
      vec3 irradiance=warm*facing+sun_E*sat(dot(n,ls))+vec3(.235,.288,.33)*(.7+.3*n.y)+sky_E;
      c=alb*irradiance*contact;
      c+=moss*vec3(.073,.123,.014)*irradiance*pow(1.-sat(dot(n,-rd)),2.8);
      c+=contact*(1.-.85*moss)*(.19+.30*crack)*(warm*film(n,-rd,key,.48)+sun_E*film(n,-rd,ls,.44));
      if(shot()<16.)c*=.15+.64*(1.-smoothstep(.05,1.,p.y))*smoothstep(1.5,2.5,p.z);
    }else if(s_mat==3){
      tag=.32;
      float height=p.y-ground_h(p.xz);
      float base_ao=.18+.82*smoothstep(.008,.17,height);
      float blade=step(s_aux,-.05),tip=sat(-s_aux);
      float mott=textureLod(t_noise,p*16.,max(0.,log2(1150.*t_solid/U.y))).a;
      vec3 key=vec3(4.12,2.43,1.22)*(.28+.72*base_ao)*(.40+.94*mott);
      float cover=textureLod(t_noise,p*2.8,0.).g;
      key*=.22+.78*smoothstep(.14,.64,cover+.11*tip);
      vec3 tissue=mix(vec3(.029,.096,.009),vec3(.28,.145,.032),sat(s_aux));
      vec3 subs=transmit(n,rd,ls,vec3(1.59,.96,3.68),2.37-.48*blade-.18*tip+.24*s_aux);
      float fuzz=pow(1.-sat(dot(n,-rd)),2.1);
      c=base_ao*(tissue*(.54+key*sat(dot(n,ls)))+subs*key);
      c+=base_ao*key*(vec3(.106,.101,.023)*fuzz*(1.-.78*blade)+.115*film(n,-rd,ls,.48));
    }else{
      tag=.38;
      vec4 nb=textureLod(t_noise,p*7.5,max(0.,log2(590.*t_solid/U.y)));
      if(s_aux==-.5){
        c=mix(vec3(.022,.012,.004),vec3(.028,.080,.006),nb.g)*(.42+sky_E+sun_E*sat(dot(n,ls)));
      }else if(s_aux==-2.){
        vec3 refl=reflect(rd,n);
        float gap=smoothstep(.58,.72,vn(refl.xz*6.));
        c=vec3(.055,.009,.006)+vec3(.22,.35,.43)*(.18+gap)+film(n,-rd,ls,.18)*sun_E;
      }else{
        float tier=floor(s_aux*.001);
        float code=s_aux-1000.*tier;
        float s=floor(code/3.)/300.,lat=mod(code,3.)-1.5;
        float stripe=.38*cos(lat*54.+nb.a*1.6)+.58*(vn(vec2(lat*32.,s*4.))-.5);
        float rib=exp(-abs(lat)*27.);
        float red=smoothstep(.28,.88,.13+.32*tier+.39*(1.-s)+.24*(nb.r-.5));
        vec3 green=mix(vec3(.012,.065,.009),vec3(.12,.214,.023),.56*nb.b+.31*s);
        vec3 ruby=mix(vec3(.082,.002,.011),vec3(.57,.009,.021),.52*s+.6*nb.r);
        vec3 alb=mix(green,ruby,red)*(.74+.46*nb.a+.054*stripe+.18*rib);
        float edge=smoothstep(.94,1.,abs(lat));
        alb+=vec3(.036,.022,.006)*edge;
        vec4 dew=textureLod(t_noise,p*13.6,max(0.,log2(1050.*t_solid/U.y)));
        float bead=smoothstep(.69,.81,dew.r);
        float ring=smoothstep(.67,.75,dew.r)*(1.-bead);
        alb*=.56+.77*dew.b+.17*stripe;
        n=normalize(n+.19*(nb.rgb-.5)+ring*1.34*(dew.gba-.5));
        alb*=1.-.26*ring;
        float axil=.17+.83*smoothstep(.02,.67,s);
        int m;float a;
        float gap=map_solid(p+n*.024,m,a);
        axil*=.36+.64*sat(gap/.021);
        vec3 key=normalize(vec3(-.46,.78,.68));
        vec3 soft=vec3(1.36,1.12,.91)*(.38+.62*sat(dot(key,n)));
        vec3 light=vec3(3.2,2.18,1.12)*(.16+.84*sh);
        vec3 tissue=mix(vec3(2.56,1.72,4.3),vec3(1.02,4.48,3.92),red);
        vec3 glow=transmit(n,rd,ls,tissue,1.36+.45*rib-.51*edge);
        c=(alb*(soft+sky_E+light*sat(dot(n,ls)))+light*glow)*axil;
        float fres=pow(1.-sat(dot(n,-rd)),4.);
        c+=axil*(light*film(n,-rd,ls,.33)+soft*film(n,-rd,key,.43-.20*bead)
              +vec3(.23,.36,.49)*(.014+.41*fres+bead*(.15+.92*sat(n.y))+.28*ring)*sat(n.y+.34));
      }
    }
  }else{
    float t_bg;
    c=distant_world(ro,rd,t_start,FAR,t_bg);
    final_t=t_bg;
    tag=0.;
  }

  dist_tag=vec2(final_t,tag);
  return c;
}

// Weight secondary rays continuously by the spatial extent of a silhouette.
// Keep the first depth for focus and the optical thickness at the meniscus.
void main(){
  vec3 ro;mat3 m;camera(ro,m);
  vec3 c=vec3(0.);
  float total=0.,w=1.;
  for(int i=0;i<3;i++){
    vec2 dt;
    vec2 offset=i==0?vec2(0.):(i==1?vec2(.31,.23):vec2(-.31,-.23));
    c+=w*trace_ray(ro,ray(m,v.xy+offset/U.xy),.05,FAR,dt);
    total+=w;
    if(i==0){
      o_dist=dt;
      float edge=smoothstep(.008,.068,fwidth(min(.85,dt.y)));
      float discontinuity=smoothstep(.08,.54,fwidth(log2(max(dt.x,.05))));
      float range=shot()<16.?1.95:(shot()<52.?3.55:28.);
      w=max(edge,discontinuity)*(1.-smoothstep(.72*range,range,dt.x));
      if(shot()>=34.&&dt.y>.355&&dt.y<.5)w=1.;
      if(shot()<16.)w*=smoothstep(.07,.26,min(dt.y,1.-dt.y));
      if(w==0.)break;
    }
  }
  o=vec4(c/total,1.);
}
