// Half-resolution volumetric scattering pass (units 5 & 6):
// Act I: backlit spindrift snow-haze · Act II: moulin waterfall mist
// Act III: turquoise-cyan crepuscular shafts under thin cave cupolas · Act IV: delicate surface lagoon breath.
layout(location=0) out vec4 o;
layout(location=1) out vec2 o_dist;

void main(){
  vec3 ro;mat3 m;camera(ro,m);
  vec3 rd=ray(m,v.xy);
  float EX=exposure(),dg=day_gain();
  vec3 sd=sun_dir();

  float d_full=texelFetch(t_dist,ivec2(gl_FragCoord.xy)*2,0).x;
  float limit=min(d_full,62.);
  float jitter=rnd(cell(ivec2(gl_FragCoord.xy)));

  vec3 acc=vec3(0.);
  float T=1.,w_dist=0.,w_sum=0.;
  const int N=26;
  float dt=limit/float(N);
  float cave_sky=1.-smoother((time-46.)/8.);

  for(int i=0;i<N;i++){
    if(T<.02)break;
    float t=(float(i)+jitter)*dt;
    vec3 p=ro+rd*t;
    float dens=0.;
    vec3 L=vec3(0.);

    if(p.y>17.5&&p.z<4.){
      // Act I: Low katabatic spindrift blowing across the sastrugi ridges.
      float h=p.y-roof_y(p.xz);
      if(h>-.1&&h<1.8){
        float n=textureLod(t_noise,vec3(p.xz*.09-vec2(.80,.60)*time*.38,p.y*.2),0.).b;
        dens=.024*exp(-max(h,0.)*1.75)*smoothstep(.34,.76,n)*dg*smoothstep(17.5,19.,p.y)*(1.-smoothstep(2.,4.,p.z))*(1.-smoothstep(1.35,1.8,h));
        float ph=.25+2.4*hg_phase(dot(rd,sd),.68);
        L=(vec3(3.0,2.1,1.35)*ph+vec3(.25,.42,.72))*dg;
      }
    }else if(p.z<8.&&p.y>.4&&p.y<20.){
      // Act II: Moulin waterfall aerated spray & plunge mist!
      vec3 mc=moulin_axis(p.y);
      float h_dep=clamp(20.-p.y,0.,20.);
      float r=length(p.xz-mc.xz);
      if(r<4.2){
        float n=textureLod(t_noise,vec3(p.x*.22,p.y*.16+time*.65,p.z*.22),0.).b;
        float plunge=1.+1.8*(1.-smoothstep(1.2,5.5,p.y));
        dens=.011*plunge*smoothstep(.32,.76,n)*(1.-smoothstep(1.2,4.2,r))*smoothstep(.4,1.,p.y)*(1.-smoothstep(16.,17.5,p.y));
        float ph=.35+1.8*hg_phase(rd.y,.62);
        L=(vec3(2.5,2.8,3.2)*cave_sky)*exp(-h_dep*.060)*beer_ice(.4+h_dep*.38)*ph;
      }
    }
    if(p.z>=4.&&p.z<69.&&p.y>-.1&&p.y<9.){
      float old=dens;
      vec3 light=L;
      // Act III: Englacial turquoise skylight shafts under the cupolas (z=21.5, z=43)!
      vec2 cd=cave_dims(p.z);
      if(abs(p.x-cave_x(p.z))<cd.x*1.05&&p.y<cd.y){
        float n=textureLod(t_noise,vec3(p.xz*.11,p.y*.18-time*.03),0.).b;
        float cup1=exp(-sq((p.z-21.5)/4.2)),cup2=exp(-sq((p.z-43.0)/3.8));
        float shaft=cup1+cup2+.65*exp(-sq((p.z-4.)/5.));
        dens=(.002+.013*shaft)*smoothstep(.30,.78,n)*cave_sky*smoothstep(4.,8.,p.z)*(1.-smoothstep(63.,69.,p.z));
        dens*=smoothstep(.0,.6,cd.y-p.y)*(1.-smoothstep(.85,1.05,abs(p.x-cave_x(p.z))/cd.x));
        float ph=.35+2.1*hg_phase(dot(rd,normalize(vec3(.05,.96,.25))),.65);
        L=vec3(2.4,2.8,3.2)*cave_sky*beer_ice(mix(14.,5.4,sat(cup1+cup2)))*ph;
        L=(light*old+L*dens)/max(old+dens,1e-7);dens+=old;
      }
    }else if(p.z>=69.&&p.y>-.05&&p.y<.45){
      // Act IV: Ultra-subtle frost whisper hugging 0..30 cm above the dark water (keeps polar night sky & mountains 100% crisp!).
      float n=textureLod(t_noise,vec3(p.xz*.07-vec2(.1,.22)*time*.08,p.y*.5),0.).b;
      dens=.005*exp(-max(p.y,0.)*6.5)*smoothstep(.42,.80,n)*smoothstep(69.,74.,p.z)*(1.-smoothstep(.22,.45,p.y));
      L=sample_sky(normalize(vec3(rd.x*.3,.35,1.)),2.5)*.9;
    }

    if(dens>0.){
      float a=1.-exp(-dens*dt);
      acc+=T*a*L*EX;
      w_dist+=T*a*t;
      w_sum+=T*a;
      T*=1.-a;
    }
  }

  o=vec4(acc,T);
  o_dist=vec2(w_sum>1e-5?w_dist/w_sum:limit,0.);
}
