// Pass 3 (Half-res, Quarter-res in ?eco): Crisp Crepuscular Golden God Rays!
// Integrate attenuated sunlight and skylight along the view ray.
layout(location=0) out vec4 o;              // rgb: scattered in-light, a: transmittance
layout(location=1) out vec2 o_dist;         // weighted mist depth

void main(){
  vec3 ro;mat3 m;camera(ro,m);
  vec3 rd=ray(m,v.xy);
  ivec2 fc=ivec2(gl_FragCoord.xy)*PS;
  ivec2 sz=textureSize(t_dist,0);
  float far=texelFetch(t_dist,clamp(fc,ivec2(0),sz-1),0).x;

  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 ls=sun_dir();
  float mu=dot(rd,ls);
  float phase=.75*(1.+mu*mu)/(4.*PI)+1.68*hg(mu,.69);

  float limit=min(far,46.);
  int steps=(ECO==1)?28:48;
  float dt=max(limit-.28,0.)/float(steps);
  float t=.28+dt*jitter;

  vec3 L=vec3(0.);
  float T=1.,w_depth=0.,w_sum=0.;

  for(int i=0;i<48;i++){
    if(i>=steps||t>=limit||T<.05)break;
    vec3 p=ro+rd*t;
    if(p.y>-.5&&p.y<38.0){
      vec3 np=vec3(p.x-.16*time,p.y*.70-.08*time,p.z+.11*time);
      float wisp=textureLod(t_noise,np/10.5,0.).r*.62+textureLod(t_noise,np/3.8+.3,0.).b*.38;
      float strat=exp(-max(p.y-4.,0.)/25.)*smoothstep(38.0,32.5,p.y);
      vec2 shaft=p.xz-ls.xz*(p.y-27.)/ls.y;
      float aperture=textureLod(t_noise,vec3(shaft*.17,.18),0.).a;
      float sun_sh=pow(canopy_sun(p,ls),.85)*(.18+.82*smoothstep(.35,.63,aperture));
      // Narrow openings beside the trunk. Use distance to the shaft axis
      // in world space so the light stays in place during the ascent.
      vec3 w=p-vec3(-2.93,14.31,-.44);
      vec3 transverse=w-ls*dot(w,ls);
      float gap=dot(transverse,transverse);
      w=p-vec3(.19,14.32,2.48);
      transverse=w-ls*dot(w,ls);
      gap=min(gap,dot(transverse,transverse));
      float shaftLight=exp(-gap*2.2)*(.18+.82*smoothstep(.39,.64,aperture));
      sun_sh=max(sun_sh,shaftLight*smoothstep(6.,12.,p.y)*(1.-smoothstep(16.,21.,p.y)));
      float beam_boost=1.+.80*smoothstep(16.,36.,time)*(1.-smoothstep(50.,55.,time));
      float dens=sat((wisp-.26)*1.8)*strat*(.006+.064*sun_sh*beam_boost);
      if(dens>0.){
        vec3 sun_beam=vec3(5.8,4.25,2.20)*sun_sh*phase;
        vec3 sky_amb=vec3(.08,.155,.23)*(.32+canopy_ao(p));
        float a=(1.-exp(-dens*dt))*T;
        L+=a*(sun_beam+sky_amb);
        T-=a;
        w_depth+=a*t;
        w_sum+=a;
      }
    }
    t+=dt;
  }

  o=vec4(L,T);
  o_dist=vec2(w_sum>0.?w_depth/w_sum:far,0.);
}
