layout(location=0)uniform int frame;
out vec4 color;

#define V vec2
#define S smoothstep

const float PI=3.14159265;
float t=float(frame)/60.;
V p=floor(gl_FragCoord.xy);
ivec2 ip=ivec2(p);
float x=p.x,y=p.y;

// Authentic Amiga 500 OCS 12-bit RGB output register (4 bits/channel: 0..15 -> 0..255 step 17).
ivec3 c4=ivec3(0);

float sat(float v){return clamp(v,0.,1.);}
float hash(float n){n=fract(n*.1031);n*=n+33.33;return fract(n*(n+n));}
float rnd(V q){vec3 a=fract(q.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}

// 2x2 ordered Bayer dither threshold in [0, 0.75] for silky 12-bit OCS gradients.
float bayer2(ivec2 q){
 int b=((q.y&1)<<1)|((q.x^q.y)&1);
 return float(b)*.25;
}
bool chk(ivec2 q){return ((q.x+q.y)&1)!=0;}

// Quantize linear [0..1] RGB strictly to 12-bit Amiga OCS (0..15 per channel).
ivec3 to12(vec3 v){return ivec3(clamp(floor(v*15.+.5),0.,15.));}
ivec3 to12d(vec3 v,ivec2 q){return ivec3(clamp(floor(v*15.+bayer2(q)),0.,15.));}
void put(int r,int g,int b){c4=ivec3(clamp(r,0,15),clamp(g,0,15),clamp(b,0,15));}
void putf(vec3 v){c4=to12(v);}
void putd(vec3 v){c4=to12d(v,ip);}

// 5x7 crisp demoscene bitmap font:
// 0-9: 0..9, A-Z: 10..35, space:36, ':':37, '-':38, '/':39, '.':40, mid-dot:41, '+':42
const int FONT[215]=int[215](
 // 0-9 (clean unslashed 0)
 62,65,65,65,62, 0,66,127,64,0, 66,97,81,73,70, 33,65,69,75,49, 24,20,18,127,16,
 39,69,69,69,57, 60,74,73,73,48, 1,113,9,5,3, 54,73,73,73,54, 6,73,73,41,30,
 // A-Z
 126,9,9,9,126, 127,73,73,73,54, 62,65,65,65,34, 127,65,65,34,28, 127,73,73,73,65,
 127,9,9,9,1, 62,65,73,73,58, 127,8,8,8,127, 0,65,127,65,0, 32,64,65,63,1,
 127,8,20,34,65, 127,64,64,64,64, 127,2,12,2,127, 127,4,8,16,127, 62,65,65,65,62,
 127,9,9,9,6, 62,65,81,33,94, 127,9,25,41,70, 70,73,73,73,49, 1,1,127,1,1,
 63,64,64,64,63, 31,32,64,32,31, 63,64,56,64,63, 99,20,8,20,99, 7,8,112,8,7,
 97,81,73,69,67,
 // space(36), :(37), -(38), /(39), .(40), mid-dot(41), +(42)
 0,0,0,0,0, 0,0,20,0,0, 8,8,8,8,8, 32,16,8,4,2, 0,0,64,0,0, 0,0,8,0,0, 8,8,62,8,8
);

bool glyph(ivec2 u,int n){
 if(u.x<0||u.x>=5||u.y<0||u.y>=7||n<0||n>42)return false;
 return ((FONT[5*n+u.x]>>u.y)&1)!=0;
}

// Metallic Amiga copper-chrome reflection color for big beveled titles.
vec3 chromeGrad(float v,float sweep){
 vec3 sky=mix(vec3(.08,.25,.75),vec3(.75,.95,1.),sat(v*2.2));
 vec3 gnd=mix(vec3(.95,.48,.08),vec3(.28,.06,.18),sat((v-.52)*2.3));
 vec3 base=v<.48?sky:(v<.54?vec3(1.,1.,1.):gnd);
 float spec=exp(-pow((v-.22)*8.,2.))*.45+exp(-pow(sweep*5.,2.))*.55;
 return clamp(base+vec3(spec),0.,1.);
}

// Draw a scaled beveled chrome word from a fixed 10-char array.
void drawChromeTitle10(const int chars[10],int len,float cx,float cy,float sc,float sweepT){
 float totalW=float(len)*6.*sc-sc;
 V org=V(cx-totalW*.5,cy-3.5*sc);
 // Drop shadow
 V qs=(p-org-V(2.,2.))/sc;
 int is=int(floor(qs.x/6.));
 if(is>=0&&is<len&&glyph(ivec2(floor(V(mod(qs.x,6.),qs.y))),chars[is])){
  c4=c4>>1;
 }
 V q=(p-org)/sc;
 int id=int(floor(q.x/6.));
 ivec2 cell=ivec2(floor(V(mod(q.x,6.),q.y)));
 bool hit=(id>=0&&id<len&&glyph(cell,chars[id]));
 bool outl=false;
 if(!hit){
  for(int oy=-1;oy<=1;oy++)for(int ox=-1;ox<=1;ox++){
   V qo=(p+V(ox,oy)-org)/sc;
   int io=int(floor(qo.x/6.));
   if(io>=0&&io<len&&glyph(ivec2(floor(V(mod(qo.x,6.),qo.y))),chars[io]))outl=true;
  }
 }
 if(outl)put(0,0,1);
 if(hit){
  float gy=sat((p.y-org.y)/(7.*sc));
  float sw=sin((p.x-org.x)*.035-sweepT*2.6+gy*1.5);
  vec3 col=chromeGrad(gy,sw);
  // Subtle top/left bevel highlight & bottom/right bevel shade
  V qu=(p+V(0.,-1.)-org)/sc;
  V qd=(p+V(0.,1.)-org)/sc;
  int iu=int(floor(qu.x/6.)), idn=int(floor(qd.x/6.));
  bool upHit=(iu>=0&&iu<len&&glyph(ivec2(floor(V(mod(qu.x,6.),qu.y))),chars[iu]));
  bool dnHit=(idn>=0&&idn<len&&glyph(ivec2(floor(V(mod(qd.x,6.),qd.y))),chars[idn]));
  if(!upHit)col=min(vec3(1.),col+vec3(.28));
  else if(!dnHit)col*=.65;
  putd(col);
 }
}

// Horizontal copper bar helper: returns cylindrical intensity in [0..1] if scanline is inside bar.
float copperBarVal(float yy,float cy,float halfH){
 float d=abs(yy-cy)/halfH;
 if(d>=1.)return 0.;
 return cos(d*PI*.5);
}

// ============================================================================
// ACT I — COPPER HORIZON (0..18s)
// Iconic Amiga Copper-bar sky, perspective checkered floor, giant spinning
// red-and-white checkered Boing Sphere with dithered shadow, and "COPPERLIST".
// ============================================================================
void sceneHorizon(float st){
 float horiz=148.;
 // 1. Copper-bar sky (COLOR00 per scanline)
 if(y<horiz){
  float u=y/horiz;
  vec3 sky;
  if(u<.45)sky=mix(vec3(0.,0.,.18),vec3(.12,.06,.48),u/.45);
  else if(u<.82)sky=mix(vec3(.12,.06,.48),vec3(.65,.12,.42),(u-.45)/.37);
  else sky=mix(vec3(.65,.12,.42),vec3(1.,.55,.15),(u-.82)/.18);
  // Horizon glow band
  sky+=vec3(1.,.72,.28)*exp(-pow((horiz-y)/7.,2.))*.42;
  putd(sky);

  // Twinkling Amiga starfield in upper sky
  if(y<108.){
   float rowSeed=hash(floor(y*.5)*19.7);
   float sx=floor(mod(rowSeed*317.+st*(4.+rowSeed*10.),320.));
   if(abs(x-sx)<.5&&mod(y,2.)<.5){
    float tw=.55+.45*sin(st*4.+rowSeed*40.);
    int b=int(floor(tw*10.))+5;
    put(b,b,min(15,b+2));
   }
  }

  // 4 Depth-sorted undulating metallic Copper raster bars
  const vec3 barCols[4]=vec3[4](
   vec3(.95,.18,.12), // Crimson-Copper
   vec3(.12,.72,1.0), // Electric Cyan
   vec3(.88,.18,.82), // Amethyst-Magenta
   vec3(1.0,.68,.12)  // Burnished Gold
  );
  float bestDepth=-99.;
  vec3 bestBar=vec3(0.);
  for(int i=0;i<4;i++){
   float fi=float(i);
   float ph=st*1.85+fi*1.57;
   float cy=96.+sin(ph)*30.+cos(st*.7+fi*2.1)*8.;
   float depth=cos(ph);
   float v=copperBarVal(y,cy,6.5);
   if(v>0.&&depth>bestDepth){
    bestDepth=depth;
    // Cylindrical 12-bit shading with crisp specular core
    vec3 bc=barCols[i]*pow(v,.75)+vec3(1.)*pow(v,6.)*.78;
    bestBar=clamp(bc,0.,1.);
   }
  }
  if(bestDepth>-50.)putd(bestBar);
 }else{
  // 2. Perspective checkered Amiga Boing floor
  float dy=max(1.,y-horiz+1.5);
  float z=95./dy;
  float fx=(x-160.)*z*.042;
  float fz=z*.28+st*3.2;
  float gx=floor(fx), gz=floor(fz);
  bool tile=mod(gx+gz,2.)<.5;
  vec2 fr=abs(fract(V(fx,fz))-.5);
  bool gridLine=(fr.x>.46||fr.y>(.5-clamp(.008+.9/dy,.012,.045)));
  vec3 tileCol=tile?vec3(.24,.09,.38):vec3(.42,.20,.58);
  if(gridLine)tileCol=vec3(.75,.38,.92);
  // Warm copper horizon haze
  float fog=exp(-dy*.065);
  vec3 fl=mix(tileCol,vec3(.98,.48,.20),fog*.78);
  putd(fl);
 }

 // 3. Giant spinning red-and-white checkered Boing Sphere + dithered shadow
 float bounce=abs(sin(st*2.15));
 float bx=160.+sin(st*.92)*62.;
 float by=142.-46.*bounce;
 float R=45.;

 // Dithered shadow on perspective floor directly beneath sphere
 if(y>=horiz){
  float shY=180.;
  float shRx=R*(.95-.28*bounce);
  float shRy=13.*(.95-.28*bounce);
  V sd=V((x-bx)/shRx,(y-shY)/shRy);
  float sdist=dot(sd,sd);
  if(sdist<1.){
   // Authentic Amiga dithered shadow: solid dark core, checkerboard feathered rim
   if(sdist<.62||chk(ip))c4=(c4*5)>>4;
  }
 }

 // Ray-sphere Boing Ball
 V dp=p-V(bx,by);
 float r2=dot(dp,dp);
 if(r2<=(R+1.2)*(R+1.2)){
  if(r2>R*R){
   // 1px dark silhouette outline
   put(1,0,2);
  }else{
   float nz=sqrt(max(0.,R*R-r2));
   vec3 N=normalize(vec3(dp.x,-dp.y,nz));
   // Classic 16-degree axial tilt
   float ct=cos(.28), stt=sin(.28);
   vec3 Nt=vec3(N.x*ct-N.y*stt, N.x*stt+N.y*ct, N.z);
   float lon=atan(Nt.x,Nt.z)+st*2.35;
   float lat=asin(clamp(Nt.y,-1.,1.));
   int iu=int(floor(lon/(PI/6.)));
   int iv=int(floor((lat+PI*.5)/(PI/6.)));
   bool isRed=((iu+iv)&1)==0;
   vec3 albedo=isRed?vec3(.92,.08,.08):vec3(.98,.98,1.);
   // Directional key + copper floor bounce + crisp specular glint
   vec3 L=normalize(vec3(-.48,.58,.66));
   vec3 Vdir=vec3(0.,0.,1.);
   vec3 H=normalize(L+Vdir);
   float diff=max(0.,dot(N,L));
   float spec=pow(max(0.,dot(N,H)),24.);
   float rim=pow(1.-max(0.,N.z),3.)*.35;
   vec3 bounceCol=vec3(.85,.35,.15)*max(0.,-N.y)*.22;
   vec3 col=albedo*(.24+.78*diff)+bounceCol+vec3(.3,.5,1.)*rim+vec3(1.)*spec*.72;
   putd(clamp(col,0.,1.));
  }
 }

 // 4. Crisp "COPPERLIST" Chrome Title Banner at top
 // Dark copper-trimmed backing ribbon so title is never obscured
 if(ip.y>=7&&ip.y<=48&&ip.x>=46&&ip.x<=274){
  if(ip.y==7||ip.y==48||ip.x==46||ip.x==274)put(14,8,2);
  else if(ip.y==8||ip.y==47)put(6,2,1);
  else{
   // Subtle vertical navy-indigo plate gradient
   int g=max(0,3-(ip.y-8)/14);
   put(0,0,g+1);
  }
 }
 const int title[10]=int[10](12,24,25,25,14,27,21,18,28,29); // COPPERLIST
 drawChromeTitle10(title,10,160.,22.,3.,st);

 // Subtitle: "AMIGA 500 · OCS · 68000" (23 chars * 6 = 138px, x0 = 91)
 const int sub[23]=int[23](
  10,22,18,16,10,36,5,0,0,36,41,36,24,12,28,36,41,36,6,8,0,0,0
 );
 int sx=ip.x-91, sy=ip.y-38;
 if(sy>=0&&sy<7&&sx>=0&&sx<23*6){
  if(glyph(ivec2(sx%6,sy),sub[sx/6]))put(14,15,15);
 }
}

// ============================================================================
// ACT II — DUAL PLAYFIELD CITADEL (18..36s)
// True Amiga Dual Playfield parallax (PF1 distant sunset mountains/spires +
// PF2 foreground gothic/cyber steel lattice & data towers) + Blitter orbs.
// ============================================================================
void sceneCitadel(float st){
 float waterY=196.;
 // 1. Copper Sky & Twilight Water Backdrop (COLOR00)
 if(y<waterY){
  float u=y/waterY;
  vec3 sky;
  if(u<.42)sky=mix(vec3(.02,.02,.18),vec3(.22,.06,.38),u/.42);
  else if(u<.78)sky=mix(vec3(.22,.06,.38),vec3(.78,.18,.28),(u-.42)/.36);
  else sky=mix(vec3(.78,.18,.28),vec3(1.,.65,.18),(u-.78)/.22);
  putd(sky);

  // Twinkling stars
  if(y<112.){
   float s=hash(floor(y)*13.37+7.);
   float sx=floor(mod(s*320.+st*2.,320.));
   if(abs(x-sx)<.5&&fract(y*.5)<.1){
    int v=int(floor(10.+5.*sin(st*3.5+s*30.)));
    put(v,v,15);
   }
  }

  // Amiga Copper-banded Moon
  V mp=p-V(238.,74.);
  float mr=length(mp);
  if(mr<25.){
   float mu=sat((mp.y+25.)/50.);
   // Horizontal scanline copper slicing on moon
   bool slice=(mod(y,4.)<1.&&mu>.52);
   if(!slice){
    vec3 mc=mix(vec3(1.,.92,.62),vec3(.95,.38,.18),mu);
    mc*=1.-.18*smoothstep(18.,25.,mr);
    putd(mc);
   }
  }
 }else{
  // Rippled sunset water reflection at bottom
  float dy=y-waterY;
  float rip=sin(dy*.55-st*5.+x*.04)*2.5;
  float u=sat(1.-dy/60.);
  vec3 wcol=mix(vec3(.05,.04,.16),vec3(.72,.24,.18),pow(u,1.6));
  // Moon reflection shimmer
  float mref=exp(-pow((x-238.+rip*3.)/22.,2.))*u;
  wcol+=vec3(1.,.72,.30)*mref*(.55+.45*sin(dy*1.4-st*7.));
  putd(clamp(wcol,0.,1.));
 }

 // 2. PLAYFIELD 1 (Far parallax: sunset mountains & distant citadel spires)
 float pf1x=x+st*22.;
 float m1=154.-26.*abs(sin(pf1x*.013+.5))-14.*sin(pf1x*.031)-7.*cos(pf1x*.073);
 float m2=174.-18.*abs(sin(pf1x*.021+2.))-9.*sin(pf1x*.048);
 if(y>=m1&&y<waterY){
  // Mountain ridge with copper sunset rim lighting on eastern slopes
  float slope=cos(pf1x*.013+.5);
  bool rim=(y-m1<2.5&&slope>0.);
  if(rim)put(11,5,3);
  else putd(mix(vec3(.16,.07,.30),vec3(.06,.04,.18),sat((y-m1)/55.)));
 }
 // Distant gothic citadel silhouettes on Playfield 1
 float cCell=floor(pf1x/96.);
 float cxLoc=mod(pf1x,96.)-48.;
 float spireH=82.+28.*hash(cCell*7.1);
 float spireY=waterY-spireH;
 if(y>=spireY&&y<waterY){
  float w=abs(cxLoc);
  bool inTower=(w<12.&&y>spireY+20.)||(w<6.&&y>spireY+8.)||(w<1.5)||(w<18.&&y>spireY+42.);
  if(inTower){
   put(2,1,4);
   // Edge highlight from moon/sunset
   if(cxLoc>10.&&w<12.&&y>spireY+20.)put(7,3,5);
   // Tiny lit beacon windows
   if(y>spireY+24.&&mod(y,6.)<2.&&abs(cxLoc)<8.&&mod(floor(cxLoc+20.),4.)<2.){
    if(hash(cCell*11.+floor(y/6.)*3.)>.45)put(15,10,3);
   }
   // Spire tip beacon
   if(y<spireY+4.&&w<2.){
    bool blink=sin(st*5.+cCell*2.)>0.;
    if(blink)put(3,15,15);else put(15,4,4);
   }
  }
 }
 // Mid-ground ridge
 if(y>=m2&&y<waterY){
  put(1,1,3);
 }

 // 3. Background Blitter Energy Orbs (weaving behind PF2 girders)
 for(int i=0;i<4;i++){
  float fi=float(i);
  float ox=mod(st*(38.+fi*7.)+fi*83.,360.)-20.;
  float oy=108.+sin(st*2.1+fi*1.7)*38.;
  // Trailing afterimage bob
  for(int tr=2;tr>=0;tr--){
   float dt=float(tr)*.06;
   float tx=mod((st-dt)*(38.+fi*7.)+fi*83.,360.)-20.;
   float ty=108.+sin((st-dt)*2.1+fi*1.7)*38.;
   float d=length(p-V(tx,ty));
   float rad=(tr==0)?7.5:5.5-float(tr);
   if(d<rad&&(tr==0||chk(ip))){
    float k=1.-d/rad;
    vec3 oc=(i%2==0)?vec3(.1,1.,1.):vec3(1.,.72,.12);
    putd(mix(oc*.55,vec3(1.),pow(k,1.8)));
   }
  }
 }

 // 4. PLAYFIELD 2 (Near parallax: gothic/cyber steel lattice & scrolling data towers)
 float pf2x=x+st*58.;
 float modX=mod(pf2x,160.);
 float towerId=floor(pf2x/160.);
 bool inPF2=false;
 vec3 pf2Col=vec3(0.);

 // Vertical cyber data towers (edges of each 160px bay: modX < 34 or modX > 126)
 float edgeDist=min(modX,160.-modX);
 if(edgeDist<32.&&y>24.){
  // Cut gothic arched embrasures inside the tower column
  float archY=mod(y-24.,46.);
  bool embrasure=(edgeDist>8.&&edgeDist<24.&&archY>10.&&archY<34.);
  if(!embrasure){
   inPF2=true;
   // Beveled steel pillar shading
   float bevel=edgeDist/32.;
   pf2Col=mix(vec3(.38,.44,.54),vec3(.14,.16,.24),bevel);
   if(edgeDist<2.||abs(edgeDist-31.)<1.2)pf2Col=vec3(.65,.75,.88);
   // Horizontal riveted girder bands
   if(mod(y,23.)<3.){
    pf2Col=vec3(.48,.54,.64);
    if(mod(modX,6.)<2.&&mod(y,23.)>=1.&&mod(y,23.)<2.)pf2Col=vec3(.88,.92,1.);
   }
  }else{
   // Illuminated scrolling data matrix inside recessed tower window!
   if(edgeDist>10.&&edgeDist<22.&&archY>12.&&archY<32.){
    inPF2=true;
    pf2Col=vec3(.04,.07,.12);
    float scrollBit=hash(floor((y+st*26.)/3.)*7.+floor(edgeDist/3.)*13.+towerId*5.);
    if(scrollBit>.52&&mod(y+st*26.,3.)<2.){
     pf2Col=(int(towerId)&1)==0?vec3(.12,.88,1.):vec3(1.,.58,.12);
    }
   }
  }
 }

 // Upper gothic steel arch spanning across the open bay (y = 24..64)
 if(!inPF2&&y>=24.&&y<72.){
  float bayX=modX-80.; // -48..+48
  float archCurve=28.+pow(abs(bayX)/48.,2.1)*36.;
  if(y<archCurve){
   // Lattice cutouts in upper spandrel
   bool strut=(y<30.)||(abs(y-archCurve)<4.)||(mod(bayX+y,14.)<3.)||(mod(bayX-y+120.,14.)<3.);
   if(strut){
    inPF2=true;
    pf2Col=abs(y-archCurve)<2.?vec3(.72,.80,.92):vec3(.24,.28,.38);
   }
  }
 }

 // Mid-level cross-braced steel truss catwalk (y = 166..188)
 if(!inPF2&&y>=166.&&y<=188.){
  float ty=y-166.;
  bool rail=(ty<3.||ty>19.);
  bool diag=(abs(mod(modX,22.)-ty)<2.5)||(abs((22.-mod(modX,22.))-ty)<2.5);
  bool post=(mod(modX,22.)<2.5);
  if(rail||diag||post){
   inPF2=true;
   pf2Col=rail?vec3(.55,.62,.74):vec3(.26,.30,.40);
   // Glowing copper conduit pipe along bottom rail
   if(ty>=20.&&ty<=21.){
    float pulse=.65+.35*sin(pf2x*.06-st*6.);
    pf2Col=vec3(1.,.55,.12)*pulse;
   }
  }
 }

 // Bottom dark steel deck border (y >= 242)
 if(y>=242.){
  inPF2=true;
  pf2Col=(y<244.)?vec3(.65,.72,.85):vec3(.12,.14,.22);
 }

 if(inPF2)putd(pf2Col);

 // 5. Foreground Blitter Energy Orbs (passing in front of PF2!)
 for(int i=0;i<4;i++){
  float fi=float(i);
  float ox=mod(-st*(52.+fi*9.)+fi*97.+4000.,360.)-20.;
  float oy=128.+cos(st*2.5+fi*2.1)*44.;
  for(int tr=2;tr>=0;tr--){
   float dt=float(tr)*.045;
   float tx=mod(-(st-dt)*(52.+fi*9.)+fi*97.+4000.,360.)-20.;
   float ty=128.+cos((st-dt)*2.5+fi*2.1)*44.;
   float d=length(p-V(tx,ty));
   float rad=(tr==0)?9.0:6.5-float(tr)*1.5;
   if(d<rad&&(tr==0||chk(ip))){
    float k=1.-d/rad;
    vec3 oc=(i%2==0)?vec3(1.,.28,.85):vec3(.18,.95,1.);
    putd(mix(oc*.6,vec3(1.),pow(k,1.6)));
   }
  }
 }

 // 6. Clean top OCS Dual Playfield HUD bezel (y = 6..19)
 if(ip.y>=6&&ip.y<=19&&ip.x>=44&&ip.x<=276){
  if(ip.y==6||ip.y==19||ip.x==44||ip.x==276)put(13,8,3);
  else put(0,0,2);
  // "DUAL PLAYFIELD · 3+3 BPL · CITADEL" (34 chars * 6 = 204px, x0 = 58)
  const int hdr[34]=int[34](
   13,30,10,21,36,25,21,10,34,15,18,14,21,13,36,41,36,3,42,3,36,11,25,21,36,41,36,12,18,29,10,13,14,21
  );
  int hx=ip.x-58, hy=ip.y-9;
  if(hy>=0&&hy<7&&hx>=0&&hx<34*6){
   if(glyph(ivec2(hx%6,hy),hdr[hx/6]))put(15,15,15);
  }
 }
}

// ============================================================================
// ACT III — BLITTER BOB SWARM (36..54s)
// 3D-projected Lissajous swarm of 24 glossy metallic Blitter bobs with depth
// sorting, specular glints, trails, and reflective Copper-plasma floor.
// ============================================================================
vec3 bobPos(int i,float tt){
 float fi=float(i);
 float a=fi*(2.*PI/24.)+tt*1.12;
 float morph=.5+.5*sin(tt*.42);
 // Smoothly morph between 3D Lissajous ribbon and double-helix torus knot
 float rx=mix(1.75*sin(a*2.+tt*.35), 1.65*cos(a)*(1.+.32*cos(a*3.)), morph);
 float ry=mix(1.05*sin(a*3.-tt*.5),  1.02*sin(a*2.+tt*.6), morph);
 float rz=mix(1.35*cos(a*2.+tt*.25), 1.35*sin(a)*(1.+.32*cos(a*3.)), morph);
 // Slow Y rotation
 float cy=cos(tt*.55), sy=sin(tt*.55);
 return vec3(rx*cy-rz*sy, ry, rx*sy+rz*cy);
}

void sceneSwarm(float st){
 float floorY=168.;
 // 1. Copper-plasma sky & reflective Copper-plasma floor
 if(y<floorY){
  float w1=sin(y*.055+st*1.8);
  float w2=cos(y*.11-st*2.4);
  float w3=sin((y*.035+x*.004)+st*1.1);
  float pl=.5+.5*(w1*.45+w2*.35+w3*.20);
  vec3 cA=vec3(.04,.06,.28);
  vec3 cB=vec3(.12,.38,.68);
  vec3 cC=vec3(.78,.22,.52);
  vec3 cD=vec3(1.,.62,.16);
  vec3 bg=pl<.33?mix(cA,cB,pl*3.):(pl<.66?mix(cB,cC,(pl-.33)*3.):mix(cC,cD,(pl-.66)*3.));
  // Bright horizon copper line
  bg+=vec3(1.,.82,.45)*exp(-pow((floorY-y)/5.,2.))*.55;
  putd(clamp(bg*.62,0.,1.));
 }else{
  // Reflective Copper-plasma floor with perspective grid
  float dy=max(1.,y-floorY+1.5);
  float z=88./dy;
  float fx=(x-160.)*z*.048;
  float fz=z*.32+st*2.8;
  float w1=sin(dy*.18-st*3.2+sin(x*.04)*1.2);
  vec3 plasma=mix(vec3(.08,.05,.24),vec3(.65,.22,.42),.5+.5*w1);
  vec2 fr=abs(fract(V(fx,fz))-.5);
  bool grid=(fr.x>.46||fr.y>(.5-clamp(.008+.9/dy,.012,.045)));
  if(grid)plasma=mix(plasma,vec3(.25,.88,1.),.55);
  float fog=exp(-dy*.055);
  plasma=mix(plasma,vec3(.95,.55,.22),fog*.65);
  putd(clamp(plasma*.72,0.,1.));
 }

 // 2. Mirrored bob reflections on the Copper-plasma floor (y >= floorY)
 if(y>=floorY){
  float rip=sin((y-floorY)*.65-st*6.)*2.2;
  for(int i=0;i<24;i++){
   vec3 bp=bobPos(i,st);
   float invZ=1./(bp.z+3.6);
   float sx=160.+bp.x*148.*invZ;
   float sy=96.-bp.y*98.*invZ;
   float refY=floorY+(floorY-sy)*.46;
   float rad=28.*invZ;
   V d=V((x-sx+rip)/rad, (y-refY)/(rad*.48));
   float dd=dot(d,d);
   if(dd<1.&&chk(ip)){
    vec3 bc=(i%3==0)?vec3(.18,.85,1.):((i%3==1)?vec3(1.,.65,.12):vec3(1.,.22,.72));
    c4=to12(mix(vec3(c4)/15.,bc,.42*(1.-dd)));
   }
  }
 }

 // 3. 24 Depth-sorted glossy metallic Blitter bobs + dithered Blitter motion trails
 float bestZ=1e9;
 vec3 bestCol=vec3(0.);
 bool hitBob=false;

 // First pass: subtle dithered motion trail bobs (one step behind)
 for(int i=0;i<24;i++){
  vec3 bp=bobPos(i,st-.085);
  float z=bp.z+3.6;
  float invZ=1./z;
  float sx=160.+bp.x*148.*invZ;
  float sy=96.-bp.y*98.*invZ;
  float rad=24.*invZ;
  V dp=p-V(sx,sy);
  float r2=dot(dp,dp);
  if(r2<rad*rad&&z+.15<bestZ&&chk(ip)){
   bestZ=z+.15;
   hitBob=true;
   vec3 bc=(i%3==0)?vec3(.08,.48,.78):((i%3==1)?vec3(.75,.38,.08):vec3(.68,.12,.48));
   bestCol=bc;
  }
 }

 // Second pass: primary glossy metallic Blitter bobs with strict Z-buffer occlusion
 for(int i=0;i<24;i++){
  vec3 bp=bobPos(i,st);
  float z=bp.z+3.6;
  float invZ=1./z;
  float sx=160.+bp.x*148.*invZ;
  float sy=96.-bp.y*98.*invZ;
  float rad=32.*invZ;
  V dp=p-V(sx,sy);
  float r2=dot(dp,dp);
  if(r2<=(rad+1.1)*(rad+1.1)&&z<bestZ){
   bestZ=z;
   hitBob=true;
   if(r2>rad*rad){
    bestCol=vec3(.03,.02,.08);
   }else{
    float nz=sqrt(max(0.,rad*rad-r2));
    vec3 N=normalize(vec3(dp.x,-dp.y,nz));
    vec3 baseCol=(i%3==0)?vec3(.12,.78,1.):((i%3==1)?vec3(1.,.58,.08):vec3(.96,.18,.68));
    vec3 L=normalize(vec3(-.52,.60,.61));
    vec3 H=normalize(L+vec3(0.,0.,1.));
    float diff=max(0.,dot(N,L));
    float spec=pow(max(0.,dot(N,H)),28.);
    // Metallic environment reflection band across sphere equator
    float env=smoothstep(-.25,.25,N.y);
    vec3 envCol=mix(vec3(.95,.45,.15),vec3(.45,.92,1.),env);
    float fres=pow(1.-max(0.,N.z),2.5);
    bestCol=clamp(baseCol*(.22+.72*diff)+envCol*fres*.45+vec3(1.)*spec*.95,0.,1.);
   }
  }
 }
 if(hitBob)putd(bestCol);

 // 4. Clean top header bar: "BLITTER BOB SWARM · 24X3D"
 if(ip.y>=6&&ip.y<=19&&ip.x>=74&&ip.x<=246){
  if(ip.y==6||ip.y==19||ip.x==74||ip.x==246)put(15,10,2);
  else put(0,0,2);
  const int hdr[25]=int[25](
   11,21,18,29,29,14,27,36,11,24,11,36,28,32,10,27,22,36,41,36,2,4,33,3,13
  );
  int hx=ip.x-85, hy=ip.y-9;
  if(hy>=0&&hy<7&&hx>=0&&hx<25*6){
   if(glyph(ivec2(hx%6,hy),hdr[hx/6]))put(15,15,15);
  }
 }
}

// ============================================================================
// ACT IV — OCS FINALE & GREETS (54..72s)
// Full-screen Copperlist raster spectacle, "AMIGA 500 · OCS · PAULA 4CH"
// emblem, live 4-channel ProTracker VU bars (CH1 L · CH2 R · CH3 R · CH4 L),
// and scrolling demoscene greets ticker.
// ============================================================================
void sceneFinale(float st){
 float floorY=206.;
 // 1. Full-screen Copperlist rainbow raster spectacle
 if(y<floorY){
  float wave=y*.045+sin(st*1.4+y*.02)*1.6;
  vec3 rbw=.5+.5*cos(wave+vec3(0.,2.094,4.189));
  // Modulate with crisp metallic Copper bars
  float barEnv=0.;
  for(int i=0;i<5;i++){
   float fi=float(i);
   float cy=102.+sin(st*2.1+fi*1.25)*86.;
   barEnv=max(barEnv,copperBarVal(y,cy,5.5));
  }
  vec3 bg=rbw*(.22+.32*sin(y*.12-st*3.))+rbw*barEnv*.65+vec3(1.)*pow(barEnv,5.)*.45;
  putd(clamp(bg,0.,1.));

  // Subtle background starfield
  float s=hash(floor(y)*23.1);
  float sx=floor(mod(s*320.+st*(14.+s*18.),320.));
  if(abs(x-sx)<.5&&mod(y,3.)<.5)put(14,14,15);
 }else{
  // Perspective copper-grid stage floor
  float dy=max(1.,y-floorY+1.5);
  float z=76./dy;
  float fx=(x-160.)*z*.048;
  float fz=z*.30+st*3.0;
  vec2 fr=abs(fract(V(fx,fz))-.5);
  bool grid=(fr.x>.46||fr.y>(.5-clamp(.008+.9/dy,.012,.045)));
  vec3 fl=grid?vec3(1.,.65,.18):vec3(.12,.04,.22);
  putd(mix(fl,vec3(.88,.25,.55),exp(-dy*.07)*.6));
 }

 // 2. Centerpiece "AMIGA 500 · OCS · PAULA 4CH" Emblem Plate (y = 12..98)
 if(ip.y>=12&&ip.y<=98&&ip.x>=24&&ip.x<=296){
  bool outer=(ip.y==12||ip.y==98||ip.x==24||ip.x==296);
  bool inner=(ip.y==14||ip.y==96||ip.x==26||ip.x==294);
  if(outer)put(15,10,2);
  else if(inner)put(4,12,15);
  else{
   // Deep midnight navy plate so chrome emblem & text have razor contrast
   int g=max(0,2-(ip.y-14)/32);
   put(0,0,g+1);
  }
 }
 // Giant 4x chrome "AMIGA 500" (9 chars: A M I G A _ 5 0 0)
 const int amiga[10]=int[10](10,22,18,16,10,36,5,0,0,36);
 drawChromeTitle10(amiga,9,160.,36.,4.,st*1.3);

 // Crisp emblem badge: "AMIGA 500 · OCS · PAULA 4CH" (27 chars * 6 = 162px, x0 = 79)
 if(ip.y>=58&&ip.y<=72&&ip.x>=66&&ip.x<=254){
  if(ip.y==58||ip.y==72)put(12,6,2);
  else put(1,0,3);
 }
 const int badge[27]=int[27](
  10,22,18,16,10,36,5,0,0,36,41,36,24,12,28,36,41,36,25,10,30,21,10,36,4,12,17
 );
 int bx=ip.x-79, by=ip.y-62;
 if(by>=0&&by<7&&bx>=0&&bx<27*6){
  if(glyph(ivec2(bx%6,by),badge[bx/6]))put(15,14,9);
 }

 // Hardware spec line: "68000 7.09MHZ · 320X256 · 12-BIT" (32 chars * 6 = 192px, x0 = 64)
 const int spec[32]=int[32](
  6,8,0,0,0,36,7,40,0,9,22,17,35,36,41,36,3,2,0,33,2,5,6,36,41,36,1,2,38,11,18,29
 );
 int spx=ip.x-64, spy=ip.y-80;
 if(spy>=0&&spy<7&&spx>=0&&spx<32*6){
  if(glyph(ivec2(spx%6,spy),spec[spx/6]))put(6,14,15);
 }

 // 3. Live 4-Channel ProTracker VU Panel (CH1 L · CH2 R · CH3 R · CH4 L), y = 108..214
 if(ip.y>=108&&ip.y<=214&&ip.x>=34&&ip.x<=286){
  if(ip.y==108||ip.y==214||ip.x==34||ip.x==286)put(13,9,3);
  else if(ip.y==122)put(4,6,9);
  else put(0,0,1);

  // Panel header: "PROTRACKER PAULA 4CH VU" (23 chars * 6 = 138px, x0 = 91)
  const int vuh[23]=int[23](
   25,27,24,29,27,10,12,20,14,27,36,25,10,30,21,10,36,4,12,17,36,31,30
  );
  int vx=ip.x-91, vy=ip.y-112;
  if(vy>=0&&vy<7&&vx>=0&&vx<23*6){
   if(glyph(ivec2(vx%6,vy),vuh[vx/6]))put(14,15,15);
  }

  // Compute live 120 BPM 16th-note envelopes synchronized to Act IV song (rows 432..575)
  float beat=t*8.; // 16th-note index
  float bFrac=fract(beat);
  float decayNote=st<16.?1.:max(0.,1.-(st-16.)*.58);
  // CH1 L (Bass/Kick), CH2 R (Chords/Snare), CH3 R (Lead), CH4 L (Chime/Hat)
  float lv[4];
  lv[0]=(.32+.66*exp(-fract(beat*.5)*4.2))*decayNote;
  lv[1]=(.26+.70*exp(-fract((beat+2.)*.25)*3.4))*decayNote;
  lv[2]=(.38+.58*exp(-fract((beat+1.)*.25)*2.8)*(.8+.2*sin(t*5.)))*decayNote;
  lv[3]=(.28+.68*exp(-bFrac*4.8))*decayNote;

  // 4 VU columns at x = 48..92, 108..152, 168..212, 228..272
  int chIdx=(ip.x-48)/60;
  int chLoc=(ip.x-48)%60;
  if(ip.x>=48&&chIdx>=0&&chIdx<4&&chLoc<44){
   // Segmented LED meter area: y = 128..196 (17 segments x 4px pitch)
   if(ip.y>=128&&ip.y<196){
    int seg=(195-ip.y)/4; // 0 (bottom) .. 16 (top)
    int subY=(195-ip.y)%4;
    if(subY<3){
     int activeSegs=int(floor(lv[chIdx]*16.5));
     int peakSeg=min(16,activeSegs+2);
     if(seg<=activeSegs){
      if(seg>=13)put(15,2,1);      // Red peak
      else if(seg>=10)put(15,9,1); // Copper-orange
      else if(seg>=6)put(11,15,2); // Lime-yellow
      else put(1,13,4);            // Emerald green
     }else if(seg==peakSeg&&activeSegs>1){
      put(15,15,12);               // Peak-hold cap
     }else{
      put(1,1,2);                  // Unlit LED cell
     }
    }
   }
   // Channel label below meter: "CH1 L", "CH2 R", "CH3 R", "CH4 L" (5 chars * 6 = 30px, centered in 44px -> +7)
   int lx=chLoc-7, ly=ip.y-201;
   if(ly>=0&&ly<7&&lx>=0&&lx<30){
    int ci=lx/6;
    int chNum=chIdx+1;
    int lr=(chIdx==0||chIdx==3)?21:27; // 'L'=21, 'R'=27
    int gCode=(ci==0)?12:((ci==1)?17:((ci==2)?chNum:((ci==3)?36:lr)));
    if(glyph(ivec2(lx%6,ly),gCode)){
     if(chIdx==0||chIdx==3)put(5,15,15); // Left channels in bright cyan
     else put(15,11,4);                  // Right channels in warm copper-gold
    }
   }
  }
 }

 // 4. Scrolling Amiga Demoscene Greets Bar (y = 224..246)
 if(ip.y>=224&&ip.y<=246){
  if(ip.y==224||ip.y==246)put(15,9,2);
  else if(ip.y==225||ip.y==245)put(7,3,1);
  else put(0,0,2);

  // "GREETS TO ALL AMIGA 500 CODERS · COPPER · BLITTER · PAULA · 68000 · OCS 12-BIT · " (81 chars)
  const int greet[81]=int[81](
   16,27,14,14,29,28,36,29,24,36,10,21,21,36,10,22,18,16,10,36,5,0,0,36,
   12,24,13,14,27,28,36,41,36,12,24,25,25,14,27,36,41,36,11,21,18,29,29,14,27,36,
   41,36,25,10,30,21,10,36,41,36,6,8,0,0,0,36,41,36,24,12,28,36,1,2,38,11,18,29,36,41,36
  );
  int scrollPx=int(floor(x+st*54.));
  int charIdx=(scrollPx/7)%81;
  int charX=scrollPx%7;
  int waveY=int(floor(sin(x*.04-st*4.5)*2.+.5));
  int gy=ip.y-232-waveY;
  if(charX<5&&gy>=0&&gy<7){
   if(glyph(ivec2(charX,gy),greet[charIdx])){
    // Copper-gold gradient across scroller glyph height
    put(15,15-gy,max(2,12-gy*2));
   }
  }
 }
}

void main(){
 // 4 Acts x 18.0s = 72.0s (4,320 frames @ 60fps).
 // Authentic 16-step 4-bit Amiga palette fades at start, act transitions, and finale.
 int transFade=0;
 if(t<18.){
  sceneHorizon(t);
  if(t>17.80)transFade=int(sat((t-17.80)/.20)*15.);
 }else if(t<36.){
  sceneCitadel(t-18.);
  if(t<18.20)transFade=int(sat((18.20-t)/.20)*15.);
  else if(t>35.80)transFade=int(sat((t-35.80)/.20)*15.);
 }else if(t<54.){
  sceneSwarm(t-36.);
  if(t<36.20)transFade=int(sat((36.20-t)/.20)*15.);
  else if(t>53.80)transFade=int(sat((t-53.80)/.20)*15.);
 }else{
  sceneFinale(t-54.);
  if(t<54.20)transFade=int(sat((54.20-t)/.20)*15.);
 }

 // Stepped 4-bit (16-level) OCS palette fade-in (0..0.6s) and fade-out (70.2..71.98s)
 int fadeStep=transFade;
 if(frame<36)fadeStep=max(fadeStep,15-(frame*15)/35);
 if(frame>4212)fadeStep=max(fadeStep,min(15,((frame-4212)*15)/106));
 if(frame==0||frame>=4319)fadeStep=15;
 c4=max(ivec3(0),c4-ivec3(fadeStep));

 // Strict 12-bit Amiga OCS RGB output (levels 0..15 -> exact multiples of 17 in 8-bit)
 color=vec4(vec3(c4)/15.,1.);
}
