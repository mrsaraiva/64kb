layout(location=0)uniform int frame;
out vec4 color;

// Canonical 16-color Commodore 64 VIC-II Colodore/Pepto palette.
const int c64Pal[16]=int[](
 0x000000, // 0  Black
 0xFFFFFF, // 1  White
 0x813338, // 2  Red
 0x75CEC8, // 3  Cyan
 0x8E3C97, // 4  Purple
 0x56AC4D, // 5  Green
 0x2E2C9B, // 6  Blue
 0xEDF171, // 7  Yellow
 0x8E5029, // 8  Orange
 0x553800, // 9  Brown
 0xC46C71, // 10 Light Red
 0x4A4A4A, // 11 Dark Grey
 0x7B7B7B, // 12 Mid Grey
 0xA9FF9F, // 13 Light Green
 0x706DEB, // 14 Light Blue
 0xB2B2B2  // 15 Light Grey
);

// Authentic stepped VIC-II luminance fade chain (every color reaches 0 in <= 4 steps).
const int fadeStep1[16]=int[](
 0, 15, 9, 14, 6, 11, 0, 13, 2, 0, 2, 0, 11, 5, 6, 12
);

int c64Fade(int idx,int step){
 int c=clamp(idx,0,15);
 if(step>=4)return 0;
 for(int i=0;i<step;i++)c=fadeStep1[c];
 return c;
}

vec3 c64RGB(int idx){
 int c=c64Pal[clamp(idx,0,15)];
 return vec3((c>>16)&255,(c>>8)&255,c&255)/255.;
}

// 8x8 C64 PETSCII-style bold bitmap font.
// 0-9:'0'-'9', 10-35:'A'-'Z', 36:' ', 37:'$', 38:':', 39:'-', 40:'.', 41:'/', 42:'*', 43:'&', 44:'='
const uvec2 font[45]=uvec2[](
 uvec2(0x3C666E76u,0x66663C00u), // 0
 uvec2(0x18381818u,0x18187E00u), // 1
 uvec2(0x3C66061Cu,0x30607E00u), // 2
 uvec2(0x3C66061Cu,0x06663C00u), // 3
 uvec2(0x0C1C3C6Cu,0x7E0C0C00u), // 4
 uvec2(0x7E607C06u,0x06663C00u), // 5
 uvec2(0x3C607C66u,0x66663C00u), // 6
 uvec2(0x7E060C18u,0x30303000u), // 7
 uvec2(0x3C66663Cu,0x66663C00u), // 8
 uvec2(0x3C66663Eu,0x06663C00u), // 9
 uvec2(0x183C6666u,0x7E666600u), // A 10
 uvec2(0x7C66667Cu,0x66667C00u), // B 11
 uvec2(0x3C666060u,0x60663C00u), // C 12
 uvec2(0x786C6666u,0x666C7800u), // D 13
 uvec2(0x7E606078u,0x60607E00u), // E 14
 uvec2(0x7E606078u,0x60606000u), // F 15
 uvec2(0x3C66606Eu,0x66663E00u), // G 16
 uvec2(0x6666667Eu,0x66666600u), // H 17
 uvec2(0x3C181818u,0x18183C00u), // I 18
 uvec2(0x1E0C0C0Cu,0x6C6C3800u), // J 19
 uvec2(0x666C7870u,0x786C6600u), // K 20
 uvec2(0x60606060u,0x60607E00u), // L 21
 uvec2(0x63777F6Bu,0x63636300u), // M 22
 uvec2(0x66767E7Eu,0x6E666600u), // N 23
 uvec2(0x3C666666u,0x66663C00u), // O 24
 uvec2(0x7C66667Cu,0x60606000u), // P 25
 uvec2(0x3C666666u,0x6A6C3600u), // Q 26
 uvec2(0x7C66667Cu,0x6C666600u), // R 27
 uvec2(0x3C66603Cu,0x06663C00u), // S 28
 uvec2(0x7E181818u,0x18181800u), // T 29
 uvec2(0x66666666u,0x66663C00u), // U 30
 uvec2(0x66666666u,0x663C1800u), // V 31
 uvec2(0x6363636Bu,0x7F776300u), // W 32
 uvec2(0x66663C18u,0x3C666600u), // X 33
 uvec2(0x6666663Cu,0x18181800u), // Y 34
 uvec2(0x7E060C18u,0x30607E00u), // Z 35
 uvec2(0x00000000u,0x00000000u), // ' ' 36
 uvec2(0x183E603Cu,0x067C1800u), // '$' 37
 uvec2(0x00181800u,0x18180000u), // ':' 38
 uvec2(0x0000007Eu,0x00000000u), // '-' 39
 uvec2(0x00000000u,0x00181800u), // '.' 40
 uvec2(0x02060C18u,0x30604000u), // '/' 41
 uvec2(0x00663CFFu,0x3C660000u), // '*' 42
 uvec2(0x386C3876u,0xDCCC7600u), // '&' 43
 uvec2(0x00007E00u,0x7E000000u)  // '=' 44
);

int glyphBit(int ch,int px,int py){
 if(ch<0||ch>=45||px<0||px>7||py<0||py>7)return 0;
 uint w=py<4?font[ch].x:font[ch].y;
 int shift=(3-(py&3))*8+(7-px);
 return int((w>>uint(shift))&1u);
}

int ihash(int n){
 n=(n<<13)^n;
 int h=((n*(n*n*15731+789221)+1376312589)&0x7fffffff);
 return h^(h>>13);
}

const int bayer[16]=int[](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
int bayer4(int x,int y){return bayer[(x&3)+((y&3)<<2)];}

// 6 classic C64 VIC-II 5-shade rasterbar ramps (edge -> bright center).
const int barRamp[30]=int[](
 6, 14, 3, 13, 1,  // 0: Cyan / Ice Blue
 9,  2, 8,  7, 1,  // 1: Gold / Flame
 6,  4,10, 15, 1,  // 2: Purple / Pink
 9,  5,13,  7, 1,  // 3: Emerald / Lime
 11,12,15,  3, 1,  // 4: Chrome / Steel
 2, 10, 8,  7, 1   // 5: Sunset Crimson
);

// Evaluate a 15-scanline shaded VIC-II rasterbar with crisp 1px edge dither.
int rasterBar(int y,int cy,int rampId,int x){
 int dy=abs(y-cy);
 if(dy>7)return -1;
 int base=clamp(rampId,0,5)*5;
 int idx=4-(dy*4)/7;
 // Authentic C64 single-scanline checkerboard dither on outer edge
 if(dy==7&&(((x+y)&1)==1))return -1;
 return barRamp[base+idx];
}

// 24x21 VIC-II multicolor C64 diamond/star sprite (2x1 fat pixels, 12x21 logical).
int c64Sprite(int dx,int dy,int style){
 if(dx<0||dx>=24||dy<0||dy>=21)return -1;
 int mx=(dx>>1)-6; // -6..5
 int my=dy-10;     // -10..10
 int adx=abs(mx*2+1);
 int ady=abs(my);
 if(style==0){
  // Faceted C64 jewel sprite (multicolor: cyan/lblue/white/blue)
  int d=adx+ady;
  if(d>11)return -1;
  if(d==11)return 6;
  if(d<=3)return 1;
  if(mx<0&&my<0)return 3;
  if(mx>=0&&my<0)return 13;
  if(mx<0&&my>=0)return 14;
  return 6;
 }else{
  // Glowing 8-point cracktro star emblem (gold/yellow/red/white)
  int d=min(adx+ady*2, adx*2+ady);
  int r=adx*adx+ady*ady;
  if(r>108&&d>14)return -1;
  if(r<=14)return 1;
  if(r<=42||d<=10)return 7;
  if(r<=78||d<=13)return 8;
  return 2;
 }
}

// 2x1 multicolor "SID & RASTER" big logo (12 chars, 16x24 each = 192x24, centered at x0,y0).
const int logoStr[12]=int[](28,18,13,36,43,36,27,10,28,29,14,27);
int drawBigLogo(int x,int y,int x0,int y0,int f,bool metallic){
 int lx=x-x0, ly=y-y0;
 if(lx<0||lx>=192||ly<-4||ly>=28)return -1;
 int ci=lx/16;
 // Gentle per-letter wave
 int wy=int(2.6*sin(float(f)*.08+float(ci)*.55));
 int sy=ly-wy;
 if(sy<0||sy>=24)return -1;
 // 2x1 multicolor pixel snapping
 int mx=(lx%16)&~1;
 int gx=mx/2;
 int gy=sy/3;
 int ch=logoStr[ci];
 int bit=glyphBit(ch,gx,gy);
 if(bit!=0){
  // Glint wave across logo
  int glint=abs((lx+sy*2)-((f*5)%340-40));
  if(glint<10)return 1;
  int row=sy/3; // 0..7
  if(metallic){
   const int mcol[8]=int[](1,3,14,15,12,14,6,11);
   return mcol[clamp(row,0,7)];
  }else{
   const int wcol[8]=int[](1,7,7,8,10,2,8,9);
   return wcol[clamp(row,0,7)];
  }
 }
 // 2px crisp black/dark shadow
 int bx=lx-2, by=sy-2;
 if(bx>=0&&bx<192&&by>=0&&by<24){
  int sci=bx/16;
  int sgx=((bx%16)&~1)/2;
  int sgy=by/3;
  if(glyphBit(logoStr[sci],sgx,sgy)!=0)return 0;
 }
 return -1;
}

// Draw a horizontal string of 8x8 hires glyphs (helper for fixed arrays).
// =========================================================================
// ACT 1: SYS 2064 BOOT & BORDER BREAK (frames 0..959)
// =========================================================================
const int bootL1[32]=int[](42,42,42,42,36,12,24,22,22,24,13,24,27,14,36,6,4,36,11,10,28,18,12,36,31,2,36,42,42,42,42,36);
const int bootL2[38]=int[](6,4,20,36,27,10,22,36,28,34,28,29,14,22,36,36,3,8,9,1,1,36,11,10,28,18,12,36,11,34,29,14,28,36,15,27,14,14);
const int bootL3[6]=int[](27,14,10,13,34,40); // READY.
const int bootL4[8]=int[](28,34,28,36,2,0,6,4); // SYS 2064
const int bootL5[3]=int[](27,30,23); // RUN
const int sub1[33]=int[](22,24,28,36,6,5,1,0,36,40,36,31,18,12,39,18,18,36,6,5,6,9,36,40,36,28,18,13,36,6,5,8,1);

int act1(int x,int y,int f){
 // Phase 1a (0..209): Classic Commodore 64 BASIC V2 Boot Screen
 // Phase 1b (210..244): Classic C64 Turbo-Loader / Decruncher Border Stripes
 // Phase 1c (245..959): Border Break! Rasterbar slices open top/bottom borders!
 if(f<245){
  bool inBorder=(x<24||x>=296||y<22||y>=178);
  if(inBorder){
   if(f>=210){
    // Classic Exomizer/decruncher multicolor border raster flicker!
    int band=(y/3 + f*3)&15;
    const int dcol[8]=int[](14,6,3,1,7,2,4,0);
    return dcol[(band + (ihash(y/4+f*7)&3))&7];
   }
   return 14; // Light Blue C64 border
  }
  int col=6; // Deep Blue C64 inner screen
  // Line 1: **** COMMODORE 64 BASIC V2 **** (x=32..287, y=32..39)
  if(y>=32&&y<40&&x>=32&&x<288){
   int ci=(x-32)/8;
   if(glyphBit(bootL1[ci],(x-32)&7,y-32)!=0)col=14;
  }
  // Line 2: 64K RAM SYSTEM  38911 BASIC BYTES FREE (x=28..300 -> fits 38 chars at x=8..311, clip to inner)
  // Center 34 chars inside 24..295 (width 272 = 34*8)
  if(y>=48&&y<56&&x>=24&&x<296){
   int ci=(x-24)/8;
   if(ci<34&&glyphBit(bootL2[ci],(x-24)&7,y-48)!=0)col=14;
  }
  // READY.
  if(y>=72&&y<80&&x>=32&&x<80){
   int ci=(x-32)/8;
   if(glyphBit(bootL3[ci],(x-32)&7,y-72)!=0)col=14;
  }
  // Typed SYS 2064 (types in from f=45..110)
  int typed=clamp((f-45)/7,0,8);
  if(y>=88&&y<96&&x>=32&&x<32+typed*8){
   int ci=(x-32)/8;
   if(glyphBit(bootL4[ci],(x-32)&7,y-88)!=0)col=14;
  }
  // Blinking cursor on SYS 2064 line (f < 135)
  if(f<135&&((f/15)&1)==0){
   int cx=32+typed*8;
   if(x>=cx&&x<cx+8&&y>=88&&y<96)col=14;
  }
  // Second READY. & RUN (f >= 135)
  if(f>=135){
   if(y>=104&&y<112&&x>=32&&x<80){
    int ci=(x-32)/8;
    if(glyphBit(bootL3[ci],(x-32)&7,y-104)!=0)col=14;
   }
   int rtyped=clamp((f-155)/8,0,3);
   if(y>=120&&y<128&&x>=32&&x<32+rtyped*8){
    int ci=(x-32)/8;
    if(glyphBit(bootL5[ci],(x-32)&7,y-120)!=0)col=14;
   }
   if(((f/12)&1)==0){
    int cx=32+rtyped*8;
    if(x>=cx&&x<cx+8&&y>=120&&y<128)col=14;
   }
  }
  return col;
 }

 // Phase 1c: Open-Border Starfield + Sliced C64 Border + "SID & RASTER" Logo + Border Sprites
 int lf=f-245;
 float t=float(lf)/60.;
 // Border peels open from 22px down to 12px sleek open-border header/footer strip (or 0 after f=640)
 int borderH=max(12, 22-lf/8);
 if(lf>400)borderH=max(0, 12-(lf-400)/10);

 int col=0;
 // Subtle deep-blue horizon glow in the center space
 if(abs(y-100)<48&&((x+y)&1)==0&&abs(y-100)>32)col=0;

 // 3-layer Parallax Starfield across the ENTIRE 320x200 (including open borders!)
 for(int layer=0;layer<3;layer++){
  int spd=1+layer;
  int sy=y;
  int h=ihash(sy*97+layer*1313);
  int sx=(h%320 - lf*spd)%320;
  if(sx<0)sx+=320;
  if(abs(x-sx)<=layer/2&&(h&7)<(4-layer)){
   col=(layer==2)?1:((layer==1)?3:14);
  }
 }

 // Sliced C64 Light-Blue Border Strips (cracked open by rasterbars!)
 if(y<borderH||y>=200-borderH){
  // Striped C64 border band with dark-blue inner edge
  col=(y==borderH-1||y==200-borderH)?6:14;
  // Classic C64 header text inside top border strip
  if(borderH>=10&&y>=2&&y<10&&x>=32&&x<288){
   int ci=(x-32)/8;
   if(glyphBit(bootL1[ci],(x-32)&7,y-2)!=0)col=6;
  }
  // SYS 2064 badge inside bottom border strip
  if(borderH>=10&&y>=190&&y<198&&x>=128&&x<192){
   int ci=(x-128)/8;
   if(glyphBit(bootL4[ci],(x-128)&7,y-190)!=0)col=6;
  }
 }

 // Twin Glowing VIC-II Rasterbars slicing along the border seams!
 int topBarY=borderH+8+int(8.*sin(t*2.1));
 int botBarY=200-borderH-8-int(8.*cos(t*1.9));
 int rb1=rasterBar(y,topBarY,0,x);
 if(rb1>=0)col=rb1;
 int rb2=rasterBar(y,botBarY,1,x);
 if(rb2>=0)col=rb2;

 // Centerpiece: Big 2x1 Multicolor "SID & RASTER" Logo!
 int logoCol=drawBigLogo(x,y,64,74,lf,true);
 if(logoCol>=0)col=logoCol;

 // Hires subtitle ribbon: MOS 6510 . VIC-II 6569 . SID 6581
 if(y>=124&&y<138){
  if(y==124||y==137)col=14;
  else if(y==125||y==136)col=6;
  else{
   col=6;
   if(y>=127&&y<135&&x>=28&&x<292){
    int ci=(x-28)/8;
    if(ci<33&&glyphBit(sub1[ci],(x-28)&7,y-127)!=0)col=1;
   }
  }
 }

 // Open-border VIC-II Multicolor Sprites floating RIGHT OVER the top & bottom borders!
 for(int i=0;i<6;i++){
  int sx=((i*58 + lf*2)%352)-24;
  int sy=(i<3)?(4+int(7.*sin(t*2.8+float(i)*2.1))):(175+int(7.*cos(t*2.6+float(i)*1.7)));
  int sc=c64Sprite(x-sx,y-sy,i&1);
  if(sc>=0)col=sc;
 }
 return col;
}

// =========================================================================
// ACT 2: WOVEN RASTERBARS & DYCP (frames 960..1919)
// =========================================================================
// Top status: "$D020 $D021 $D012 VIC-II RASTER IRQ" (35 chars)
const int hud2[35]=int[](
 37,13,0,2,0,36,37,13,0,2,1,36,37,13,0,1,2,36,
 31,18,12,39,18,18,36,27,10,28,29,14,27,36,18,27,26
);
// DYCP scrolltext (64 chars looping)
const int dycpMsg[64]=int[](
 36,36,28,18,13,36,43,36,27,10,28,29,14,27,36,42,
 42,36,12,6,4,36,31,18,12,39,18,18,36,27,10,28,
 29,14,27,11,10,27,28,36,42,42,36,5,0,17,35,36,
 28,18,13,36,10,27,25,28,36,42,42,36,6,5,1,0
);

int evalDYCP(int x,int y,int lf){
 // Bold 16x20 DYCP characters (per-character elastic sine bounce + 2x1 multicolor shading + outline)
 int scroll=lf*2;
 int wx=x+scroll;
 int ci=(wx/16)&63;
 int cx=wx&15;
 // Authentic DYCP: each 16px character rides its own elastic sine Y position cleanly without shearing
 int charCenterX=((wx/16)*16-scroll)+8;
 int baseY=62+int(18.*sin(float(charCenterX)*.024 - float(lf)*.085)+5.*cos(float(lf)*.05));
 int cy=y-baseY;
 if(cy<-2||cy>=22)return -1;
 int ch=dycpMsg[ci];
 // 2x1 multicolor pixel snap
 int gx=(cx&~1)/2;
 int gy=(cy*8)/20;
 if(cy>=0&&cy<20&&glyphBit(ch,gx,gy)!=0){
  // Bright C64 raster-bar gradient across character height!
  const int dcol[8]=int[](1,1,7,7,13,3,14,6);
  return dcol[clamp(gy,0,7)];
 }
 // Crisp 2px black outline for maximum contrast over woven rasterbars
 for(int oy=-2;oy<=2;oy++){
  for(int ox=-2;ox<=2;ox+=2){
   int nx=cx+ox, ny=cy+oy;
   if(nx>=0&&nx<16&&ny>=0&&ny<20){
    if(glyphBit(ch,(nx&~1)/2,(ny*8)/20)!=0)return 0;
   }
  }
 }
 return -1;
}

int act2(int x,int y,int f){
 int lf=f-960;
 float t=float(lf)/60.;
 int col=0;

 // Top VIC-II register bar (y = 0..13)
 if(y<14){
  if(y==13)return 1;
  if(y==12)return 3;
  col=6;
  if(y>=2&&y<10&&x>=20&&x<300){
   int ci=(x-20)/8;
   if(ci<35&&glyphBit(hud2[ci],(x-20)&7,y-2)!=0)col=14;
  }
  return col;
 }

 // Subtle starfield in upper sky (y = 14..135)
 if(y<136){
  int h=ihash(y*73+19);
  int sx=(h%320 - lf*(1+(h&1)))%320;
  if(sx<0)sx+=320;
  if(x==sx&&(h&3)==0)col=((h&4)==0)?11:12;
 }else{
  // Animated 2x1 Multicolor Perspective Chessboard Floor (y = 136..199)!
  if(y==136)return 1;
  if(y==137)return 7;
  if(y==138)return 8;
  int mx=x&~1;
  float dy=float(y-135);
  float z=52./dy;
  float sway=sin(t*1.2)*1.6;
  float u=(float(mx-160)*z*.014)+sway;
  float v=z*1.1-t*2.6;
  int chk=(int(floor(u))+int(floor(v)))&1;
  // Depth-shaded C64 VIC-II floor palette
  if(y<148){
   col=(chk==0)?6:11;
  }else if(y<168){
   col=(chk==0)?14:6;
  }else{
   col=(chk==0)?3:14;
   if(chk==0&&y>174&&bayer4(mx>>1,y)<4)col=13;
  }
  return col;
 }

 // 6 Depth-Sorted 3D Woven VIC-II Rasterbars!
 float bestZ=-2.;
 for(int i=0;i<6;i++){
  float ph=t*1.65+float(i)*1.0472;
  float z=cos(ph);
  if(z>bestZ){
   int cy=75+int(44.*sin(ph)+7.*sin(ph*2.));
   int bc=rasterBar(y,cy,i,x);
   if(bc>=0){col=bc;bestZ=z;}
  }
 }

 // DYCP Elastic Sine Scrolltext floating crisply over the 3D woven rasterbars!
 int dc=evalDYCP(x,y,lf);
 if(dc>=0)col=dc;
 return col;
}

// =========================================================================
// ACT 3: 6581 FILTER PLASMA + VECTOR-BOBS + LIVE SID PANEL (frames 1920..2879)
// =========================================================================
const int plasmaRamp[12]=int[](6,4,2,8,10,7,1,13,3,14,6,4);
const int sidLbl1[6]=int[](31,1,36,25,32,22); // V1 PWM
const int sidLbl2[6]=int[](31,2,36,10,27,25); // V2 ARP
const int sidLbl3[7]=int[](31,3,36,11,10,28,28); // V3 BASS
const int sidLbl4[8]=int[](6,5,8,1,36,15,21,29); // 6581 FLT

// Crisp 2D line segment distance for hires 3D wireframe
float segDist(vec2 p,vec2 a,vec2 b){
 vec2 pa=p-a, ba=b-a;
 float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-4),0.,1.);
 return length(pa-ba*h);
}

int act3(int x,int y,int f){
 int lf=f-1920;
 float t=float(lf)/60.;
 // Simulated SID 6581 resonant filter cutoff LFO (matches score.asm)
 float flt=0.5+0.5*sin(t*1.32);
 float beatPulse=pow(max(0.,1.-fract(t*2.)*2.4),2.);

 // Bottom Live 3-Voice SID 6581 Register & Waveform Panel (y = 150..199)
 if(y>=150){
  if(y==150)return 1;
  if(y==151)return 3;
  if(y==152)return 14;
  if(y==153)return 6;
  int col=0;
  // Panel grid divider lines (4 columns of 80px)
  if(x==80||x==160||x==240)return 11;
  int colIdx=x/80; // 0..3
  int lx=x-colIdx*80;
  int ly=y-154; // 0..45

  // Voice Labels (y = 156..163)
  if(ly>=2&&ly<10&&lx>=8&&lx<72){
   int ci=(lx-8)/8;
   int ch=36;
   if(colIdx==0&&ci<6)ch=sidLbl1[ci];
   else if(colIdx==1&&ci<6)ch=sidLbl2[ci];
   else if(colIdx==2&&ci<7)ch=sidLbl3[ci];
   else if(colIdx==3&&ci<8)ch=sidLbl4[ci];
   if(glyphBit(ch,(lx-8)&7,ly-2)!=0){
    const int lcol[4]=int[](3,7,13,10);
    return lcol[colIdx];
   }
  }

  // Live Oscilloscope Waveform Window (ly = 13..31, lx = 6..73)
  if(ly>=13&&ly<=31&&lx>=6&&lx<=73){
   if(ly==13||ly==31||lx==6||lx==73)return 11;
   float wx=float(lx-6)/67.;
   float wy=0.;
   int wcol=1;
   if(colIdx==0){
    // V1 PWM: sweeping pulse wave!
    float duty=0.18+0.34*(0.5+0.5*sin(t*2.6));
    wy=(fract(wx*3.+t*3.5)<duty)?1.:-1.;
    wcol=3;
   }else if(colIdx==1){
    // V2 ARP + Ring Mod: fast stepped chord + metallic modulation
    float arpF=4.+float((lf/2)%3)*2.5;
    float tri=abs(fract(wx*arpF+t*5.)*4.-2.)-1.;
    float ring=sign(sin(wx*11.+t*7.));
    wy=tri*ring;
    wcol=7;
   }else if(colIdx==2){
    // V3 BASS: filtered sawtooth
    float saw=fract(wx*2.5+t*2.)*2.-1.;
    wy=saw*(0.45+0.55*flt);
    wcol=13;
   }else{
    // 6581 Resonant Filter Response Curve!
    float cut=0.22+0.56*flt;
    float d=wx-cut;
    float lp=1./(1.+exp(d*14.));
    float res=0.72*exp(-d*d*75.);
    wy=(lp+res)*1.45-0.85;
    wcol=10;
   }
   int sy=22-int(wy*7.5);
   if(abs(ly-sy)<=1)return (ly==sy)?1:wcol;
   if(ly==22&&(lx&1)==0)return 11;
   return 0;
  }

  // Live Segmented VU / Register Bar (ly = 35..41, lx = 6..73)
  if(ly>=35&&ly<=41&&lx>=6&&lx<=73){
   float level=0.;
   if(colIdx==0)level=0.45+0.48*abs(sin(t*3.1+0.4));
   else if(colIdx==1)level=0.38+0.56*fract(t*4.0);
   else if(colIdx==2)level=0.35+0.60*beatPulse;
   else level=0.18+0.78*flt;
   int fill=int(level*66.);
   int bx=lx-6;
   if((bx%4)==3)return 0;
   if(bx<fill){
    if(bx>50)return 1;
    if(bx>36)return 7;
    return (colIdx==0)?3:((colIdx==1)?8:((colIdx==2)?5:10));
   }
   return 11;
  }
  return col;
 }

 // Authentic 2x1 Fat-Pixel Multicolor C64 Plasma (160x150 logical multicolor grid!)
 int mx=x>>1; // 0..159 (strict 2x1 multicolor horizontal pixels!)
 float fx=float(mx)*.052;
 float fy=float(y)*.048;
 float v=sin(fx*1.4+t*1.6)+sin(fy*1.7-t*1.3)+sin((fx+fy)*1.1+t*1.1)+cos(length(vec2(fx-4.1,fy-3.6))*1.9-t*2.2);
 float n=(v*0.125+0.5)*9.0 + flt*2.4;
 int idx=int(floor(n));
 float frac=fract(n);
 // Crisp 4x4 Bayer dithering on the 2x1 multicolor grid
 int dth=(frac*16.>float(bayer4(mx,y)))?1:0;
 int col=plasmaRamp[(idx+dth)%12];

 // Centerpiece: Rotating 3D Wireframe + Multicolor C64 Vector-Bobs Octahedron!
 vec2 ctr=vec2(160.,75.);
 float ax=t*1.15, ay=t*1.55, az=t*0.75;
 float cx=cos(ax),sx=sin(ax), cy=cos(ay),sy=sin(ay), cz=cos(az),sz=sin(az);
 float sc=78.+10.*beatPulse+10.*flt;

 vec3 pts[6]=vec3[](
  vec3( 1,0,0),vec3(-1,0,0),
  vec3(0, 1,0),vec3(0,-1,0),
  vec3(0,0, 1),vec3(0,0,-1)
 );
 vec3 rot[6];
 vec2 prj[6];
 for(int i=0;i<6;i++){
  vec3 p=pts[i];
  // Rotate X, Y, Z
  p=vec3(p.x, p.y*cx-p.z*sx, p.y*sx+p.z*cx);
  p=vec3(p.x*cy+p.z*sy, p.y, -p.x*sy+p.z*cy);
  p=vec3(p.x*cz-p.y*sz, p.x*sz+p.y*cz, p.z);
  rot[i]=p;
  float persp=1./(2.7-p.z*0.75);
  prj[i]=ctr+p.xy*sc*persp*vec2(1.25,1.0);
 }

 // Draw crisp hires wireframe edges with 1px black outline for contrast over plasma
 const ivec2 edges[12]=ivec2[](
  ivec2(0,2),ivec2(0,3),ivec2(0,4),ivec2(0,5),
  ivec2(1,2),ivec2(1,3),ivec2(1,4),ivec2(1,5),
  ivec2(2,4),ivec2(2,5),ivec2(3,4),ivec2(3,5)
 );
 vec2 fp=vec2(float(x),float(y));
 for(int e=0;e<12;e++){
  float d=segDist(fp,prj[edges[e].x],prj[edges[e].y]);
  if(d<2.2){
   float ez=0.5*(rot[edges[e].x].z+rot[edges[e].y].z);
   if(d<1.15)col=(ez>0.)?1:((ez>-0.3)?3:14);
   else col=0;
  }
 }

 // Depth-sorted 2x1 Multicolor C64 Vector-Bobs at the 6 vertices + center core!
 float bestBobZ=-9.;
 for(int i=0;i<7;i++){
  vec2 bp=(i<6)?prj[i]:ctr;
  float bz=(i<6)?rot[i].z:0.05;
  if(bz>bestBobZ){
   float rad=(i<6)?(9.5+bz*3.5):(13.5+beatPulse*3.5);
   // Snap X to 2x1 multicolor pixel for authentic C64 bob look
   vec2 d=vec2(float((x&~1)-int(bp.x)), float(y-int(bp.y)));
   float r=length(d);
   if(r<rad){
    bestBobZ=bz;
    float hi=length(d+vec2(rad*0.28,rad*0.28));
    if(r>rad-1.4)col=0;
    else if(hi<rad*0.32)col=1;
    else if(hi<rad*0.62)col=(i==6)?7:((i&1)==0?3:13);
    else col=(i==6)?8:((i&1)==0?14:5);
   }
  }
 }
 return col;
}

// =========================================================================
// ACT 4: CRACKTRO FINALE (frames 2880..3839)
// =========================================================================
// "C64 - VIC-II - SID 6581" (23 chars)
const int crestSub[23]=int[](
 12,6,4,36,39,36,31,18,12,39,18,18,36,39,36,28,18,13,36,6,5,8,1
);
// Bottom finale scroller (54 chars: "  64KB LINUX X86-64 ** MOS 6510 - VIC-II - SID 6581 **")
const int finMsg[54]=int[](
 36,36,6,4,20,11,36,21,18,23,30,33,36,33,8,6,39,6,4,36,42,42,36,
 22,24,28,36,6,5,1,0,36,39,36,31,18,12,39,18,18,36,39,36,28,18,13,36,6,5,8,1,36,42,42
);

// Iconic C64 Commodore-inspired C= pixel-art crest (centered at cx, cy)
int drawC64Crest(int x,int y,int cx,int cy){
 int dx=x-cx, dy=y-cy;
 if(abs(dx)>28||abs(dy)>18)return -1;
 // Left C-ring (centered at dx=-6, dy=0)
 float r=length(vec2(float(dx+6),float(dy)));
 if(r>=9.5&&r<=16.5&&dx<2){
  if(r>15.2||r<10.6)return 6;
  return (dy<0)?14:3;
 }
 // Right classic rainbow speed stripes (dx = 1..25)
 if(dx>=1&&dx<=25){
  // Upper stripe (dy = -7..-2) & lower stripe (dy = 2..7)
  int cut=dx-1;
  if(dy>=-7&&dy<=-2&&cut<22-(dy+7)*2){
   const int upc[6]=int[](2,10,8,7,7,1);
   return upc[clamp(dy+7,0,5)];
  }
  if(dy>=2&&dy<=7&&cut<22-(7-dy)*2){
   const int dnc[6]=int[](1,13,5,3,14,6);
   return dnc[clamp(dy-2,0,5)];
  }
 }
 return -1;
}

int act4(int x,int y,int f){
 int lf=f-2880;
 float t=float(lf)/60.;
 int col=0;

 // Nocturnal C64 starfield (y = 0..145)
 if(y<146){
  int h=ihash(y*101+37);
  int sx=(h%320 - lf*(1+(h%3)))%320;
  if(sx<0)sx+=320;
  if(x==sx&&(h&3)==0)col=((h&4)==0)?1:((h&8)==0?3:14);
 }else{
  // Glowing Cracktro Perspective Grid Horizon (y = 146..199)
  if(y==146)return 1;
  if(y==147)return 3;
  if(y==148)return 14;
  float dy=float(y-145);
  float z=44./dy;
  float u=float(x-160)*z*.016;
  float v=z*1.3-t*3.2;
  float gx=abs(fract(u)-.5);
  float gz=abs(fract(v)-.5);
  if(gx<0.055||gz<0.065)col=(y>172)?3:((y>158)?14:4);
  else col=((int(floor(u))+int(floor(v)))&1)==0?0:6;
 }

 // Dual framing VIC-II rasterbars (top & bottom crest frames)
 int rbTop=rasterBar(y,24,0,x);
 if(rbTop>=0)col=rbTop;
 int rbBot=rasterBar(y,134,1,x);
 if(rbBot>=0)col=rbBot;

 // Back half of Open-Border 3D Sprite Ring (z < 0)
 for(int i=0;i<12;i++){
  float a=t*1.15+float(i)*0.5236;
  float z=sin(a);
  if(z<0.){
   int sx=160+int(134.*cos(a))-12;
   int sy=98+int(84.*sin(a)*0.92)-10;
   int sc=c64Sprite(x-sx,y-sy,i&1);
   if(sc>=0)col=sc;
  }
 }

 // Centerpiece Crest: C= Emblem + "SID & RASTER" + "C64 - VIC-II - SID 6581"
 int crest=drawC64Crest(x,y,160,52);
 if(crest>=0)col=crest;

 int logo=drawBigLogo(x,y,64,76,lf,false);
 if(logo>=0)col=logo;

 // Gleaming Subtitle Ribbon: C64 - VIC-II - SID 6581
 if(y>=108&&y<122){
  if(y==108||y==121)col=7;
  else if(y==109||y==120)col=2;
  else{
   col=0;
   if(y>=111&&y<119&&x>=68&&x<252){
    int ci=(x-68)/8;
    if(ci<23&&glyphBit(crestSub[ci],(x-68)&7,y-111)!=0)col=1;
   }
  }
 }

 // Front half of Open-Border 3D Sprite Ring (z >= 0) — sweeps right into open borders!
 for(int i=0;i<12;i++){
  float a=t*1.15+float(i)*0.5236;
  float z=sin(a);
  if(z>=0.){
   int sx=160+int(134.*cos(a))-12;
   int sy=98+int(84.*sin(a)*0.92)-10;
   int sc=c64Sprite(x-sx,y-sy,i&1);
   if(sc>=0)col=sc;
  }
 }

 // Bottom crisp cracktro scroller bar (y = 186..195)
 if(y>=185&&y<196){
  if(y==185||y==195)col=14;
  else{
   col=0;
   if(y>=187&&y<195){
    int sx=x+lf*2;
    int ci=(sx/8)%54;
    if(glyphBit(finMsg[ci],sx&7,y-187)!=0)col=13;
   }
  }
 }
 return col;
}

void main(){
 int f=clamp(frame,0,3839);
 int x=int(floor(gl_FragCoord.x));
 int y=int(floor(gl_FragCoord.y));

 int palIdx=0;
 if(f<960)       palIdx=act1(x,y,f);
 else if(f<1920) palIdx=act2(x,y,f);
 else if(f<2880) palIdx=act3(x,y,f);
 else            palIdx=act4(x,y,f);

 // Stepped VIC-II luminance fade-in (0..47), act dips (960/1920/2880), and fade-out (3776..3839).
 int fadeStep=0;
 if(f<48)         fadeStep=4-(f/12);        // f=0..11 -> 4 (pure black)
 else if(f>=3776) fadeStep=1+((f-3776)/16); // f=3824..3839 -> 4 (pure black)
 else{
  int d0=abs(f-960), d1=abs(f-1920), d2=abs(f-2880);
  int dm=min(d0,min(d1,d2));
  if(dm<12)fadeStep=4-(dm/3);
 }

 color=vec4(c64RGB(c64Fade(palIdx,fadeStep)),1.);
}
