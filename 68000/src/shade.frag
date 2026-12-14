layout(location=0)uniform int frame;
out vec4 color;

#define V vec2
#define S smoothstep

const float PI=3.14159265;
float t=float(frame)/60.;
V p=floor(gl_FragCoord.xy);
ivec2 ip=ivec2(p);
float x=p.x,y=p.y;

// Authentic 9-bit RGB (3 bits/channel: 0..7) + YM7101 VDP Shadow/Highlight flag.
ivec3 c3=ivec3(0);
int sh=0; // -1=shadow, 0=normal, +1=highlight

float sat(float v){return clamp(v,0.,1.);}
float hash(float n){n=fract(n*.1031);n*=n+33.33;return fract(n*(n+n));}
float rnd(V q){vec3 a=fract(q.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}

// Authentic Mega Drive dithering patterns: 2x2 checkerboard & vertical-stripe.
bool chk(ivec2 q){return ((q.x+q.y)&1)!=0;}
bool vstripe(ivec2 q){return (q.x&1)!=0;}

// 4x16-color CRAM sub-palettes packed as 9-bit RGB words: (R<<6)|(G<<3)|B (0..7 per channel).
// Palette 0: Deep Space / Electric Cobalt / Steel / Cyan
// Palette 1: Midnight Plum / Neon Crimson / Magenta / Sunset Amber
// Palette 2: Chrome / Emerald-Teal / Silver / Ice
// Palette 3: Copper / Ruby / Gold / HUD Accent
#define C9(r,g,b) (((r)<<6)|((g)<<3)|(b))
const int CRAM[64]=int[64](
 // Pal 0
 C9(0,0,0),C9(0,0,1),C9(0,0,2),C9(0,1,3),C9(1,1,4),C9(1,2,5),C9(1,3,6),C9(2,4,7),
 C9(3,5,7),C9(4,6,7),C9(5,7,7),C9(6,7,7),C9(7,7,7),C9(2,2,3),C9(3,3,4),C9(5,5,6),
 // Pal 1
 C9(0,0,0),C9(1,0,1),C9(2,0,2),C9(3,0,3),C9(4,0,3),C9(5,1,3),C9(6,1,4),C9(7,2,4),
 C9(7,3,3),C9(7,4,2),C9(7,5,2),C9(7,6,3),C9(7,7,5),C9(4,1,5),C9(6,2,6),C9(7,4,7),
 // Pal 2
 C9(0,0,0),C9(0,1,1),C9(0,2,2),C9(0,3,3),C9(0,4,4),C9(1,5,5),C9(2,6,6),C9(4,7,7),
 C9(1,1,2),C9(2,2,3),C9(3,3,4),C9(4,4,5),C9(5,5,6),C9(6,6,7),C9(7,7,7),C9(3,7,5),
 // Pal 3
 C9(0,0,0),C9(2,0,0),C9(3,1,0),C9(5,1,0),C9(6,2,0),C9(7,3,0),C9(7,4,1),C9(7,5,1),
 C9(7,6,2),C9(7,7,3),C9(7,7,6),C9(0,5,7),C9(0,7,7),C9(7,1,3),C9(7,3,6),C9(7,7,7)
);

ivec3 cram(int pal,int idx){
 int w=CRAM[(clamp(pal,0,3)<<4)|clamp(idx,0,15)];
 return ivec3((w>>6)&7,(w>>3)&7,w&7);
}

void put(int pal,int idx){c3=cram(pal,idx);}

// Quantize 0..1 ramp across [lo..hi] with checkerboard or vertical-stripe dithering.
void putRamp(int pal,int lo,int hi,float v,ivec2 q,bool vert){
 float f=sat(v)*float(hi-lo);
 int i=int(floor(f));
 float fr=fract(f);
 bool d=vert?vstripe(q):chk(q);
 if(fr>.72||(fr>.28&&d))i=min(i+1,hi-lo);
 c3=cram(pal,lo+i);
}

// 5x7 crisp bitmap font (0-9: 0..9, A-Z: 10..35, space:36, ':':37, '-':38, '/':39, '.':40)
const int FONT[205]=int[205](
 // 0-9
 62,81,73,69,62, 0,66,127,64,0, 66,97,81,73,70, 33,65,69,75,49, 24,20,18,127,16,
 39,69,69,69,57, 60,74,73,73,48, 1,113,9,5,3, 54,73,73,73,54, 6,73,73,41,30,
 // A-Z
 126,9,9,9,126, 127,73,73,73,54, 62,65,65,65,34, 127,65,65,34,28, 127,73,73,73,65,
 127,9,9,9,1, 62,65,73,73,58, 127,8,8,8,127, 0,65,127,65,0, 32,64,65,63,1,
 127,8,20,34,65, 127,64,64,64,64, 127,2,12,2,127, 127,4,8,16,127, 62,65,65,65,62,
 127,9,9,9,6, 62,65,81,33,94, 127,9,25,41,70, 70,73,73,73,49, 1,1,127,1,1,
 63,64,64,64,63, 31,32,64,32,31, 63,64,56,64,63, 99,20,8,20,99, 7,8,112,8,7,
 97,81,73,69,67,
 // space, ':', '-', '/', '.'
 0,0,0,0,0, 0,0,20,0,0, 8,8,8,8,8, 32,16,8,4,2, 0,0,64,0,0
);
bool glyph(ivec2 u,int n){
 if(u.x<0||u.x>=5||u.y<0||u.y>=7||n<0||n>40)return false;
 return ((FONT[5*n+u.x]>>u.y)&1)!=0;
}

int hexChar(int v){v&=15;return v<10?v:10+(v-10);}

// Draw crisp 1x text string (packed 6px pitch).
bool drawCharAt(ivec2 pos,ivec2 org,int ch){
 return glyph(pos-org,ch);
}

// Draw giant beveled 16-bit chrome "68000" emblem at (cx, cy) with scale sc.
// Uses clean unslashed '0' (index 24 = 'O': 62,65,65,65,62) and opaque dark counter fills.
void draw68000Logo(float cx,float cy,float sc,float sweepT){
 const int digs[5]=int[5](6,8,24,24,24);
 float totalW=5.*6.*sc-sc;
 V q=(p-V(cx-totalW*.5,cy-3.5*sc))/sc;
 // Drop shadow in VDP Shadow mode!
 V qs=(p-V(cx-totalW*.5+3.,cy-3.5*sc+3.))/sc;
 int is=int(floor(qs.x/6.));
 if(is>=0&&is<5&&glyph(ivec2(floor(V(mod(qs.x,6.),qs.y))),digs[is])){
  sh=-1;
 }
 // Fill opaque dark counters strictly inside each digit's enclosed holes so background never bleeds through.
 int id=int(floor(q.x/6.));
 ivec2 cell=ivec2(floor(V(mod(q.x,6.),q.y)));
 if(id>=0&&id<5&&cell.x>=1&&cell.x<=3){
  bool insideHole=(id>=2&&cell.y>=1&&cell.y<=5)
   ||(id==1&&(cell.y==1||cell.y==2||cell.y==4||cell.y==5))
   ||(id==0&&(cell.y==4||cell.y==5));
  if(insideHole){put(0,1);sh=0;}
 }
 // 1px black outline
 bool hit=false,outl=false;
 if(id>=0&&id<5&&glyph(cell,digs[id]))hit=true;
 if(!hit){
  for(int oy=-1;oy<=1;oy++)for(int ox=-1;ox<=1;ox++){
   V qo=(p+V(ox,oy)-V(cx-totalW*.5,cy-3.5*sc))/sc;
   int io=int(floor(qo.x/6.));
   if(io>=0&&io<5&&glyph(ivec2(floor(V(mod(qo.x,6.),qo.y))),digs[io]))outl=true;
  }
 }
 if(outl){put(0,0);sh=0;return;}
 if(hit){
  // Crisp chrome horizon bevel: bright sky cyan->white, slim dark horizon line, warm gold->amber
  float ny=sat(q.y/7.);
  sh=0;
  if(ny<.47){
   putRamp(0,6,12,ny/.47,ip,false);
  }else if(ny<.53){
   put(0,2);
  }else{
   putRamp(3,5,9,(ny-.53)/.47,ip,false);
  }
  // Animated diagonal Highlight glint sweep
  float glint=abs((q.x-q.y*1.4)-mod(sweepT*28.,56.)+14.);
  if(glint<2.2){sh=1;put(0,11);}
 }
}

// ============================================================================
// ACT I (0..18s): BLAST CORRIDOR — Line-scroll + Column-scroll + S/H arches
// ============================================================================
void sceneCorridor(float st){
 float beat=fract(st*2.);
 float pulse=exp(-beat*5.);
 // Per-column V-scroll (16px wide strips, authentic VDP column-scroll mode)
 int colId=ip.x>>4;
 float colScroll=floor(sin(float(colId)*.65-st*3.8)*4.5);

 // Vanishing point bends dynamically (per-scanline horizontal scroll effect)
 float bendX=sin(st*1.15)*42.+sin(st*.47)*20.;
 float bendY=sin(st*.73)*10.;
 float cy=104.+bendY;
 float dy=y-cy;
 // Per-scanline H-scroll offset increases toward edges
 float scanShift=floor(bendX*sat(1.-abs(dy)/110.)*sat(1.-abs(dy)/110.)+sin(y*.18-st*7.)*2.5);
 float sx=x-160.-scanShift;

 // Plane B: Deep cobalt space + vanishing circuit grid
 float dist=max(abs(sx)*.82,abs(dy)*1.18);
 if(dist<18.){
  // Glowing blast-processing core at vanishing point
  float r=length(V(sx,dy))/18.;
  putRamp(0,6,12,1.-r,ip,true);
  if(r<.42)sh=1;
 }else{
  // Depth along tunnel z
  float z=240./dist;
  float scrollZ=z+st*14.;
  // Determine wall vs floor/ceiling
  bool isWall=abs(sx)*.82>abs(dy)*1.18;
  float uCoord=isWall?(dy/dist):(sx/dist);

  // Plane A: Metallic ribbed corridor with 8x8 tile rivets & plasma conduits
  float seg=fract(scrollZ*.45);
  float rib=fract(scrollZ*.9);
  int segId=int(floor(scrollZ*.45));

  if(isWall){
   // Apply VDP per-column vertical scroll distortion to wall ribs!
   float wy=y+colScroll;
   float wallGrad=sat(1.-z*.075);
   // Steel wall base with checkerboard dithered depth shading
   putRamp(0,1,8,wallGrad*.85,ip,false);
   // Horizontal riveted girders (8px spacing)
   if(mod(wy,12.)<2.){
    put(0,14);
    if(mod(floor(scrollZ*4.),3.)<1.)put(0,15);
   }
   // Vertical structural ribs
   if(rib<.16){
    put(0,segId%2==0?13:15);
    if(rib<.05)put(0,11);
   }
   // Glowing dual plasma conduit stripes along mid-wall
   if(abs(uCoord)<.24&&abs(uCoord)>.07){
    float cBand=abs(abs(uCoord)-.155)/.085;
    if(segId%3==0)putRamp(1,6,11,(1.-cBand)*(.75+.25*pulse),ip,true);
    else putRamp(2,3,7,(1.-cBand)*(.75+.25*pulse),ip,true);
    if(cBand<.28&&pulse>.35)sh=1;
   }
  }else{
   // Floor & Ceiling with high-speed perspective rails
   float fGrad=sat(1.-z*.07);
   if(dy>0.){
    // Metallic floor deck
    bool tile=((int(floor(uCoord*6.))+int(floor(scrollZ*1.8)))&1)!=0;
    putRamp(2,tile?8:9,tile?12:13,fGrad*.85,ip,false);
    // Central high-speed chrome bus rail
    if(abs(uCoord)<.14){
     putRamp(0,4,11,1.-abs(uCoord)/.14,ip,false);
     if(abs(uCoord)<.035&&fract(scrollZ*1.8)<.55){put(3,8);sh=1;}
    }
    // Side neon guide strips
    if(abs(abs(uCoord)-.58)<.055){
     put(1,9);
     if(fract(scrollZ*.9)<.5)sh=1;
    }
   }else{
    // Ceiling trusses + overhead lamps
    putRamp(0,1,5,fGrad,ip,false);
    if(abs(uCoord)<.32&&seg<.28){
     put(0,11);
     sh=1; // VDP Highlight on overhead corridor lamps!
    }
    if(abs(abs(uCoord)-.45)<.06)put(0,13);
   }
  }

  // VDP SHADOW / HIGHLIGHT MODE: Dark shadow bands under overhead arches!
  float archPhase=fract(scrollZ*.225);
  if(archPhase<.18&&dist>28.){
   sh=-1; // Authentic half-brightness VDP shadow band
  }else if(archPhase>.49&&archPhase<.52&&dist>35.){
   // Translucent vertical-stripe energy ring
   if(vstripe(ip)){put(0,9);sh=1;}
  }
 }

 // Intro giant beveled chrome "68000" title (0.5s - 6.8s)
 if(st>.4&&st<7.2){
  float enter=S(.4,1.3,st);
  float leave=S(6.1,7.1,st);
  // Scanline-interlaced wipe-in (even/odd lines slide from opposite sides!)
  float dir=((ip.y&1)==0)?1.:-1.;
  float slide=(1.-enter)*190.*dir+leave*220.*dir;
  draw68000Logo(160.+slide,64.,5.,st);

  // Sub-banner: "BLAST PROCESSING // 7.67 MHZ"
  if(enter>.95&&leave<.05){
   if(y>=91.&&y<105.&&x>=64.&&x<256.){
    sh=0;
    put(0,1);
    if(y==91.||y==104.)put(0,9);
   }
   const int sub[28]=int[28](
    11,21,10,28,29,36,25,27,24,12,14,28,28,18,23,16,36,39,39,36,7,40,6,7,36,22,17,35);
   int tx=ip.x-76;
   int ty=ip.y-95;
   if(ty>=0&&ty<7&&tx>=0&&tx<28*6){
    int ci=tx/6;
    if(glyph(ivec2(tx%6,ty),sub[ci])){put(3,8);sh=1;}
   }
  }
 }

 // Bottom 16px VDP Register HUD (authentic 8x8 tile grammar)
 if(ip.y>=208){
  sh=0;
  put(0,1);
  if(ip.y==208)put(0,8);
  if(ip.y==209)put(0,4);
  // "D0:xxxx  A0:xxxx  VDP:H40  68K"
  int f0=(frame*13+0x6800)&0xffff;
  int f1=(frame*7+0x0000)&0xffff;
  const int hud[30]=int[30](
   13,0,37, 0,0,0,0, 36,36,
   10,0,37, 0,0,0,0, 36,36,
   31,13,25,37,17,4,0, 36,36, 6,8,20);
  int lx=ip.x-16;
  int ly=ip.y-213;
  if(ly>=0&&ly<7&&lx>=0&&lx<30*6){
   int ci=lx/6;
   int ch=hud[ci];
   if(ci==3)ch=hexChar(f0>>12);
   else if(ci==4)ch=hexChar(f0>>8);
   else if(ci==5)ch=hexChar(f0>>4);
   else if(ci==6)ch=hexChar(f0);
   else if(ci==12)ch=hexChar(f1>>12);
   else if(ci==13)ch=hexChar(f1>>8);
   else if(ci==14)ch=hexChar(f1>>4);
   else if(ci==15)ch=hexChar(f1);
   if(glyph(ivec2(lx%6,ly),ch)){
    put(ci<16?0:3,ci<16?10:8);
   }
  }
 }
}

// ============================================================================
// ACT II (18..36s): NEON WATERLINE — Industrial Skyline + Scanline Water
// ============================================================================
ivec3 sampleSkyline(float sx,float sy,float st,out int sFlag){
 sFlag=0;
 ivec2 q=ivec2(floor(V(sx,sy)));
 // 1. Plane B: 9-bit Midnight-to-Crimson-Amber Horizon with vertical-stripe dithering
 float h=sat(sy/126.);
 ivec3 col;
 if(h<.58){
  float f=h/.58*4.;
  int i=int(floor(f));
  if(fract(f)>.45&&vstripe(q))i=min(i+1,4);
  col=cram(1,1+i);
 }else{
  float f=(h-.58)/.42*5.;
  int i=int(floor(f));
  if(fract(f)>.45&&chk(q))i=min(i+1,5);
  col=cram(1,5+i);
 }

 // Crisp 1px stars in upper sky
 if(sy<68.&&rnd(floor(V(sx+floor(st*3.),sy)))>.992)col=cram(0,11);

 // Giant segmented 16-bit cyber moon with raster scanline cutouts
 V mp=V(sx-228.,sy-54.);
 float mr=length(mp);
 if(mr<31.){
  bool slit=(sy>54.&&mod(floor(sy),5.)<floor((sy-54.)*.11));
  if(!slit){
   float mf=sat(1.-(sy-23.)/62.);
   int mi=8+int(floor(mf*4.));
   if(fract(mf*4.)>.5&&chk(q))mi=min(mi+1,12);
   col=cram(1,mi);
   if(mr<26.&&sy<44.)sFlag=1;
  }
 }

 // Sweeping VDP Highlight searchlights behind foreground towers
 for(int b=0;b<2;b++){
  float bx=b==0?68.:262.;
  float ang=(b==0?.52:-.48)+sin(st*(.65+float(b)*.25)+float(b)*2.)*.32;
  V d=V(sx-bx,126.-sy);
  float proj=d.x*cos(ang)-d.y*sin(ang);
  if(d.y>0.&&abs(proj)<4.+d.y*.085){
   if(vstripe(q)){sFlag=1;}
  }
 }

 // 2. Far parallax industrial silhouettes (refineries & towers, Plane B)
 {
  float ux=sx+floor(st*8.);
  float bw=18.;
  float bid=floor(ux/bw);
  float bx=mod(ux,bw);
  float topY=126.-18.-floor(hash(bid*1.7+3.)*48.);
  if(sy>=topY){
   sFlag=0;
   col=cram(1,2);
   // Smokestack / antenna
   if(bx>7.&&bx<10.&&sy<topY+10.)col=cram(1,3);
   // Distant lit amber/pink window dots
   if(mod(bx,4.)<2.&&mod(sy,5.)<2.&&rnd(floor(V(ux,sy)/4.))>.62)col=cram(1,9);
  }
  // Rooftop beacon
  if(sy>=topY-9.&&sy<topY&&abs(bx-8.5)<.8){
   sFlag=0;
   col=cram(1,3);
   if(sy<topY-7.&&fract(st*1.5+hash(bid))<.45){col=cram(1,7);sFlag=1;}
  }
 }

 // 3. Suspension bridge truss across harbor
 {
  float bx=sx+floor(st*16.);
  float span=mod(bx,96.);
  float cableY=96.+pow((span-48.)/48.,2.)*24.;
  if(abs(sy-cableY)<1.5&&sy<122.){col=cram(0,5);sFlag=0;}
  if(mod(span,8.)<1.2&&sy>cableY&&sy<122.){col=cram(0,3);sFlag=0;}
  if((span<5.||span>91.)&&sy>78.&&sy<126.){
   sFlag=0;
   col=cram(0,4);
   if(mod(sy,6.)<2.)col=cram(0,7);
  }
 }

 // 4. Near parallax neon industrial skyscrapers (Plane A)
 {
  float ux=sx+floor(st*22.);
  float bw=26.;
  float bid=floor(ux/bw)+41.;
  float bx=mod(ux,bw);
  float hgt=24.+floor(hash(bid*2.3)*62.);
  float topY=126.-hgt;
  if(bx>=2.&&bx<24.&&sy>=topY){
   sFlag=0;
   // Dark steel facade with side rim highlight
   col=(bx<4.)?cram(0,5):(bx>21.)?cram(0,1):cram(0,2);
   // 8x8 style crisp lit neon windows
   if(bx>=5.&&bx<21.&&sy>=topY+4.&&mod(bx-5.,4.)<2.&&mod(sy-topY,4.)<2.){
    float wr=rnd(floor(V(ux,sy)/4.));
    if(wr>.48){
     bool cyanWin=(int(bid)%2==0);
     col=cyanWin?cram(0,10):cram(3,8);
     if(wr>.82)sFlag=1;
    }
   }
   // Glowing neon horizontal trim strip near roof
   if(sy>=topY+1.&&sy<topY+3.){
    col=(int(bid)%3==0)?cram(1,14):cram(2,6);
    sFlag=1;
   }
  }
 }

 // 5. Elevated monorail deck + speeding light-train at y=118..125
 if(sy>=118.&&sy<126.){
  sFlag=0;
  col=cram(0,1);
  if(sy==118.)col=cram(0,6);
  float trainX=mod(sx-st*115.,380.);
  if(sy>=120.&&sy<124.&&trainX<64.){
   col=cram(0,11);
   if(mod(trainX,6.)<4.&&sy>=121.&&sy<123.){col=cram(3,9);sFlag=1;}
  }
 }
 return col;
}

void sceneWaterline(float st){
 const float waterY=126.;
 if(y<waterY){
  c3=sampleSkyline(x,y,st,sh);
 }else{
  // Authentic Mega Drive per-scanline H-scroll water reflection!
  float dy=y-waterY;
  // Shoreline mist with checkerboard dithering
  if(dy<3.){
   put(0,chk(ip)?9:5);
   sh=(dy<1.)?1:0;
  }else{
   float amp=1.4+dy*.11;
   float ripple=floor(sin(dy*.44-st*6.2)*amp+sin(dy*.19+st*3.1)*2.2);
   float refY=clamp(waterY-dy*1.12,2.,125.);
   int refSH=0;
   c3=sampleSkyline(x+ripple,refY,st,refSH);
   // VDP Shadow mode naturally darkens the reflected harbor water!
   sh=-1;
   // Shimmering Highlight wave crests under the moon & neon towers
   float moonGlint=abs((x+ripple*.4)-228.);
   float waveCrest=sin(dy*.58-st*7.5+sin(x*.09)*1.9);
   if(waveCrest>.82){
    if(moonGlint<26.+dy*.18&&(vstripe(ip)||moonGlint<12.)){
     put(1,11);
     sh=1; // VDP Highlight shimmer!
    }else if(vstripe(ip)&&dy<68.){
     sh=0; // Brightened crest band
    }
   }
   // Deep water darkening near bottom using checkerboard dithering
   if(dy>66.&&chk(ip))put(0,1);
  }
 }

 // Floating 8x8 drone sprites patrolling above skyline
 for(int i=0;i<3;i++){
  float fi=float(i);
  V dp=V(mod(st*(32.+fi*14.)+fi*110.,340.)-10.,26.+fi*16.+sin(st*2.4+fi*2.)*5.);
  V q=p-floor(dp);
  if(abs(q.x)<=4.&&abs(q.y)<=2.){
   put(0,14);
   if(abs(q.x)<=1.&&q.y==0.){put(1,7);sh=1;}
   if(q.y==2.&&abs(q.x)<3.&&chk(ip))put(0,9);
  }
 }

 // Crisp top-left VDP telemetry tag (opaque dark backing so searchlights never bleed through)
 if(ip.y>=6&&ip.y<17&&ip.x>=8&&ip.x<122){
  sh=0;
  put(0,1);
  if(ip.y==6||ip.y==16||ip.x==8||ip.x==121)put(0,6);
  const int tag[17]=int[17](21,18,23,14,38,28,12,27,24,21,21,36,39,36,31,13,25);
  int tx=ip.x-12,ty=ip.y-8;
  if(ty>=0&&ty<7&&tx>=0&&tx<17*6){
   if(glyph(ivec2(tx%6,ty),tag[tx/6])){put(0,11);sh=0;}
  }
 }
}

// ============================================================================
// ACT III (36..54s): CHROME SPHERES — Column-scroll + Checker Floor + S/H Balls
// ============================================================================
ivec3 envMap(vec3 rd,float st,ivec2 q){
 // Environment map for chrome spheres: copper-bar sky + filtered checkerboard floor!
 if(rd.y>.05){
  // Smooth horizon reflection band near equator to eliminate single-pixel moire
  if(rd.y<.24)return chk(q)?cram(0,7):cram(0,4);
  float tHit=1./max(rd.y,.24);
  vec2 uv=rd.xz*tHit*1.25+V(0.,st*3.2);
  bool tile=((int(floor(uv.x))+int(floor(uv.y)))&1)!=0;
  return tile?cram(0,10):cram(0,2);
 }
 // Reflect metallic copper-bar horizon sky
 float h=sat(-rd.y*1.4);
 if(h<.22)return cram(3,9);
 if(h<.45)return chk(q)?cram(1,14):cram(1,6);
 return chk(q)?cram(0,8):cram(0,4);
}

void sceneChrome(float st){
 const float horY=144.;
 float beat=fract(st*2.);

 if(y<horY){
  // Plane B: Column-scroll distorted diagonal copper-bar & lattice backdrop
  int colId=ip.x>>4;
  float colV=floor(sin(float(colId)*.55+st*2.8)*9.);
  float lineH=floor(sin(y*.12-st*3.4)*7.);
  float uy=y+colV;
  float ux=x+lineH;
  float wave=.5+.5*sin(uy*.085+ux*.03-st*2.2);
  putRamp(0,1,5,wave,ip,true);
  // Crisp copper raster bars undulating across backdrop (compact CRAM range)
  for(int b=0;b<3;b++){
   float by=38.+float(b)*34.+sin(st*1.8+float(b)*2.1+float(colId)*.35)*14.;
   float d=abs(y-by);
   if(d<8.){
    float f=1.-d/8.;
    if(b==1)putRamp(1,5,11,f,ip,false);
    else putRamp(2,2,6,f,ip,false);
    if(d<1.6)sh=1;
   }
  }
  // Subtle 8x8 grid dots on Plane B
  if((int(ux)&7)==0&&(int(uy)&7)==0&&y<128.)put(0,8);
 }else{
  // High-speed perspective checkerboard floor with clean distant horizon blend
  float dy=max(y-horY,1.);
  if(dy<3.){
   put(1,11);sh=1;
  }else if(dy<12.){
   put(0,4);
  }else if(dy<22.){
   put(0,chk(ip)?5:3);
  }else{
   float z=210./dy;
   float fx=(x-160.)*z*.014+sin(st*.7)*1.4;
   float fz=z*.22+st*5.2;
   bool tile=((int(floor(fx))+int(floor(fz)))&1)!=0;
   if(dy<30.){
    put(0,tile?6:3);
   }else{
    put(0,tile?8:2);
    if(tile&&dy>48.&&vstripe(ip))put(0,9);
   }
  }
 }

 // Compute 7 spheres: 1 central hero chrome sphere + 6 orbiting metallic spheres
 vec3 spPos[7];
 float spRad[7];
 int spPal[7];
 spPos[0]=vec3(160.,92.+sin(st*2.2)*7.,0.);
 spRad[0]=34.;
 spPal[0]=0;
 for(int i=1;i<7;i++){
  float a=st*1.35+float(i-1)*(PI/3.);
  float z=sin(a);
  spPos[i]=vec3(160.+cos(a)*92.,90.+sin(a*2.+st)*18.+z*14.,z);
  spRad[i]=14.5+z*4.5;
  spPal[i]=(i%2==0)?1:2;
 }

 // 1. VDP SHADOW MODE: Cast elliptical shadows on checkerboard floor!
 if(y>=horY+4.){
  for(int i=0;i<7;i++){
   float sy=horY+26.+spPos[i].z*15.;
   float rx=spRad[i]*(1.05+spPos[i].z*.15);
   float ry=rx*.26;
   V dq=(p-V(spPos[i].x,sy))/V(rx,ry);
   float dd=dot(dq,dq);
   if(dd<1.){
    if(dd<.68||chk(ip))sh=-1; // Authentic VDP Shadow cast!
   }
  }
 }

 // 2. Depth-sort and draw spinning chrome/metallic spheres (back-to-front)
 int order[7]=int[7](0,1,2,3,4,5,6);
 for(int i=0;i<7;i++){
  for(int j=i+1;j<7;j++){
   if(spPos[order[j]].z<spPos[order[i]].z){
    int tmp=order[i];order[i]=order[j];order[j]=tmp;
   }
  }
 }

 vec3 L=normalize(vec3(-.55,-.65,.52));
 for(int k=0;k<7;k++){
  int idx=order[k];
  V d=p-spPos[idx].xy;
  float r=spRad[idx];
  float r2=dot(d,d);
  if(r2<=r*r){
   vec3 N=vec3(d/r,sqrt(max(0.,1.-r2/(r*r))));
   // Rotate normal slightly to animate chrome spin
   float ca=cos(st*1.4+float(idx)),sa=sin(st*1.4+float(idx));
   vec3 Ns=vec3(N.x*ca-N.z*sa,N.y,N.x*sa+N.z*ca);
   vec3 R=reflect(vec3(0.,0.,-1.),N);
   float diff=sat(dot(N,L));
   float spec=pow(sat(dot(reflect(-L,N),vec3(0.,0.,1.))),18.);
   sh=0;
   if(idx==0){
    // Hero chrome sphere: true checkerboard-dithered environment reflection!
    ivec3 env=envMap(R,st,ip);
    c3=env;
    // Latitude metallic scan-band
    if(abs(Ns.y)<.14&&chk(ip))put(0,11);
    if(diff<.22)sh=-1; // Shadow hemisphere
    if(spec>.45){put(0,12);sh=1;} // VDP Highlight glint!
   }else{
    // Orbiting ruby-gold & emerald-chrome spheres (compact 8-step ramp)
    float band=diff*.72+(.28*(.5+.5*sin(Ns.y*7.+Ns.x*4.)));
    putRamp(spPal[idx],3,10,band,ip,false);
    if(diff<.18)sh=-1;
    if(spec>.42){put(spPal[idx],11);sh=1;}
   }
   // Crisp 1px dark rim outline for 16-bit sprite pop
   if(r2>(r-1.15)*(r-1.15)){put(0,1);sh=0;}
  }
 }

 // Orbiting Highlight energy halo ring around hero sphere
 {
  V q=p-spPos[0].xy;
  float a=st*1.8;
  V qr=V(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));
  float ring=abs(length(V(qr.x,qr.y*2.8))-46.);
  if(ring<1.4&&(qr.y>0.||length(q)>spRad[0])){
   if(vstripe(ip)){put(3,12);sh=1;}
  }
 }

 // Bottom 16px Demoscene Scroller Strip
 if(ip.y>=208){
  sh=0;
  put(0,1);
  if(ip.y==208)put(1,14);
  if(ip.y==209)put(0,6);
  // "YM7101 VDP / SHADOW/HILITE / 4X16 CRAM / 68000 / " (49 chars)
  const int msg[49]=int[49](
   34,22,7,1,0,1,36,31,13,25,36,39,36,
   28,17,10,13,24,32,39,17,18,21,18,29,14,36,39,36,
   4,33,1,6,36,12,27,10,22,36,39,36,6,8,0,0,0,36,39,36);
  int scrollX=int(floor(st*48.));
  int sx2=(ip.x+scrollX)%(49*8);
  int ci=sx2/8;
  int lx=sx2%8;
  int ly=ip.y-213;
  if(ly>=0&&ly<7&&lx<5){
   if(glyph(ivec2(lx,ly),msg[ci])){
    put(ly<3?0:3,ly<3?11:8);
   }
  }
 }
}

// ============================================================================
// ACT IV (54..72s): 68000 BUS FINALE — Silicon Bus Highway + D0-D7 / A0-A7
// ============================================================================
void sceneFinale(float st){
 float beat=fract(st*2.);
 float pulse=exp(-beat*5.5);
 float horY=106.;

 // 1. Plane B: Blazing copper-bar horizon + starburst silicon sky
 if(y<horY){
  float h=sat(y/horY);
  putRamp(0,1,5,h,ip,true);
  // Radiating copper raster bars synced to 120 BPM
  for(int i=0;i<5;i++){
   float ry=22.+float(i)*17.+sin(st*3.2+float(i)*1.1)*6.;
   float d=abs(y-ry);
   if(d<4.){
    putRamp(3,4,9,(1.-d/4.)*(.7+.3*pulse),ip,false);
    if(d<1.2)sh=1;
   }
  }
 }else{
  // 2. Perspective 24-bit Address / 16-bit Data Bus Silicon Highway!
  float dy=max(y-horY,1.);
  float z=220./dy;
  // Per-scanline H-scroll power surge
  float surge=floor(sin(dy*.22-st*9.)*2.5*pulse);
  float bx=(x-160.+surge)*z*.018;
  float bz=z*.35+st*9.5;

  // Dark silicon wafer substrate
  put(0,1);
  if(dy<3.){
   put(3,9);sh=1;
  }else if(dy<14.){
   // Clean dark silicon vanishing header (eliminates single-pixel confetti aliasing)
   if(dy<7.&&chk(ip))put(0,2);
   if(abs(x-160.)<42.+dy*2.&&(int(dy)&3)==0)put(3,4);
  }else{
   // 16 parallel bus traces converging cleanly toward the horizon
   float lane=fract(bx*1.5);
   int laneId=int(floor(bx*1.5));
   if(abs(lane-.5)<.14&&abs(bx)<7.){
    bool isAddr=(laneId&1)==0;
    put(isAddr?3:0,isAddr?5:6);
    // Racing data packets along bus traces!
    float pkt=fract(bz*.45+hash(float(laneId)*3.1));
    if(pkt<.22){
     put(isAddr?3:2,isAddr?9:7);
     sh=1; // VDP Highlight data pulse!
    }
    // Glowing 1px bus-clock trace nodes synchronized to beat
    if(fract(bz*.25)<.04){
     put(0,12);sh=1;
    }
   }else if(fract(bz*.25)<.018&&abs(bx)<6.8&&vstripe(ip)){
    // Crisp 1px scanline clock ticks between traces
    put(0,4);
   }
   // Subtle depth shadow just below the silicon horizon
   if(dy<22.&&chk(ip))sh=-1;
  }
 }

 // 3. Plane A: Left (D0-D7) & Right (A0-A7) 68000 Register Architecture Flanks
 bool leftBank=(ip.x>=6&&ip.x<56&&ip.y>=32&&ip.y<196);
 bool rightBank=(ip.x>=264&&ip.x<314&&ip.y>=32&&ip.y<196);
 if(leftBank||rightBank){
  int lx=leftBank?(ip.x-6):(ip.x-264);
  int ly=ip.y-32;
  // Translucent dark register panel (checkerboard Shadow mode!)
  if(chk(ip))sh=-1;
  else put(0,1);
  if(lx==0||lx==49||ly==0||ly==163){put(leftBank?0:3,leftBank?9:7);sh=0;}
  int reg=ly/20;
  int ry=ly%20;
  if(reg>=0&&reg<8&&ry>=5&&ry<12){
   // Label: D0..D7 or A0..A7
   int ch0=leftBank?13:10;
   if(lx>=4&&lx<9&&glyph(ivec2(lx-4,ry-5),ch0)){put(0,12);sh=0;}
   if(lx>=10&&lx<15&&glyph(ivec2(lx-10,ry-5),reg)){put(0,12);sh=0;}
   // Live pulsing register activity meter bar
   float act=.25+.75*hash(floor(st*12.)+float(reg)*7.3+(leftBank?1.:19.));
   int barW=int(act*26.);
   if(lx>=19&&lx<45&&ry>=6&&ry<11){
    sh=0;
    if(lx-19<barW){
     put(leftBank?2:3,leftBank?6:8);
     if(lx-19>barW-4)sh=1;
    }else{
     put(0,2);
    }
   }
  }
 }

 // 4. Blazing Giant Beveled Chrome "68000" Centerpiece Emblem
 float bob=floor(sin(st*2.6)*3.);
 draw68000Logo(160.,66.+bob,6.,st*1.4);

 // Sub-plate: "16-BIT // MEGA DRIVE"
 if(ip.y>=95&&ip.y<110&&ip.x>=90&&ip.x<230){
  sh=0;
  put(0,1);
  if(ip.y==95||ip.y==109)put(3,8);
  const int fin[20]=int[20](
   1,6,38,11,18,29,36,39,39,36,22,14,16,10,36,13,27,18,31,14);
  int tx=ip.x-100,ty=ip.y-99;
  if(ty>=0&&ty<7&&tx>=0&&tx<20*6){
   if(glyph(ivec2(tx%6,ty),fin[tx/6])){put(0,12);sh=1;}
  }
 }
}

void main(){
 // Select Act (4 acts x 18.0s = 72.0s) — single CRAM palette active per frame (strictly <=61 colors!)
 // Transitions at 18s, 36s, 54s use authentic Mega Drive 3-bit stepped palette dip + scanline shutter.
 int transFade=0;
 if(t<18.){
  sceneCorridor(t);
  if(t>17.85)transFade=int(sat((t-17.85)/.15)*7.);
 }else if(t<36.){
  sceneWaterline(t-18.);
  if(t<18.15)transFade=int(sat((18.15-t)/.15)*7.);
  else if(t>35.85)transFade=int(sat((t-35.85)/.15)*7.);
 }else if(t<54.){
  sceneChrome(t-36.);
  if(t<36.15)transFade=int(sat((36.15-t)/.15)*7.);
  else if(t>53.85)transFade=int(sat((t-53.85)/.15)*7.);
 }else{
  sceneFinale(t-54.);
  if(t<54.15)transFade=int(sat((54.15-t)/.15)*7.);
 }

 // Apply YM7101 VDP Shadow / Highlight mode strictly within 9-bit RGB (0..7)
 if(sh<0)c3=c3>>1;
 else if(sh>0)c3=min(ivec3(7),(c3>>1)+ivec3(4));

 // Authentic Mega Drive stepped 3-bit palette fade-in (0..0.6s), act dips, and fade-out (70.4..71.98s)
 int fadeStep=transFade;
 if(frame<36)fadeStep=max(fadeStep,7-(frame*7)/35);
 if(frame>4224)fadeStep=max(fadeStep,min(7,((frame-4224)*7)/94));
 if(frame==0||frame>=4319)fadeStep=7;
 c3=max(ivec3(0),c3-ivec3(fadeStep));

 color=vec4(vec3(c3)/7.,1.);
}
