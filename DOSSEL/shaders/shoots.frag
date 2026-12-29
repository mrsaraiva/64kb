// Encode the branching graph once, on the same grid the camera rays traverse.
// Every branch goes downhill in y. Each node chooses a single denser parent.
layout(location=0) out vec4 o;
float strength(ivec3 id){
    vec3 cc=(vec3(id)+.5)*CL*M_DDA;
    if(cc.y<4.6||cc.y>41.1||dot(cc.xz,cc.xz)>529.)return 0.;
    float md=sample_canopy(cc,0.);
    float margin=smoothstep(31.,39.,cc.y);
    // Fixed light well follows the full path of the climbing camera.
    float clearance=length(cc.xz-mix(vec2(-.93,2.1),vec2(.17,2.55),smoothstep(30.,37.,cc.y)));
    md*=smoothstep(1.55,2.4,clearance);
    md*=smoothstep(1.5,2.36,length(cc.xz)-.61*(1.-smoothstep(23.,26.,cc.y)));
    md*=1.-smoothstep(15.,23.,length(cc.xz));
    md*=1.-smoothstep(13.,21.,-cc.z)*smoothstep(32.,38.,cc.y);
    float prob=smoothstep(.055+.065*margin,.48+.14*margin,md);
    return rnd(cell3(id))<prob?md:0.;
}

int parentAxis(ivec3 id){
  float best=0.;
  int parent=-1;
  for(int j=0;j<3;j++){
    ivec3 e=ivec3(0);
    e[j]=j==0?-1:1;
    float w=strength(id-e)*(.56+.44*rnd(cell3(id)+uint(j)+57u));
    if(w>best){parent=j;best=w;}
  }
  return parent;
}

void main(){
  ivec3 id=ivec3(gl_FragCoord.xy,time)-GRID;
  // With y <= 41.1 and radius <= 23, the smallest rotated x index
  // is 14. Reserve x=0..5 for three planes of 16-bit litter heights.
  int ix=int(gl_FragCoord.x);
  if(ix<6){
    ivec2 bed=ivec2(gl_FragCoord.y,time)-64;
    uint h=cell2(bed+(ix/2)*157);
    int code=int((ground_h(litterCenter(bed,h))+.125)*60000.+.5);
    o=vec4(float((code>>(8*(ix%2)))&255)/255.,0.,0.,1.);
    return;
  }
  int mask=0;
  if(strength(id)>0.){
    int a=parentAxis(id);
    if(a>=0)mask=1<<(a==0?3:a);
    for(int j=0;j<3;j++){
      ivec3 e=ivec3(0);
      e[j]=j==0?-1:1;
      if(strength(id+e)>0.&&parentAxis(id+e)==j)mask|=1<<(j==0?0:j+3);
    }
  }
  o=vec4(float(mask)/255.,0.,0.,1.);
}
