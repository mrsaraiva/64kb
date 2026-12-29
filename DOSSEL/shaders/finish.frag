// Pass 5: 12-tap Golden-Spiral HDR Bloom, AgX Filmic Tone Mapping, Photographic Forest Grade,
// Clean Architectural Title `DOSSEL` (Act IV), fade to exact black at frames 0 & 4079, and PCG dither.
layout(location=0) out vec4 o;

float seg2(vec2 p,vec2 a,vec2 b){
  vec2 e=b-a,w=p-a;
  return length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.));
}

float glyph_dossel(vec2 g,int ch){
  float d=9.;
  if(ch==0){
    d=seg2(g,vec2(-.36,-.50),vec2(-.36,.50));
    d=min(d,seg2(g,vec2(-.36,.50),vec2(-.10,.50)));
    d=min(d,seg2(g,vec2(-.36,-.50),vec2(-.10,-.50)));
    if(g.x>-.10)d=min(d,abs(length(g-vec2(-.10,0.))-.50));
  }else if(ch==1){
    vec2 q=vec2(g.x*1.06,g.y);
    float wy=max(abs(q.y)-.10,0.);
    d=abs(length(vec2(q.x,sign(q.y)*wy))-.40);
  }else if(ch==2||ch==3){
    vec2 u=g-vec2(0.,.25),l=g-vec2(0.,-.25);
    float du=(u.y>=0.||(u.x<=0.&&u.y>-.25))?abs(length(u)-.25):min(length(u-vec2(.25,0.)),length(g));
    float dl=(l.y<=0.||(l.x>=0.&&l.y<.25))?abs(length(l)-.25):min(length(l-vec2(-.25,0.)),length(g));
    d=min(du,dl);
  }else if(ch==4){
    d=seg2(g,vec2(-.32,-.50),vec2(-.32,.50));
    d=min(d,seg2(g,vec2(-.32,.50),vec2(.30,.50)));
    d=min(d,seg2(g,vec2(-.32,.02),vec2(.22,.02)));
    d=min(d,seg2(g,vec2(-.32,-.50),vec2(.32,-.50)));
  }else{
    d=seg2(g,vec2(-.30,-.50),vec2(-.30,.50));
    d=min(d,seg2(g,vec2(-.30,-.50),vec2(.30,-.50)));
  }
  return d-.037;
}

float title_mask(vec2 uv){
  if(time<55.5||time>66.2)return 0.;
  vec2 p=vec2((uv.x-.5)*(U.x/U.y),uv.y-.796)/0.064;
  if(abs(p.y)>.75||abs(p.x)>4.8)return 0.;
  float x0=-4.05,sp=1.62;
  int idx=clamp(int(floor((p.x-x0+.5*sp)/sp)),0,5);
  vec2 g=vec2(p.x-(x0+float(idx)*sp),p.y);
  float sd=glyph_dossel(g,idx);
  float px=.82/(U.y*.064);
  float tin=smoother((time-56.0-float(idx)*.14)/1.6);
  float tout=1.-smoother((time-64.0)/1.8);
  return smoothstep(px,-px,sd)*tin*tout;
}

// Finite aperture gather from the HDR pyramid. Reject subjects in front of
// the focal slab when gathering background disks, before the display transform.
vec3 focus(vec2 uv){
  vec2 dt=textureLod(t_dist,uv,0.).xy;
  float d=dt.x;
  float macro=smoother((time-39.)/3.)*(1.-smoother((time-46.)/5.));
  float r=.48;
  if(shot()<16.){
    float focal=shot()<9.?1.85:mix(1.14,3.,smoother((time-9.)/5.));
    r+=min(8.,13.*max(0.,1.-focal/d));
  }else if(shot()<52.){
    r+=mix(3.2*smoothstep(4.6,15.,d),10.*smoothstep(1.55,7.,d),macro);
    if(dt.y>.41&&dt.y<.49)r=.18;
    if(dt.y>.36&&dt.y<.40)r=.34;
  }else r=.45;
  float px=U.y/720.;
  if(abs(dt.y-.32)<.001&&shot()<16.)r=mix(.24,r,smoothstep(1.65,2.4,d));
  vec3 sharp=textureLod(t_comp,uv,0.).rgb;
  vec3 low=textureLod(t_comp,uv,1.).rgb;
  // Filter high-contrast subpixel silhouettes in linear radiance. A symmetric
  // footprint keeps the kernel stationary as edges cross mip texel centres.
  float mask=smoothstep(.035,.24,fwidth(sharp.g));
  vec2 dx=vec2(.54/U.x,.54/U.y);
  vec3 aa=.25*(textureLod(t_comp,uv-dx,0.).rgb+textureLod(t_comp,uv+dx,0.).rgb
             +textureLod(t_comp,uv+vec2(dx.x,-dx.y),0.).rgb+textureLod(t_comp,uv+vec2(-dx.x,dx.y),0.).rgb);
  vec3 resolved=mix(mix(sharp,low,.13),aa,.14+.59*mask);
  if(r<=.52)return resolved;
  vec3 acc=vec3(0.);
  float sum_w=0.;
  float lod=max(0.,log2(r*px*.37));
  for(int i=0;i<24;i++){
    float fi=float(i)+.5,a=fi*2.39996;
    vec2 st=uv+vec2(cos(a),sin(a))*sqrt(fi/24.)*px*r/U.xy;
    vec2 z=textureLod(t_dist,st,0.).xy;
    float cover=smoothstep(.55,1.,z.x/min(d,1.9));
    vec3 radiance=textureLod(t_comp,st,lod).rgb;
    float weight=(.00005+cover*smoothstep(.92,1.,textureLod(t_comp,st,lod).a))*(1.+.8*sat(radiance.g));
    acc+=weight*radiance;
    sum_w+=weight;
  }
  return mix(resolved,acc/sum_w,smoothstep(.52,1.4,r));
}

void main(){
  vec2 uv=v.xy;
  if(mod(U.w,2.)>.5)uv.y=1.-uv.y;

  vec3 c=focus(uv);
  vec3 b=vec3(0.);float w=0.;
  float base=log2(U.y/720.);
  for(int i=0;i<12;i++){
    float a=float(i)*2.39996,r=.0055*exp2(float(i)*.41);
    vec3 s=textureLod(t_comp,uv+r*vec2(cos(a)*U.y/U.x,sin(a)),min(2.+float(i)*.4+base,7.)).rgb;
    float g=exp(-float(i)*.16)/(1.+.22*dot(s,vec3(.21,.72,.07)));
    b+=s*g;w+=exp(-float(i)*.16);
  }
  c=mix(c,b/w,.14);

  float ev=mix(1.32,.96,smoother((time-30.)/24.));
  c*=ev;

  // AgX display transform
  c=mat3(.842479062253094,.0423282422610123,.0423756549057051,
         .0784335999999992,.878468636469772,.0784336,
         .0792237451477643,.0791661274605434,.879142973793104)*c;
  c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);
  vec3 x=c*c,y=x*x;
  c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;
  c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,
         -.0980208811401368,1.15190312990417,-.0980434501171241,
         -.0990297440797205,-.0989611768448433,1.15107367264116)*c;

  // Photographic cinema contrast & deep black-level toe:
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=max(l+(c-l)*1.14,0.);
  c=pow(c,vec3(1.015));

  vec2 vig=(uv-.5)*vec2(1.,.78);
  c*=1.-.52*dot(vig,vig);

  float tm=title_mask(uv);
  if(time>55.5){
    vec2 tp=(uv-vec2(.5,.796))*vec2(1.4,4.2);
    float veil=exp(-dot(tp,tp)*2.2)*smoother((time-55.8)/1.8)*(1.-smoother((time-64.0)/1.8));
    c*=1.-.135*veil;
    c=mix(c,vec3(.98,.96,.90),tm*.95);
  }

  float fade=sat(time*.85)*sat((67.9-time)*.85);
  c*=fade;
  c+=(rnd(cell2(ivec2(gl_FragCoord.xy)))-.5)/255.*step(.001,fade);
  float a=mod(U.w,4.)<2.?1.:smoothstep(-.375,.375,time-floor(U.w*.25));
  o=vec4(clamp(c,0.,1.)*a,a);
}
