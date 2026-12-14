layout(location=0)uniform int frame;
out vec4 color;

#define PI 3.14159265
#define TAU 6.2831853

// Strict 6-bit Sega Master System RGB colors (2 bits/channel: 00, 55, AA, FF)
const int C_BLK=0x000000, C_Nvy=0x000055, C_Blu=0x0000AA, C_BrtB=0x0000FF;
const int C_DGrn=0x005500, C_Grn=0x00AA00, C_Emr=0x00AA55, C_Lim=0x55FF55;
const int C_DTeal=0x005555, C_Teal=0x00AAAA, C_Cyn=0x00FFFF, C_BCyn=0x55FFFF;
const int C_DRed=0x550000, C_Red=0xAA0000, C_BRed=0xFF0000, C_Cor=0xFF5555;
const int C_DAmb=0xAA5500, C_Amb=0xFFAA00, C_Yel=0xFFFF00, C_Crm=0xFFFF55;
const int C_Vio=0x5500AA, C_Mag=0xAA00AA, C_BMag=0xFF00FF, C_Pnk=0xFF55AA;
const int C_HPnk=0xFF0055, C_LPnk=0xFF55FF, C_Stl=0x555555, C_Slt=0x5555AA;
const int C_Cob=0x0055AA, C_LBlu=0x55AAFF, C_Sil=0xAAAAAA, C_Wht=0xFFFFFF;
const int C_Mnt=0x55FFAA, C_DPlm=0x550055, C_Brz=0xAA5555;

int outHex = C_BLK;

// Compact 8x8 bold Sega arcade bitmap font:
// 0-9 (0..9), A-Z (10..35), '.'(36), '-'(37), '/'(38), ':'(39), ' '(40)
const uvec2 FONT[41] = uvec2[41](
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
 uvec2(0x3C66667Eu,0x66666600u), // A (10)
 uvec2(0x7C66667Cu,0x66667C00u), // B (11)
 uvec2(0x3C666060u,0x60663C00u), // C (12)
 uvec2(0x786C6666u,0x666C7800u), // D (13)
 uvec2(0x7E60607Cu,0x60607E00u), // E (14)
 uvec2(0x7E60607Cu,0x60606000u), // F (15)
 uvec2(0x3C66606Eu,0x66663E00u), // G (16)
 uvec2(0x6666667Eu,0x66666600u), // H (17)
 uvec2(0x3C181818u,0x18183C00u), // I (18)
 uvec2(0x1E0C0C0Cu,0x6C6C3800u), // J (19)
 uvec2(0x666C7870u,0x786C6600u), // K (20)
 uvec2(0x60606060u,0x60607E00u), // L (21)
 uvec2(0x63777F6Bu,0x63636300u), // M (22)
 uvec2(0x66767E7Eu,0x6E666600u), // N (23)
 uvec2(0x3C666666u,0x66663C00u), // O (24)
 uvec2(0x7C66667Cu,0x60606000u), // P (25)
 uvec2(0x3C666666u,0x6A6C3600u), // Q (26)
 uvec2(0x7C66667Cu,0x6C666600u), // R (27)
 uvec2(0x3C66603Cu,0x06663C00u), // S (28)
 uvec2(0x7E181818u,0x18181800u), // T (29)
 uvec2(0x66666666u,0x66663C00u), // U (30)
 uvec2(0x66666666u,0x663C1800u), // V (31)
 uvec2(0x6363636Bu,0x7F776300u), // W (32)
 uvec2(0x66663C18u,0x3C666600u), // X (33)
 uvec2(0x6666663Cu,0x18181800u), // Y (34)
 uvec2(0x7E060C18u,0x30607E00u), // Z (35)
 uvec2(0x00000000u,0x00181800u), // . (36)
 uvec2(0x0000007Eu,0x00000000u), // - (37)
 uvec2(0x060C1830u,0x60400000u), // / (38)
 uvec2(0x00181800u,0x18180000u), // : (39)
 uvec2(0x00000000u,0x00000000u)  // space (40)
);

bool glyphBit(int ch, ivec2 g){
 if(ch<0||ch>40||g.x<0||g.x>7||g.y<0||g.y>7)return false;
 uvec2 d=FONT[ch];
 uint w=(g.y<4)?d.x:d.y;
 int sh=(3-(g.y&3))*8+(7-g.x);
 return ((w>>sh)&1u)!=0u;
}

bool drawGlyph(ivec2 px, ivec2 pos, int ch, int sc){
 ivec2 q=px-pos;
 if(q.x<0||q.y<0||q.x>=8*sc||q.y>=8*sc)return false;
 return glyphBit(ch, q/sc);
}

// Draw short string packed in int array helper
bool drawStr2(ivec2 px, ivec2 pos, int c0, int c1, int sc){
 return drawGlyph(px,pos,c0,sc)||drawGlyph(px,pos+ivec2(8*sc,0),c1,sc);
}
bool drawStr3(ivec2 px, ivec2 pos, int c0, int c1, int c2, int sc){
 return drawStr2(px,pos,c0,c1,sc)||drawGlyph(px,pos+ivec2(16*sc,0),c2,sc);
}
bool drawStr4(ivec2 px, ivec2 pos, int c0, int c1, int c2, int c3, int sc){
 return drawStr2(px,pos,c0,c1,sc)||drawStr2(px,pos+ivec2(16*sc,0),c2,c3,sc);
}
bool drawStr5(ivec2 px, ivec2 pos, int c0, int c1, int c2, int c3, int c4, int sc){
 return drawStr4(px,pos,c0,c1,c2,c3,sc)||drawGlyph(px,pos+ivec2(32*sc,0),c4,sc);
}

// 4x4 ordered Bayer matrix for authentic SMS tile dithering (0..15)
int bayer4(ivec2 p){
 int x=p.x&3, y=p.y&3;
 const int m[16]=int[16](0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5);
 return m[y*4+x];
}

int ihash(int n){
 n=(n<<13)^n;
 return (n*(n*n*15731+789221)+1376312589)&0x7fffffff;
}

// 8x8 tile pattern grammar with H/V flip support
// Returns 0=bg, 1=mid, 2=hi, 3=accent
int tileSteel(ivec2 sub, bool hf, bool vf){
 int x=hf?(7-sub.x):sub.x, y=vf?(7-sub.y):sub.y;
 if(x==0||y==0)return 2;
 if(x==7||y==7)return 0;
 if((x==2||x==5)&&(y==2||y==5))return 3;
 return 1;
}

int tileHazard(ivec2 sub, int scroll){
 int v=(sub.x+sub.y+scroll)&7;
 return (v<4)?3:0;
}

int tileGirder(ivec2 sub){
 int x=sub.x, y=sub.y;
 if(y==0||y==7)return 2;
 if(x==y||x==(7-y))return 1;
 return 0;
}

int tilePCB(ivec2 tile, ivec2 sub, int phase){
 int h=ihash(tile.x*37+tile.y*91);
 bool hf=(h&1)!=0, vf=(h&2)!=0;
 int x=hf?(7-sub.x):sub.x, y=vf?(7-sub.y):sub.y;
 // Gold via pad
 if((h&7)==0 && x>=2&&x<=5&&y>=2&&y<=5){
  if((x==3||x==4)&&(y==3||y==4))return 0;
  return 3;
 }
 // Orthogonal bus traces
 if(x==3||(y==3&&x>=3))return ((h&16)!=0 && ((tile.x+tile.y+phase)&7)==0)?3:2;
 if(x==6 && (h&4)!=0)return 1;
 return 0;
}

// Crisp pixel-art gear evaluator: returns 0=outside, 1=outline, 2=body, 3=highlight, 4=hub/core
int evalGear(vec2 p, vec2 c, float rOut, float rIn, int teeth, float ang){
 vec2 d=p-c;
 float r=length(d);
 float a=atan(d.y,d.x)-ang;
 float tooth=cos(a*float(teeth));
 float edge=rOut+clamp(tooth*3.2,-1.0,1.0)*2.6;
 if(r>edge+1.1)return 0;
 if(r>edge-0.1)return 1;
 // Inner cutout with 4 spokes
 if(r<rIn && r>rIn*0.42){
  float sp=abs(cos(a*2.0));
  if(sp<0.32)return (sp>0.24)?1:0;
 }
 if(r<=rIn*0.42){
  if(r>rIn*0.36)return 1;
  if(r<rIn*0.20)return 4;
  return (d.x+d.y<0.0)?3:2;
 }
 // Rim ring & rivets
 if(abs(r-(rOut-3.8))<0.9)return 1;
 // Directional 2-tone metallic bevel (top-left bright, bottom-right dark)
 if(d.x+d.y<-rOut*0.25 && ((int(p.x)+int(p.y))&1)==0)return 3;
 if(d.x+d.y<-rOut*0.55)return 3;
 return 2;
}

// =========================================================================
// ACT I (Frames 0..959): NOCTURNAL CLOCKWORK FACTORY
// =========================================================================
void actFactory(ivec2 px, float t, int tick){
 int x=px.x, y=px.y;
 int beat=(tick/15)&3; // 120 BPM quarter-note pulse
 float beatFrac=fract(float(tick)/15.0);
 int cyc=(tick/6)&3;

 // 1. Deep nocturnal SMS sky with 8x8 Bayer dithered gradient (rows 0..108)
 if(y<42){
  outHex=(bayer4(px)<(y-18)/2)?C_Blu:C_Nvy;
 }else if(y<84){
  outHex=(bayer4(px)<(y-54)/2)?C_Vio:C_Blu;
 }else if(y<116){
  outHex=(bayer4(px)<(y-90)/2)?C_DAmb:C_Vio;
 }else{
  outHex=C_Nvy;
 }

 // Twinkling pixel stars
 if(y<58){
  int st=ihash((x>>2)*73+(y>>2)*197);
  if((st&63)==0 && (x&3)==1 && (y&3)==1){
   outHex=(((st+tick/8)&3)==0)?C_Wht:C_BCyn;
  }
 }

 // Pixel moon at (206, 34), cleanly below overhead truss with Bayer crater shading
 vec2 md=vec2(px-ivec2(206,34));
 float mr=length(md);
 if(mr<14.0){
  float shade=dot(normalize(md+vec2(0.001)), vec2(-0.6,-0.8));
  int b4=bayer4(px);
  if(mr>12.5)outHex=C_Amb;
  else if(shade>0.45 && b4<11)outHex=C_Wht;
  else if(shade<-0.35 && b4<10)outHex=C_Amb;
  else outHex=C_Crm;
  // Crisp pixel craters
  if(length(md-vec2(4,-3))<3.0 || length(md-vec2(-4,4))<2.4 || length(md-vec2(2,5))<1.8){
   outHex=(md.y>1.0)?C_DAmb:C_Amb;
  }
 }

 // 2. Per-row horizontal scroll Parallax Layer 1: Far Tokyo industrial skyline (y 38..108)
 {
  int sx=x+int(t*12.0);
  int col=sx>>4; // 16px wide buildings
  int h=ihash(col*131+7);
  int topY=46+(h%42);
  if(y>=topY && y<114){
   outHex=C_Nvy;
   if((sx&15)==0)outHex=C_Blu;
   // Blinking red radio tower on tall buildings
   if((h&7)==0 && (sx&15)==8 && y<topY+10){
    outHex=C_Stl;
   }
   // Lit distant 8x8 skyscraper windows
   if(y>topY+4 && ((sx&3)==1||(sx&3)==2) && ((y&3)==1||(y&3)==2)){
    int wh=ihash(col*19+(y>>2)*53);
    if((wh&3)==0)outHex=((wh&8)!=0)?C_Amb:C_Teal;
   }
  }
  // Radio antenna & blinking beacon above roof
  if((h&7)==0 && (sx&15)==8 && y>=topY-12 && y<topY){
   outHex=(y<=topY-10 && ((tick/12+col)&1)==0)?C_BRed:C_Stl;
  }
 }

 // 3. Per-row horizontal scroll Parallax Layer 2: Mid-ground factory foundry & smokestacks (y 66..144)
 {
  int sx=x+int(t*28.0);
  int bld=sx/32;
  int bx=sx&31;
  int h=ihash(bld*211+3);
  int roof=76+(h%26);
  // Smokestack + pixel steam puffs
  if(bx>=22 && bx<=27 && y>=roof-18 && y<roof){
   outHex=(bx==22)?C_Slt:(bx==27?C_BLK:C_Stl);
  }
  if((h&1)==0){
   int puffY=roof-22-int(mod(t*18.0+float(bld*9),24.0));
   int puffX=24+int(sin(t*2.0+float(bld))*3.0);
   if(length(vec2(bx-puffX,y-puffY))<4.5 && ((x+y)&1)==0)outHex=C_Sil;
  }
  if(y>=roof && y<144){
   // Riveted foundry wall with 8x8 tile grammar
   int p=tileSteel(ivec2(sx&7,y&7), (bld&1)!=0, false);
   outHex=(p==2)?C_Slt:(p==0?C_BLK:(p==3?C_Stl:C_Nvy));
   // Large arched factory windows
   if(bx>=6 && bx<=16 && y>=roof+8 && y<=roof+24){
    if(bx==6||bx==16||y==roof+8||y==roof+24)outHex=C_BLK;
    else if(bx==11||y==roof+16)outHex=C_Stl;
    else outHex=((h&2)!=0)?C_Amb:C_Teal;
   }
  }
 }

 // 4. Centerpiece: Giant 3.58 MHz Clockwork Oscillator & Flywheel at (128, 72)
 {
  vec2 gc=vec2(128.0,72.0);
  float ang=t*1.15;
  int g=evalGear(vec2(px), gc, 40.0, 26.0, 16, ang);
  if(g>0){
   if(g==1)outHex=C_BLK;
   else if(g==2)outHex=C_DAmb;
   else if(g==3)outHex=C_Amb;
   else outHex=C_BCyn;
  }
  // Inner quartz dial face
  float dr=length(vec2(px)-gc);
  if(dr<22.0){
   outHex=(dr>20.0)?C_BLK:((dr>18.0)?C_Sil:C_Nvy);
   // 12 clock ticks
   float ca=atan(float(y)-gc.y,float(x)-gc.x);
   if(dr>13.0 && dr<17.5 && abs(sin(ca*6.0))<0.12)outHex=C_Crm;
   // Sweeping T-state clock hands
   vec2 d=vec2(px)-gc;
   float a1=t*2.4-PI*0.5;
   vec2 h1=vec2(cos(a1),sin(a1));
   float p1=dot(d,h1);
   if(p1>0.0 && p1<15.0 && abs(d.x*h1.y-d.y*h1.x)<1.1)outHex=C_BCyn;
   float a2=t*0.4-PI*0.5;
   vec2 h2=vec2(cos(a2),sin(a2));
   float p2=dot(d,h2);
   if(p2>0.0 && p2<10.0 && abs(d.x*h2.y-d.y*h2.x)<1.5)outHex=C_Crm;
   if(dr<3.0)outHex=(beat==0)?C_Wht:C_Cyn;
  }
  // Palette-cycled electric energy conduits feeding out of the clock
  if(abs(y-72)<=2 && (x<86 || x>170)){
   int pulse=((x/6 + (x<128?cyc:-cyc))&3);
   outHex=(abs(y-72)==2)?C_BLK:(pulse==0?C_Wht:(pulse==1?C_BCyn:C_Teal));
  }
 }

 // 5. Dual Hydraulic Pistons at x=52..68 and x=188..204 (pumping on PSG beat)
 for(int side=0; side<2; side++){
  int cx=(side==0)?60:196;
  int stroke=int(sin(t*4.0*PI + float(side)*PI)*8.0);
  int headY=102+stroke;
  // Piston shaft anchored cleanly into the overhead girder at y=15
  if(abs(x-cx)<=4 && y>=15 && y<headY){
   outHex=(abs(x-cx)==4)?C_BLK:((x==cx-2)?C_Wht:(x<cx?C_Sil:C_Stl));
  }
  // Piston head block
  if(abs(x-cx)<=10 && y>=headY && y<=headY+14){
   if(abs(x-cx)==10||y==headY||y==headY+14)outHex=C_BLK;
   else if(y>=headY+10)outHex=(tileHazard(ivec2(x&7,y&7),0)==3)?C_Amb:C_BLK;
   else outHex=(x<cx-3)?C_Sil:((x>cx+4)?C_Stl:C_Slt);
  }
 }

 // 6. Pulsing Data Conveyor Belt (rows 144..167) with riding Z80 DIP-40 chip sprites!
 if(y>=144 && y<168){
  int cScroll=int(t*72.0);
  if(y==144||y==167)outHex=C_BLK;
  else if(y==145||y==166)outHex=C_Sil;
  else if(y>=146 && y<=150){
   outHex=(tileHazard(ivec2((x-cScroll)&7,y&7),0)==3)?C_Amb:C_BLK;
  }else if(y>=161 && y<=165){
   // Rollers
   int rx=(x-cScroll)&15;
   outHex=(rx<3||rx>12)?C_BLK:((rx<7)?C_Sil:C_Stl);
  }else{
   // Moving belt track with palette-cycled data rail
   int bx=(x-cScroll)&15;
   outHex=(bx<2)?C_Slt:((y==155||y==156)?(((bx+cyc)&3)==0?C_BCyn:C_Teal):C_Nvy);
  }
 }
 // Riding Z80 IC chip sprites on the conveyor (y 124..145) — drawn BEFORE side gantry portals!
 {
  int cScroll=int(t*72.0);
  int slot=(x-cScroll+25600)/52;
  int lx=(x-cScroll+25600)%52;
  if(lx>=6 && lx<42 && y>=126 && y<146){
   // Silver IC legs at bottom
   if(y>=142){
    if(((lx-6)&3)<2)outHex=C_Sil;
   }else if(lx==6||lx==41||y==126||y==141){
    outHex=C_BLK;
   }else{
    outHex=(y==127)?C_Stl:C_Nvy;
    // Notch + glowing gold/cyan status dot
    if(lx>=9 && lx<=12 && y>=132 && y<=135){
     outHex=(((slot+beat)&1)==0)?C_BCyn:C_Crm;
    }
    // Crisp "Z80" silkscreen fully inside the DIP-40 chip package
    if(drawStr3(ivec2(lx,y),ivec2(15,130),35,8,0,1))outHex=C_Wht;
   }
  }
 }

 // 7. Foreground Riveted Steel Gantry Pillars (left x<24, right x>=232) & Overhead Truss (y<16)
 // Drawn AFTER conveyor chips with clean portal frames so Z80 chips emerge from behind the pillars!
 if(y<16){
  int g=tileGirder(ivec2(x&7,y&7));
  if(g==2)outHex=C_Sil;
  else if(g==1)outHex=C_Stl;
  else if(y==15)outHex=C_BLK;
 }
 if((x<24 || x>=232) && y<168){
  // Clean recessed dark portal opening for conveyor belt (y 124..144) on inner 4px edge
  bool inPortal=(y>=124 && y<144 && ((x>=20 && x<24) || (x>=232 && x<236)));
  if(!inPortal){
   int p=tileSteel(ivec2(x&7,y&7), x>=232, false);
   outHex=(p==2)?C_Sil:(p==0?C_BLK:(p==3?C_Amb:C_Stl));
   if(x==23||x==232)outHex=C_BLK;
   // Hazard portal lintel above conveyor exit/entry
   if(y>=120 && y<124 && (x>=16 || x<240)){
    outHex=(tileHazard(ivec2(x&7,y&7),0)==3)?C_Amb:C_BLK;
   }
   // Pulsing vertical clock LEDs
   int ledRow=(y-24)/16;
   if(y>=24 && y<116 && ((y-24)&15)<6 && (x==10||x==11||x==244||x==245)){
    bool on=((ledRow+cyc)&3)==0;
    outHex=on?C_BCyn:C_DTeal;
   }
  }else if(x==20||x==235){
   outHex=C_BLK;
  }
 }

 // 8. Bottom Master System Telemetry HUD (rows 172..191)
 if(y>=168){
  if(y==168||y==169)outHex=C_BLK;
  else if(y==170)outHex=C_Teal;
  else if(y==171)outHex=C_BLK;
  else{
   outHex=C_Nvy;
   // "Z80 CLOCKWORK   3.58MHZ"
   bool txt=false;
   txt=txt||drawStr3(px,ivec2(10,177),35,8,0,1);                 // Z80
   txt=txt||drawStr5(px,ivec2(42,177),12,21,24,12,20,1);        // CLOCK
   txt=txt||drawStr4(px,ivec2(82,177),32,24,27,20,1);           // WORK
   txt=txt||drawStr4(px,ivec2(138,177),3,36,5,8,1);             // 3.58
   txt=txt||drawStr3(px,ivec2(170,177),22,17,35,1);             // MHZ
   // Animated 4-hex T-state counter at right
   int tval=(tick*19)&0xFFFF;
   int d0=(tval>>12)&15, d1=(tval>>8)&15, d2=(tval>>4)&15, d3=tval&15;
   txt=txt||drawStr4(px,ivec2(210,177),d0,d1,d2,d3,1);
   if(txt)outHex=(x<40)?C_BCyn:((x>=208)?C_Crm:C_Wht);
  }
 }
}

// =========================================================================
// ACT II (Frames 960..1919): 1986 TOKYO NEON DISTRICT
// =========================================================================
int evalNeonScene(ivec2 px, float t, int tick, bool isRefl){
 int x=px.x, y=px.y;
 int cyc=(tick/5)&3;
 int beat=(tick/15)&3;
 int col=C_Nvy;

 // Night sky gradient with crisp 8x8 Bayer dithering
 if(y<36){
  col=(bayer4(px)<y/3)?C_DPlm:C_BLK;
 }else if(y<84){
  col=(bayer4(px)<(y-36)/3)?C_Nvy:C_DPlm;
 }else{
  col=C_Nvy;
 }

 // Far parallax skyline silhouette
 {
  int sx=x+int(t*8.0);
  int b=sx>>4;
  int h=ihash(b*97+13);
  int topY=22+(h%40);
  if(y>=topY){
   col=C_BLK;
   if((sx&15)==1 || (sx&15)==14)col=C_Nvy;
   if(y>topY+3 && ((sx&3)==1) && ((y&3)==1)){
    int w=ihash(b*31+(y>>2)*17);
    if((w&3)==0)col=((w&4)!=0)?C_DTeal:C_Vio;
   }
  }
 }

 // Geometric 1986 Retrowave Sun Emblem behind center buildings (x=128, y=58)
 {
  vec2 sd=vec2(px-ivec2(128,58));
  float sr=length(sd);
  if(sr<34.0 && y<96){
   // Horizontal scanline slices in lower half of sun
   bool slice=(y<58) || (((y+int(t*8.0))&3)>0 && y<72) || (((y+int(t*8.0))&7)>2);
   if(slice){
    int band=(y-24)/10;
    col=(band<=0)?C_Yel:(band==1?C_Amb:(band==2?C_HPnk:C_Mag));
   }
  }
 }

 // Mid-ground Akihabara tower facades (left, center-back, right)
 // Left tall building (x 6..58, y 14..136)
 if(x>=6 && x<=58 && y>=14){
  col=((x&7)==0||(y&7)==0)?C_BLK:C_Nvy;
  if(x==6||x==58||y==14)col=C_Cob;
 }
 // Right tall building (x 192..250, y 18..136)
 if(x>=192 && x<=250 && y>=18){
  col=((x&7)==0||(y&7)==0)?C_BLK:C_Nvy;
  if(x==192||x==250||y==18)col=C_Vio;
 }
 // Center electronics arcade block (x 62..188, y 46..136)
 if(x>=62 && x<=188 && y>=46){
  int p=tileSteel(ivec2(x&7,y&7),false,false);
  col=(p==0)?C_BLK:((p==2)?C_DTeal:C_Nvy);
 }

 // --- PALETTE-CYCLED 1986 NEON SIGNBOARDS ---
 // Sign 1: Vertical "Z / 8 / 0" neon tower on left building (x 16..48, y 22..106)
 if(x>=16 && x<=48 && y>=22 && y<=106){
  bool border=(x<=18||x>=46||y<=24||y>=104);
  if(border){
   int bulb=((x+y)/4 - cyc)&3;
   col=(bulb==0)?C_Wht:(bulb==1?C_BMag:(bulb==2?C_HPnk:C_Vio));
  }else{
   col=C_BLK;
   // 2x scaled vertical Z, 8, 0
   bool zHit=drawGlyph(px,ivec2(24,30),35,2);
   bool eHit=drawGlyph(px,ivec2(24,52),8,2);
   bool oHit=drawGlyph(px,ivec2(24,74),0,2);
   // 1px neon tube glow halo
   bool halo=drawGlyph(px+ivec2(1,0),ivec2(24,30),35,2)||drawGlyph(px-ivec2(1,0),ivec2(24,30),35,2)
           ||drawGlyph(px+ivec2(1,0),ivec2(24,52),8,2)||drawGlyph(px-ivec2(1,0),ivec2(24,52),8,2)
           ||drawGlyph(px+ivec2(1,0),ivec2(24,74),0,2)||drawGlyph(px-ivec2(1,0),ivec2(24,74),0,2);
   if(halo)col=C_Mag;
   if(zHit)col=(cyc==0)?C_Wht:C_BMag;
   if(eHit)col=(cyc==1)?C_Wht:C_BCyn;
   if(oHit)col=(cyc==2)?C_Wht:C_Yel;
   // Animated downward neon chevron arrows at bottom of sign
   if(y>=92 && y<=101){
    int dy=y-92;
    int cx2=abs(x-32);
    if(cx2==9-dy || cx2==8-dy)col=((cyc&1)==0)?C_BCyn:C_Teal;
   }
  }
 }

 // Sign 2: Massive Central Billboard "TOKYO" / "1986" (x 68..184, y 28..76)
 if(x>=68 && x<=184 && y>=28 && y<=76){
  bool frameEdge=(x<=71||x>=181||y<=31||y>=73);
  if(frameEdge){
   int bulb=((x+y)/4 + cyc)&3;
   col=(bulb==0)?C_Wht:(bulb==1?C_BCyn:(bulb==2?C_Teal:C_Cob));
  }else{
   col=C_BLK;
   // Subtle grid inside billboard
   if((x&7)==0||(y&7)==0)col=C_Nvy;
   // "TOKYO" (2x scale: 5 chars * 16 = 80px -> x=86..166, y=36..52)
   bool t1=drawStr5(px,ivec2(86,36),29,24,20,34,24,2);
   bool t1h=drawStr5(px+ivec2(1,1),ivec2(86,36),29,24,20,34,24,2);
   if(t1h)col=C_Cob;
   if(t1)col=(beat==0)?C_Wht:C_BCyn;
   // "1986" (1x scale centered + flanking neon bars, y=58..66)
   bool t2=drawStr4(px,ivec2(110,58),1,9,8,6,1);
   if(t2)col=(cyc==0)?C_Wht:C_Yel;
   if(y>=60 && y<=63 && ((x>=78 && x<=102)||(x>=150 && x<=174))){
    int seg=((x/4+cyc)&3);
    col=(seg==0)?C_Wht:(seg==1?C_HPnk:C_Mag);
   }
  }
 }

 // Sign 3: Right Upper Neon Sign "VDP" + "8-BIT" (x 198..246, y 26..64)
 if(x>=198 && x<=246 && y>=26 && y<=64){
  if(x<=200||x>=244||y<=28||y>=62){
   col=(((x+y)/3+cyc)&1)==0?C_Lim:C_Emr;
  }else{
   col=C_BLK;
   if(drawStr3(px,ivec2(210,33),31,13,25,1))col=(cyc==1)?C_Wht:C_Lim;
   if(drawStr5(px,ivec2(202,47),8,37,11,18,29,1))col=C_Yel;
  }
 }

 // Sign 4: Right Lower Neon Sign "PSG" + "3.58" (x 198..246, y 70..104)
 if(x>=198 && x<=246 && y>=70 && y<=104){
  if(x<=200||x>=244||y<=72||y>=102){
   col=(((x-y)/3+cyc)&1)==0?C_BMag:C_HPnk;
  }else{
   col=C_BLK;
   if(drawStr3(px,ivec2(210,76),25,28,16,1))col=(cyc==3)?C_Wht:C_HPnk;
   if(drawStr4(px,ivec2(206,89),3,36,5,8,1))col=C_BCyn;
  }
 }

 // Sign 5: Symmetrically Centered Arcade Marquee "MASTER SYSTEM" (x 68..184, y 82..100)
 // 13 chars * 8px = 104px -> starts at x=74 (6px margin on both left & right!)
 if(x>=68 && x<=184 && y>=82 && y<=100){
  if(x==68||x==184||y==82||y==100){
   col=(((x+y)/4+cyc)&1)==0?C_Yel:C_Amb;
  }else{
   col=C_BLK;
   bool m1=drawStr5(px,ivec2(74,87),22,10,28,29,14,1)  // MASTE
         ||drawGlyph(px,ivec2(114,87),27,1)            // R
         ||drawStr5(px,ivec2(130,87),28,34,28,29,14,1) // SYSTE
         ||drawGlyph(px,ivec2(170,87),22,1);           // M
   if(m1)col=(x>=126)?((cyc==2)?C_Wht:C_BCyn):((beat==1)?C_Wht:C_Yel);
  }
 }

 // Elevated 1986 Tokyo Monorail Viaduct & Passing Data-Train (strictly within 16-color BG CRAM!)
 if(y>=118 && y<=126){
  // Steel-blue girder viaduct using BG CRAM
  col=(y==118)?C_Teal:((y==126)?C_BLK:(((x&15)<2)?C_BLK:C_Cob));
 }
 // Passing sleek train sprite (y 106..117)
 {
  int tx=int(mod(t*110.0+160.0, 380.0))-100;
  int lx=x-tx;
  if(lx>=0 && lx<96 && y>=106 && y<=117){
   if(y==106||y==117||lx==0||lx==95)col=C_BLK;
   else if(y==114)col=C_HPnk; // Red stripe
   else if(y>=109 && y<=112 && ((lx&7)>=2 && (lx&7)<=6) && lx>4 && lx<90){
    col=C_BCyn; // Lit train windows
   }else{
    col=(y==107)?C_Wht:C_Cob;
   }
   if(lx>=92 && y>=110 && y<=113)col=C_Yel; // Headlight
  }
 }

 // Street curb divider at y=134..135
 if(!isRefl && (y==134||y==135))col=(y==134)?C_Teal:C_BLK;
 return col;
}

void actNeon(ivec2 px, float t, int tick){
 int x=px.x, y=px.y;
 if(y<136){
  outHex=evalNeonScene(px, t, tick, false);
 }else{
  // Smooth VDP Per-Scanline Horizontal Scroll Street Reflection (1:1 vertical mapping for legible neon!)
  int dy=y-136;
  int wave=int(sin(float(dy)*0.22 + t*4.5) * (1.2 + float(dy)*0.04));
  int rx=clamp(x+wave, 0, 255);
  int ry=clamp(124 - dy, 24, 124);
  int rc=evalNeonScene(ivec2(rx,ry), t, tick, true);
  // Darken reflected CRAM color by 1 Master System 2-bit step with subtle wet scanline ripple
  ivec3 c2=ivec3((rc>>16)&255,(rc>>8)&255,rc&255)/85;
  int drop=((dy&3)==3)?2:1;
  c2=max(c2-drop, ivec3(0));
  if(c2==ivec3(0) && ((x+dy*2)&7)==0 && (dy&1)==0)c2=ivec3(0,0,1);
  outHex=(c2.r*85<<16)|(c2.g*85<<8)|(c2.b*85);

  // Passing Tokyo traffic sprites with crisp dark vehicle silhouettes + tapered light trails
  // Eastbound car (headlight beam + sleek coupe silhouette)
  int car1=int(mod(t*180.0, 320.0))-36;
  if(y>=149 && y<=157 && x>=car1-18 && x<car1+28){
   int dx=x-car1;
   // Tapered golden headlight trail behind/ahead
   if(dx>=14 && dx<28 && (y==154 || (y==153 && dx<22) || (y==155 && dx<22))){
    outHex=(dx<18)?C_Wht:((dx<23)?C_Yel:C_Amb);
   }else if(dx>=0 && dx<15){
    // Dark coupe body silhouette with roof highlight & amber taillight
    bool roof=(y>=149 && y<=151 && dx>=3 && dx<=11);
    bool body=(y>=152 && y<=156);
    if(roof||body){
     if(y==149||dx==0||dx==14||y==156)outHex=C_BLK;
     else if(y==150 && dx>=4 && dx<=10)outHex=C_Cob;
     else if(dx==1 && y>=153 && y<=154)outHex=C_HPnk;
     else outHex=C_Nvy;
    }
   }else if(dx<0 && y==154 && dx>=-14){
    outHex=(dx>-6)?C_HPnk:C_Mag;
   }
  }
  // Westbound car (crimson taillight trail + dark silhouette)
  int car2=280-int(mod(t*145.0+90.0, 320.0));
  if(y>=166 && y<=174 && x>=car2-16 && x<car2+32){
   int dx=x-car2;
   if(dx>=0 && dx<15){
    bool roof=(y>=166 && y<=168 && dx>=3 && dx<=11);
    bool body=(y>=169 && y<=173);
    if(roof||body){
     if(y==166||dx==0||dx==14||y==173)outHex=C_BLK;
     else if(y==167 && dx>=4 && dx<=10)outHex=C_Vio;
     else if(dx==1 && y>=170 && y<=171)outHex=C_Wht;
     else outHex=C_Nvy;
    }
   }else if(dx>=15 && dx<32 && (y==171 || (y==170 && dx<24) || (y==172 && dx<24))){
    outHex=(dx<19)?C_Wht:((dx<25)?C_HPnk:C_Mag);
   }else if(dx<0 && y==171 && dx>=-12){
    outHex=(dx>-5)?C_Yel:C_Amb;
   }
  }
 }
}

// =========================================================================
// ACT III (Frames 1920..2879): INTERLOCKING T-STATE GEARS
// =========================================================================
void actGears(ivec2 px, float t, int tick){
 int x=px.x, y=px.y;
 int cyc=(tick/5)&3;
 int beat=(tick/15)&3;

 // 1. VDP Raster-Split Multi-Band Scrolling PCB Backplane (toned-down vias so gear cutouts stay crisp)
 int band=(y<64)?0:((y<128)?1:2);
 int scroll=(band==0)?int(t*16.0):((band==1)?-int(t*28.0):int(t*40.0));
 ivec2 bp=ivec2(x+scroll, y);
 int pcb=tilePCB(bp>>3, bp&7, cyc);
 outHex=(pcb==0)?C_BLK:(pcb==1?C_DGrn:(pcb==2?C_DTeal:C_Emr));
 // Horizontal copper bus rails with pulsing T-state packets
 if(y==48||y==144){
  int p=((x+(y==48?int(t*90.0):-int(t*90.0)))&31);
  outHex=(p<4)?C_Wht:(p<10?C_BCyn:C_Teal);
 }
 if(y==47||y==49||y==143||y==145)outHex=C_Nvy;

 // 2. Mathematically Interlocking Pixel-Art Gears (exact tooth ratios & phase meshing)
 float w0=t*1.05; // Master wheel angular velocity (16 teeth)

 // Secondary corner pinions (behind main gears)
 // Far-left pinion (8 teeth, rOut=18, meshing with lower-left 12-tooth gear)
 {
  int g=evalGear(vec2(px), vec2(22.0,118.0), 18.0, 10.0, 8, w0*2.0+0.25);
  if(g>0)outHex=(g==1)?C_BLK:(g==2?C_DGrn:(g==3?C_Emr:C_Lim));
 }
 // Far-right pinion (8 teeth, rOut=18, meshing with upper-right 12-tooth gear)
 {
  int g=evalGear(vec2(px), vec2(234.0,74.0), 18.0, 10.0, 8, w0*2.0+0.25);
  if(g>0)outHex=(g==1)?C_BLK:(g==2?C_DGrn:(g==3?C_Emr:C_Lim));
 }

 // Upper-Left Drive Pinion (10 teeth, rOut=25, center=(74,56), meshes with Main 16-tooth at (128,94))
 // Distance = sqrt(54^2 + 38^2) = 66.03 ≈ 41 + 25
 {
  int g=evalGear(vec2(px), vec2(74.0,56.0), 25.0, 15.0, 10, -w0*1.6+0.12);
  if(g>0)outHex=(g==1)?C_BLK:(g==2?C_Cob:(g==3?C_LBlu:C_BCyn));
 }

 // Upper-Right Escapement Gear (12 teeth, rOut=30, center=(188,60), dist=sqrt(60^2+34^2)=68.96 ≈ 41+30-2)
 {
  int g=evalGear(vec2(px), vec2(188.0,60.0), 30.0, 19.0, 12, -w0*1.3333+0.28);
  if(g>0)outHex=(g==1)?C_BLK:(g==2?C_DAmb:(g==3?C_Amb:C_Crm));
 }

 // Lower-Left Clockwork Wheel (12 teeth, rOut=30, center=(68,130), dist=sqrt(60^2+36^2)=69.97)
 {
  int g=evalGear(vec2(px), vec2(68.0,130.0), 30.0, 19.0, 12, -w0*1.3333+0.15);
  if(g>0)outHex=(g==1)?C_BLK:(g==2?C_Slt:(g==3?C_Sil:C_BCyn));
 }

 // Lower-Right Transfer Gear (10 teeth, rOut=25, center=(182,132), dist=sqrt(54^2+38^2)=66.03)
 {
  int g=evalGear(vec2(px), vec2(182.0,132.0), 25.0, 15.0, 10, -w0*1.6+0.42);
  if(g>0)outHex=(g==1)?C_BLK:(g==2?C_DRed:(g==3?C_Cor:C_Crm));
 }

 // Centerpiece Master T-State Wheel (16 teeth, rOut=41, center=(128,94))
 {
  int g=evalGear(vec2(px), vec2(128.0,94.0), 41.0, 27.0, 16, w0);
  if(g>0){
   if(g==1)outHex=C_BLK;
   else if(g==2)outHex=C_DAmb;
   else if(g==3)outHex=C_Crm;
   else outHex=(beat==0)?C_Wht:C_BCyn;
  }
  // Pulsing cyan core ring at center of master wheel
  float r=length(vec2(px)-vec2(128.0,94.0));
  if(r<8.5 && r>6.0)outHex=(cyc==0)?C_Wht:C_Cyn;
 }

 // 3. Rocking Mechanical Escapement Anchor Bar with engaging tooth pawls (pivot (128, 39))
 {
  float rock=sin(t*4.0*PI)*0.18;
  vec2 d=vec2(px)-vec2(128.0,39.0);
  float c=cos(rock), s=sin(rock);
  vec2 q=vec2(d.x*c-d.y*s, d.x*s+d.y*c);
  // Anchor crossbar
  if(abs(q.x)<32.0 && abs(q.y)<3.5){
   outHex=(abs(q.y)>2.2||abs(q.x)>30.5)?C_BLK:((q.y<0.0)?C_Wht:C_Sil);
  }
  // Left & right angled escapement pawls reaching down into the master gear's teeth (y ≈ 51)
  float ax=abs(q.x);
  if(ax>=21.0 && ax<=29.0 && q.y>=2.0 && q.y<=14.0){
   float innerX=25.0 - (q.y-2.0)*0.32;
   if(abs(ax-innerX)<3.2){
    outHex=(abs(ax-innerX)>2.0 || q.y>12.8)?C_BLK:((q.x<0.0)?C_Wht:C_Sil);
   }
  }
  if(length(d)<5.0)outHex=(length(d)>3.5)?C_BLK:C_Amb;
 }

 // 4. Crisp Pixel Sparks at Gear Mesh Points on the beat
 {
  vec2 m0=vec2(98.0,72.0), m1=vec2(160.0,74.0), m2=vec2(96.0,114.0), m3=vec2(158.0,116.0);
  vec2 mp=(beat==0)?m0:((beat==1)?m1:((beat==2)?m2:m3));
  float spT=fract(float(tick)/15.0);
  if(spT<0.45){
   for(int i=0;i<4;i++){
    float a=float(i)*1.57+0.6+float(beat);
    vec2 sp=mp+vec2(cos(a),sin(a))*(spT*22.0);
    if(length(vec2(px)-floor(sp))<1.4)outHex=(spT<0.2)?C_Wht:C_Crm;
   }
  }
 }

 // 5. Top & Bottom Technical Master System HUD Strips
 if(y<18){
  outHex=(y==17)?C_BLK:((y==16)?C_Amb:C_Nvy);
  bool t0=drawStr4(px,ivec2(14,5),3,36,5,8,1)     // 3.58
        ||drawStr3(px,ivec2(46,5),22,17,35,1)    // MHZ
        ||drawStr4(px,ivec2(78,5),29,37,28,29,1) // T-ST
        ||drawStr3(px,ivec2(110,5),10,29,14,1)   // ATE
        ||drawStr5(px,ivec2(146,5),14,23,16,18,23,1) // ENGIN
        ||drawGlyph(px,ivec2(186,5),14,1);       // E
  if(t0)outHex=(x<72)?C_BCyn:C_Crm;
  // Clock pulse bars at top-right (4 crisp segments)
  if(x>=206 && x<246 && y>=5 && y<=11){
   int seg=(x-206)/10;
   if(((x-206)%10)<7)outHex=(seg==beat)?C_Wht:C_Teal;
  }
 }
 if(y>=174){
  outHex=(y==174)?C_BLK:((y==175)?C_Teal:C_Nvy);
  bool b0=drawStr4(px,ivec2(12,180),22,1,39,4,1)  // M1:4
        ||drawGlyph(px,ivec2(44,180),29,1)        // T
        ||drawStr5(px,ivec2(64,180),22,14,22,39,3,1) // MEM:3
        ||drawGlyph(px,ivec2(104,180),29,1)       // T
        ||drawStr4(px,ivec2(124,180),18,24,39,4,1) // IO:4
        ||drawGlyph(px,ivec2(156,180),29,1)       // T
        ||drawStr4(px,ivec2(180,180),12,21,20,39,1) // CLK:
        ||drawStr4(px,ivec2(212,180),21,24,12,20,1); // LOCK
  if(b0)outHex=(x>=180)?((beat&1)==0?C_Lim:C_BCyn):C_Wht;
 }
}

// =========================================================================
// ACT IV (Frames 2880..3839): Z80 SILICON ARCHITECTURE & H-SYNC SWEEP
// =========================================================================
void drawRegBlock(ivec2 px, ivec2 p0, ivec2 sz, int c0, int c1, bool lit, bool hi, int cyc){
 int x=px.x, y=px.y;
 if(x<p0.x||x>=p0.x+sz.x||y<p0.y||y>=p0.y+sz.y)return;
 bool edge=(x==p0.x||x==p0.x+sz.x-1||y==p0.y||y==p0.y+sz.y-1);
 bool inner=(x==p0.x+1||x==p0.x+sz.x-2||y==p0.y+1||y==p0.y+sz.y-2);
 if(!lit){
  // Stark dark silicon silhouette before H-Sync sweep
  outHex=edge?C_Cob:C_BLK;
  return;
 }
 if(edge){
  outHex=hi?C_Wht:C_BCyn;
 }else if(inner){
  outHex=hi?C_Amb:C_Cob;
 }else{
  // Silicon SRAM cell micro-grid
  outHex=(((x&3)==0||(y&3)==0)?C_Nvy:(hi?C_DPlm:C_BLK));
  // 2x bold register name centered in block
  ivec2 tp=p0+ivec2((sz.x-32)/2, (sz.y-14)/2);
  if(drawStr2(px,tp,c0,c1,2)){
   outHex=hi?((cyc&1)==0?C_Wht:C_Yel):C_BCyn;
  }
 }
}

void actSilicon(ivec2 px, float t, int tick){
 int x=px.x, y=px.y;
 int cyc=(tick/4)&3;
 int beat=(tick/15)&3;
 int localFrame=tick-2880; // 0..959

 // Horizontal Sync (H-SYNC) Sweep beam:
 // First 2.5s (0..150 frames): dramatic top-to-bottom reveal sweep!
 // Then continuous scanning H-Sync beam sweeping down the die every 3.2s.
 float sweepY;
 bool fullReveal=(localFrame>=150);
 if(!fullReveal){
  sweepY=float(localFrame)*(192.0/150.0);
 }else{
  sweepY=mod(float(localFrame-150)*1.15, 224.0)-16.0;
 }
 bool lit=fullReveal || (float(y)<=sweepY);

 // Authentic horizontal raster jitter on the active H-SYNC beam scanlines!
 int jx=x;
 float beamDist=abs(float(y)-sweepY);
 if(beamDist<3.5){
  jx=clamp(x + (((y+tick)&1)==0?2:-2), 0, 255);
 }
 ivec2 jpx=ivec2(jx,y);

 // 1. Stark dark silicon substrate + fine die grid
 outHex=C_BLK;
 if(lit && ((jx&15)==0 || (y&15)==0))outHex=C_Nvy;

 // 2. DIP-40 Metallic Bond Pads along top (y 3..11) and bottom (y 179..187), balanced 10..244
 if(((y>=3 && y<=11) || (y>=179 && y<=187)) && jx>=10){
  int pin=(jx-10)/12;
  int lx=(jx-10)%12;
  if(pin>=0 && pin<20 && lx>=0 && lx<7){
   bool hot=((pin+cyc)&3)==0 && lit;
   if(lx==0||lx==6||y==3||y==11||y==179||y==187)outHex=lit?C_Cob:C_Nvy;
   else outHex=hot?C_Crm:(lit?C_Sil:C_Stl);
  }
 }
 // Vertical bond wires connecting pads to internal bus rings
 if(((y>=12 && y<=18)||(y>=169 && y<=178)) && ((jx-10)%12)==3 && jx>=10 && jx<246){
  outHex=lit?C_Teal:C_Nvy;
 }

 // 3. Internal 8-bit Data Bus & 16-bit Address Bus Highways with Palette-Cycled Signal Packets
 {
  // Horizontal main bus rails at y=18, y=78, y=169
  if(y==18||y==78||y==169){
   int p=((jx+int(t*110.0))&15);
   outHex=!lit?C_Nvy:(p<3?C_Wht:(p<7?C_BCyn:C_Teal));
  }
  // Vertical main bus rails at x=128 and x=186
  if((jx==128||jx==186) && y>=18 && y<=169){
   int p=((y-int(t*110.0))&15);
   outHex=!lit?C_Nvy:(p<3?C_Wht:(p<7?C_Amb:C_DAmb));
  }
 }

 // 4. Z80 Architecture Functional Register Blocks: AF, BC, DE, HL, IX, IY + ALU + CTRL
 // Compacted cleanly into y=24..132 so the dedicated banner strip y=140..162 NEVER overlaps!
 bool finale=(localFrame>=720);
 int actReg=(tick/30)%6;

 // Left column (AF, BC, DE)
 drawRegBlock(jpx, ivec2(14, 24),  ivec2(48,32), 10,15, lit, finale||(actReg==0), cyc); // AF
 drawRegBlock(jpx, ivec2(14, 62),  ivec2(48,32), 11,12, lit, finale||(actReg==1), cyc); // BC
 drawRegBlock(jpx, ivec2(14, 100), ivec2(48,32), 13,14, lit, finale||(actReg==2), cyc); // DE

 // Middle column (HL, IX, IY)
 drawRegBlock(jpx, ivec2(72, 24),  ivec2(48,32), 17,21, lit, finale||(actReg==3), cyc); // HL
 drawRegBlock(jpx, ivec2(72, 62),  ivec2(48,32), 18,33, lit, finale||(actReg==4), cyc); // IX
 drawRegBlock(jpx, ivec2(72, 100), ivec2(48,32), 18,34, lit, finale||(actReg==5), cyc); // IY

 // Right-Upper: ALU 4-BIT Block (x 138..242, y 24..74)
 if(jx>=138 && jx<242 && y>=24 && y<74){
  bool edge=(jx==138||jx==241||y==24||y==73);
  if(!lit){
   outHex=edge?C_Cob:C_BLK;
  }else if(edge){
   outHex=C_Lim;
  }else if(jx==139||jx==240||y==25||y==72){
   outHex=C_DGrn;
  }else{
   outHex=(((jx&7)==0||(y&7)==0)?C_Nvy:C_BLK);
   // "ALU" 2x title
   if(drawStr3(jpx, ivec2(166,30), 10,21,30, 2))outHex=(beat==0)?C_Wht:C_Lim;
   // Animated 8-bit accumulator waveform bars: EXACTLY 8 symmetric bars (jx 150..229, bitIdx 0..7)
   if(y>=50 && y<=66 && jx>=150 && jx<230){
    int bitIdx=(jx-150)/10;
    int lx=(jx-150)%10;
    if(lx<7){
     int bitVal=((tick/6 + bitIdx*3)>>bitIdx)&1;
     int barTop=bitVal==1?51:60;
     if(y>=barTop)outHex=(bitVal==1)?C_BCyn:C_DTeal;
    }
   }
  }
 }

 // Right-Lower: CTRL / M1 / SP-PC Block (x 138..242, y 82..132)
 if(jx>=138 && jx<242 && y>=82 && y<132){
  bool edge=(jx==138||jx==241||y==82||y==131);
  if(!lit){
   outHex=edge?C_Cob:C_BLK;
  }else if(edge){
   outHex=C_BMag;
  }else if(jx==139||jx==240||y==83||y==130){
   outHex=C_Vio;
  }else{
   outHex=(((jx&7)==0||(y&7)==0)?C_Nvy:C_BLK);
   if(drawStr4(jpx, ivec2(158,88), 12,29,27,21, 2))outHex=(beat==2)?C_Wht:C_LPnk; // CTRL
   // "SP" & "PC" + "Z80"
   if(drawStr2(jpx, ivec2(148,109), 28,25, 1))outHex=C_Crm;  // SP
   if(drawStr2(jpx, ivec2(174,109), 25,12, 1))outHex=C_BCyn; // PC
   if(drawStr3(jpx, ivec2(204,109), 35,8,0, 1))outHex=C_Wht; // Z80
   // Bus activity dots (exactly 8 symmetric dots)
   if(y>=121 && y<=125 && jx>=150 && jx<230 && ((jx-150)%10)<6){
    int b=(jx-150)/10;
    outHex=(((b+tick/4)&3)==0)?C_Wht:C_Mag;
   }
  }
 }

 // 5. Dedicated Non-Overlapping Bus / Finale Banner Strip (y 140..162)
 if(y>=140 && y<=162 && jx>=14 && jx<242){
  bool edge=(jx==14||jx==241||y==140||y==162);
  if(!lit){
   outHex=edge?C_Cob:C_BLK;
  }else if(finale){
   if(edge)outHex=C_Wht;
   else if(jx==15||jx==240||y==141||y==161)outHex=C_BCyn;
   else{
    outHex=C_Nvy;
    bool b=drawStr5(px,ivec2(24,147),35,18,21,24,16,1)   // ZILOG
         ||drawStr3(px,ivec2(74,147),35,8,0,1)           // Z80
         ||drawStr4(px,ivec2(114,147),1,9,8,6,1)         // 1986
         ||drawStr4(px,ivec2(160,147),3,36,5,8,1)        // 3.58
         ||drawStr3(px,ivec2(196,147),22,17,35,1);       // MHZ
    if(b)outHex=(x>=72 && x<106)?C_Yel:C_Wht;
   }
  }else{
   if(edge)outHex=C_Teal;
   else{
    outHex=(((jx&7)==0||(y&7)==0)?C_Nvy:C_BLK);
    bool s=drawStr4(jpx,ivec2(24,147),11,30,28,39,1)     // BUS:
         ||drawStr5(jpx,ivec2(62,147),8,37,11,18,29,1)   // 8-BIT
         ||drawStr4(jpx,ivec2(110,147),13,10,29,10,1)    // DATA
         ||drawStr4(jpx,ivec2(154,147),1,6,37,11,1)      // 16-B
         ||drawStr4(jpx,ivec2(194,147),10,13,13,27,1);   // ADDR
    if(s)outHex=(jx<148)?C_BCyn:C_Crm;
   }
  }
 }

 // 6. Blazing Horizontal Sync (H-SYNC) Raster Sweep Beam Overlay
 if(beamDist<4.0){
  if(beamDist<1.2)outHex=C_Wht;
  else if(beamDist<2.5)outHex=C_BCyn;
  else if(((x+y)&1)==0)outHex=C_Cyn;
 }
}

void main(){
 // Clamp negative frame (CRT past frame at tick 0) and out-of-range frames to pure black.
 if(frame<=0 || frame>=3839){
  color=vec4(0,0,0,1);
  return;
 }

 ivec2 px=ivec2(floor(gl_FragCoord.xy));
 int tick=clamp(frame, 0, 3839);
 int act=tick/960;
 float t=float(tick)/60.0;

 // Crisp 16-frame horizontal raster-wipe transition between acts
 int inAct=tick%960;
 if(act>0 && inAct<16){
  int wipeY=inAct*12;
  if(px.y>wipeY){
   // Show previous act below the raster bar
   int prevAct=act-1;
   if(prevAct==0)actFactory(px,t,tick);
   else if(prevAct==1)actNeon(px,t,tick);
   else actGears(px,t,tick);
  }else if(px.y>=wipeY-4){
   outHex=(px.y>=wipeY-1)?C_Wht:C_BCyn;
  }else{
   if(act==1)actNeon(px,t,tick);
   else if(act==2)actGears(px,t,tick);
   else actSilicon(px,t,tick);
  }
 }else{
  if(act==0)actFactory(px,t,tick);
  else if(act==1)actNeon(px,t,tick);
  else if(act==2)actGears(px,t,tick);
  else actSilicon(px,t,tick);
 }

 // Authentic 4-step Sega Master System CRAM fade-in (frames 0..23) & fade-out (frames 3816..3839)
 int fadeStep=0;
 if(tick<8)fadeStep=2;
 else if(tick<16)fadeStep=1;
 else if(tick>=3832)fadeStep=3;
 else if(tick>=3824)fadeStep=2;
 else if(tick>=3816)fadeStep=1;

 ivec3 c2=ivec3((outHex>>16)&255, (outHex>>8)&255, outHex&255)/85;
 c2=max(c2-fadeStep, ivec3(0));
 color=vec4(vec3(c2)/3.0, 1.0);
}
