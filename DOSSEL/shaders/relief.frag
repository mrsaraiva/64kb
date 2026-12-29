// Logarithmic depth atlas for the final coastal panorama.
layout(location=0) out vec4 o;
// 5-Octave Domain-Warped Ridged Multifractal Erosion for Serra do Mar Granite/Rainforest Peaks & Island!
float serra_erosion(vec2 p,out float ridge_crest){
  // Hydraulic downslope domain warp creates realistic branching mountain ravines & spurs:
  vec2 w=vec2(vn(p*1.1)-.5,vn(p*1.1+17.3)-.5)*.42;
  p+=w;
  float sum=0.,amp=.54,freq=1.,weight=1.;
  for(int i=0;i<5;i++){
    float n=1.-abs(vn(p*freq)*2.-1.);         // sharp ridge crease!
    n*=n;
    n*=weight;
    weight=sat(n*1.85);                       // steeper peaks erode sharper gullies below!
    sum+=n*amp;
    freq*=2.18;
    amp*=.48;
    p=mat2(.8,-.6,.6,.8)*p;
  }
  ridge_crest=sat(weight);
  return sum;
}

// Cellular crown field. Keep the two highest surfaces to estimate contact occlusion.
float multi_crown_field(vec2 xz,out float crown_gap,out float species_id){
  vec2 g=xz/9.4;
  ivec2 base=ivec2(floor(g));
  float best_h=-20.,second_h=-20.;
  species_id=.5;
  // Multi-scale cauliflower leaf-bouquet displacement (3.5 m sub-lobes down to 0.35 m leafy tufts):
  float cl1=vn(xz*.42),cl2=vn(xz*1.05+13.),cl3=vn(xz*2.6+29.),cl4=vn(xz*6.4+53.);
  float tufts=1.51*pow(cl1,.75)+.88*pow(cl2,.80)+.42*cl3+.15*cl4-1.49;

  for(int dz=-1;dz<=1;dz++)for(int dx=-1;dx<=1;dx++){
    ivec2 cid=base+ivec2(dx,dz);
    uint h=cell2(cid+ivec2(131,257));
    vec2 cc=vec2(cid)+.18+.64*vec2(rnd(h),rnd(h+1u));
    vec2 d=(g-cc)*9.4;
    // Irregular organic crown planform (warped azimuth rather than circular sphere!):
    float ca=atan(d.y,d.x);
    float rad=(5.0+3.8*rnd(h+2u))*(1.+.18*sin(ca*3.+rnd(h+5u)*6.)+.10*cos(ca*5.));
    float r2=dot(d,d)/(rad*rad);
    if(r2<1.40){
      float kind=rnd(h+4u);
      float th=25.+(8.5+2.8*smoothstep(.3,.59,kind))*pow(rnd(h+3u),1.45);
      th-=5.6*smoothstep(.23,.05,abs(xz.x/max(-xz.y,1.)-.32));
      // Flattened irregular emergent umbrella crown + deep cauliflower sub-lobes:
      float profile=pow(max(1.12-r2,0.),.24+.56*kind);
      // Rounded subcrowns follow five major scaffold branches.
      float lobe=0.;
      for(int j=0;j<5;j++){
        uint seed=h+uint(j)*13u;
        float a=1.2566*float(j)+rnd(h+6u)*TAU+.43*rnd(seed+8u);
        vec2 q=d/rad-(.26+.4*rnd(seed+9u))*vec2(cos(a),sin(a));
        float swell=1.-dot(q,q)*mix(3.8,8.2,kind);
        lobe=max(lobe,(1.22+.96*rnd(seed+10u))*swell);
      }
      float dome=th+rad*.27*profile+tufts*(.64+.61*profile)-3.6*r2+lobe;
      dome-=2.5*smoothstep(.6,1.4,r2);
      if(dome>best_h){
        second_h=best_h;
        best_h=dome;
        species_id=rnd(h+4u);
      }else if(dome>second_h){
        second_h=dome;
      }
    }
  }
  // Deep inter-crown & inter-tuft chasm factor (0 in dark gaps & foliar clefts, 1 on sunlit bough tufts):
  float tuft_ao=smoothstep(.24,.78,cl2*.55+cl3*.45);
  crown_gap=smoothstep(.15,3.4,best_h-max(second_h,19.5))*(.35+.65*tuft_ao);
  return max(best_h,23.5+tufts*.85);
}

// Analytical Macro Panorama Height for Act IV (Multi-Crown Canopy + Hydraulic-Eroded Serra do Mar + Steep Sea-Cliff Island!):
float pano_height(vec2 xz,out float bay_open,out float crown_gap,out float species_id){
  float range=-xz.y;
  float crowns=22.;
  species_id=.5;
  crown_gap=.78;
  if(range<164.){
    crowns=multi_crown_field(xz,crown_gap,species_id);
    crowns=mix(crowns,22.,smoothstep(103.,164.,range));
  }else species_id=vn(xz*.035);
  bay_open=0.;
  if(range<48.)return crowns;
  float coast_w=52.*sin(xz.y*.0048)+28.*vn(xz*.014)+11.*vn(xz*.045);
  bay_open=smoothstep(-75.,150.,xz.x+coast_w+.16*(-xz.y-75.))*smoothstep(48.,145.,-xz.y);

  float carpet=crowns*(1.-smoothstep(45.,140.,range)*bay_open);
  if(range<150.)return mix(carpet,-18.,bay_open);
  float island=0.;
  if(range>760.&&range<1160.&&xz.x>49.&&xz.x<597.){
    // The asymmetric island has two eroded peaks and a saddle.
    vec2 isl_w=xz+vec2(32.*(vn(xz*.011)-.5),26.*(vn(xz*.011+11.)-.5));
    vec2 p_main=(isl_w-vec2(265.,-950.))/vec2(185.,145.);
    vec2 p_east=(isl_w-vec2(415.,-985.))/vec2(145.,118.);
    float e_main=sat(1.05-length(p_main));
    float e_east=sat(1.05-length(p_east));
    float isl_cr;
    float isl_er=serra_erosion(xz*.0062+vec2(4.1,2.7),isl_cr);
    island=(e_main>0.?pow(e_main,1.35)*(56.+78.*isl_er):0.)
                +(e_east>0.?pow(e_east,1.40)*(38.+52.*isl_er):0.);

    island+=smoothstep(6.,34.,island)*(5.*vn(xz*.055)+2.6*vn(xz*.22));
  }
  if(bay_open>=1.&&xz.x>140.)return island-18.;
  // Distant northern Serra do Mar headlands strictly along the western/left mountain coast (NO flat spit across open bay!):
  float rc2;
  float er_far=range>780.?serra_erosion(xz*.0015+vec2(8.3,3.9),rc2):0.;
  float far_mask=smoothstep(1850.,2950.,-xz.y)*smoothstep(140.,-320.,xz.x);
  float far_cape=far_mask*far_mask*(85.+210.*er_far);

  // Main Hydraulic-Eroded Serra do Mar Mountain Chain rising on the left & center-left:
  float rc1;
  float er_main=serra_erosion(xz*.0018+vec2(1.4,2.8),rc1);
  float er_fine=1.-abs(vn(xz*.0085)*2.-1.);
  float m_mask=(1.-bay_open)*smoothstep(150.,760.,-xz.y);
  float serra=(295.*er_main+44.*er_fine*er_fine)+smoothstep(780.,2300.,-xz.y)*(340.*er_far);

  float forest=vn(xz*.049)*.62+vn(xz*.135)*.38;
  return mix(carpet+m_mask*serra+22.*(forest-.49)*smoothstep(150.,350.,range),-18.,bay_open)+island+far_cape;
}


void main(){
  float z=exp2(3.+v.y*9.5);
  vec2 xz=vec2((v.x*2.52-1.08)*z,-z);
  float bay,gap,kind;
  float height=pano_height(xz,bay,gap,kind);
  float coastal=smoothstep(105.,370.,z);
  vec4 rock=textureLod(t_noise,vec3(xz*.027,.15),0.);
  height+=coastal*smoothstep(6.,48.,height)*(8.*(rock.r-.5)+4.*(rock.g-.5));
  // Linear decoding commutes with bilinear filtering even across byte carries.
  vec4 detail=textureLod(t_noise,vec3(xz*.56,.31),0.);
  height+=smoothstep(10.,23.,height)*smoothstep(145.,35.,z)*( .64*(detail.r-.5)+.29*(detail.g-.5));
  float code=clamp((height+24.)*80.,0.,65535.);
  o=vec4(floor(code/256.)/255.,mod(code,256.)/255.,gap,kind);
}
