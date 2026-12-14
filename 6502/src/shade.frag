layout(location=0)uniform int frame;
out vec4 color;

// Canonical Ricoh 2C02 64-entry (54 unique color) NES master palette.
const int nesPal[64]=int[](
 0x545454,0x001E74,0x081090,0x300088,0x440064,0x5C0030,0x540400,0x3C1800,
 0x202A00,0x083A00,0x004000,0x003C00,0x00323C,0x000000,0x000000,0x000000,
 0x989698,0x084CC4,0x3032EC,0x5C1EE4,0x8814B0,0xA01464,0x982220,0x783C00,
 0x545A00,0x287200,0x087C00,0x007628,0x006678,0x000000,0x000000,0x000000,
 0xECEEEC,0x4C9AEC,0x787CEC,0xB062EC,0xE454EC,0xEC58B4,0xEC6A64,0xD48820,
 0xA0AA00,0x74C400,0x4CD020,0x38CC6C,0x38B4CC,0x3C3C3C,0x000000,0x000000,
 0xECEEEC,0xA8CCEC,0xBCBCEC,0xD4B2EC,0xECAEEC,0xECAED4,0xECB4B0,0xE4C490,
 0xCCD278,0xB4DE78,0xA8E290,0x98E2B4,0xA0D6E4,0xA0A2A0,0x000000,0x000000
);

vec3 nesRGB(int idx){
 int c=nesPal[clamp(idx,0,63)];
 return vec3((c>>16)&255,(c>>8)&255,c&255)/255.;
}

// Authentic 2C02 4-step brightness fade (subtracts 0x10 per step, <0 -> 0x0F black).
int nesFade(int idx,int step){
 if(step<=0)return idx&63;
 if(step>=4)return 0x0F;
 int r=idx-step*16;
 if(r<0||(r&15)>=13)return 0x0F;
 return r;
}

// 8x8 NES bitmap font: rows 0..3 in .x (MSB=left), rows 4..7 in .y.
// Index: 0-9='0'-'9', 10-35='A'-'Z', 36=' ', 37='$', 38=':', 39='-', 40='.', 41='/', 42='*', 43='+'
const uvec2 font[44]=uvec2[](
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
 uvec2(0x183C6666u,0x7E666600u), // A (10)
 uvec2(0x7C66667Cu,0x66667C00u), // B (11)
 uvec2(0x3C666060u,0x60663C00u), // C (12)
 uvec2(0x786C6666u,0x666C7800u), // D (13)
 uvec2(0x7E606078u,0x60607E00u), // E (14)
 uvec2(0x7E606078u,0x60606000u), // F (15)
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
 uvec2(0x00000000u,0x00000000u), // ' ' (36)
 uvec2(0x183E603Cu,0x067C1800u), // '$' (37)
 uvec2(0x00181800u,0x18180000u), // ':' (38)
 uvec2(0x0000007Eu,0x00000000u), // '-' (39)
 uvec2(0x00000000u,0x00181800u), // '.' (40)
 uvec2(0x02060C18u,0x30604000u), // '/' (41)
 uvec2(0x00663CFFu,0x3C660000u), // '*' (42)
 uvec2(0x0018187Eu,0x18180000u)  // '+' (43)
);

int glyphBit(int ch,int px,int py){
 if(ch<0||ch>=44||px<0||px>7||py<0||py>7)return 0;
 uint w=py<4?font[ch].x:font[ch].y;
 int shift=(3-(py&3))*8+(7-px);
 return int((w>>uint(shift))&1u);
}

int ihash(int n){
 n=(n<<13)^n;
 int h=((n*(n*n*15731+789221)+1376312589)&0x7fffffff);
 return h^(h>>13);
}

int ihash2(int x,int y){
 return ihash(x*374761393+y*668265263);
}

// 4x4 Bayer integer threshold (0..15) for crisp NES pixel dithering
const int bayer[16]=int[](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
int bayer4(int x,int y){return bayer[(x&3)+((y&3)<<2)];}

// Global PPU state for current pixel
int bg0=0x0F;
ivec3 bgPal[4];
ivec3 spPal[4];
int bgPix=0;   // 0..3
int bgAttr=0;  // 0..3 (strictly per 16x16 attribute cell)
int spPix=0;   // 0..3 (0 = transparent)
int spAttr=0;  // 0..3

// Helper: draw 8x8 tile text in HUD (returns 0..3, with 1-px shadow)
int hudChar(int ch,int px,int py){
 if(glyphBit(ch,px,py)!=0)return 3;
 if(px>0&&py>0&&glyphBit(ch,px-1,py-1)!=0)return 1;
 return 0;
}

// Helper: 8x8 bevel border tile for NES HUD frames
int hudBorder(int tx,int ty,int y0,int y1,int px,int py){
 if(ty==y0&&py==1)return 2;
 if(ty==y0&&py==2)return 1;
 if(ty==y1&&py==6)return 2;
 if(ty==y1&&py==5)return 1;
 if(tx==0&&px==1)return 2;
 if(tx==31&&px==6)return 2;
 return 0;
}

// Helper: hex nibble character (0..15 -> font index 0..15)
int hexCh(int v){return v&15;}

// =========================================================================
// ACT 1 (0..959): CARTRIDGE & 6502 SILICON DIE
// =========================================================================
void sceneDie(int x,int y,int f){
 bg0=0x0F;
 bgPal[0]=ivec3(0x0A,0x1A,0x2A); // PCB emerald & bright copper-green traces
 bgPal[1]=ivec3(0x17,0x27,0x37); // Gold/amber bond wires, ALU, copper pads
 bgPal[2]=ivec3(0x00,0x10,0x20); // DIP-40 epoxy, metallic pins, HUD text
 bgPal[3]=ivec3(0x01,0x1C,0x2C); // Silicon die cyan/blue substrate & PLA
 spPal[0]=ivec3(0x16,0x27,0x30); // Amber/white data packets
 spPal[1]=ivec3(0x1C,0x2C,0x30); // Cyan clock pulses
 spPal[2]=ivec3(0x17,0x27,0x37); // Gold sparks
 spPal[3]=ivec3(0x12,0x22,0x30); // Cobalt highlights

 int beat=f/8;        // 7.5Hz / 8th-note pulse
 int chrBank=(f/6)&3; // CHR bank-switching frame (0..3)
 int tx=x>>3, ty=y>>3, px=x&7, py=y&7;
 int ax=x>>4, ay=y>>4;

 // --- Strict 16x16 attribute table assignment ---
 bool splashOn=(f>=36&&f<264)&&(ax>=4&&ax<=11&&ay>=6&&ay<=7);
 if(f>=36&&f<60&&bayer4(x,y)>((f-36)*16)/24)splashOn=false;
 if(f>240&&f<264&&bayer4(x,y)>((264-f)*16)/24)splashOn=false;

 if(ay==0||ay>=13){
  bgAttr=2; // Top (y=0..15) & bottom (y=208..239) HUD bars (chrome/white)
 }else if(splashOn){
  bgAttr=2; // Opening BG nametable "6502" title banner (exact 16x16 block ax=4..11, ay=6..7)
 }else if(ax>=3&&ax<=12&&ay>=3&&ay<=11){
  // Central 6502 DIP-40 package & exposed silicon die
  if(ay==3||ay==11||ax==3||ax==12) bgAttr=2; // IC pins & package rim
  else if((ax<=7&&ay<=6)||(ax>=8&&ay>=7)) bgAttr=3; // PLA ROM & Timing (cyan silicon)
  else bgAttr=1; // ALU & Reg File (warm gold/copper silicon)
 }else{
  // Surrounding PCB field: symmetric cartridge grip ribs on left & right (ax==0, ax==15)
  bgAttr=(ax==0||ax==15)?2:0;
 }

 // --- Top HUD (ty = 0..1, y = 0..15, ay = 0) ---
 if(ty<=1){
  // "MOS 6502  RP2A03  1.79MHZ" (25 chars, tx=3..27)
  const int hdr[26]=int[](22,24,28,36,6,5,0,2,36,36,27,25,2,10,0,3,36,36,1,40,7,9,22,17,35,36);
  if(ty==0&&py==7)bgPix=1;
  else if(ty==1&&tx>=3&&tx<29)bgPix=hudChar(hdr[tx-3],px,py);
  else if(ty==0&&(tx==1||tx==30)&&(px>=2&&px<=5&&py>=2&&py<=5))bgPix=((beat&1)==0)?3:1;
  else bgPix=hudBorder(tx,ty,0,1,px,py);
 }
 // --- Bottom HUD (ty = 26..29, y = 208..239, ay = 13..14) ---
 else if(ty>=26){
  int pc=0x8000+((f*3)&0x0FFF);
  int acc=(f*7+0x41)&0xFF;
  // "$FFFC:RESET PC:$8XXX A:$XX"
  int ch=36;
  if(ty==27){
   if(tx==2)ch=37; else if(tx==3)ch=15; else if(tx==4)ch=15; else if(tx==5)ch=15; else if(tx==6)ch=12;
   else if(tx==7)ch=38; else if(tx==8)ch=27; else if(tx==9)ch=14; else if(tx==10)ch=28; else if(tx==11)ch=14; else if(tx==12)ch=29;
   else if(tx==14)ch=25; else if(tx==15)ch=12; else if(tx==16)ch=38; else if(tx==17)ch=37;
   else if(tx==18)ch=hexCh(pc>>12); else if(tx==19)ch=hexCh(pc>>8); else if(tx==20)ch=hexCh(pc>>4); else if(tx==21)ch=hexCh(pc);
   else if(tx==23)ch=10; else if(tx==24)ch=38; else if(tx==25)ch=37;
   else if(tx==26)ch=hexCh(acc>>4); else if(tx==27)ch=hexCh(acc);
   bgPix=hudChar(ch,px,py);
  }else if(ty==28){
   // Live 16-bit address bus LED bar
   if(tx>=4&&tx<28){
    int b=(pc>>((27-tx)>>1))&1;
    if(px>=2&&px<=5&&py>=2&&py<=5)bgPix=(b!=0)?3:1;
   }
  }else{
   bgPix=hudBorder(tx,ty,26,29,px,py);
  }
 }
 // --- Symmetric Cartridge Grip Ribs on Left & Right Edges (tx = 0..1, 30..31) ---
 else if(tx<=1||tx>=30){
  bgPix=(py==2||py==3)?2:(py==4)?1:0;
  if((tx==1&&px>=6)||(tx==30&&px<=1))bgPix=1;
 }
 // --- Central DIP-40 6502 Silicon Die (tx = 6..25, ty = 6..23) ---
 else if(tx>=6&&tx<=25&&ty>=6&&ty<=23){
  // Top & Bottom 20 IC Pins (ty=6 and ty=23)
  if(ty==6||ty==23){
   bool pin=(px>=2&&px<=5);
   if(pin){
    int pulse=((tx+chrBank)&3)==0?3:2;
    bgPix=(px==3||px==4)?pulse:1;
    if((ty==6&&py<2)||(ty==23&&py>5))bgPix=1;
   }else{
    bgPix=(ty==6&&py==7)||(ty==23&&py==0)?1:0;
   }
  }
  // Package Ceramic Rim (tx=6,25 or ty=7,22)
  else if(tx==6||tx==25||ty==7||ty==22){
   bgPix=1;
   if((ty==7&&py<=1)||(ty==22&&py>=6)||(tx==6&&px<=1)||(tx==25&&px>=6))bgPix=2;
   // Pin-1 semicircular notch on left edge
   if(tx==6&&ty>=14&&ty<=15&&px<5)bgPix=0;
   // Recessed dark nameplate for "6502" on top rim (ty==7, tx=13..18)
   if(ty==7&&tx>=13&&tx<=18){
    bgPix=0;
    if(py==0||py==7||(tx==13&&px<=1)||(tx==18&&px>=6))bgPix=1;
    else if(tx>=14&&tx<=17&&py>=1){
     const int chip[4]=int[](6,5,0,2);
     if(glyphBit(chip[tx-14],px,py-1)!=0)bgPix=3;
    }
   }
  }
  // Gold Bond-Wire Ring (tx=7,24 or ty=8,21)
  else if(tx==7||tx==24||ty==8||ty==21){
   // Crisp bond wires radiating from pads to silicon die
   int wire=((tx==7||tx==24)?(py==3||py==4):(px==3||px==4))?2:0;
   int pad=((tx==7&&px<=2)||(tx==24&&px>=5)||(ty==8&&py<=2)||(ty==21&&py>=5))?3:0;
   if(pad!=0&&(px==3||px==4||py==3||py==4))bgPix=3;
   else if(wire!=0)bgPix=(((tx+ty+chrBank)&3)==0)?3:2;
   else bgPix=(((px+py)&3)==0)?1:0;
  }
  // Exposed Silicon Die Cavity (tx=8..23, ty=9..20)
  else{
   // Internal cross-bus channels
   bool vbus=(tx==15&&px>=6)||(tx==16&&px<=1);
   bool hbus=(ty==14&&py>=6)||(ty==15&&py<=1);
   if(vbus||hbus){
    int sig=((x+y+f*2)>>3)&3;
    bgPix=(sig==0)?3:2;
   }else if(tx<=15&&ty<=14){
    // Top-Left: PLA Microcode ROM (dense animated decode matrix)
    int rowActive=((ty+beat)&3)==0?1:0;
    int cell=ihash2(tx,ty+(chrBank&1))&3;
    if(px==0||py==0)bgPix=1;
    else if(px==7||py==7)bgPix=0;
    else bgPix=(rowActive!=0&&cell>=2)?3:(cell>0?2:1);
    // Crisp "PLA" label at tx=10..12, ty=10 (clear of opening splash)
    if(ty==10&&tx>=10&&tx<=12){
     const int lbl[3]=int[](25,21,10);
     bgPix=glyphBit(lbl[tx-10],px,py)!=0?3:0;
    }
   }else if(tx>=16&&ty<=14){
    // Top-Right: 8-bit ALU (parallel carry-chain gates)
    int wave=((tx-16)+chrBank)&3;
    if(py==0||py==7)bgPix=1;
    else if(px==1||px==6)bgPix=2;
    else bgPix=(wave==0&&(py==3||py==4))?3:((px==3||px==4)?2:1);
    if(ty==10&&tx>=18&&tx<=20){
     const int lbl[3]=int[](10,21,30);
     bgPix=glyphBit(lbl[tx-18],px,py)!=0?3:0;
    }
   }else if(tx<=15&&ty>=15){
    // Bottom-Left: Register File A/X/Y/S (horizontal bit strips)
    int bitOn=((ihash2(tx,ty+beat)>>2)&1);
    if(py==0||py==4)bgPix=1;
    else if(px>=2&&px<=5&&(py==2||py==6))bgPix=(bitOn!=0)?3:2;
    else bgPix=1;
    if(ty==18&&tx>=10&&tx<=12){
     const int lbl[3]=int[](27,14,16);
     bgPix=glyphBit(lbl[tx-10],px,py)!=0?3:0;
    }
   }else{
    // Bottom-Right: Timing & PC Clock Tree
    int dx=abs(tx-19), dy=abs(ty-17);
    int ring=(dx+dy+chrBank)&3;
    if(px==3||py==3)bgPix=(ring==0)?3:2;
    else if((px==1||px==6)&&(py==1||py==6))bgPix=2;
    else bgPix=1;
    if(ty==18&&tx>=18&&tx<=20){
     const int lbl[3]=int[](12,21,20);
     bgPix=glyphBit(lbl[tx-18],px,py)!=0?3:0;
    }
   }
  }
 }
 // --- Surrounding PCB Copper Traces & Vias ---
 else{
  // Routed 8x8 PCB tiles radiating from chip pins
  bool htrace=(py==3||py==4)&&((ty&1)==0);
  bool vtrace=(px==3||px==4)&&((tx&1)==0);
  bool via=(px>=2&&px<=5&&py>=2&&py<=5)&&(((tx+ty)&3)==0);
  if(via){
   bgPix=(px>=3&&px<=4&&py>=3&&py<=4)?0:3;
  }else if(htrace||vtrace){
   int pulse=((tx-ty+chrBank)&7)==0?3:2;
   bgPix=pulse;
  }else{
   // Subtle PCB solder-mask grid
   bgPix=((px==0&&py==0)||(px==4&&py==4))?1:0;
  }
 }

 // --- Opening BG Nametable Title Splash "6502" (frames 36..264, ax=4..11, ay=6..7) ---
 // Rendered strictly on BG tiles (respecting 8-sprite/scanline & 16x16 attribute rules).
 if(splashOn){
  if(x==64||x==191||y==96||y==127)bgPix=2;
  else if(x==65||x==190||y==97||y==126)bgPix=1;
  else{
   bgPix=0;
   int gx=(x-80)/24, lx=((x-80)%24)/3, ly=(y-101)/3;
   const int title[4]=int[](6,5,0,2);
   if(x>=80&&x<176&&y>=101&&y<125&&lx<8&&ly<8){
    if(glyphBit(title[gx],lx,ly)!=0)bgPix=3;
    else if(lx>0&&ly>0&&glyphBit(title[gx],lx-1,ly-1)!=0)bgPix=1;
   }
  }
 }

 // --- OAM Sprites: Glowing Data Packets zipping along PCB Bus Traces ---
 for(int i=0;i<8;i++){
  int sx,sy;
  if(i<4){
   // Horizontal bus packets on top/bottom PCB channels
   int dir=(i&1)==0?1:-1;
   sx=24+(((f*2+i*67)*dir+2560)%200);
   sy=(i<2)?(28+i*12):(192+(i-2)*8);
  }else{
   // Vertical bus packets on left/right PCB channels (clear of cartridge ribs)
   int k=i-4;
   int dir=(k&1)==0?1:-1;
   sx=(k<2)?(24+k*12):(212+(k-2)*12);
   sy=24+(((f*2+k*53)*dir+1920)%176);
  }
  int dx=x-sx, dy=y-sy;
  if(dx>=0&&dx<8&&dy>=0&&dy<8){
   int p=0;
   if(dx>=2&&dx<=5&&dy>=2&&dy<=5)p=3;
   else if((dx==1||dx==6)&&(dy==3||dy==4))p=2;
   else if((dy==1||dy==6)&&(dx==3||dx==4))p=2;
   else if((dx==2||dx==5)&&(dy==1||dy==6))p=1;
   if(p!=0){spPix=p;spAttr=(i&1);}
  }
 }
}

// =========================================================================
// ACT 2 (960..1919): NOCTURNAL CIRCUIT-CITY & BYTE-BRIDGES
// =========================================================================
void sceneBus(int x,int y,int f){
 bg0=0x0F;
 bgPal[0]=ivec3(0x01,0x11,0x21); // Midnight sky, stars, moon, distant IC towers
 bgPal[1]=ivec3(0x0C,0x1C,0x2C); // Cyan neon circuit-city skyscrapers
 bgPal[2]=ivec3(0x07,0x17,0x27); // Copper/amber Byte-Bridge & warm lit towers
 bgPal[3]=ivec3(0x00,0x10,0x20); // Steel HUD, crisp white text, viaduct girders
 spPal[0]=ivec3(0x16,0x27,0x37); // Gold/amber Byte-Courier capsules
 spPal[1]=ivec3(0x1C,0x2C,0x30); // Cyan data packets & drones
 spPal[2]=ivec3(0x14,0x24,0x30); // Magenta thruster sparks
 spPal[3]=ivec3(0x10,0x20,0x30); // Crisp white accents

 int lf=f-960;
 int beat=f/8;
 int chrBank=(f/5)&3;

 // Multi-band MMC3 IRQ horizontal raster splits!
 int scx=0;
 if(y<80)      scx=(lf*6)/60;   // Sky & distant IC silhouettes
 else if(y<144)scx=(lf*22)/60;  // Midground circuit-city skyscrapers
 else if(y<208)scx=(lf*58)/60;  // Foreground Byte-Bridge viaduct
 else          scx=0;           // Fixed Sprite-0 HUD bar

 int wx=x+scx;
 int tx=wx>>3, ty=y>>3, px=wx&7, py=y&7;
 int ax=wx>>4, ay=y>>4;

 // --- Fixed Bottom HUD Bar (y = 208..239, ty = 26..29) ---
 if(y>=208){
  bgAttr=3;
  int stx=x>>3, spx=x&7;
  int addr=0x2000+((lf*5)&0x1FFF);
  int dat=(lf*11+0x5A)&0xFF;
  if(ty==26||ty==29){
   bgPix=hudBorder(stx,ty,26,29,spx,py);
  }else if(ty==27){
   // "BUS:8-BIT  ADDR:$XXXX  D:$XX"
   int ch=36;
   if(stx==2)ch=11; else if(stx==3)ch=30; else if(stx==4)ch=28; else if(stx==5)ch=38;
   else if(stx==6)ch=8; else if(stx==7)ch=39; else if(stx==8)ch=11; else if(stx==9)ch=18; else if(stx==10)ch=29;
   else if(stx==12)ch=10; else if(stx==13)ch=13; else if(stx==14)ch=13; else if(stx==15)ch=27; else if(stx==16)ch=38; else if(stx==17)ch=37;
   else if(stx==18)ch=hexCh(addr>>12); else if(stx==19)ch=hexCh(addr>>8); else if(stx==20)ch=hexCh(addr>>4); else if(stx==21)ch=hexCh(addr);
   else if(stx==24)ch=13; else if(stx==25)ch=38; else if(stx==26)ch=37;
   else if(stx==27)ch=hexCh(dat>>4); else if(stx==28)ch=hexCh(dat);
   bgPix=hudChar(ch,spx,py);
  }else{
   // ty==28: 8-bit live bus LEDs + 4-channel APU meter
   if(stx>=2&&stx<18){
    int bitIdx=(stx-2)>>1;
    int bitVal=(dat>>(7-bitIdx))&1;
    if(spx>=1&&spx<=6&&py>=2&&py<=5)bgPix=(bitVal!=0)?3:1;
   }else if(stx>=20&&stx<30){
    int barH=2+((ihash(beat*7+stx)&3));
    if(spx>=1&&spx<=5&&py>=7-barH)bgPix=(py<4)?3:2;
   }
  }
  return;
 }

 // --- Sky & Distant IC Silhouettes (y = 0..79, ty = 0..9) ---
 if(y<80){
  bgAttr=0;
  // Distant jagged IC-skyline silhouette at y = 52..79
  int silH=68-((ihash(tx>>1)&3)*4)-((tx&1)==0?2:0);
  if(y>=silH){
   bgPix=(y==silH)?2:1;
   if(((px==2||px==5)&&(py==2||py==5))&&((ihash2(tx,ty)&3)==0))bgPix=3;
  }else{
   // Twinkling 8x8 pixel stars (CHR animated)
   int st=ihash2(tx,ty);
   if((st&15)==0){
    int sx0=(st>>4)&7, sy0=(st>>7)&7;
    int tw=((st>>10)+chrBank)&3;
    if(px==sx0&&py==sy0)bgPix=(tw==0)?3:2;
    else if(tw==0&&abs(px-sx0)+abs(py-sy0)==1)bgPix=1;
   }
   // Crisp pixel-art crescent moon in screen-space upper-left (attr cell ax=1..2, ay=1..2)
   int mx=x-42, my=y-30;
   if(mx*mx+my*my<=196&&(mx-6)*(mx-6)+(my+4)*(my+4)>144){
    bgPix=((mx+my)&3)==0?2:3;
   }
  }
 }
 // --- Midground Nocturnal Circuit-City Skyscrapers (y = 80..143, ty = 10..17) ---
 else if(y<144){
  // Each 16x16 column (ax) picks cyan (1) or amber (2) skyscraper palette!
  int bcol=ihash(ax);
  bgAttr=((bcol&1)==0)?1:2;
  int roofY=84+(bcol&3)*12; // 84, 96, 108, 120
  if(y>=roofY){
   // Building facade with 8x8 circuit-window tiles
   if(y==roofY||y==roofY+1)bgPix=3; // Neon cornice
   else if((wx&15)==0||(wx&15)==15)bgPix=1; // Edge bevel
   else{
    // Lit window grid + vertical copper bus trace
    bool win=(px>=2&&px<=5&&py>=2&&py<=5);
    int lit=ihash2(tx,ty);
    if(win){
     int blink=((lit>>3)+((lit&31)==0?beat:0))&3;
     bgPix=(blink==0)?3:(blink==1?2:1);
    }else if(px==0&&((tx&1)==1)){
     // Vertical circuit trace running up tower
     bgPix=(((ty+chrBank)&3)==0)?3:2;
    }else{
     bgPix=1;
    }
   }
  }else{
   // Rooftop IC-antennas & glowing beacon tips
   if((wx&15)==7&&y>=roofY-12){
    bgPix=(y<=roofY-10)?(((beat+ax)&1)==0?3:2):1;
   }else{
    // Sky gap with occasional high star
    if(((ihash2(tx,ty)&31)==0)&&px==3&&py==3)bgPix=2;
   }
  }
 }
 // --- Foreground Byte-Bridge & Data-Bus Viaduct (y = 144..207, ty = 18..25) ---
 else{
  // Attribute discipline: roadway/arches = amber-copper (2), lower bus rails = cyan (1)
  if(ay==9||ay==10){
   // y = 144..175: Byte-Bridge Truss Arch & Roadway Deck
   bgAttr=2;
   if(y>=164&&y<172){
    // Main Bridge Deck: top guard rail, copper roadway, pulsing data dashes
    if(y==164||y==171)bgPix=3;
    else if(y==167||y==168)bgPix=(((tx-chrBank)&3)==0)?3:2;
    else bgPix=1;
   }else if(y<164){
    // Steel Truss Arches above deck (every 32px)
    int lx=wx&31;
    int archY=146+((lx-16)*(lx-16))/14;
    if(abs(y-archY)<=1)bgPix=3;
    else if(y>archY&&(lx==0||lx==15||lx==31||abs((lx&7)-py)<=1))bgPix=2;
    else if(y>archY&&((lx&3)==0))bgPix=1;
   }else{
    // Under-deck riveted girder (y=172..175)
    bgPix=(px==3||px==4)?3:((y==175)?1:2);
   }
  }else{
   // y = 176..207: 8 Parallel Copper/Cyan Data-Bus Rails & IC-Pin Support Pillars
   bgAttr=((ax&3)==0)?2:1;
   bool pillar=(wx&31)<8;
   if(pillar){
    bgPix=(px==1||px==6)?3:((px>=2&&px<=5)?2:1);
   }else{
    // 8 parallel data rails (one every 4 scanlines) with CHR-animated pulses
    int rail=y&3;
    if(rail==1||rail==2){
     int pulse=((tx+(y>>2)*3+chrBank*2)&7)==0?3:2;
     bgPix=(rail==1)?pulse:1;
    }else{
     bgPix=0;
    }
   }
  }
 }

 // --- OAM Sprites: Racing Byte-Couriers on the Byte-Bridge + Overhead Drones ---
 // 6 Byte-Courier capsules racing along the bridge deck (y = 156..163)
 for(int i=0;i<6;i++){
  int spd=2+(i&1);
  int sx=((lf*spd+i*47)&255)-16;
  int sy=156+(i&1)*2;
  int dx=x-sx, dy=y-sy;
  if(dx>=0&&dx<16&&dy>=0&&dy<8){
   int p=0;
   // Sleek 16x8 cyber-capsule sprite with cockpit & 2-frame thruster
   if(dy>=2&&dy<=5&&dx>=4&&dx<=13)p=2;
   if(dy==3&&dx>=9&&dx<=12)p=3; // Glowing windshield
   if((dy==1||dy==6)&&dx>=6&&dx<=11)p=1;
   if(dy>=3&&dy<=4&&dx>=1&&dx<=3&&(((f>>1)+i)&1)==0)p=3; // Thruster flame
   if(dx==14&&dy>=3&&dy<=4)p=3; // Headlight
   if(p!=0){spPix=p;spAttr=(i&1);}
  }
 }
 // 2 Overhead Bus-Drones patrolling the night sky
 for(int i=0;i<2;i++){
  int sx=((lf*(1+i)+i*130)&255);
  int sy=34+i*24+int(4.*sin(float(lf)*.06+float(i)*2.));
  int dx=x-sx, dy=y-sy;
  if(dx>=0&&dx<8&&dy>=0&&dy<8){
   int p=0;
   if(dy==3&&dx>=1&&dx<=6)p=2;
   else if(dy==4&&dx>=2&&dx<=5)p=1;
   else if(dy==2&&dx>=3&&dx<=4)p=3;
   else if(dy==5&&(dx==1||dx==6))p=(((f>>2)&1)==0)?3:2;
   if(p!=0){spPix=p;spAttr=2;}
  }
 }
}

// =========================================================================
// ACT 3 (1920..2879): THE REGISTER CASTLES (A, X, Y, PC)
// =========================================================================
// Helper to evaluate a castle pixel at (x, y) so both castles and moat reflection share exact geometry!
void castleSample(int x,int y,int f,bool reflect,out int outPix,out int outAttr){
 int beat=f/8;
 int chrBank=(f/6)&3;
 int tx=x>>3, ty=y>>3, px=x&7, py=y&7;
 int ax=x>>4;

 // Strict 16x16 attribute columns for the 4 Register Castles:
 // A: ax=0..3 (tx=0..7)  -> attr 0 (gold/amber)
 // X: ax=4..6 (tx=8..13) -> attr 1 (cyan)
 // Y: ax=7..9 (tx=14..19)-> attr 2 (royal violet)
 // PC: ax=10..15 (tx=20..31)-> attr 3 (crimson/white)
 if(ax<=3)      outAttr=0;
 else if(ax<=6) outAttr=1;
 else if(ax<=9) outAttr=2;
 else           outAttr=3;

 outPix=0;

 // Stone causeway / bus-bridge base (y = 176..191, ty = 22..23)
 if(y>=176&&y<192){
  if(y==176||y==177)outPix=3;
  else if(y>=184&&(x&15)>=4&&(x&15)<=11)outPix=0; // Causeway bridge arches
  else outPix=(((x+((y&4)<<1))&7)==0||(y&3)==0)?1:2;
  return;
 }

 // Castle silhouettes & masonry
 // Castle A (x=8..55, top y=88, twin turrets top y=72)
 // Castle X (x=64..103, top y=96, central keep top y=68)
 // Castle Y (x=112..151, top y=92, pointed spire top y=56)
 // Castle PC (x=164..247, top y=80, grand central clock-tower top y=40)
 bool inWall=false;
 bool inCrenel=false;
 bool inWindow=false;
 int labelCh=-1;
 int labelX=0, labelY=0;

 if(x>=8&&x<56){
  // Castle A: Accumulator Citadel
  bool turret=(x<20||x>=44);
  int topY=turret?72:88;
  if(y>=topY){
   inWall=true;
   if(y<topY+6&&((x&7)>=4))inCrenel=true;
  }
  if(y>=136&&y<160&&x>=24&&x<40&&(y>=144||(x-32)*(x-32)+(y-144)*(y-144)<=64))inWindow=true;
  if(y>=104&&y<116&&((x>=12&&x<16)||(x>=48&&x<52)))inWindow=true;
  // Register plaque "A" at (28, 104)
  if(x>=28&&x<36&&y>=104&&y<112){labelCh=10;labelX=x-28;labelY=y-104;}
  // Live hex value "$XX" at ty=15 (y=120..127), x=20..43
  if(y>=120&&y<128&&x>=20&&x<44){
   int val=(beat*7+0x4A)&0xFF;
   int k=(x-20)>>3;
   labelCh=(k==0)?37:(k==1?hexCh(val>>4):hexCh(val));
   labelX=(x-20)&7; labelY=y-120;
  }
 }else if(x>=64&&x<104){
  // Castle X: Index Keep
  bool keep=(x>=72&&x<96);
  int topY=keep?68:96;
  if(y>=topY){
   inWall=true;
   if(y<topY+6&&((x&7)>=4))inCrenel=true;
  }
  if(y>=142&&y<164&&x>=78&&x<90&&(y>=148||(x-84)*(x-84)+(y-148)*(y-148)<=36))inWindow=true;
  if(x>=80&&x<88&&y>=84&&y<92){labelCh=33;labelX=x-80;labelY=y-84;}
  if(y>=104&&y<112&&x>=72&&x<96){
   int val=(beat*3+0x1F)&0xFF;
   int k=(x-72)>>3;
   labelCh=(k==0)?37:(k==1?hexCh(val>>4):hexCh(val));
   labelX=(x-72)&7; labelY=y-104;
  }
 }else if(x>=112&&x<152){
  // Castle Y: Index Spire
  int cx=abs(x-132);
  int spireY=56+cx*2;
  int topY=min(92,spireY);
  if(y>=topY){
   inWall=true;
   if(y>=92&&y<98&&cx>=10&&((x&7)>=4))inCrenel=true;
  }
  if(y>=140&&y<164&&x>=126&&x<138)inWindow=true;
  if(x>=128&&x<136&&y>=100&&y<108){labelCh=34;labelX=x-128;labelY=y-100;}
  if(y>=116&&y<124&&x>=120&&x<144){
   int val=(beat*5+0xC2)&0xFF;
   int k=(x-120)>>3;
   labelCh=(k==0)?37:(k==1?hexCh(val>>4):hexCh(val));
   labelX=(x-120)&7; labelY=y-116;
  }
 }else if(x>=164&&x<248){
  // Castle PC: Grand Program Counter Citadel
  int cx=abs(x-206);
  int topY=(cx<14)?40:(cx<28?64:84);
  if(y>=topY){
   inWall=true;
   if(y<topY+6&&((x&7)>=4))inCrenel=true;
  }
  // Glowing clock-tower beacon window at summit
  if(y>=48&&y<60&&cx<6)inWindow=true;
  // Grand arched gateway
  if(y>=136&&y<176&&cx<14&&(y>=150||cx*cx+(y-150)*(y-150)<=196))inWindow=true;
  // Flanking gothic lancets
  if(y>=108&&y<128&&(abs(x-178)<4||abs(x-234)<4))inWindow=true;
  // "PC" plaque at y=72..79, x=198..213
  if(y>=72&&y<80&&x>=198&&x<214){
   labelCh=(x<206)?25:12;
   labelX=(x-198)&7; labelY=y-72;
  }
  // Live "$8XXX" Program Counter at y=92..99, x=186..225
  if(y>=92&&y<100&&x>=186&&x<226){
   int pc=0x8000+((f*2)&0x0FFF);
   int k=(x-186)>>3;
   labelCh=(k==0)?37:(k==1?hexCh(pc>>12):(k==2?hexCh(pc>>8):(k==3?hexCh(pc>>4):hexCh(pc))));
   labelX=(x-186)&7; labelY=y-92;
  }
 }

 if(inWall&&!inCrenel){
  if(!reflect&&labelCh>=0){
   outPix=glyphBit(labelCh,labelX,labelY)!=0?3:0;
  }else if(inWindow){
   // Glowing gothic window with dark mullions
   outPix=((x&3)==0||(y&7)==0)?1:(((beat+ax)&3)==0?3:2);
  }else{
   // Crisp 8x8 NES Castlevania stone brick masonry
   int bx=(x+((y&4)!=0?4:0))&7;
   int by=y&3;
   if(bx==0||by==0)outPix=1;
   else if(bx==1&&by==1)outPix=3;
   else outPix=2;
  }
 }else{
  // Fluttering tapering triangular castle pennants above turrets (CHR-animated)
  int bx=-1, by=-1;
  if(x>=12&&x<20&&y>=64&&y<72){bx=x-12;by=y-64;}
  else if(x>=80&&x<88&&y>=60&&y<68){bx=x-80;by=y-60;}
  else if(x>=202&&x<210&&y>=32&&y<40){bx=x-202;by=y-32;}
  if(bx>=0){
   int wave=((chrBank+(bx>>1))&1);
   if(bx==0){
    outPix=(by==0)?3:2; // Flagpole + finial
   }else{
    int halfH=(bx<=2)?2:(bx<=4?1:0);
    int cy=3+wave;
    if(abs(by-cy)<=halfH&&bx<=6)outPix=(by==cy)?3:2;
   }
  }
 }
}

void sceneRegisters(int x,int y,int f){
 bg0=0x0F;
 bgPal[0]=ivec3(0x17,0x27,0x37); // Gold/amber (Castle A)
 bgPal[1]=ivec3(0x0C,0x1C,0x2C); // Electric cyan (Castle X & moonlit clouds)
 bgPal[2]=ivec3(0x04,0x14,0x24); // Royal violet (Castle Y)
 bgPal[3]=ivec3(0x16,0x26,0x30); // Crimson & pure white (Castle PC & HUD)
 spPal[0]=ivec3(0x16,0x27,0x30); // Torches & opcode-fetch fire orbs
 spPal[1]=ivec3(0x1C,0x2C,0x30); // Cyan data bolts
 spPal[2]=ivec3(0x14,0x24,0x30); // Violet sparks
 spPal[3]=ivec3(0x00,0x10,0x30); // White glint

 int lf=f-1920;
 int beat=f/8;
 int tx=x>>3, ty=y>>3, px=x&7, py=y&7;

 // --- Fixed Top HUD (y = 0..23, ty = 0..2, scrollX = 0) ---
 if(y<24){
  bgAttr=3;
  if(ty==0||ty==2){
   bgPix=hudBorder(tx,ty,0,2,px,py);
  }else{
   // "6502 CORE  OP:LDA  NV-BDIZC"
   // 6 cycling 6502 opcodes: LDA, ADC, STA, INX, JMP, BNE
   const int ops[18]=int[](21,13,10, 10,13,12, 28,29,10, 18,23,33, 19,22,25, 11,23,14);
   int opIdx=(beat/2)%6;
   int ch=36;
   if(tx==2)ch=6; else if(tx==3)ch=5; else if(tx==4)ch=0; else if(tx==5)ch=2;
   else if(tx==7)ch=12; else if(tx==8)ch=24; else if(tx==9)ch=27; else if(tx==10)ch=14;
   else if(tx==12)ch=24; else if(tx==13)ch=25; else if(tx==14)ch=38;
   else if(tx>=15&&tx<=17)ch=ops[opIdx*3+(tx-15)];
   else if(tx==20)ch=23; else if(tx==21)ch=31; else if(tx==22)ch=39; else if(tx==23)ch=11;
   else if(tx==24)ch=13; else if(tx==25)ch=18; else if(tx==26)ch=35; else if(tx==27)ch=12;
   bgPix=hudChar(ch,px,py);
  }
  return;
 }

 // --- Silicon Moat Reflection (y = 192..239) with MMC3 per-scanline wavy raster split! ---
 if(y>=192){
  int dy=y-192;
  int wave=int(3.2*sin(float(dy)*.32+float(lf)*.12));
  int rx=clamp(x+wave,0,255);
  int ry=191-dy*2;
  int rp,ra;
  castleSample(rx,max(ry,24),f,true,rp,ra);
  bgAttr=ra;
  // Ordered dither water attenuation + horizontal scanline ripples
  if((dy&1)==1&&rp>0)rp=max(1,rp-1);
  if(rp==0&&((rx+dy*3+(lf>>1))&31)<3&&(dy&3)==0)rp=1;
  bgPix=rp;
  return;
 }

 // --- Main Castle Panorama (y = 24..191) ---
 int ax=x>>4, ay=y>>4;
 int cp,ca;
 castleSample(x,y,f,false,cp,ca);
 // Unified cool moonlit sky attribute (bgAttr=1) in upper sky cells clear of towers,
 // so clouds and full moon share one cohesive palette without 4-color vertical splits!
 bool skyCell=(ay<=2&&ax<=11)||(ay==3&&(ax<=7||ax==9||ax==10));
 bgAttr=skyCell?1:ca;
 if(cp!=0){
  bgPix=cp;
 }else{
  // Scrolling night sky clouds & stars behind the castles
  int scx=(lf*10)/60;
  int wx=x+scx;
  int st=ihash2(wx>>3,y>>3);
  if(y<96&&(st&15)==0&&(wx&7)==3&&(y&7)==3){
   bgPix=((st+beat)&3)==0?3:2;
  }
  // Luminous gothic full moon in upper-left moonlit sky (x=48, y=44, strictly inside skyCell)
  int mx=x-48, my=y-44;
  if(skyCell&&mx*mx+my*my<=169){
   bgPix=((mx+my)&3)==0?2:3;
  }
  // Low drifting cloud wisps strictly inside unified skyCell band (y=28..44, x<184)
  if(skyCell&&y>=28&&y<44){
   int cval=ihash((wx>>4)+y/8*17)&7;
   if(cval==0&&((wx&15)>=2&&(wx&15)<=13)&&((y&7)>=2&&(y&7)<=5))bgPix=1;
  }
 }

 // --- OAM Sprites: Flickering Battlement Torches & Instruction-Fetch Energy Orbs ---
 const int torchX[4]=int[](14,68,144,174);
 const int torchY[4]=int[](64,88,84,76);
 for(int i=0;i<4;i++){
  int dx=x-torchX[i], dy=y-torchY[i];
  if(dx>=0&&dx<8&&dy>=0&&dy<8){
   int fl=((f>>2)+i)&1;
   int p=0;
   if(dy>=5&&dx>=3&&dx<=4)p=1;
   else if(dy>=2&&dy<=4&&dx>=2&&dx<=5)p=2;
   else if(dy>=1+fl&&dy<=3&&dx>=3&&dx<=4)p=3;
   if(p!=0){spPix=p;spAttr=0;}
  }
 }
 // 3 Glowing Opcode-Fetch Orbs arcing from PC (206, 54) to A (32, 92), X (84, 72), Y (132, 62)
 const int dstX[3]=int[](32,84,132);
 const int dstY[3]=int[](92,72,62);
 for(int i=0;i<3;i++){
  float u=fract(float(lf)*.014+float(i)*.333);
  int ox=int(mix(206.,float(dstX[i]),u));
  int oy=int(mix(54.,float(dstY[i]),u)-28.*sin(u*3.14159));
  int dx=x-ox+4, dy=y-oy+4;
  if(dx>=0&&dx<8&&dy>=0&&dy<8){
   int d=abs(dx-3)+abs(dy-3);
   if(d<=1){spPix=3;spAttr=i;}
   else if(d==2){spPix=2;spAttr=i;}
   else if(d==3&&((f&1)==0)){spPix=1;spAttr=i;}
  }
 }
}

// =========================================================================
// ACT 4 (2880..3839): RASTER-SPLIT HORIZON FINALE
// =========================================================================
void sceneHorizon(int x,int y,int f){
 bg0=0x0F;
 bgPal[0]=ivec3(0x16,0x27,0x37); // Famicom synth-sun warm ramp (crimson -> gold -> pale gold)
 bgPal[1]=ivec3(0x02,0x12,0x2C); // Electric cobalt -> neon cyan horizon grid & ridge
 bgPal[2]=ivec3(0x04,0x14,0x24); // Royal violet -> neon magenta mountains & alternating grid bands
 bgPal[3]=ivec3(0x00,0x10,0x30); // Chrome & pure white HUD, stars, and central Data Highway
 spPal[0]=ivec3(0x16,0x27,0x30); // Gold/white 6502 Starfighters
 spPal[1]=ivec3(0x1C,0x2C,0x30); // Cyan plasma trails
 spPal[2]=ivec3(0x14,0x24,0x30); // Magenta wingmen / stars
 spPal[3]=ivec3(0x12,0x22,0x30); // Blue exhaust sparks

 int lf=f-2880;
 int beat=f/8;
 int chrBank=(f/4)&3;
 int tx=x>>3, ty=y>>3, px=x&7, py=y&7;
 int ax=x>>4, ay=y>>4;

 // --- Fixed Top HUD (y = 0..23, ty = 0..2) ---
 if(y<24){
  bgAttr=3;
  if(ty==0||ty==2){
   bgPix=hudBorder(tx,ty,0,2,px,py);
  }else{
   // "MOS 6502  IRQ RASTER  60HZ"
   const int hdr[26]=int[](22,24,28,36,6,5,0,2,36,36,18,27,26,36,27,10,28,29,14,27,36,36,6,0,17,35);
   if(tx>=3&&tx<29)bgPix=hudChar(hdr[tx-3],px,py);
   else if((tx==1||tx==30)&&px>=2&&px<=5&&py>=2&&py<=5)bgPix=((beat&1)==0)?3:2;
  }
  return;
 }

 // --- Fixed Bottom Credits Bar (y = 216..239, ty = 27..29) ---
 if(y>=216){
  bgAttr=3;
  if(ty==27||ty==29){
   bgPix=hudBorder(tx,ty,27,29,px,py);
  }else{
   // "MOS 6502 * 2A03 * 2C02 * 64KB" (29 chars, tx=1..29)
   const int ftr[29]=int[](22,24,28,36,6,5,0,2,36,42,36,2,10,0,3,36,42,36,2,12,0,2,36,42,36,6,4,20,11);
   if(tx>=1&&tx<30)bgPix=hudChar(ftr[tx-1],px,py);
  }
  return;
 }

 // --- Sky, Famicom Synth-Sun & Dual Parallax Circuit-Ridges (y = 24..119) ---
 if(y<120){
  // Attribute layout: center sun box ax=5..10, ay=2..5 -> attr 0 (warm sun)
  // Upper stars -> attr 3 (white), Mountains (ay=6..7) -> attr 2 (magenta) & attr 1 (cyan)
  bool sunBox=(ax>=5&&ax<=10&&ay>=2&&ay<=5);
  if(ay>=6)bgAttr=((ax&1)==0)?2:1;
  else if(sunBox)bgAttr=0;
  else bgAttr=3;

  // Dual-layer MMC3 parallax mountain ridges (y = 96..119, strictly inside ay=6..7)
  int sc1=(lf*14)/60;
  int sc2=(lf*34)/60;
  int m1x=x+sc1;
  int m2x=x+sc2;
  // Crisp polygonal triangle-wave mountain peaks
  int peak1=106-abs(((m1x+24)&63)-32)/3;
  int peak2=113-abs(((m2x+8)&31)-16)/2;

  if(y>=peak2){
   bgPix=(y==peak2||y==peak2+1)?3:(((m2x&7)==0||(y&7)==0)?2:1);
  }else if(y>=peak1){
   bgPix=(y==peak1)?3:((((m1x+y)&7)==0)?2:1);
  }else{
   // Segmented Famicom Sun centered at (128, 70), radius 30
   int dx=x-128, dy=y-70;
   if(sunBox&&dx*dx+dy*dy<=900){
    // Authentic horizontal scanline cutouts in lower half of sun
    bool cut=(y>68)&&(((y+(lf/6))&7)<(y-64)/7);
    if(!cut){
     bgPix=(y<56)?3:(y<72?2:1);
    }
   }else{
    // Twinkling 8x8 starfield
    int st=ihash2(tx,ty);
    if((st&7)==0){
     int sx0=(st>>4)&7, sy0=(st>>7)&7;
     if(px==sx0&&py==sy0)bgPix=(((st>>10)+chrBank)&3)==0?3:2;
    }
   }
  }
 }
 // --- Multi-Band MMC3 IRQ Raster-Split Perspective Horizon Grid (y = 120..215) ---
 else{
  // Strict 16x16 attribute cells stepped by perspective row:
  // near horizon (ay<=8): ax=7..8, mid (ay<=10): ax=6..9, foreground (ay>=11): ax=5..10
  int roadHalf=(ay<=8)?1:((ay<=10)?2:3);
  bool roadCell=(ax>=8-roadHalf&&ax<=7+roadHalf);
  if(roadCell){
   bgAttr=3;
  }else{
   bgAttr=(((ay+(beat>>1))&1)==0)?1:2;
  }

  float dy=float(y-115);
  float z=28./dy; // Perspective depth per scanline
  // Subtle curve kept cleanly inside the stepped 16x16 highway corridor
  float curve=sin(float(lf)*.022)*3.5*(1.-dy/110.);
  float u=(float(x-128)-curve)*z*.074;
  float v=z*1.6-float(lf)*.075;

  // Horizon bright flash line at y=120..121
  if(y<=121){
   bgPix=((beat&1)==0)?3:2;
  }else if(abs(u)<1.0){
   // Central 6502 Data Highway (fits strictly inside stepped roadCell corridor)
   float edge=abs(abs(u)-.91);
   bool dash=(abs(u)<.08)&&(fract(v*.5)<.5);
   bool rail=edge<.09;
   bool pulse=(fract(v*.25)<.12);
   if(rail||dash)bgPix=3;
   else if(pulse)bgPix=2;
   else bgPix=1;
  }else if(!roadCell){
   // Perspective raster-split grid lines (strictly in cyan/magenta cells outside highway)
   float gx=abs(fract(u)-.5);
   float gz=abs(fract(v)-.5);
   float lw=.055;
   if(gx<lw||gz<lw*1.2){
    bgPix=(gz<lw*.9&&((beat&1)==0))?3:2;
   }else{
    // Subtle checkerboard depth bands
    int chk=(int(floor(u))+int(floor(v)))&1;
    bgPix=(chk==0&&bayer4(x,y)<5)?1:0;
   }
  }
 }

 // --- OAM Sprites: V-Formation of 5 Pixel-Art 6502 Sprite-Ships ---
 for(int i=0;i<5;i++){
  int k=i-2; // -2, -1, 0, 1, 2
  int sx=120+k*28+int(16.*sin(float(lf)*.045+float(i)*.4));
  int sy=144+abs(k)*12+int(5.*cos(float(lf)*.065+float(k)));
  int dx=x-sx, dy=y-sy;
  if(dx>=0&&dx<16&&dy>=0&&dy<8){
   int p=0;
   int ax0=abs(dx-7);
   // Crisp 16x8 Galaga/Gradius-style starfighter sprite
   if(dy==1&&ax0<=1)p=3;
   else if(dy==2&&ax0<=2)p=(ax0==0)?3:2;
   else if(dy==3&&ax0<=4)p=(ax0<=1)?3:2;
   else if(dy==4&&ax0<=6)p=(ax0<=2)?2:1;
   else if(dy==5&&ax0<=7)p=(ax0==0||ax0==5)?3:((ax0<=3)?2:1);
   else if(dy==6&&(ax0==1||ax0==6))p=2;
   else if(dy==7&&(ax0==1||ax0==2)&&(((f>>1)+i)&1)==0)p=3; // Thruster spark
   if(p!=0){spPix=p;spAttr=(i==2)?0:(abs(k)==1?1:2);}
  }
 }
}

void main(){
 int f=clamp(frame,0,3839);
 int x=int(floor(gl_FragCoord.x));
 int y=int(floor(gl_FragCoord.y));

 // Dispatch 4 acts (16s = 960 frames each)
 if(f<960)       sceneDie(x,y,f);
 else if(f<1920) sceneBus(x,y,f);
 else if(f<2880) sceneRegisters(x,y,f);
 else            sceneHorizon(x,y,f);

 // Composite BG + OAM sprite (sprite index 0 = transparent)
 int palIdx=(spPix!=0)?spPal[spAttr][spPix-1]:(bgPix==0?bg0:bgPal[bgAttr][bgPix-1]);

 // Authentic 2C02 4-step NES palette fade-in (frames 0..47) and fade-out (frames 3792..3839).
 // Also clean 12-frame quick NES brightness dip between acts for crisp cartridge transitions.
 int fadeStep=0;
 if(f<48)        fadeStep=4-(f/12);      // f=0..11 -> 4 (pure black), 12..23 -> 3, 24..35 -> 2, 36..47 -> 1
 else if(f>=3792)fadeStep=1+((f-3792)/12); // f=3828..3839 -> 4 (pure black)
 else{
  // Brief 10-frame 2C02 fade dip at act boundaries (960, 1920, 2880)
  int d0=abs(f-960), d1=abs(f-1920), d2=abs(f-2880);
  int dm=min(d0,min(d1,d2));
  if(dm<12)fadeStep=4-(dm/3);
 }

 color=vec4(nesRGB(nesFade(palIdx,fadeStep)),1.);
}
