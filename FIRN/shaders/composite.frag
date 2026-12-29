// Resolve subpixel edges, depth-aware mist and SDF typography in HDR.
layout(location=0) out vec4 o;

vec4 upsample_mist(vec2 uv,float d){
  vec2 s=vec2(textureSize(t_mist,0)),p=uv*s-.5;
  ivec2 i=ivec2(floor(p));p-=vec2(i);
  vec4 c=vec4(0.);float w=0.;
  for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){
    ivec2 q=clamp(i+ivec2(x,y),ivec2(0),ivec2(s)-1);
    vec2 b=max(1.-abs(vec2(x,y)-p)*.5,0.);
    float full=texelFetch(t_dist,q*2,0).x;
    float a=b.x*b.y*exp(-min(abs(full-d)/max(.05*d,.05),30.))+1e-6;
    c+=a*texelFetch(t_mist,q,0);w+=a;
  }
  return c/w;
}

float sd_box(vec2 p,vec2 b){
  vec2 d=abs(p)-b;
  return length(max(d,0.))+min(max(d.x,d.y),0.);
}
float sd_bar(vec2 p,vec2 a,vec2 b,float th){
  vec2 ba=b-a;float l=length(ba);
  vec2 dir=ba/l,n=vec2(-dir.y,dir.x);
  vec2 q=p-(a+b)*.5;
  return sd_box(vec2(dot(q,dir),dot(q,n)),vec2(l*.5,th));
}

// Chiseled architectural geometric sans-serif SDF for "F  I  R  N"
float firn_sdf(vec2 p){
  if(abs(p.x)>.36||abs(p.y)>.085)return 1.;
  int k=clamp(int(floor((p.x+.33)/.165)),0,3);
  vec2 g=vec2(p.x-(-.2475+float(k)*.165),p.y);
  const float H=.045,W=.030,T=.00345;
  float d=1.;
  if(k==0){
    d=min(sd_box(g-vec2(-W+T,0.),vec2(T,H)),
          min(sd_box(g-vec2(0.,H-T),vec2(W,T)),
              sd_box(g-vec2(-.14*W,.04*H),vec2(.86*W,T))));
  }else if(k==1){
    d=sd_box(g,vec2(T,H));
  }else if(k==2){
    float bx=.08*W,by=.52*H,br=.48*H;
    d=min(sd_box(g-vec2(-W+T,0.),vec2(T,H)),
          min(sd_box(g-vec2((bx-W)*.5,H-T),vec2((W+bx)*.5,T)),
              sd_box(g-vec2((bx-W)*.5,.04*H+T),vec2((W+bx)*.5,T))));
    if(g.x>=bx){
      float ring=abs(length(g-vec2(bx,by))-(br-T))-T;
      d=min(d,ring);
    }
    float leg=max(sd_bar(g,vec2(.02*W,.05*H),vec2(W-.7*T,-H-.004),T),max(g.y-.04*H,-H-g.y));
    d=min(d,leg);
  }else{
    float diag=max(sd_bar(g,vec2(-W+T,H+.003),vec2(W-T,-H-.003),T*.95),abs(g.y)-H);
    d=min(min(sd_box(g-vec2(-W+T,0.),vec2(T,H)),
              sd_box(g-vec2(W-T,0.),vec2(T,H))),diag);
  }
  return d;
}

void main(){
  vec3 ro;mat3 m;camera(ro,m);
  vec2 uv=v.xy;
  vec3 rd=ray(m,uv);
  vec2 d=textureLod(t_dist,uv,0.).xy;
  vec3 c=textureLod(t_scene,uv,0.).rgb;
  // Estimate the silhouette tangent and integrate along it. Limit
  // reconstruction to high-contrast edges and depth discontinuities.
  vec2 e=1./U.xy;
  vec3 L=vec3(.21,.72,.07);
  float a=dot(textureLod(t_scene,uv-e*.5,0.).rgb,L);
  float b=dot(textureLod(t_scene,uv+e*vec2(.5,-.5),0.).rgb,L);
  float h=dot(textureLod(t_scene,uv+e*vec2(-.5,.5),0.).rgb,L);
  float j=dot(textureLod(t_scene,uv+e*.5,0.).rgb,L);
  float l=dot(c,L),avg=.25*(a+b+h+j);
  vec2 tangent=vec2(a+b-h-j,b+j-a-h);
  float edge=smoothstep(.045,.26,(length(tangent)*.35+abs(avg-l))/(.019+avg+l));
  float silhouette=smoothstep(.055,.28,fwidth(d.x)/max(d.x,.05));
  vec2 offset=e*.59*normalize(tangent+1e-6);
  vec3 sides=textureLod(t_scene,uv+offset,0.).rgb+textureLod(t_scene,uv-offset,0.).rgb;
  c=mix(c,sides*.5,edge*(.56+.32*silhouette));

  vec2 ripple=vec2(0.);
  if(d.y>.5&&time>57.6&&uv.y<.17){
    vec3 w=ro+rd*d.x;
    float span=d.x*2.*LENS/U.y/max(.055,-rd.y);
    ripple=-waterSlope(w.xz,span)*(1.-smoothstep(.19,1.25,span))*mix(.39,.28,smoother((w.z-62.)/19.))/(1.+sq(.022*d.x));
  }

  // 2. Volumetric Mist & Crepuscular Light Shafts
  vec4 mist=upsample_mist(uv,d.x);
  c=c*mist.a+mist.rgb;

  // 3. Chiseled Architectural Crystalline SDF Title `F I R N` (Act IV: 57.6 s .. 69.2 s)
  if(time>57.6){
    float t_in=smoother((time-57.6)/1.6)*smoother((69.3-time)/1.3);
    vec2 p=(uv-vec2(.5,.218))*vec2(U.x/U.y,1.);
    float px=1./U.y;
    float sd=firn_sdf(p);
    float mask=(1.-smoothstep(-px*.85,px*.85,sd))*t_in;
    if(mask>1e-3){
      float sx=firn_sdf(p+vec2(px,0.))-sd,sy=firn_sdf(p+vec2(0.,px))-sd;
      vec2 n2=normalize(vec2(sx,sy)+1e-5);
      vec3 refr_bg=textureLod(t_scene,uv-n2*.004,0.).rgb;
      float bevel=sat(.55-.55*n2.y+.35*n2.x);
      float rim=smoothstep(-.0028,.0,sd);
      float ag=aurora_gain();
      vec3 crystal=refr_bg*1.15+vec3(1.,1.18,1.28)*(1.55+.44*bevel)+vec3(.18,.72,.48)*ag*rim*.55;
      c=mix(c,crystal,mask*.95);
    }
    if(d.y>.5&&uv.y<.17){
      vec2 rp=vec2(p.x,.126-uv.y)+vec2(.23,.41)*ripple;
      float rsd=firn_sdf(vec2(rp.x,rp.y*1.25));
      float rmask=(1.-smoothstep(-.0025,.0055,rsd))*t_in*smoothstep(.06,.17,uv.y);
      c+=vec3(.32,.55,.61)*rmask*.29*(1.-smoothstep(.15,.17,uv.y));
    }
  }

  o=vec4(max(c,0.),1.);
}
