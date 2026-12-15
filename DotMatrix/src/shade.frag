layout(location=0)uniform int frame;
out vec4 color;

// Canonical 1989 Nintendo Game Boy DMG-01 4-shade olive LCD palette (0=lightest, 3=darkest).
const vec3 dmgPal[4]=vec3[](
 vec3(155.,188.,15.)/255., // 0: #9BBC0F (brightest olive)
 vec3(139.,172.,15.)/255., // 1: #8BAC0F (light olive)
 vec3( 48., 98.,48.)/255., // 2: #306230 (dark olive)
 vec3( 15., 56.,15.)/255.  // 3: #0F380F (deepest olive ink)
);

// 4x4 Bayer ordered dithering matrix (0..15) for authentic 4-shade pixel art gradients.
int bayer4(ivec2 p){
 int x=p.x&3, y=p.y&3;
 const int m[16]=int[](
   0, 8, 2,10,
  12, 4,14, 6,
   3,11, 1, 9,
  15, 7,13, 5
 );
 return m[y*4+x];
}

// Dither continuous darkness value v in [0..3] to discrete DMG shade {0,1,2,3}.
int dither4(float v,ivec2 p){
 float c=clamp(v,0.,3.);
 int lo=int(floor(c));
 int hi=min(3,lo+1);
 float frac=c-float(lo);
 return (frac*16.>float(bayer4(p)))?hi:lo;
}

int hash2(int x,int y){
 int h=x*374761393+y*668265263;
 h=(h^(h>>13))*1274126177;
 return (h^(h>>16))&255;
}

// 8x8 bold Game Boy cart bitmap font (rows 0..3 in .x, rows 4..7 in .y, MSB=left).
// Indices: 0-9='0'-'9', 10-35='A'-'Z', 36=' ', 37='-', 38='.' (center dot)
const uvec2 font8[39]=uvec2[](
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
 uvec2(0x7C66667Cu,0x786C6600u), // R (27)
 uvec2(0x3C66603Cu,0x06663C00u), // S (28)
 uvec2(0x7E181818u,0x18181800u), // T (29)
 uvec2(0x66666666u,0x66663C00u), // U (30)
 uvec2(0x66666666u,0x663C1800u), // V (31)
 uvec2(0x6363636Bu,0x7F776300u), // W (32)
 uvec2(0x66663C18u,0x3C666600u), // X (33)
 uvec2(0x6666663Cu,0x18181800u), // Y (34)
 uvec2(0x7E060C18u,0x30607E00u), // Z (35)
 uvec2(0x00000000u,0x00000000u), // ' ' (36)
 uvec2(0x0000007Eu,0x00000000u), // '-' (37)
 uvec2(0x00001818u,0x00000000u)  // center dot (38)
);

bool glyph8(int ch,int lx,int ly){
 if(ch<0||ch>=39||lx<0||lx>=8||ly<0||ly>=8)return false;
 uvec2 g=font8[ch];
 uint w=(ly<4)?g.x:g.y;
 uint row=(w>>uint((3-(ly&3))*8))&255u;
 return ((row>>uint(7-lx))&1u)!=0u;
}

// Compact 4x6 pixel font (5px stride) for subtitle "DMG-01 · 160X144 · 4 SHADES" (27*5=135px).
// Packed 6 rows of 4 bits (bits 23..0, MSB=top-left).
int glyph4x6(int ch,int lx,int ly){
 if(lx<0||lx>=4||ly<0||ly>=6)return 0;
 uint bits=0u;
 if(ch==0)      bits=0x699996u; // 0
 else if(ch==1) bits=0x262227u; // 1
 else if(ch==4) bits=0x999F11u; // 4
 else if(ch==6) bits=0x68E996u; // 6
 else if(ch==10)bits=0x699F99u; // A
 else if(ch==13)bits=0xE9999Eu; // D
 else if(ch==14)bits=0xF8E88Fu; // E
 else if(ch==16)bits=0x78B996u; // G
 else if(ch==17)bits=0x99F999u; // H
 else if(ch==22)bits=0x9FF999u; // M
 else if(ch==28)bits=0x786196u; // S
 else if(ch==33)bits=0x996699u; // X
 else if(ch==37)bits=0x00F000u; // -
 else if(ch==38)bits=0x006600u; // center dot
 else return 0;
 int shift=(5-ly)*4+(3-lx);
 return int((bits>>uint(shift))&1u);
}

// Draw classic Game Boy RPG double-bordered window box.
void drawBox(int x,int y,int x0,int y0,int x1,int y1,inout int s){
 if(x<x0||x>x1||y<y0||y>y1)return;
 bool outer=(x==x0||x==x1||y==y0||y==y1);
 bool inner=(x==x0+1||x==x1-1||y==y0+1||y==y1-1);
 bool trim=(x==x0+2||x==x1-2||y==y0+2||y==y1-2);
 if(outer)s=3;
 else if(inner)s=0;
 else if(trim)s=2;
 else s=0;
}

// Draw "DOT MATRIX" (10 chars * 8px = 80px) at (ox, oy) with optional 1px drop shadow.
void drawDotMatrix(int x,int y,int ox,int oy,int fg,int sh,inout int s){
 const int txt[10]=int[](13,24,29,36,22,10,29,27,18,33);
 int lx=x-ox, ly=y-oy;
 if(lx>=0&&lx<80&&ly>=0&&ly<8){
  if(glyph8(txt[lx/8],lx%8,ly)){s=fg;return;}
 }
 if(sh>=0){
  int sx=x-ox-1, sy=y-oy-1;
  if(sx>=0&&sx<80&&sy>=0&&sy<8){
   if(glyph8(txt[sx/8],sx%8,sy))s=sh;
  }
 }
}

// Draw "DMG-01 · 160X144 · 4 SHADES" (27 chars * 5px = 135px) at (ox, oy).
void drawSpecLine(int x,int y,int ox,int oy,int fg,inout int s){
 const int txt[27]=int[](
  13,22,16,37,0,1, 36,38,36,
  1,6,0,33,1,4,4, 36,38,36,
  4,36,28,17,10,13,14,28
 );
 int lx=x-ox, ly=y-oy;
 if(lx>=0&&lx<135&&ly>=0&&ly<6){
  int ci=lx/5;
  if(glyph4x6(txt[ci],lx%5,ly)!=0)s=fg;
 }
}

// ============================================================================
// ACT I (f = 0..959): RAIN-STREAKED STATION
// ============================================================================
int sceneStation(int x,int y,int f){
 ivec2 p=ivec2(x,y);
 float tf=float(f);

 // 1. Stormy night sky with Bayer-dithered drifting clouds
 float cloudDrift=tf*.06;
 float c1=sin((float(x)+cloudDrift)*.055)+.5*cos((float(x)-cloudDrift*.7)*.11+float(y)*.08);
 float skyGrad=2.85-float(y)*.012-.35*smoothstep(-.2,1.2,c1)*step(float(y),62.);
 int s=dither4(skyGrad,p);

 // Faint moon peeking through clouds in upper-right (134, 20)
 vec2 mp=vec2(float(x)-134.,float(y)-20.);
 float md=length(mp);
 if(md<18.){
  float halo=smoothstep(18.,6.,md);
  s=min(s,dither4(2.6-halo*1.8,p));
 }
 if(md<6.5&&length(mp-vec2(2.4,-1.2))>5.4)s=0;

 // 2. Distant dark hills & background town ridge (y = 64..92)
 int hillY=74+int(6.*sin(float(x)*.045)+3.*cos(float(x)*.11));
 if(y>=hillY&&y<96){
  s=(y<hillY+3)?dither4(2.3,p):3;
  // Distant glowing station/town pinpoints along the far ridge
  if(y>=hillY+4&&y<=86&&(x%19==5||x%29==11)&&(y%7==2)){
   if(((hash2(x/8,y/4)+f/90)&3)!=0)s=1;
  }
 }

 // Distant utility poles & catenary wire across background
 if(y>=44&&y<92){
  int px=x%54;
  if(px==18||px==19)s=3;
  if(y==50&&abs(px-18)<=4)s=3;
  int sag=52+int(3.5*sin(float(px)/54.*3.14159));
  if(y==sag)s=2;
 }

 // 3. Arriving Pocket Commuter Train (glides in from right x=176 -> stops at x=54)
 float arrT=clamp((tf-160.)/560.,0.,1.);
 float easeArr=1.-pow(1.-arrT,2.4);
 int trainX=int(mix(178.,54.,easeArr));
 int trainY=58;
 // Subtle suspension rock while moving
 if(arrT>0.&&arrT<0.98)trainY+=((f>>2)&1);

 // Train headlight beam cone cutting through the rain ahead of the nose
 if(trainX<168&&x<trainX&&x>trainX-62&&y>=trainY+8&&y<trainY+36){
  float dx=float(trainX-x);
  float spread=4.+dx*.28;
  float dy=abs(float(y)-(float(trainY+22)+dx*.08));
  if(dy<spread){
   float beam=(1.-dx/62.)*(1.-dy/spread);
   s=min(s,dither4(2.5-beam*2.35,p));
  }
 }

 // Train body (2 articulated cars: 64px each + 3px coupler)
 if(x>=trainX&&y>=trainY-6&&y<trainY+38){
  int tx=x-trainX;
  int ty=y-trainY;
  int carIdx=tx/66;
  int cx=tx%66;
  if(cx<64){
   // Roof pantograph on car 0
   if(ty<0&&cx>=24&&cx<=38){
    if(ty==-5&&cx>=27&&cx<=35)s=2;
    else if(abs(abs(cx-31)-(-ty-1))<=0)s=3;
    // Occasional electric pantograph spark while braking
    if(ty==-5&&cx==31&&arrT>0.1&&arrT<0.92&&((f*7)%43)<3)s=0;
   }
   // Main train hull
   if(ty>=0&&ty<34){
    bool noseCorner=(carIdx==0&&cx<3&&(ty<3-cx||ty>31+cx));
    if(!noseCorner){
     // Roof cap (ty=0..3)
     if(ty<3)s=(ty==0)?2:1;
     else if(ty==3)s=3;
     // Side body stripe
     else if(ty>=24&&ty<=27)s=(ty==25||ty==26)?1:3;
     else if(ty>=30)s=3; // Underframe bogies
     else s=2;
     // Glowing passenger windows (bright shade 0 interior!)
     int wx=(cx-6)%14;
     if(cx>=6&&cx<60&&wx<10&&ty>=8&&ty<=20){
      if(wx==0||wx==9||ty==8||ty==20)s=3; // Window frame
      else{
       // Warm bright interior with subtle seated passenger silhouettes
       s=(ty==9)?1:0;
       if(wx>=3&&wx<=6&&ty>=14&&((carIdx*5+cx/14)&1)==0)s=2;
       if(wx==4&&ty>=11&&ty<=13&&((carIdx*5+cx/14)&1)==0)s=2;
      }
     }
     // Front cab windshield & glowing headlight on car 0
     if(carIdx==0&&cx>=1&&cx<=4&&ty>=8&&ty<=18)s=(ty<13)?0:1;
     if(carIdx==0&&cx<=2&&ty>=22&&ty<=24)s=0; // Headlight
     // Wheel bogies
     if(ty>=31&&((cx>=8&&cx<=18)||(cx>=44&&cx<=54))){
      s=(((cx+f/3)&3)==0)?2:3;
     }
    }
   }
  }else if(ty>=10&&ty<=28){
   // Accordion vestibule coupler between cars
   s=((ty&1)==0)?3:2;
  }
 }

 // 4. Railroad Crossing Signal on the right (x=136..152, y=46..98)
 if(x>=128&&x<=154&&y>=44&&y<98){
  int dx=x-141;
  // Striped vertical pole
  if(abs(dx)<=1&&y>=50&&y<98){
   s=(((y/4)&1)==0)?3:1;
  }
  // X-crossbuck warning sign
  if(y>=50&&y<=62&&abs(dx)<=7){
   int dy=y-56;
   if(abs(abs(dx)-abs(dy))<=1)s=0;
   else if(abs(abs(dx)-abs(dy))==2)s=3;
  }
  // Twin alternating blinking warning lamps (left at -5, right at +5, y=67)
  int blink=(f/20)&1;
  vec2 lL=vec2(float(x-136),float(y-67));
  vec2 lR=vec2(float(x-146),float(y-67));
  if(length(lL)<2.4)s=(blink==0)?0:3;
  else if(blink==0&&length(lL)<7.5)s=min(s,dither4(2.4-smoothstep(7.5,2.4,length(lL))*2.2,p));
  if(length(lR)<2.4)s=(blink==1)?0:3;
  else if(blink==1&&length(lR)<7.5)s=min(s,dither4(2.4-smoothstep(7.5,2.4,length(lR))*2.2,p));
 }

 // 5. Covered Wooden Station Canopy (x = 0..102, y = 18..96)
 // Warm hanging station lantern light cone (lantern at x=48, y=38)
 if(x<98&&y>=38&&y<98){
  float dy=float(y-38);
  float halfW=4.+dy*.68;
  float dx=abs(float(x-48));
  if(dx<halfW){
   float cone=(1.-dy/64.)*(1.-dx/halfW);
   if(cone>0.06)s=min(s,dither4(2.65-cone*2.35,p));
  }
 }
 // Canopy support columns (wooden posts at x=12..15 and x=84..87)
 if((x>=12&&x<=15)||(x>=84&&x<=87)){
  if(y>=34&&y<98)s=(x==13||x==85)?2:3;
 }
 // Slanted wooden roof canopy (y = 18..35)
 int roofTop=18+max(0,(x-12)/6);
 if(x<=102&&y>=roofTop&&y<=35){
  if(y==roofTop||y==35)s=3;
  else if(y>=32)s=((x&7)==0)?3:2; // Under-rafters
  else s=(((x+y)&3)==0)?2:3;      // Shingled roof tiles
 }
 // Hanging station lantern (x=45..51, y=35..43)
 if(x==48&&y>=35&&y<=37)s=3;
 if(x>=45&&x<=51&&y>=38&&y<=43){
  if(y==38||y==43||x==45||x==51)s=3;
  else s=0; // Bright glowing bulb!
 }

 // 6. Wooden Station Platform & Rain Puddles (y = 96..144)
 if(y>=96){
  if(y<=98){
   // Tactile platform safety edge strip
   s=(y==96)?0:((x&3)==0?2:1);
  }else if(y<=101){
   s=3; // Platform overhang shadow
  }else{
   // Perspective planked platform surface with dithered wet sheen
   float wet=2.35+float(y-102)*.018;
   // Lantern reflection pool on the wet platform
   float refL=exp(-pow((float(x-48))/18.,2.))*exp(-pow((float(y-109))/9.,2.));
   // Train window reflections on wet platform
   float refT=(x>=trainX+6)?0.45*exp(-pow((float(y-107))/7.,2.))*(0.5+0.5*sin(float(x-trainX)*.45)):0.;
   float ripple=.12*sin(float(x)*.35+tf*.18)*sin(float(y)*.9-tf*.12);
   s=dither4(wet-(refL*1.7+refT)+ripple,p);
   // Horizontal 8x8 plank seams
   if((y-102)%8==0)s=3;
   if(((x+(y/8)*13)%24)==0&&(y-102)%8<7)s=min(3,s+1);
  }
 }

 // 7. Lone Traveler Waiting with Umbrella & Suitcase (x=22..46, y=64..102)
 // Suitcase resting beside boots (x=22..30, y=91..99)
 if(x>=22&&x<=30&&y>=91&&y<=99){
  if(x==22||x==30||y==91||y==99)s=3;
  else if(y==93)s=1;
  else s=2;
  if(x>=25&&x<=27&&y==90)s=3; // Handle
 }
 // Traveler body (centered at x=38, feet at y=100)
 int tx=x-38;
 // Umbrella canopy (dome y=63..71, radius 10)
 if(y>=63&&y<=71){
  int uy=y-71;
  int uw=int(sqrt(max(0.,100.-float(uy*uy)*1.4)));
  if(abs(tx)<=uw){
   s=(y==63||abs(tx)==uw)?3:((tx<0)?2:1);
   if(y==71&&(abs(tx)==4||abs(tx)==8))s=3; // Umbrella ribs
  }
 }
 if(tx==0&&y>=62&&y<=83)s=3; // Umbrella shaft
 // Head & coat silhouette (y=72..100)
 if(y>=72&&y<=77&&abs(tx)<=2)s=3; // Head
 if(y>=78&&y<=94){
  int cw=2+(y-78)/3;
  if(abs(tx)<=cw){
   s=(tx==cw)?2:3; // Rim-lit coat edge from lantern!
  }
 }
 // Fluttering scarf in wind
 int scarfX=35-int(float(max(0,82-y))*.3);
 int scarfY=79+int(1.5*sin(tf*.14+float(x)*.4));
 if(x>=29&&x<=36&&abs(y-scarfY)<=1)s=1;
 // Boots
 if(y>=95&&y<=100&&(abs(tx-1)<=1||abs(tx+2)<=1))s=3;

 // 8. Pouring Diagonal Rain (2 parallax layers + umbrella/platform splashes)
 int rx1=(x+y/2+f*2)%17;
 int ry1=(y-f*3+hash2(x/17,1)*3)%23;
 if(rx1==0&&ry1>=0&&ry1<5)s=(s>=2)?1:0;

 int rx2=(x+y/2+f*3+7)%29;
 int ry2=(y-f*4+hash2(x/29,5)*5)%31;
 if(rx2==0&&ry2>=0&&ry2<6)s=0;

 // Raindrop splash ticks on platform surface
 if(y>=102&&y<=114){
  int sp=(x*13+y*7+f*3)%97;
  if(sp==0&&(y&3)==2)s=0;
 }

 // 9. Crisp Game Boy Cart Title Box: "DOT MATRIX" (f = 75..915)
 if(f>=75&&f<=915){
  int by=118;
  drawBox(x,y,28,by,131,by+18,s);
  drawDotMatrix(x,y,40,by+5,3,1,s);
 }
 return s;
}

// ============================================================================
// ACT II (f = 960..1919): INSIDE THE CARRIAGE
// ============================================================================
int sceneCarriage(int x,int y,int f){
 int lf=f-960;
 float tf=float(lf);
 ivec2 p=ivec2(x,y);

 // Tactile rhythmic rail-bump (1px jolt on ka-chunk cadence)
 int bump=(((lf%48)==0)||((lf%48)==12))?1:0;
 int cy=y-bump;

 // Default warm carriage wall interior
 int s=dither4(1.55+abs(float(x-80))*.008,p);

 // 1. Two Large Panorama Train Windows: W1 (10..73, 28..85) & W2 (86..149, 28..85)
 bool inW1=(x>=10&&x<=73&&cy>=28&&cy<=85);
 bool inW2=(x>=86&&x<=149&&cy>=28&&cy<=85);
 if(inW1||inW2){
  // --- Multi-band parallax night world outside the moving train ---
  // Band 1: Night sky + moon + drifting clouds (slowest)
  int skyX=x+lf/6;
  float cl=sin(float(skyX)*.045)+.5*cos(float(skyX)*.09+float(cy)*.1);
  s=dither4(2.75-.38*smoothstep(0.,1.2,cl)-float(cy-28)*.01,p);

  // Moon visible in right window area (slow parallax)
  int moonX=124-((lf/18)%180);
  if(moonX<0)moonX+=180;
  vec2 mp=vec2(float(x-moonX),float(cy-40));
  if(length(mp)<11.)s=min(s,dither4(2.5-smoothstep(11.,4.,length(mp))*1.9,p));
  if(length(mp)<4.5)s=0;

  // Band 2: Distant coastal hills & bright moonlit bay water (slow-medium)
  int hillX=x+lf/2;
  int hillH=54+int(6.*sin(float(hillX)*.032)+3.*cos(float(hillX)*.075));
  if(cy>=hillH&&cy<67){
   s=(cy==hillH)?2:3;
  }
  // Moonlit coastal bay water (cy=67..76) with twinkling harbor lights along shore
  if(cy>=67&&cy<=76){
   s=dither4(1.35+float(cy-67)*.06+.15*sin(float(x+lf)*.18),p);
   if(cy==67&&((hillX%11)==0||(hillX%17)==3)){
    if((hash2(hillX/4,3)&3)!=0)s=0;
   }
   if(cy==69&&((hillX%11)==0))s=0; // Water reflection of harbor light
  }

  // Band 3: Upright silhouetted coastal pine trees sweeping past (medium-fast)
  int pineX=x+lf*2;
  int pt=pineX%12;
  int pSeed=hash2(pineX/12,7);
  int pTop=66+(pSeed%9);
  int pDy=cy-pTop;
  int pHalf=(pDy>=0)?min(5,pDy/2+((pDy%4)==3?1:0)): -1;
  if(pDy>=0&&abs(pt-6)<=pHalf)s=3;
  if(cy>=81)s=3;

  // Band 4: Utility poles & sagging catenary wires whipping past (fastest!)
  int wireX=x+lf*5;
  int wp=wireX%88;
  if(wp<3)s=3;
  int wireY=36+int(5.*sin(float(wp)/88.*3.14159));
  if(cy==wireY)s=2;

  // Outside diagonal rain streaks
  int rxx=(x+cy/2+lf*4)%19;
  int ryy=(cy-lf*3+hash2(x/19,2)*3)%21;
  if(rxx==0&&ryy>=0&&ryy<4)s=min(s,1);

  // Subtle ghost reflection of warm carriage ceiling lamp on window glass
  if(cy>=31&&cy<=35&&((x>=34&&x<=50)||(x>=110&&x<=126))){
   if(((x+cy)&1)==0)s=min(s,1);
  }

  // Clinging rain beads sliding down the window glass!
  for(int i=0;i<10;i++){
   int bx=(i<5)?(15+i*12+((hash2(i,9)&3))): (91+(i-5)*12+((hash2(i,4)&3)));
   int speed=1+(i&1);
   int by=29+((lf*speed/3+hash2(i,11)*2)%55);
   if(x==bx&&cy==by)s=0;             // Bright droplet highlight
   else if(x==bx&&cy==by+1)s=3;      // Dark droplet shadow
   else if(x==bx&&cy==by-1&&cy>28)s=1; // Wet streak trail
  }
 }else{
  // --- Carriage Interior Architecture ---
  // Window frames (2px dark recessed trim around both windows)
  bool fr1=(x>=8&&x<=75&&cy>=26&&cy<=87);
  bool fr2=(x>=84&&x<=151&&cy>=26&&cy<=87);
  if(fr1||fr2){
   bool outerF=(x==8||x==75||x==84||x==151||cy==26||cy==87);
   s=outerF?3:2;
  }

  // Center wood-paneled pillar between windows (x=76..83): tiny route map plaque
  if(x>=77&&x<=82&&cy>=42&&cy<=60){
   if(x==77||x==82||cy==42||cy==60)s=3;
   else s=((cy&3)==0)?2:0;
  }

  // Ceiling cove & warm lamps (cy = 0..25)
  if(cy<26){
   // Curved ceiling gradient
   s=dither4(2.1-float(cy)*.035,p);
   // Recessed ceiling tube lamps (x=24..58 and x=102..136, cy=4..9)
   if(cy>=4&&cy<=9&&((x>=24&&x<=58)||(x>=102&&x<=136))){
    s=(cy==4||cy==9)?2:0;
   }
   // Overhead chrome/wood luggage rack rail (cy=18..22)
   if(cy==18||cy==21)s=3;
   else if(cy==19||cy==20)s=((x%6)==0)?3:1;
   // Ceiling rib lines
   if(cy<18&&(x==8||x==75||x==84||x==151))s=3;
  }

  // Lower wall wainscoting & plush bench seat (cy = 88..144)
  if(cy>=88&&cy<95){
   s=(cy==88||cy==94)?3:2; // Wooden window sill
  }else if(cy>=95&&cy<124){
   // Plush Bayer-dithered green/olive carriage bench seat
   float seatG=(cy<110)?1.85+float(cy-95)*.04:2.25+float(cy-110)*.05;
   s=dither4(seatG,p);
   if(cy==110)s=3; // Seat cushion crease
   if(x==78||x==79||x==80||x==81)s=3; // Center armrest divider
   if(cy>=121)s=3; // Under-seat shadow
  }else if(cy>=124){
   // Tiled carriage floor with passing outside light pools!
   int tile=((x/12+cy/8)&1);
   float sweep=sin(float(x)*.04-tf*.07);
   float fl=tile==0?2.1:2.6;
   if(sweep>.45)fl-=.65;
   s=dither4(fl,p);
   if(cy==124)s=3;
  }
 }

 // 2. Three Swaying Hanging Hand-Straps (tsurikawa) across the ceiling!
 for(int i=0;i<3;i++){
  int ax=36+i*44;
  float ang=.24*sin(tf*.065+float(i)*.9)+.08*sin(tf*.14);
  // Strap cord from (ax, 19) down 16px
  for(int k=0;k<16;k++){
   int sx=ax+int(float(k)*ang);
   int sy=19+k+bump;
   if(abs(x-sx)<=0&&y==sy)s=3;
  }
  // Circular handle ring at bottom of strap
  int rx=ax+int(18.*ang);
  int ry=37+bump;
  float rd=length(vec2(float(x-rx),float(y-ry)));
  if(rd>=3.0&&rd<=5.0)s=(rd<3.9)?0:3;
 }

 // 3. Seated Lone Traveler on Left Bench (x=18..48, y=68..122), calm profile looking out
 int bob=((lf/24)&1);
 int ty=cy-bob;
 // Head & hair (centered around x=31, y=73)
 if(length(vec2(float(x-31),float(ty-73)))<6.2){
  s=(x>33&&ty>70&&ty<76)?1:3; // Subtle moonlit face profile!
 }
 // Coat & shoulders (y=79..114)
 if(ty>=79&&ty<=114){
  int wL=22-(ty-79)/6;
  int wR=39+(ty-79)/5;
  if(x>=wL&&x<=wR){
   s=(x>=wR-2&&ty<98)?2:3; // Window rim light on coat front
   if(ty>=81&&ty<=84&&x>=27&&x<=36)s=1; // Cozy scarf
  }
 }
 // Seated lap & legs (y=108..126)
 if(ty>=108&&ty<=120&&x>=24&&x<=48)s=(ty==108)?2:3;
 if(ty>=118&&ty<=130&&x>=40&&x<=48)s=3;
 // Glowing pocket DMG handheld resting in their lap (tiny bright screen glow!)
 if(x>=38&&x<=43&&ty>=103&&ty<=107){
  s=(x==38||x==43||ty==103||ty==107)?3:0;
 }
 // Suitcase on floor by their boots (x=52..66, y=114..128)
 if(x>=52&&x<=66&&cy>=114&&cy<=128){
  if(x==52||x==66||cy==114||cy==128)s=3;
  else if(cy==117)s=1;
  else s=2;
  if(x>=57&&x<=61&&cy==112)s=3;
 }

 return s;
}

// ============================================================================
// ACT III (f = 1920..2879): VIADUCT OVER THE STORM SEA
// ============================================================================
int sceneViaduct(int x,int y,int f,out bool invertBGP){
 int lf=f-1920;
 float tf=float(lf);
 ivec2 p=ivec2(x,y);
 invertBGP=false;

 // Periodic lightning cycle every 160 frames (strikes at phase 30..44)
 int lCycle=lf%160;
 int lNum=lf/160;
 bool boltOn=(lCycle>=30&&lCycle<=44);
 // Authentic DMG BGP register inversion on peak strike frames!
 if(lCycle==32||lCycle==33||lCycle==34||lCycle==38||lCycle==39)invertBGP=true;

 // 1. Turbulent Storm Sky (y = 0..108)
 float cl1=sin(float(x)*.05+tf*.05)+.6*cos(float(x)*.095-tf*.035+float(y)*.07);
 float cl2=cos(float(x)*.03-tf*.025+float(y)*.05);
 float sky=2.65-float(y)*.008-.55*smoothstep(-.1,1.3,cl1+cl2*.5);
 if(boltOn)sky-=.55; // Sky illuminates during strike
 int s=dither4(sky,p);

 // Jagged forked lightning bolt slicing down into the sea!
 if(boltOn&&y<102){
  int bx=38+((lNum*53)%84);
  int zig=int(7.*sin(float(y)*.18+float(lNum))+4.*cos(float(y)*.41));
  int dBolt=abs(x-(bx+zig));
  if(dBolt<=1)s=0;
  else if(dBolt<=3&&((x+y)&1)==0)s=1;
  // Secondary fork branch
  if(y>24&&y<64){
   int forkX=bx+zig+(y-24)/2;
   if(abs(x-forkX)<=0)s=0;
  }
 }

 // Distant horizon storm mist
 if(y>=76&&y<104){
  s=min(s,dither4(2.15-float(y-76)*.025,p));
 }

 // 2. Articulated 4-Car Pocket Train Crossing the Viaduct (y = 38..54)
 // Smooth continuous traversal across the 160px bridge (period 240px)
 int headX=((lf/2+145)%240)-20;
 // Headlight cone beaming ahead of locomotive
 if(x>headX&&x<headX+44&&y>=42&&y<56){
  float dx=float(x-headX);
  float dy=abs(float(y-48));
  if(dy<2.+dx*.18){
   s=min(s,dither4(2.2-(1.-dx/44.)*1.9,p));
  }
 }
 // Billowing dithered steam/smoke puffs trailing behind the locomotive!
 for(int i=0;i<7;i++){
  int px=headX-8-i*12-((lf/3)&7);
  int py=35-i*2-int(2.5*sin(tf*.08+float(i)));
  float rad=3.5+float(i)*.95;
  float d=length(vec2(float(x-px),float(y-py)));
  if(d<rad){
   float smoke=0.6+float(i)*.26+(d/rad)*1.1;
   s=min(s,dither4(smoke,p));
  }
 }
 // Locomotive + 3 passenger cars (total length ~124px)
 int relX=headX-x;
 if(relX>=0&&relX<126&&y>=40&&y<=53){
  if(relX<26){
   // Steam/commuter locomotive
   bool stack=(relX>=4&&relX<=8&&y>=40&&y<=43);
   bool boiler=(relX>=2&&relX<=16&&y>=44&&y<=52);
   bool cab=(relX>=16&&relX<=25&&y>=42&&y<=52);
   if(stack||boiler||cab){
    s=(y==44||y==42)?2:3;
    if(cab&&relX>=18&&relX<=23&&y>=44&&y<=47)s=0; // Cab window
    if(relX==2&&y>=46&&y<=48)s=0;                 // Headlight
   }
  }else{
   // 3 passenger cars (each 30px + 3px gap)
   int cx=(relX-28)%33;
   if(cx<30&&y>=42&&y<=52){
    s=(y==42)?1:((y==52)?3:2);
    // Glowing bright passenger windows!
    if(cx>=3&&cx<=26&&y>=45&&y<=48&&((cx-3)%6)<4)s=0;
   }else if(y>=46&&y<=50){
    s=3; // Coupler
   }
  }
  if(y==53&&(relX%5)<3)s=3; // Wheels
 }

 // 3. Tall Stone Arched Viaduct (y = 54..118)
 if(y>=54&&y<=118){
  // Track parapet & stone cornice (y = 54..61)
  if(y<=61){
   if(y==54||y==58||y==61)s=3;
   else if(y==55)s=((x&3)==0)?3:1; // Parapet battlements
   else s=((x%8)==0)?3:2;          // Ashlar masonry blocks
  }else{
   // 5 Monumental Semicircular Arches (period 32px, pier width 8px, arch radius 12px)
   int ax=x%32;
   int acx=ax-16; // -16..15
   int ay=y-76;
   bool inArchVoid=false;
   if(y>=76&&abs(acx)<12)inArchVoid=true;
   else if(y>=64&&y<76){
    if(acx*acx+ay*ay<144)inArchVoid=true;
   }
   if(!inArchVoid){
    // Stone masonry texture with keystone ring around arch rim
    float distRim=abs(sqrt(float(acx*acx+ay*ay))-12.5);
    if(y<76&&distRim<2.2)s=(((x+y)&1)==0)?1:2;
    else{
     // 8x4 staggered stone bricks
     int brickRow=(y-62)/4;
     int bx=(x+(brickRow&1)*4)%8;
     bool mortar=(bx==0)||((y-62)%4==0);
     s=mortar?3:((abs(acx)>13)?2:1);
     if(abs(acx)==12&&y>=76)s=3; // Pier inner edge shadow
    }
   }
  }
 }

 // 4. Crashing Dithered Storm Ocean Waves (y = 96..144)
 // 3 parallax wave layers with bright foam crests & pier spray plumes
 float w1=102.+4.5*sin(float(x)*.075+tf*.09)+2.5*cos(float(x)*.16-tf*.13);
 float w2=113.+5.5*sin(float(x)*.06-tf*.11+1.3)+3.0*sin(float(x)*.13+tf*.08);
 float w3=126.+6.0*sin(float(x)*.05+tf*.14+2.6)+2.5*cos(float(x)*.11-tf*.10);

 if(float(y)>=w1){
  float d1=float(y)-w1;
  s=(d1<2.2)?0:dither4(1.4+d1*.09,p);
 }
 // Spray plumes exploding upward against viaduct piers (x % 32 near 0)!
 int pierDist=min(x%32,32-(x%32));
 if(pierDist<7&&y>=82&&y<=112){
  float spH=94.+6.*sin(tf*.16+float(x/32)*2.1);
  if(float(y)>=spH){
   float sp=float(pierDist)/7.+max(0.,(spH+14.-float(y))/14.)*.5;
   if(sp<0.95&&((hash2(x+lf/2,y)&3)!=0))s=min(s,dither4(sp*2.0,p));
  }
 }
 if(float(y)>=w2){
  float d2=float(y)-w2;
  s=(d2<2.4)?0:dither4(1.6+d2*.10,p);
 }
 if(float(y)>=w3){
  float d3=float(y)-w3;
  s=(d3<2.6)?0:dither4(1.8+d3*.11,p);
 }

 // 5. Driving Diagonal Storm Rain
 int rx=(x+y/2+lf*3)%15;
 int ry=(y-lf*4+hash2(x/15,3)*3)%19;
 if(rx==0&&ry>=0&&ry<5)s=(s>=2)?1:0;

 return s;
}

// ============================================================================
// ACT IV (f = 2880..3839): DAWN TUNNEL & ARRIVAL
// ============================================================================
int sceneDawn(int x,int y,int f){
 int lf=f-2880;
 float tf=float(lf);
 ivec2 p=ivec2(x,y);

 // 1. Glowing Olive Sunrise Sky (y = 0..92)
 // Sun rises gently over the valley horizon
 float sunX=114.;
 float sunY=64.-min(14.,tf*.028);
 vec2 sp=vec2(float(x)-sunX,float(y)-sunY);
 float sd=length(sp);

 // Concentric sunrise glow + subtle radial sunbeams
 float ang=atan(sp.y,sp.x);
 float rays=.18*sin(ang*10.+tf*.015)*smoothstep(48.,14.,sd);
 float skyVal=clamp(sd*.026-.15-rays,0.,2.25);
 int s=dither4(skyVal,p);
 if(sd<11.5)s=0; // Crisp radiant olive sun disk

 // Soft drifting morning clouds
 if(y>=10&&y<=42){
  float cx=float(x)+tf*.04;
  float cl=sin(cx*.055)*cos(float(y)*.18+1.2);
  if(cl>.52)s=min(s,dither4(.55,p));
 }

 // 4 Tiny Animated Morning Birds flapping across the dawn sky!
 for(int i=0;i<4;i++){
  int bx=76+i*14+int(tf*.09+float(i*7))%90-30;
  int by=22+i*5+int(2.5*sin(tf*.08+float(i*1.7)));
  int flap=((lf/10+i)&1);
  if(abs(x-bx)<=2){
   int wy=by+(abs(x-bx)==2?(flap==0?-1:1):0);
   if(y==wy)s=3;
  }
 }

 // 2. Layered Misty Mountains (far -> mid -> near)
 int farM=58+int(9.*sin(float(x)*.032+0.6)+4.*cos(float(x)*.07));
 if(y>=farM&&y<92){
  float mist=smoothstep(float(farM),86.,float(y));
  s=dither4(mix(1.7,0.8,mist),p);
 }
 int midM=68+int(7.*sin(float(x)*.048+2.1)+3.*cos(float(x)*.11));
 if(y>=midM&&y<92){
  float mist=smoothstep(float(midM),88.,float(y));
  s=dither4(mix(2.35,1.25,mist),p);
 }

 // 3. Elevated Railway Embankment (y = 84..91) & Pocket Train Emerging from Tunnel!
 // Train glides out of tunnel (x=28) to peaceful halt at x=126 by lf=520
 float emT=clamp(tf/500.,0.,1.);
 float easeEm=1.-pow(1.-emT,2.1);
 int trainHead=int(mix(32.,128.,easeEm));

 // Embankment masonry wall
 if(y>=84&&y<=91){
  s=(y==84)?3:((y==85)?1:dither4(2.2+float(y-85)*.12,p));
  if((x%8)==0&&y>85)s=3;
 }

 // Pocket train emerging onto the embankment (clipped behind tunnel mouth x < 28)
 int relX=trainHead-x;
 if(x>=26&&relX>=0&&relX<96&&y>=72&&y<=84){
  int cx=relX%32;
  if(cx<30){
   s=(y==72)?1:((y==83||y==84)?3:2);
   // Bright glowing passenger windows
   if(cx>=3&&cx<=26&&y>=75&&y<=79&&((cx-3)%6)<4)s=0;
   // Locomotive headlight
   if(relX<=2&&y>=78&&y<=80)s=0;
  }else if(y>=76&&y<=82){
   s=3;
  }
 }

 // Quiet rural arrival platform shelter on far right (x = 134..159, y = 70..86)
 if(x>=134&&y>=70&&y<=86){
  if(y==70||y==71)s=3; // Shelter roof
  else if((x==138||x==154)&&y>=72&&y<=85)s=3; // Posts
  else if(y==84||y==85)s=2; // Platform slab
 }

 // 4. Mountain Hillside & Stone Tunnel Portal on Left (x = 0..46, natural sloped crest)
 int hillTop=30+(x*7)/10+int(2.5*sin(float(x)*.28));
 if(x<48&&y>=hillTop&&y<=91){
  // Pine-covered dark hillside with natural jagged treeline crest
  s=(y<=hillTop+2)?3:dither4(2.65-float(48-x)*.008,p);
  if(((x+y*2)%7)==0&&y<72)s=3;
 }
 // Arched Stone Tunnel Portal (centered at x=26, y=68..86)
 if(x>=14&&x<=36&&y>=64&&y<=86){
  int dx=x-25;
  int dy=y-75;
  bool inMouth=(y>=75&&abs(dx)<=7)||(y<75&&(dx*dx+dy*dy)<=49);
  bool inRing=(y>=75&&abs(dx)<=10)||(y<75&&(dx*dx+dy*dy)<=100);
  if(inMouth&&x<28)s=3; // Deep dark tunnel interior
  else if(inRing&&!inMouth){
   s=(((x+y)&1)==0)?1:2; // Stone arch voussoirs
   if(abs(dx)==10||y==65)s=3;
  }
 }

 // 5. Flooded Rice Paddies & Clearing Morning Mist (y = 92..144)
 if(y>=92){
  // Perspective terraced rice paddies reflecting the glowing olive sunrise!
  float py=float(y-92);
  float shimmer=.14*sin(float(x)*.28+tf*.06)*cos(py*.6);
  // Sun reflection column across the flooded paddies
  float sunRef=exp(-pow((float(x)-sunX)/(10.+py*.55),2.));
  float water=1.55-sunRef*1.45+py*.012+shimmer;
  s=dither4(water,p);

  // Horizontal perspective bund lines separating paddy terraces
  int rowH=(y<100)?4:((y<112)?6:((y<128)?8:10));
  if(y==92||y==97||y==104||y==113||y==124||y==137)s=3;
  // Perspective diagonal paddy dividers radiating from horizon center
  int divSpace=18+(y-92)/2;
  int pxShift=(x-80);
  if(abs(pxShift)%divSpace==0&&y>92)s=2;

  // Soft clearing morning mist ribbons drifting gently over the fields
  float mistBand=sin(float(x)*.045-tf*.025)+.6*cos(float(y)*.32);
  if(y>=94&&y<=110&&mistBand>0.95)s=min(s,dither4(1.45-mistBand*.85,p));
 }

 // 6. Classic DMG-01 Finale Title Card (lf = 300..900)
 if(lf>=300&&lf<=900){
  drawBox(x,y,5,112,154,141,s);
  drawDotMatrix(x,y,40,117,3,1,s);
  drawSpecLine(x,y,13,129,3,s);
 }
 return s;
}

void main(){
 int f=clamp(frame,0,3839);
 int x=int(floor(gl_FragCoord.x));
 int y=int(floor(gl_FragCoord.y));

 int shade=0;
 bool invertBGP=false;

 // Dispatch 4 acts (16s = 960 frames each)
 if(f<960)       shade=sceneStation(x,y,f);
 else if(f<1920) shade=sceneCarriage(x,y,f);
 else if(f<2880) shade=sceneViaduct(x,y,f,invertBGP);
 else            shade=sceneDawn(x,y,f);

 // Authentic DMG BGP palette inversion during Act III lightning flashes
 if(invertBGP)shade=3-shade;

 // Authentic DMG 4-step BGP register fade-in (0..47) and power-off fade-out (3792..3839).
 // Frames 0..7 and 3832..3839 are pure black (#000000) for clean fade endpoints.
 int fadeStep=0;
 if(f<8||f>=3832){
  fadeStep=4; // Power off: pure black #000000
 }else if(f<44){
  fadeStep=3-((f-8)/12); // 8..19->3, 20..31->2, 32..43->1
 }else if(f>=3796){
  fadeStep=1+((f-3796)/12); // 3796..3807->1, 3808..3819->2, 3820..3831->3
 }else{
  // Crisp 9-frame DMG BGP dip to darkest olive (#0F380F) at act boundaries (960, 1920, 2880)
  int dm=min(abs(f-960),min(abs(f-1920),abs(f-2880)));
  if(dm<9)fadeStep=3-(dm/3);
 }

 if(fadeStep>=4){
  color=vec4(0.,0.,0.,1.);
 }else{
  int outShade=clamp(shade+fadeStep,0,3);
  color=vec4(dmgPal[outShade],1.);
 }
}
