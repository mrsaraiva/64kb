// Full-resolution glacier raymarcher, physical Beer-Lambert subsurface ice optics,
// trapped air bubbles (HG g=0.81), folded dirt strata, ceiling caustics, and a single world-space specular water bounce.
layout(location=0) out vec4 o;
layout(location=1) out vec2 o_dist;         // hit distance, water reflectivity

vec2 caust_uv(vec2 xz){return vec2(xz.x/28.+.5,(xz.y+4.)/86.);}

// Flattened lenses of air sit fully inside their hashed cells. The
// reconstruction filter goes to zero before reaching a cell boundary.
float micro_bubbles(vec3 p,float scale,float span){
  vec3 q=p*scale;
  ivec3 i=ivec3(floor(q));
  uint h=pcg(uint(i.x)+pcg(uint(i.y)+pcg(uint(i.z))));
  vec3 c=.30+.4*vec3(rnd(h+1u),rnd(h+2u),rnd(h+3u));
  vec3 d=(fract(q)-c)*vec3(1.,2.35,1.);
  float r=.08+.115*rnd(h+4u);
  float w=clamp(span*scale,.018,.098);
  float l=length(d);
  float rim=1.-smoothstep(r-w,r+w,l);
  return rim*(.1+smoothstep(.32*r,.82*r,l))*(1.-smoothstep(.05,.28,span*scale))*step(.56,rnd(h));
}

// Intersect the refracted segment with separated families of parallel
// joints. Plane spacing exceeds the maximum path, so the next plane enters
// at zero opacity when the front one crosses the entry interface.
vec3 cleavage(vec3 p,vec3 tr,float span,float thickness){
  vec3 sum=vec3(0.);
  for(int i=0;i<7;i++){
    float j=float(i),a=2.4*j+.35;
    vec3 n=normalize(vec3(cos(a),sin(4.7*j+.4)*.94,sin(a)));
    vec3 u=vec3(-sin(a),0.,cos(a));
    vec3 v=cross(n,u);
    float m=dot(n,tr),c=abs(m);
    float period=1.69+.42*sin(8.*j);
    float h=dot(n,p)/period+j*.318;
    float dist=(floor(h)+step(0.,m)-h)*period*sign(m)/max(.001,c);
    float w=span/max(c,.18);
    float gate=smoothstep(.0,.025+w,dist)*(1.-smoothstep(.56,1.24,dist))
              *smoothstep(0.,.07+w,thickness-dist)*smoothstep(.02,.14,c);
    if(gate<=0.)continue;
    vec3 q=p+dist*tr;
    vec2 uv=vec2(dot(q,u),dot(q,v))+floor(h+step(0.,m))*vec2(9.4,1.7)+j*5.3;
    uv.y+=.19*uv.x;
    float edge=noise2(uv*vec2(.92,1.6))+.13*noise2(uv*5.8)+.028*noise2(uv*25.)-.74;
    float body=smoothstep(-.012-w,.012+w,edge);
    float lip=exp(-abs(edge)/(.007+w))*.007/(.007+w);
    float arcs=cos(162.*edge+6.*noise2(uv*8.))*exp(-55.*w);
    float tir=1.-smoothstep(.59,.70,c);
    float sheen=body*(.024+.092*tir)*(.76+.24*arcs);
    sum+=gate*beer_ice(dist*1.62)*(sheen+lip*(.29+.44*tir))*(.25+noise2(uv*3.));
  }
  return sum;
}

// Spectral light field reaching point q INSIDE the glacier from surface, moulin shaft, cupolas & portal.
vec3 glacier_internal_light(vec3 q,out vec3 ldir){
  float dg=day_gain(),ag=aurora_gain();
  // Acts I-III: strong zenith sky illuminating the 20 m glacier roof;
  // Act IV (time > 51s, polar night): overhead light drops low so the cave arch forms a dark midnight-blue silhouette!
  float cave_sky=1.-smoother((time-46.)/8.);
  vec3 sun_sky=mix(vec3(.028,.058,.135),mix(vec3(.95,1.25,1.65),vec3(2.9,3.2,3.6),dg),cave_sky);

  // 1. Overhead path through solid glacier roof (thins down to 4..6 m over cave cupolas -> glowing cyan!).
  float ry=plateau_base(q.xz);
  float d_top=max(ry-q.y,.12);
  float overhead=.24+1.62*exp(-sq((q.z-21.5)/3.0))+2.1*exp(-sq((q.z-43.)/3.6));
  // Oblique blue skylights where melt fractures thin the effective roof.
  float window=exp(-sq((q.x-cave_x(q.z)+1.8*sin(q.z*.59))*.88));
  vec3 L=sun_sky*beer_ice(d_top*(1.-.62*window))*overhead*(.82+window);
  vec3 wdir=vec3(0.,1.,0.)*dot(L,vec3(.33));

  // 2. Lateral daylight pouring down the open helical moulin shaft (white -> cyan -> cobalt).
  if(q.z<22.){
    vec3 mc=moulin_axis(clamp(q.y,1.5,20.));
    float mr=3.20+1.4*smoothstep(17.,20.5,q.y);
    float d_rad=max(length(q.xz-mc.xz)-mr,.06);
    float depth=max(20.-q.y,0.);
    float shaft_atten=exp(-depth*.145)*(.62+.68*sq(sin(q.x+.6*q.y)));
    vec3 Lm=sun_sky*1.75*shaft_atten*beer_ice(d_rad+.15*depth)*(1.-smoothstep(15.,22.,q.z));
    vec3 md=normalize(vec3(mc.x-q.x,1.5,mc.z-q.z));
    L+=Lm;wdir+=md*dot(Lm,vec3(.33));
  }

  // 3. Polar night & aurora rim-light entering through the terminus face (thick vault stays deep midnight-cobalt!).
  float d_port=max(72.5-q.z,.12)+.85*max(q.y-3.8,0.);
  if(d_port<20.){
    vec3 psky=vec3(.012,.048,.165)+ag*vec3(.012,.085,.12)*exp(-d_port*.85);
    vec3 Lp=psky*1.15*(1.-smoothstep(14.,20.,d_port))*beer_ice(d_port*1.35+.8);
    L+=Lp;wdir+=normalize(vec3(0.,.22,1.))*dot(Lp,vec3(.33));
  }

  ldir=normalize(wdir+vec3(0.,1e-4,0.));
  return L;
}

vec3 ice_normal(vec3 p,float e){
  vec3 x=vec3(e,0.,0.);
  return normalize(vec3(glacier_sdf(p+x,1.)-glacier_sdf(p-x,1.),
                        glacier_sdf(p+x.yxz,1.)-glacier_sdf(p-x.yxz,1.),
                        glacier_sdf(p+x.yzx,1.)-glacier_sdf(p-x.yzx,1.)));
}

// Directional advected non-repeating meltwater wavelets for Act I supraglacial stream (zero cellular tiling or center crease!).
float stream_eta(vec2 xz,float span){
  float s=xz.y,u=xz.x-stream_x(s);
  s-=.55*ramp(s+14.,13.4);
  // Smooth meander warp + parabolic flow shear (zero abs(u) centerline crease!)
  float uw=u+.24*(vn(vec2(u*.65+4.2,s*.26-time*.35))-.5);
  float shear=.42*uw*uw;
  float us=sqrt(uw*uw+.06);

  // 1. Broad current swells & turbulent boils stretched ~2.8x along flow
  vec2 a1=vec2(uw*2.55,s*.92-time*1.45+shear*.65);
  vec2 w1=vec2(vn(a1*.55+3.1),vn(a1*.55+17.9))-.5;
  float h1=(vn(a1+w1*1.55)-.5)*.030;

  // 2. Diagonal bank-wake V-chevrons & streamwise riffle trains (crisp Z-slope for liquid sky-glint vs deep-cobalt contrast!)
  vec2 a2=vec2(uw*5.1+w1.x*1.9,s*2.05-time*2.55+shear*.95);
  float wake=us*3.2+(s+shear*.55)*2.35-time*3.2+1.65*(vn(vec2(uw*1.35+7.3,s*.78-time*1.2))-.5);
  float h2=(vn(a2+29.4)-.5)*.017+sin(wake*3.5)*(.0040+.0072*vn(a2*.72+51.))*smoothstep(.08,.92,us);

  // 3. Fine advected capillary wavelets & current shimmer
  vec2 a3=vec2(uw*10.5+w1.y*2.4,s*4.10-time*3.90+shear*1.35);
  float h3=(vn(a3+73.1)-.5)*.0075+(vn(a3*vec2(1.85,1.55)+109.7)-.5)*.0038;
  return h1+h2*(1.-smoothstep(.03,.17,span))+h3*(1.-smoothstep(.012,.071,span));
}

// The level pool is analytical. March only solids and the sloping upper
// reach before that intersection. Keep the nearest grazing candidate.
float trace(vec3 ro,vec3 rd,bool mirror,out int mat){
  float pool=rd.y<0.&&!mirror?-ro.y/rd.y:1e6;
  float t=mirror?.008:.035,prev=t;
  float best=1e4,nearT=t;
  int nearMat=0;
  bool channel=!mirror&&ro.z<1.;
  for(int i=0;i<832;i++){
    vec3 p=ro+rd*t;
    if(t>=pool||t>FAR||(p.z>77.&&p.y>2.75&&rd.y>0.&&rd.z>0.)||(p.y>22.3&&rd.y>0.)||(p.z>141.&&rd.z>0.))break;
    // Minimum possible shore extent after both noise warps. Only the
    // bergs remain above water inside this wedge beyond the portal.
    float waterGap=2.8+.62*(p.z-72.)-abs(p.x);
    bool openSea=p.z>77.&&waterGap>0.;
    if(openSea&&rd.z>.0&&abs(rd.x)<=.62*rd.z&&p.z>117.)break;
    float ice=p.z>77.?bergy_sdf(p):glacier_sdf(p,1.);
    float bed=openSea?p.y+.42:(p.y<.71?p.y-bed_y(p.xz):p.y-.38);
    float dw=1e5;
    if(channel&&p.z<1.){
      float level=water_y(p);
      if(level>0.)dw=p.y-level;
    }
    float d=min(ice,min(dw,bed));
    int kind=ice<=dw&&ice<=bed?1:(dw<=bed?2:3);
    float eps=.00055+.52*t*LENS/U.y;
    float proximity=d/eps;
    if(proximity<best){best=proximity;nearT=t;nearMat=kind;}
    if(d<eps){
      mat=kind;
      float a=prev,b=t;
      if(d>0.){
        // Advance toward a zero crossing, including almost tangent contacts.
        b=min(pool,t+2.2*eps);
      }
      for(int k=0;k<7;k++){
        float h=.5*(a+b);
        vec3 q=ro+h*rd;
        float gap=mat==1?glacier_sdf(q,1.):(mat==2?q.y-water_y(q):q.y-bed_y(q.xz));
        if(gap>0.)a=h;else b=h;
      }
      return .5*(a+b);
    }
    prev=t;
    float scale=mix(.47,.74,smoothstep(.12,1.15,ice));
    float stepI=ice*scale;
    if(p.y>16.&&p.z<1.)stepI=min(stepI,.49*ice);
    // Above the top envelope, advance directly to the envelope.
    if(p.y>21.60)stepI=max(stepI,(p.y-21.60)/max(.001,-rd.y));
    float stepW=dw/max(1.,abs(rd.y)+abs(rd.x)*2.1+max(0.,rd.z)*.5);
    float stepB=bed*.72;
    if(p.z>74.&&p.y>.38)stepB=max(stepB,(p.y-.38)/max(.001,-rd.y));
    if(openSea&&rd.z>0.)
      stepB=max(stepB,waterGap/max(.001,abs(rd.x)-.62*rd.z));
    t+=max(min(stepI,min(stepB,stepW)),eps*.75);
  }
  if(best<1.6&&nearT<pool){mat=nearMat;return nearT;}
  if(pool<8000.){mat=2;return pool;}
  mat=0;
  return FAR*4.;
}

vec3 skyRadiance(vec3 rd,float EX){
    float dg=day_gain(),ag=aurora_gain(),night=1.-dg;
    vec3 sd=sun_dir();
    float y=max(rd.y,0.),mu=max(dot(rd,sd),0.);
    // Evaluate the curtain directly, without the reflection dome resolution limit.
    vec3 zenith=mix(vec3(.0022,.0055,.017),vec3(.07,.37,1.25),dg);
    vec3 horiz=mix(vec3(.0065,.015,.038),vec3(1.2,1.62,2.12),dg);
    vec3 c=mix(north_light(rd),mix(horiz,zenith,smoothstep(.0,.34,y)),dg);
    c+=dg*(vec3(1.95,1.25,.70)*pow(mu,9.)*exp(-y*2.2)+vec3(1.1,.85,.62)*pow(mu,2.2)*.32+vec3(28.,21.,13.)*pow(mu,420.));
    c+=eval_aurora(rd,ag);

    if(night>.0&&rd.y>.01){
      vec3 a=abs(rd);
      vec2 st=(a.y>max(a.x,a.z)?rd.xz/rd.y:(a.x>a.z?rd.zy/rd.x:rd.xy/rd.z))*135.;
      ivec2 id=ivec2(floor(st));
      uint h=cell(id+ivec2(a.y>max(a.x,a.z)?900:(a.x>a.z?450:0),17));
      if(rnd(h)<.032){
        vec2 w=(st-vec2(id)-.25-.5*vec2(rnd(h+1u),rnd(h+2u)))*U.y*.0062;
        float br=pow(rnd(h+3u),3.4);
        vec3 sc=mix(vec3(.75,.86,1.),vec3(1.,.90,.78),rnd(h+4u));
        float aur_mask=1./(1.+9.*dot(c,vec3(.2,.7,.2)));
        c+=sc*br*.28*night*aur_mask*exp(-dot(w,w))*smoothstep(.02,.15,rd.y);
      }
    }
    if(dg>.0){
      vec2 cir=rd.xz/max(.03,y)*vec2(.82,3.2)+time*.006;
      float cloud=.55*noise2(cir)+.3*noise2(cir*2.17)+.15*noise2(cir*4.6);
      c+=vec3(1.42,1.1,.9)*smoothstep(.44,.84,cloud)*smoothstep(.075,.34,y)*dg;
    }
    return mountains(rd,c*EX,EX);
  }


// One specular bounce. Retain the first interface depth for mist and drops.
vec3 shade(vec3 ro,vec3 rd,out vec2 dist){
  float EX=exposure();
  int mat;
  float t=trace(ro,rd,false,mat);
  vec3 p=ro+rd*t;
  float px=t*2.*LENS/U.y;
  dist=vec2(t,mat==2&&p.y<.025?1.:0.);
  vec3 base=vec3(0.);
  float weight=1.;
  if(mat==2){
    vec3 wn;
    if(p.y>.025){
      float spill=max(smoothstep(-5.19,-3.83,p.z+.34*sq(p.x-stream_x(p.z))),1.-smoothstep(18.,18.8,p.y));
      vec2 sheet=vec2((p.x-stream_x(p.z))*14.,p.y*1.4-p.z*2.1+time*6.8);
      sheet.x+=.32*noise2(sheet*.47);
      float spray=noise2(sheet)*.47+.32*noise2(sheet*2.45)+.21*noise2(sheet*5.45);
      vec3 falls=mix(vec3(.014,.103,.18),vec3(1.55,2.82,3.65),smoothstep(.26,.86,spray))*EX;
      if(spill>.999){
        dist=vec2(t,0.);
        return falls;
      }
      float ws=px/max(.14,-rd.y);
      float we=clamp(.46*ws,.006,.052);
      vec2 dx=vec2(we,0.),dz=dx.yx;
      vec2 slope=vec2(stream_eta(p.xz+dx,ws)-stream_eta(p.xz-dx,ws),stream_eta(p.xz+dz,ws)-stream_eta(p.xz-dz,ws))/(2.*we);
      float micro=exp(-ws*57.);
      slope+=micro*vec2(.041,.042)*(noise2(p.xz*vec2(33.,23.)-vec2(0.,time*21.))-.5);
      wn=normalize(vec3(-slope.x,1.,-slope.y*1.42));
      float fr=schlick(dot(wn,-rd),.0204);
      vec3 tr=refract(rd,wn,1./1.333);
      float edge=max(p.y-roof_y(p.xz)+mill(p),0.);
      // Bracket the submerged channel instead of stepping backwards
      // across a steep wall or treating the apparent depth as thickness.
      float lo=0.,hi=.005;
      for(int j=0;j<20;j++){
        vec3 b=p+hi*tr;
        float gap=b.y-roof_y(b.xz)+mill(b);
        if(gap<=0.||hi>=2.8)break;
        lo=hi;hi+=clamp(gap*.44,.008,.24);
      }
      for(int j=0;j<6;j++){
        float u=.5*(lo+hi);
        vec3 b=p+tr*u;
        if(b.y-roof_y(b.xz)+mill(b)>0.)lo=u;else hi=u;
      }
      float path=.5*(lo+hi);
      vec3 bed=p+tr*path;
      vec2 xz=bed.xz;
      vec2 stepX=vec2(.038,0.),stepZ=stepX.yx;
      float h=stream_eta(xz,.055);
      float xx=stream_eta(xz+stepX,.055)+stream_eta(xz-stepX,.055)-2.*h;
      float zz=stream_eta(xz+stepZ,.055)+stream_eta(xz-stepZ,.055)-2.*h;
      float xz2=.25*(stream_eta(xz+stepX+stepZ,.055)+stream_eta(xz-stepX-stepZ,.055)
                   -stream_eta(xz+stepX-stepZ,.055)-stream_eta(xz-stepX+stepZ,.055));
      float f=path*.23/sq(.038);
      float focus=mix(1./(.19+abs((1.+f*xx)*(1.+f*zz)-sq(f*xz2))),.76,smoothstep(.017,.065,ws));
      float grain=mix(noise2(xz*32.),.5,smoothstep(.009,.054,ws));
      vec3 alb=mix(vec3(.026,.22,.36),vec3(.46,.95,1.22),.65*noise2(xz*4.)+.35*grain);
      vec3 bn=normalize(vec3(roof_y(xz-stepX)-roof_y(xz+stepX),.076,roof_y(xz-stepZ)-roof_y(xz+stepZ)));
      alb*=.42+.82*sat(dot(bn,normalize(vec3(-.38,.86,.45))));
      vec3 T=exp(-vec3(1.65,.60,.38)*path*2.1);
      vec3 refr=(alb*T*(.52+.57*focus)+vec3(.003,.098,.178)*(1.-T))*EX;
      float u=p.x-stream_x(p.z);
      vec2 flow=vec2(14.*u+1.6*noise2(vec2(u,p.z-time)),p.z*1.9-time*3.);
      float froth=.52*noise2(flow)+.48*noise2(flow*3.1);
      float convergence=sat((focus-1.)*.33);
      float foam=smoothstep(.74,1.02,froth+.24*exp(-4.*edge)+.14*smoothstep(-7.,-3.,p.z)+.08*convergence+.15*(grain-.5));
      foam+=exp(-edge*38.)*(.22+.65*grain);
      float film=exp(-edge*18.);
      float bubbles=mix(smoothstep(.33,.79,noise2(flow*vec2(3.2,4.3))),.47,smoothstep(.01,.046,ws));
      foam=sat(foam*.52+film*(.15+.85*bubbles));
      weight=fr*(1.-spill)*(1.-foam);
      base=mix(mix(refr*(1.-fr),vec3(.87,1.2,1.46),foam),falls,spill);
    }else{
    float span=px/max(.025,abs(rd.y));
    vec2 slope=waterSlope(p.xz,span)*mix(.39,.28,smoother((p.z-62.)/19.))/(1.+sq(.022*t));
    slope*=1.-smoothstep(.19,1.25,span);
    wn=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 tr=refract(rd,wn,1./1.333);
    float a=0.,b=4.5;
    for(int j=0;j<9;j++){
      float s=.5*(a+b);
      vec3 q=p+tr*s;
      if(q.y>bed_y(q.xz)&&glacier_sdf(q,1.)>0.)a=s;else b=s;
    }
    vec3 floorP=p+tr*.5*(a+b);
    vec2 bed=floorP.xz;
    vec2 cuv=caust_uv(bed);
    vec4 wc=textureLod(t_caust,clamp(cuv,.001,.999),max(0.,log2(span*12.)));
    vec3 dummy;
    vec3 subLight=glacier_internal_light(p,dummy);
    float shore=max(0.,min(-bed_y(p.xz),glacier_sdf(p,1.)));
    float coast=exp(-shore*66.);
    float grain=noise2(bed*8.)*.63+.37*noise2(bed*32.);
    vec3 bedCol=mix(vec3(.005,.029,.052),vec3(.079,.26,.33),grain*grain);
    vec2 delta=vec2(.025,0.);
    vec3 bn=normalize(vec3(bed_y(bed-delta)-bed_y(bed+delta),.05,bed_y(bed-delta.yx)-bed_y(bed+delta.yx)));
    bedCol*=.22+.96*sat(dot(bn,normalize(vec3(.55,.71,-.57))));
    float lengthInWater=b-floorP.y*1.08;
    vec3 trans=exp(-vec3(1.52,.68,.35)*lengthInWater);
    // Curvature of the capillary wave trains along the sun path.
    // The projection distance is the local depth, including the shore.
    vec2 source=bed+floorP.y*vec2(.28,-.39);
    vec2 wave=vec2(5.46,8.27);
    vec3 curvature=vec3(0.);
    float amp=.0023;
    for(int i=0;i<5;i++){
      float freq=length(wave);
      float omega=sqrt(freq*(9.81+.000074*freq*freq));
      float ph=dot(wave,source)-omega*time+2.8*noise2(source*.64+float(i));
      curvature-=amp*wave.xxy*wave.xyy*sin(ph)*(1.-smoothstep(.6,3.,freq*span));
      wave=mat2(-.47,1.71,-1.71,-.47)*wave;
      amp*=.43;
    }
    curvature*=max(.0,-floorP.y)*.36;
    float J=(1.+curvature.x)*(1.+curvature.z)-sq(curvature.y);
    float focus=(.075/(.038+sq(J))+.19*wc.z)*(1.-smoothstep(73.,82.,bed.y))*smoothstep(.0,.36,b);
    vec3 under=EX*subLight*(bedCol*(.41+1.32*focus)*trans+vec3(.001,.029,.062)*(1.-trans));
    if(p.z<8.){
      // Turbulent plunge pool, viewed almost face-on during the descent.
      vec2 q=p.xz-vec2(-1.25,.35);
      float r=length(q);
      vec2 curl=q+vec2(-q.y,q.x)*(.24*sin(1.35*r-time*.42));
      vec4 pool=textureLod(t_noise,vec3(curl*.37,time*.29),max(0.,log2(px*13.)));
      float spray=noise2(curl*16.+time*.83);
      float ring=sin(8.*r+16.*pool.b-time*3.)*(.12+.82*pool.a);
      float foam=smoothstep(.46,.86,.36*pool.a+.36*pool.b+.08*ring+.28*spray)*exp(-r*.53);
      vec3 plunge=vec3(.002,.032,.068)*(.16+.78*pool.b)+vec3(.18,.64,.87)*foam*foam;
      // The plunging current entrains fine air before mixing into the cave.
      float air=noise2(curl*29.+time*1.61);
      float froth=smoothstep(.42,.77,.64*pool.a+.36*pool.b);
      plunge+=vec3(.33,.68,.93)*froth*pow(air,6.)*exp(-.44*r);
      under=mix(plunge,under,smoother((p.z-1.5)/6.5));
    }
    float rim=coast*(.12+.88*noise2(p.xz*17.));
    weight=schlick(-dot(wn,rd),.0204)*(1.-rim);
    base=under*(1.-weight)+vec3(.28,.55,.75)*rim*mix(1.,.13,smoother((time-46.)/8.));
    }
    // Trace the real ice, overhangs, shore and skyline, including off-screen
    // objects. No depth-buffer reprojection or reflected-camera clipping.
    rd=reflect(rd,wn);
    rd.y=max(rd.y,.0005);
    rd=normalize(rd);
    ro=p+vec3(0.,.004,0.);
    float r=trace(ro,rd,true,mat);
    p=ro+rd*r;
    t+=r;
    px=2.*LENS*t/U.y;
  }
  if(mat==0)return base+weight*skyRadiance(rd,EX);

  // --- Material 3: Subglacial Cobbles & Wet Proglacial Moraine Shore ---
  if(mat==3){
    float e=clamp(px*1.2,.015,.25);
    float h0=bed_y(p.xz),hx=bed_y(p.xz+vec2(e,0.)),hz=bed_y(p.xz+vec2(0.,e));
    vec3 n=normalize(vec3(h0-hx,e,h0-hz));
    float wet=1.-smoothstep(.01,.28,p.y);
    float snow=smoothstep(.22,.48,p.y+.12*(vn(p.xz*1.4)-.5))*smoothstep(72.,80.,p.z)*smoothstep(.65,.88,n.y);
    vec3 rock=vec3(.043,.044,.05)*(.38+.85*vn(p.xz*4.5)+.46*noise2(p.xz*28.))*mix(1.,.42,wet);
    vec3 alb=mix(rock,vec3(.45,.54,.68),snow);
    vec3 ldir;
    vec3 E=glacier_internal_light(p+vec3(0.,.4,0.),ldir)*(.45+.55*sat(dot(n,ldir)));
    E+=sample_sky(normalize(n+vec3(0.,1.,0.)),4.5)*(.5+.5*n.y)*smoothstep(66.,78.,p.z)*.65;
    vec3 c=alb*E*EX;
    float rim=1.-smoothstep(.002,.042,p.y+.018*vn(p.xz*9.));
    c+=vec3(.14,.33,.51)*rim*(.15+.85*vn(p.xz*9.))*mix(.12,1.,1.-smoother((time-46.)/8.));
    vec3 rdir=reflect(rd,n);
    float fr=(.03+.20*wet)*(1.-snow)*pow(1.-sat(dot(n,-rd)),4.);
    c+=fr*sample_sky(vec3(rdir.x,abs(rdir.y),rdir.z),mix(3.5,1.1,wet))*EX;
    return base+weight*c;
  }

  // --- Material 1: Solid Glacier Ice & Surface Firn Snowpack ---
  float e=clamp(.009+px*1.50,.011,.105);
  vec3 n=ice_normal(p,e);
  float ry=p.y>16.?roof_y(p.xz):20.;
  vec4 nf=textureLod(t_noise,p*.45,max(0.,log2(px*48.)));
  vec4 nsc=textureLod(t_noise,p*vec3(.23,.28,.172),0.);

  // Organic height-based stream-edge ice rim & capillary-saturated darkened wet slush transition (zero neon cyan bank halo!)
  float in_throat=1.-smoothstep(2.7,4.1,length(p.xz));
  float in_stream_zone=(1.-smoothstep(-4.8,-3.6,p.z))*smoothstep(17.,18.,p.y)*(1.-in_throat);
  float hw=p.y-water_y(p);
  float wick_n=.50*vn(p.xz*vec2(2.4,1.6)+5.1)+.32*nf.b+.18*nf.a;
  float rim_h=.012+.095*pow(wick_n,1.8)+.08*(1.-smoothstep(.05,.32,n.y));
  float in_trench=(1.-smoothstep(rim_h-.015,rim_h+.035,hw))*in_stream_zone;
  float slope_ok=mix(smoothstep(.12,.38,n.y),smoothstep(-.10,.16,n.y),in_stream_zone);
  float snow_mask=smoothstep(ry-.55,ry-.04,p.y)*(1.-in_trench)*(1.-in_throat)*slope_ok*(1.-smoothstep(69.,72.,p.z));

  // Snow scatters in a thin layer. Skip the thick-ice volume along the plateau.
  float cap=smoothstep(0.,.2,max(snow_mask,in_stream_zone));
  vec3 capColor=vec3(0.),face=n;
  if(cap>0.){
    vec3 sd=sun_dir();
    float sh=1.,st=.046;
    for(int i=0;i<10;i++){
      vec3 b=p+n*.014+sd*st;
      sh=min(sh,.5+7.*(b.y-roof_y(b.xz)+mill(b))/st);
      st*=1.67;
    }
    sh=sat(sh);
    vec2 w=wind(p.xz);
    float footprint=px/max(.25,abs(dot(n,rd)));
    vec2 grad=vec2(0.);
    float gain=.38;
    w.y+=.11*noise2(w*3.)+.036*noise2(w*7.);
    w*=vec2(2.7,9.);
    for(int i=0;i<4;i++){
      float g=gain*(1.-smoothstep(.26,1.5,footprint*9.));
      vec2 d=vec2(.14,0.);
      grad+=g*vec2(ridge(noise2(w+d))-ridge(noise2(w-d)),ridge(noise2(w+d.yx))-ridge(noise2(w-d.yx)));
      w=w*2.13+14.1;
      footprint*=2.13;
      gain*=.85;
    }
    grad=mat2(.86,.51,-.51,.86)*grad;
    n=normalize(n+vec3(grad.x,0.,grad.y));
    n=normalize(n+.11*exp(-px*53.)*(textureLod(t_noise,p*2.36,0.).abr-vec3(.5,.5,.65)));
    float nl=sat(dot(n,sd)),nv=sat(dot(n,-rd));
    float grain=noise2(p.xz*92.);
    float ao=(.52+.48*smoothstep(.03,.65,hw))*(.87+.19*nf.a);
    vec3 irradiance=vec3(.295,.62,1.34)*(.56+.44*n.y)*ao+
                    vec3(5.9,3.67,1.92)*sh*(nl+.037);
    vec3 snow=irradiance*(.92+.16*grain*exp(-px*62.));
    float glint=pow(grain,16.)*sh*exp(-px*108.)*sat(nl*3.);
    snow+=vec3(38.,29.,18.)*glint;
    vec3 glaze=vec3(.054,.31,.48)*irradiance+vec3(.016,.095,.18)*ao;
    glaze+=sample_sky(reflect(rd,n),.7)*schlick(nv,.021)*.42;
    glaze+=vec3(8.,6.,4.)*sh*min(ggx(n,-rd,sd,.084,.022),5.);
    float high=smoothstep(.12,.62,hw+.11*(grain-.5)+.16*(nf.b-.5));
    float powder=mix(high,1.,1.-in_stream_zone)*snow_mask;
    vec3 col=mix(glaze,snow,powder);
    col=mix(col,vec3(1.18,1.4,1.8),1.-exp(-t*.004));
    capColor=col;
    if(cap>=1.)return base+weight*col*EX;
    n=face;
  }
  vec2 st=strata_field(p);
  float dirt=st.x*(1.-.8*smoothstep(.018,.08,px));

  vec3 mc=moulin_axis(p.y);
  float ca=atan(p.x-mc.x,p.z-mc.z)+1.35-clamp(20.-p.y,0.,20.)*.38;
  float chute=exp(-sq(atan(sin(ca),cos(ca))/.43))*(1.-smoothstep(5.,11.,p.z))*smoothstep(.2,2.5,p.y);
  float wet=sat(.47+.61*nf.b+.42*chute+.4*(1.-smoothstep(.1,2.8,p.y))-dirt);
  float rough=mix(.22,.032,wet)+.075*smoothstep(.009,.065,px);
  float lod=max(0.,log2(px*92.));
  vec4 fiss=textureLod(t_noise,p*vec3(.91,1.4,.8),lod);
  vec3 fine=vec3(fiss.a-.5,fiss.r-.65,fiss.b-.5);
  vec3 macro=n;
  n=normalize(n+fine*(.066+.094*nf.a)+.10*(nf.abr-vec3(.5,.5,.65)));
  float nv=sat(-dot(n,rd));
  vec3 tr=refract(rd,normalize(mix(macro,n,.45)),1./1.31);
  vec3 refl=reflect(rd,n);
  vec3 ld;
  vec3 light=glacier_internal_light(p,ld);
  float night=smoother((time-46.)/8.);
  float berg=smoothstep(73.5,75.,p.z);
  float sky=1.-night;

  // Integrate single scattering with piecewise constant extinction.
  // Sample the light at both ends and look for an exit in every interval.
  vec3 rad=vec3(0.),longT=vec3(1.),shortT=vec3(1.),ld2;
  vec3 deep=glacier_internal_light(p+tr*3.,ld2);
  float thickness=3.;
  const float stepLen[6]=float[6](.045,.13,.32,.68,1.45,2.85);
  float prevS=0.;
  for(int i=0;i<6;i++){
    float s=stepLen[i],ds=s-prevS;
    vec3 q=p+s*tr;
    vec3 Li=mix(light,deep,s/3.);
    bool leave=glacier_sdf(q,1.)>.001;
    if(leave){
      float lo=prevS,hi=s;
      for(int j=0;j<4;j++){
        float m=.5*(lo+hi);
        if(glacier_sdf(p+tr*m,1.)>0.)hi=m;else lo=m;
      }
      s=.5*(lo+hi);
      ds=s-prevS;
      q=p+s*tr;
      thickness=s;
    }
    vec3 center=q-tr*(.5*ds);
    vec2 layer=strata_field(center);
    vec4 cloud=textureLod(t_noise,center*vec3(.28,.48,.17),lod*.4);
    float pocket=smoothstep(.21,.78,cloud.a+.31*cos(layer.y*12.8))*(.25+.94*cloud.r);
    float clear=exp(-sq((sin(4.1*layer.y+.54*cloud.b)-.18)/.24));
    float air=pocket*(1.-.96*clear);
    float mu=dot(tr,normalize(mix(ld,ld2,s/3.)));
    float phase=.085+2.12*hg_phase(mu,.81);
    vec3 scatter=vec3(.53,.58,.65)*(.075+1.45*air);
    vec3 commonExt=scatter+layer.x*vec3(3.2,2.7,2.2);
    vec3 a1=ICE_LONG+commonExt,a2=ICE_SHORT+commonExt;
    vec3 tau1=exp(-a1*ds),tau2=exp(-a2*ds);
    rad+=.5*Li*scatter*phase*(longT*(1.-tau1)/a1+shortT*(1.-tau2)/a2);
    longT*=tau1;
    shortT*=tau2;
    if(leave){
      vec3 T=.5*(longT+shortT);
      vec3 exitN=ice_normal(q,max(.012,px));
      float cosI=sat(dot(tr,exitN));
      float disc=1.-sq(1.31)*(1.-sq(cosI));
      vec3 second=normalize(1.31*(tr-cosI*exitN)+sqrt(max(.0001,disc))*exitN);
      vec3 bounce=reflect(tr,exitN),dummy;
      vec3 inner=beer_ice(1.5)*glacier_internal_light(q+1.5*bounce,dummy)*(.25+.62*abs(bounce.y));
      vec3 outside=mix(Li,sample_sky(second,2.8)*.58,smoothstep(66.,74.,q.z));
      outside=mix(outside,Li,.72*night*(1.-berg));
      vec3 through=outside*(.42+.67*max(second.y,0.));
      float transmission=smoothstep(.0,.095,disc)*(1.-schlick(sqrt(max(0.,disc)),.018));
      rad+=T*mix(inner,through,transmission);
      longT=vec3(0.);
      shortT=vec3(0.);
      break;
    }
    prevS=s;
  }
  rad+=.135*deep*(longT*exp(-ICE_LONG*3.)+shortT*exp(-ICE_SHORT*3.));

  float span=px/max(.27,nv);
  vec3 internal=cleavage(p,tr,span,thickness);
  for(int j=0;j<3;j++){
    float depth=.026+.087*float(j);
    vec3 q=p+depth*tr;
    float cluster=smoothstep(.39,.71,nf.a+.29*cos(strata_field(q).y*12.8));
    float lens=micro_bubbles(q,11.+6.*float(j),span);
    internal+=beer_ice(depth*3.)*lens*cluster*.64*smoothstep(.0,.035,thickness-depth);
  }
  float seam=exp(-sq((fract(st.y*2.04)-.56)/(.067+span*2.)))*.067/(.067+span*2.);
  float bands=.35+.65*noise2(vec2(p.x+p.z,st.y*56.));
  float fold=(.04+.13*seam)*mix(bands,.675,smoothstep(.006,.04,span));
  float vein=exp(-sq((sin(4.1*st.y+.54*nf.b)-.18)/(.17+span*5.)))*.17/(.17+span*5.);
  rad*=1.-.79*vein;
  float opening=smoothstep(.1,.87,nsc.r);
  float broad=.47+.8*nf.b;
  float raking=sat(dot(n,normalize(vec3(.63,.42,-.66))));
  rad*=broad*(.15+1.72*opening)*(.42+1.48*raking);
  float fountain=sat(dot(refl,normalize(vec3(.24,.86,-.48))));
  rad+=sky*vec3(.69,1.3,1.6)*pow(fountain,72.)*smoothstep(.32,.71,nf.b);
  rad+=light*(internal*1.29+fold*(.1+.31*fiss.a));
  rad*=1.-.93*sat(dirt);
  float streak=mix(noise2(vec2(sin(ca)*41.,p.y*1.25+time*6.)),.5,smoothstep(.014,.065,span));
  rad+=light*chute*chute*sq(streak)*.48;
  float shaft=1.-smoothstep(3.,7.,p.z);
  float rain=mix(noise2(vec2(p.x*19.+p.z*21.,p.y*.87+time*4.)),.5,smoothstep(.011,.059,span));
  float line=(1.-smoothstep(.0,.021+px*5.,abs(fract(st.y*5.)-.5)))*.021/(.021+px*5.);
  rad+=light*shaft*(.086*line+.054*sq(rain));
  rad*=1.-shaft*.64*dirt;
  // Grazing daylight caught in the wet flutes down the shaft.
  float glancing=pow(sat(dot(refl,normalize(vec3(-.34,.85,.42)))),22.);
  rad+=shaft*sky*glancing*vec3(.28,.64,.92)*(.24+fiss.a);
  float fin=exp(-sq((p.z-35.5)/2.25)-sq((p.x-cave_x(35.5)-1.3)/.92));
  // Backlighting is strongest through the narrow edge of the fin.
  float edgeT=exp(-thickness*1.27);
  rad+=fin*sky*vec3(.025,.27,.41)*edgeT*(.23+.94*nv+.72*internal);
  rad+=sky*vec3(.048,.19,.24)*edgeT*pow(1.-nv,2.)*smoothstep(.03,.32,thickness);

  // Project from the water along the incident light ray, including slanted walls.
  if(p.y>.03&&p.y<9.&&p.z>3.&&p.z<68.){
    vec2 uv=caust_uv(p.xz+vec2(-.23,.33)*p.y);
    vec4 caust=textureLod(t_caust,uv,max(0.,log2(px*12.)));
    // The fold locus of the reflected ray map. Sum k*k^T for a second
    // set of dispersive waves at the actual wall projection distance.
    vec2 q=p.xz+vec2(-.24,.44)*p.y;
    q+=.23*(textureLod(t_noise,vec3(q*.16,time*.03),0.).ba-.5);
    vec3 Hess=vec3(0.);
    vec2 wave=vec2(2.41,3.21);
    float amp=.0034;
    for(int i=0;i<7;i++){
      Hess+=wave.xxy*wave.xyy*amp*cos(dot(q,wave)-sqrt(9.81*length(wave))*time);
      amp*=.78;
      wave=mat2(.44,-1.05,1.05,.44)*wave;
    }
    Hess*=2.*p.y;
    float jac=(1.-Hess.x)*(1.-Hess.z)-sq(Hess.y);
    float focus=.012/(sq(jac)+.018+px*1.4);

    float facing=sat(dot(n,normalize(vec3(-.23,-1.,.33)))+.26);
    float coverage=smoothstep(.03,.6,p.y)*(1.-smoothstep(7.,9.,p.y))
                  *smoothstep(3.,9.,p.z)*(1.-smoothstep(60.,68.,p.z));
    rad+=coverage*sky*vec3(.12,.72,1.1)*(.27*caust.z+focus)*caust.w*facing*exp(-.18*p.y)*(1.-dirt);
  }

  // Two roughness lobes: microcrystalline substrate and water film.
  float fr=mix(schlick(sat(-dot(macro,rd)),.018),schlick(nv,.021),wet);
  vec3 dir=normalize(mix(normalize(vec3(mc.x-p.x,4.,mc.z-p.z)),vec3(-.4,.87,.49),smoothstep(3.,8.,p.z)));
  float spec=mix(ggx(macro,-rd,dir,.26,.018),ggx(n,-rd,dir,rough,.021),wet);
  vec3 env=light*(.11+.34*fiss.b+1.7*pow(sat(dot(dir,refl)),9.));
  // Narrow reflected windows from the two skylights and shaft.
  float arch=abs(refl.y-.55+.23*refl.x+.13*(nf.a-.5));
  float window=exp(-sq((refl.x+.16+.08*refl.z)/.058))*smoothstep(.08,.85,refl.y);
  env+=sky*vec3(1.7,3.2,4.2)*wet*window;
  env+=vec3(.75,1.55,2.25)*sky*(exp(-arch*18.)+3.*exp(-arch*110.));
  if(p.z>65.)env=mix(env,sample_sky(refl,2.5+rough*4.)*.27,smoothstep(65.,73.,p.z)*sat(refl.z+.2));
  vec3 c=mix(rad,env,fr)+min(spec,2.3)*light*2.1;
  // Exposed blue ice beneath the snow cornice, cross-lit through the shaft.
  float lip=smoothstep(15.,19.7,p.y)*(1.-smoothstep(4.1,5.6,length(p.xz)));
  c+=lip*vec3(.045,.28,.44)*(.4+.7*nf.a)*(.4+.6*nv);
  float rim=exp(-abs(p.y)*38.)*smoothstep(.24,.75,nf.a);
  c+=vec3(.26,.5,.61)*(.4+.65*nf.a)*rim*mix(1.,.15,night);
  if(berg>0.){
    float snow=smoothstep(.27,.85,n.y+.64*(nf.a-.5));
    vec3 polar=vec3(.048,.128,.255)*(.3+sat(dot(n,normalize(vec3(.72,.64,-.25)))));
    c+=polar*(.19+snow+internal*.9)*berg;
  }
  float depth=exp(-t*.012);
  c=mix(vec3(.004,.032,.069)*sky,c,depth);
  c=mix(c,capColor,cap)*EX;
  return base+weight*c;
}

void main(){
  vec3 ro;mat3 m;camera(ro,m);
  o=vec4(shade(ro,ray(m,v.xy),o_dist),1.);
}
