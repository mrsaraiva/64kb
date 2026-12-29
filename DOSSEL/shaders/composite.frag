// Pass 4: Depth-aware 4x4 bilateral upsampling of volumetric god rays + photorealistic puddle water!
layout(location=0) out vec4 o;

vec4 upsample_mist(vec2 uv,float d){
  vec2 s=vec2(textureSize(t_mist,0)),p=uv*s-.5;
  ivec2 i=ivec2(floor(p)),lim=ivec2(s)-1,dlim=textureSize(t_dist,0)-1;
  p-=vec2(i);
  vec4 c=vec4(0.);float w=0.;
  for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){
    ivec2 q=clamp(i+ivec2(x,y),ivec2(0),lim);
    vec2 b=max(1.-abs(vec2(float(x),float(y))-p)*.5,0.);
    float full=texelFetch(t_dist,clamp(q*PS,ivec2(0),dlim),0).x;
    float a=b.x*b.y*exp(-min(abs(full-d)/(.06*max(d,.2)),28.))+1e-6;
    c+=a*texelFetch(t_mist,q,0);
    w+=a;
  }
  return c/w;
}

// Multi-scale capillary wind micro-ripples + fine dispersive raindrop rings on Act I puddle (events.inc):
vec3 puddle_normal(vec2 xz){
  vec2 grad=vec2(0.);
  for(int i=0;i<NEV;i++){
    if(EV[i].y<.5){
      float age=time-EV[i].x;
      if(age>0.&&age<4.8){
        vec2 dp=xz-drip_pos(int(EV[i].z));
        float r=length(dp);
        float front=age*.38;
        float trail=front-r;
        float packet=smoothstep(0.,.055,age)*(1.-smoothstep(4.,4.8,age))*smoothstep(-.016,.010,trail)*exp(-max(trail,0.)*8.5)*exp(-age*.65)*smoothstep(0.,.012,r);
        float dphi=cos(trail*190.-15.*age)*132.+37.*cos(trail*315.+age*31.);
        grad+=(dp/max(r,1e-4))*(dphi*packet*EV[i].w*.00032);
      }
    }
  }
  // Multi-scale ambient capillary water surface tension ripples (3 octaves of gentle breeze shimmer):
  vec2 w1=vec2(vn(xz*9.5+vec2(time*.35,-time*.28)),vn(xz*9.5+vec2(-time*.31,time*.26)+19.))-.5;
  vec2 w2=vec2(vn(xz*26.-vec2(time*.55,time*.42)),vn(xz*26.+vec2(time*.48,-time*.51)+47.))-.5;
  vec2 w3=vec2(vn(xz*64.+time*.8),vn(xz*64.-time*.75+83.))-.5;
  grad+=w1*.0045+w2*.0028+w3*.0014;
  return normalize(vec3(-grad.x,1.,-grad.y));
}

// Procedural high-contrast overhead rainforest canopy reflection (dark silhouette branches + sharp sky/sunlight pinholes!)
vec3 overhead_canopy_mirror(vec3 refl_d,vec2 xz,float cone){
  vec2 rp=refl_d.xz/max(refl_d.y+.25,.25)+xz*.18;
  // Dark branching silhouette network overhead:
  float b1=abs(vn(rp*1.8)-.5),b2=abs(vn(rp*4.6+7.)-.5);
  float branch_sil=smoothstep(.045,.11,b1)*smoothstep(.035,.095,b2);
  // Crisp overlapping leaf silhouettes & bright dappled sky/sunlight pinholes:
  float f1=vn(rp*11.5),f2=vn(rp*27.+13.),f3=vn(rp*54.+29.);
  float foliage=f1*.44+f2*.28+f3*.18+.1*vn(rp*116.);
  float blur=min(.20,cone*15.);
  float sky_gap=smoothstep(.547-blur,.598+blur,foliage)*branch_sil;
  float sun_pin=smoothstep(.74,.85,foliage)*branch_sil;
  vec3 dark_crown=mix(vec3(.004,.014,.006),vec3(.018,.055,.014),f2)*branch_sil;
  vec3 sky_patch=vec3(.58,.86,1.17)*sky_gap*1.35;
  vec3 gold_fleck=vec3(2.4,1.95,1.10)*sun_pin;
  return dark_crown+sky_patch+gold_fleck;
}

void main(){
  vec3 ro;mat3 m;camera(ro,m);
  vec2 uv=v.xy;
  vec3 rd=ray(m,uv);
  vec2 d=textureLod(t_dist,uv,0.).xy;
  vec4 ms=upsample_mist(uv,d.x);
  vec3 c=textureLod(t_scene,uv,0.).rgb*ms.a+ms.rgb;

  // Photorealistic shallow forest puddle: crisp refracted submerged leaf-litter bed + sharp Fresnel canopy reflection!
  if(d.y>.85){
    vec3 wp=ro+rd*d.x;
    float depth=max(.1*(d.y-1.),0.);
    vec3 wn=puddle_normal(wp.xz);
    // The capillary surface rises near the solid. Tilt towards open water.
    vec2 e=vec2(.003,0.);
    vec2 shore=vec2(ground_h(wp.xz-e.xy)-ground_h(wp.xz+e.xy),
                    ground_h(wp.xz-e.yx)-ground_h(wp.xz+e.yx));
    wn=normalize(wn+vec3(shore.x,0.,shore.y)*26.*exp(-depth*235.));
    vec3 refl_d=reflect(rd,wn);
    refl_d.y=max(refl_d.y,.02);

    // True Schlick Fresnel for water (n = 1.333 -> F0 = 0.020), with a smooth transition to the wet bank.
    float shore_meniscus=smoothstep(0.,.009,depth);
    float fr=(.022+.978*pow(1.-sat(dot(wn,-rd)),5.))*shore_meniscus;

    // Refracted submerged copper leaves & dark humus bed:
    vec2 refr_uv=clamp(uv+wn.xz*.028*sat(depth*30.),vec2(.002),vec2(.998));
    float water=smoothstep(.56,1.05,textureLod(t_dist,refr_uv,0.).y);
    vec3 bed=mix(textureLod(t_scene,uv,0.).rgb,textureLod(t_scene,refr_uv,0.).rgb,water);

    // Sharp reflection of the emerald ferns & mossy nurse-log right behind the pool + crisp dappled overhead canopy!
    vec3 canopy_refl=overhead_canopy_mirror(refl_d,wp.xz,2.*LENS/U.y+abs(wn.y-1.)*.75);
    vec2 s=project(m,wp+refl_d*2.4-ro);
    if(s.x>.01&&s.x<.99&&s.y>.01&&s.y<.99){
      vec2 sd=textureLod(t_dist,s,0.).xy;
      // Reflect actual 3D foreground geometry (ferns, mossy log, buttress roots), keeping overhead gaps crisp!
      if(sd.y<.85){
        vec3 scr=textureLod(t_scene,s,0.).rgb;
        float edge_fade=smoothstep(.01,.14,min(min(s.x,1.-s.x),min(s.y,1.-s.y)));
        canopy_refl=mix(canopy_refl,scr+canopy_refl*.28,edge_fade*.35*(1.-smoothstep(.36,.85,sd.y)));
      }
    }

    // Crisp sun-pinhole micro-glints sparkling across the capillary ripples:
    vec3 ls=sun_dir();
    vec3 hv=normalize(normalize(vec3(ls.x,.58,ls.z))-rd);
    float spec=pow(sat(dot(wn,hv)),950.)*.74*shore_meniscus;

    vec3 water_c=bed*(1.-fr)+fr*canopy_refl+vec3(1.8,1.5,.95)*spec;
    c=water_c*ms.a+ms.rgb;
  }
  if(d.x<6.&&d.y<.41){
    // Paired horizon samples cancel the slope of a locally planar surface.
    float ao=0.;
    for(int i=0;i<8;i++){
      float a=float(i)*2.4;
      vec2 r=vec2(cos(a),sin(a))*(.002+.0026*float(i))*U.y/U.xy;
      vec2 dz=vec2(textureLod(t_dist,uv+r,0.).x,textureLod(t_dist,uv-r,0.).x)/d.x-1.;
      float occl=max(0.,-dz.x-dz.y);
      ao+=smoothstep(.001,.038,occl)*(1.-smoothstep(.08,.29,occl));
    }
    c*=exp(-ao*.145*(1.-smoothstep(3.5,6.,d.x)));
  }
  float subject=step(.355,d.y)*step(d.y,.49);
  if(time<16.)subject=1.-smoothstep(.002,.01,abs(d.y-.32));
  o=vec4(c,1.-subject);
}
