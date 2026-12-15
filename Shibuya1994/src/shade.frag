layout(location=0)uniform int frame;
out vec4 color;

#define V vec2
#define S smoothstep

const float PI=3.14159265;
float t=float(frame)/60.;
V p=floor(gl_FragCoord.xy);
ivec2 ip=ivec2(p);
float x=p.x,y=p.y;
int ci=0;

// Strict NEC PC-9801 16-color palette from 12-bit RGB (4,096 colors: 4 bits/channel).
#define C12(r,g,b) (((r)<<8)|((g)<<4)|(b))
const int PAL[16]=int[16](
 C12(0,0,0),    // 0: Black (1px linework, deep shadow)
 C12(1,1,3),    // 1: Midnight Indigo
 C12(2,2,5),    // 2: Dusk Navy
 C12(3,4,7),    // 3: Cool Steel Blue
 C12(5,7,10),   // 4: Misty Slate-Cyan
 C12(2,9,12),   // 5: Neon Teal-Cyan
 C12(6,13,15),  // 6: Electric Ice Cyan
 C12(13,14,15), // 7: Porcelain White
 C12(3,1,1),    // 8: Dark Mahogany / Espresso
 C12(6,3,2),    // 9: Warm Walnut Wood
 C12(10,5,2),   // 10: Deep Amber / Brass
 C12(14,8,3),   // 11: Kissaten Amber-Orange
 C12(15,13,7),  // 12: Incandescent Cream-Gold
 C12(9,2,5),    // 13: Deep Neon Crimson
 C12(15,4,8),   // 14: Hot Shibuya Neon Pink
 C12(5,12,5)    // 15: JR Yamanote Chartreuse-Green
);

float sat(float v){return clamp(v,0.,1.);}
float hash(float n){n=fract(n*.1031);n*=n+33.33;return fract(n*(n+n));}
float rnd(V q){vec3 a=fract(q.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}

// 4x4 Bayer matrix for authentic PC-9801 fine pixel dithering.
const int B4[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
float bayer(ivec2 q){return (float(B4[((q.y&3)<<2)|(q.x&3)])+.5)/16.;}
int dmix(int a,int b,float f,ivec2 q){return sat(f)>bayer(q)?b:a;}
int ditherRamp(int a,int b,int c,int d,float v,ivec2 q){
 float f=sat(v)*3.;
 if(f<1.)return dmix(a,b,f,q);
 if(f<2.)return dmix(b,c,f-1.,q);
 return dmix(c,d,f-2.,q);
}

// 5x7 crisp PC-98 bitmap font: 0-9 (0..9), A-Z (10..35), ' '(36), ':'(37), '-'(38), '·'(39), '.'(40)
const int FONT[205]=int[205](
 62,81,73,69,62, 0,66,127,64,0, 66,97,81,73,70, 33,65,69,75,49, 24,20,18,127,16,
 39,69,69,69,57, 60,74,73,73,48, 1,113,9,5,3, 54,73,73,73,54, 6,73,73,41,30,
 126,9,9,9,126, 127,73,73,73,54, 62,65,65,65,34, 127,65,65,34,28, 127,73,73,73,65,
 127,9,9,9,1, 62,65,73,73,58, 127,8,8,8,127, 0,65,127,65,0, 32,64,65,63,1,
 127,8,20,34,65, 127,64,64,64,64, 127,2,12,2,127, 127,4,8,16,127, 62,65,65,65,62,
 127,9,9,9,6, 62,65,81,33,94, 127,9,25,41,70, 70,73,73,73,49, 1,1,127,1,1,
 63,64,64,64,63, 31,32,64,32,31, 63,64,56,64,63, 99,20,8,20,99, 7,8,112,8,7,
 97,81,73,69,67,
 0,0,0,0,0, 0,0,20,0,0, 8,8,8,8,8, 0,0,8,0,0, 0,0,64,0,0
);
bool glyph(ivec2 u,int n){
 if(u.x<0||u.x>=5||u.y<0||u.y>=7||n<0||n>40)return false;
 return ((FONT[5*n+u.x]>>u.y)&1)!=0;
}
void drawStr(ivec2 o,int sc,int[40] s,int len,int fg,int sh){
 ivec2 d=ip-o;
 if(d.y<0||d.y>=7*sc+sc||d.x<0||d.x>=len*6*sc+sc)return;
 ivec2 ds=d-ivec2(sc,sc);
 int idx=ds.x/(6*sc);
 if(ds.x>=0&&ds.y>=0&&idx<len&&glyph((ds-ivec2(idx*6*sc,0))/sc,s[idx]))ci=sh;
 idx=d.x/(6*sc);
 if(d.x>=0&&d.y>=0&&idx<len&&glyph((d-ivec2(idx*6*sc,0))/sc,s[idx]))ci=fg;
}

// Procedural geometric vertical katakana/kanji pixel strokes for Shibuya neon signs.
bool neonGlyph(ivec2 lp,float seed){
 if(lp.x<1||lp.x>8||lp.y<1||lp.y>9)return false;
 float h1=hash(seed*13.7+1.3),h2=hash(seed*29.1+4.7),h3=hash(seed*43.3+9.1);
 bool on=false;
 if(h1>.25&&lp.y==2&&lp.x>=2&&lp.x<=7)on=true;
 if(h2>.35&&lp.y==5&&lp.x>=2&&lp.x<=7)on=true;
 if(h3>.4&&lp.y==8&&lp.x>=2&&lp.x<=7)on=true;
 if(h1>.45&&lp.x==5&&lp.y>=2&&lp.y<=8)on=true;
 if(h2>.55&&lp.x==2&&lp.y>=2&&lp.y<=7)on=true;
 if(h3>.5&&lp.x==7&&lp.y>=2&&lp.y<=8)on=true;
 if(h1<.35&&abs((lp.x-2)-(lp.y-3))==0&&lp.y>=3&&lp.y<=7)on=true;
 return on;
}

// Draw a vertical glowing Shibuya neon sign with 1px dark border and kanji-style strokes.
void drawNeonSign(int sx,int sy,int sw,int sh,int bg,int fg,int hi,float seed,float lt){
 if(ip.x<sx-3||ip.x>sx+sw+3||ip.y<sy-3||ip.y>sy+sh+3)return;
 float flick=sin(lt*7.3+seed*19.)>.96?.55:1.;
 // Outer dithered neon halo
 if(ip.x<sx||ip.x>=sx+sw||ip.y<sy||ip.y>=sy+sh){
  int dx=max(sx-ip.x,ip.x-(sx+sw-1)),dy=max(sy-ip.y,ip.y-(sy+sh-1));
  float g=(1.-float(max(dx,dy))/4.)*.48*flick;
  if(g>bayer(ip))ci=bg;
  return;
 }
 // 1px dark outer frame
 if(ip.x==sx||ip.x==sx+sw-1||ip.y==sy||ip.y==sy+sh-1){ci=0;return;}
 // Inner bright border
 if(ip.x==sx+1||ip.x==sx+sw-2||ip.y==sy+1||ip.y==sy+sh-2){ci=flick>.8?fg:bg;return;}
 ci=dmix(0,bg,.55,ip);
 ivec2 lp=ivec2((ip.x-sx-2)*10/max(sw-4,1),(ip.y-sy-2)%12);
 int cell=(ip.y-sy-2)/12;
 if(neonGlyph(lp,seed+float(cell)*3.17))ci=flick>.8?hi:fg;
}

// Classic PC-9801 double-line bordered UI frame.
void drawPC98Box(int bx,int by,int bw,int bh){
 if(ip.x<bx||ip.x>=bx+bw||ip.y<by||ip.y>=by+bh)return;
 int lx=ip.x-bx,ly=ip.y-by;
 if(lx==0||lx==bw-1||ly==0||ly==bh-1){ci=0;return;}
 if(lx==1||lx==bw-2||ly==1||ly==bh-2){ci=6;return;}
 if(lx==2||lx==bw-3||ly==2||ly==bh-3){ci=0;return;}
 if(lx==3||lx==bw-4||ly==3||ly==bh-4){ci=7;return;}
 // Subtle dithered translucent midnight-indigo panel
 ci=dmix(1,2,.45,ip);
 if((lx==5||lx==bw-6)&&(ly==5||ly==bh-6))ci=12;
}

// Slanting rain streaks overlay.
void drawRain(float lt,float density,int colDim,int colBright){
 for(int layer=0;layer<2;layer++){
  float spd=layer==0?290.:195.;
  float dx=layer==0?-.24:-.18;
  float colW=layer==0?14.:22.;
  float rx=x-y*dx+float(layer)*7.3;
  float col=floor(rx/colW);
  float h=hash(col*17.3+float(layer)*51.7);
  if(h>density)continue;
  float fx=fract(rx/colW)*colW;
  float cx=2.+hash(col*9.1+float(layer)*3.7)*(colW-4.);
  if(abs(fx-cx)<.62){
   float period=78.+hash(col*31.1)*65.;
   float ry=mod(y-lt*spd-h*220.,period);
   float len=layer==0?15.:10.;
   if(ry<len){
    ci=(ry>len-4.&&layer==0)?colBright:colDim;
   }
  }
 }
}

// Shared distant Shibuya night skyline (used in Acts II, III, IV).
void drawNightSkyline(int horizon,float lt,float glowBoost){
 // Deep dusk-to-midnight indigo gradient with subtle pink/cyan city horizon glow
 float v=sat(y/float(horizon));
 ci=ditherRamp(1,1,2,3,v*1.05,ip);
 if(y>float(horizon-56)){
  float hz=sat((y-float(horizon-56))/56.);
  int hc=(abs(x-320.)<180.)?13:5;
  if(hz*.32*glowBoost>bayer(ip))ci=hc;
 }
 // Far silhouette layer
 float col1=floor((x+14.)/28.);
 float bh1=48.+hash(col1*7.3)*82.;
 if(y>=float(horizon)-bh1&&y<float(horizon)){
  ci=dmix(1,2,.35,ip);
  // Sparse tiny distant office windows
  int wx=int(mod(x+14.,28.)),wy=int(y)-(horizon-int(bh1));
  if(wx>3&&wx<24&&(wx%5)<2&&(wy%7)<3&&wy>4){
   float wh=hash(col1*41.+floor(float(wx)/5.)*7.+floor(float(wy)/7.)*13.);
   if(wh>.74)ci=wh>.88?11:4;
  }
  // Blinking red aviation beacon on tallest towers
  if(bh1>112.&&abs(mod(x+14.,28.)-14.)<1.5&&y<float(horizon)-bh1+3.){
   ci=sin(lt*2.6+col1)>.1?14:13;
  }
 }
 // Closer dark building silhouettes with vertical neon accents
 float col2=floor(x/48.);
 float bh2=34.+hash(col2*13.9+2.1)*78.;
 int bx=int(mod(x,48.));
 if(y>=float(horizon)-bh2&&y<float(horizon)){
  if(bx==0||bx==47||int(y)==horizon-int(bh2)){ci=0;}
  else{
   ci=1;
   int wy=int(y)-(horizon-int(bh2));
   if(bx>5&&bx<42&&(bx%7)<3&&(wy%9)<4&&wy>6){
    float wh=hash(col2*53.+floor(float(bx)/7.)*11.+floor(float(wy)/9.)*19.);
    if(wh>.66)ci=wh>.88?12:(wh>.78?11:5);
   }
   // Vertical neon sign strip on side of building
   if(bx>=40&&bx<=44&&wy>10&&wy<int(bh2)-10&&hash(col2*5.7)>.38){
    float nh=hash(col2*19.3);
    int nc=nh>.66?14:(nh>.33?6:11);
    if((wy%6)<4)ci=nc;
   }
  }
 }
}

// Porcelain coffee cup + saucer + rising steam (reused & scaled in Acts II, III, IV).
void drawCoffeeCup(V c,float sc,float lt,float warmL,float cyanR){
 V d=(p-c)/sc;
 // Rising curling steam wisps above the cup
 if(d.y<-12.&&d.y>-82.&&abs(d.x)<26.){
  for(int i=0;i<3;i++){
   float fi=float(i)-1.;
   float phase=lt*(1.35+float(i)*.22)+fi*2.1;
   float sx=fi*7.5+sin(d.y*.11+phase)*5.5;
   float w=2.8+sat((-d.y-12.)/65.)*4.2;
   float dist=abs(d.x-sx)/w;
   float fade=sat((-d.y-12.)/14.)*sat((82.+d.y)/34.);
   float dens=(1.-dist*dist)*fade*.55;
   if(dens>bayer(ip))ci=dens>.32?7:12;
  }
 }
 // Cast shadow on counter under saucer
 V ds=V(d.x-5.,d.y-19.);
 if(length(ds*V(1.,3.2))<35.&&d.y>11.){
  if(.72>bayer(ip))ci=0;
 }
 // Saucer (1px dark outline + shaded porcelain)
 V sa=V(d.x,d.y-16.);
 float sr=length(sa*V(1.,3.4));
 if(sr<32.){
  if(sr>30.2){ci=0;}
  else if(sr>26.){ci=dmix(4,7,sat(.6-d.x/50.),ip);}
  else{ci=dmix(3,4,sat(.5-d.x/40.),ip);}
  if(length(V(d.x,d.y-15.)*V(1.,3.5))<17.)ci=dmix(2,3,.4,ip);
 }
 // Cup handle on the right
 V hd=V(d.x-21.,d.y+1.);
 float hr=length(hd*V(1.15,.92));
 if(d.x>15.&&hr<11.&&hr>6.){
  if(hr>9.6||hr<7.2)ci=0;
  else ci=d.y<1.?7:4;
 }
 // Cup body (tapered porcelain cylinder)
 float halfW=mix(15.5,20.5,sat((-d.y+15.)/31.));
 if(d.y>=-16.&&d.y<=15.&&abs(d.x)<=halfW+1.2){
  float botY=15.-sqrt(max(0.,1.-pow(d.x/16.,2.)))*-2.5;
  if(d.y<=botY){
   bool edge=abs(d.x)>halfW-.9||abs(d.y-botY)<1.1;
   if(edge){ci=0;}
   else{
    float nx=d.x/halfW;
    // Warm amber light from left, cool cyan reflection on right
    float wL=sat(.55-nx*.85)*warmL;
    float cR=sat(nx-.35)*cyanR;
    if(cR>.25)ci=dmix(4,6,cR,ip);
    else if(wL>.55)ci=dmix(7,12,(wL-.55)*1.8,ip);
    else ci=ditherRamp(3,4,7,12,sat(.55-nx*.55),ip);
    // Glossy vertical specular strip
    if(nx>-.52&&nx<-.34&&d.y>-11.&&d.y<10.)ci=7;
   }
  }
 }
 // Cup top rim & dark espresso surface
 V rim=V(d.x,d.y+15.5);
 float rr=length(rim*V(1.,3.4));
 if(rr<21.2){
  if(rr>19.8){ci=0;}
  else if(rr>17.4){ci=d.x<2.?7:12;}
  else{
   // Dark glossy espresso with subtle warm crema ring
   ci=rr>14.5?9:8;
   if(d.x<-4.&&d.x>-12.&&abs(d.y+16.)<1.6)ci=11;
  }
 }
}

// Vintage turntable with spinning vinyl record (reused in Acts II and IV).
void drawTurntable(V c,float sc,float lt){
 V d=(p-c)/sc;
 // Wooden plinth
 if(d.x>=-66.&&d.x<=66.&&d.y>=-34.&&d.y<=34.){
  // Outer 1px black border + beveled mahogany top
  if(abs(d.x)>64.8||abs(d.y)>32.8){ci=0;}
  else if(d.y>22.){
   // Front wooden face of plinth
   ci=d.y>23.2?dmix(0,8,.65,ip):0;
   // Glowing green power LED + amber strobe dot
   if(length(d-V(-54.,28.))<2.2)ci=15;
   if(length(d-V(-45.,28.))<1.8)ci=11;
  }else{
   ci=dmix(8,9,sat(.65-d.y/55.+sin(d.x*.15)*.12),ip);
   if(d.y<-31.||d.x<-63.)ci=10;
  }
 }
 // Brushed metal platter & spinning vinyl record (perspective ellipse)
 V vd=V(d.x+8.,d.y+4.);
 float r=length(vd*V(1.,2.15));
 if(r<46.){
  if(r>44.6){ci=0;}
  else if(r>41.5){ci=dmix(3,4,sat(.5-vd.x/60.),ip);} // aluminum rim
  else if(r>14.){
   // Black vinyl with fine concentric grooves and rotating specular sheen
   float ang=atan(vd.y*2.15,vd.x);
   float sheen=pow(max(0.,cos(ang*2.-lt*2.4-.9)),5.);
   float groove=sin(r*2.6)*.5+.5;
   if(sheen>.58)ci=dmix(4,6,(sheen-.58)*2.4,ip);
   else if(sheen>.24)ci=dmix(2,4,(sheen-.24)*2.8,ip);
   else ci=groove>.65?1:0;
   // Warm lamp specular glinting on left grooves
   if(vd.x<-14.&&abs(vd.y)<4.&&sheen>.2)ci=12;
  }else if(r>2.6){
   // Spinning crimson & amber record label
   float ang=atan(vd.y*2.15,vd.x)-lt*3.2;
   ci=r>13.?0:(sin(ang*2.)>.35?14:13);
   if(r<8.5&&r>6.5)ci=12;
  }else{
   ci=7; // chrome spindle
  }
 }
 // Chrome tonearm assembly on the right
 V piv=V(48.,-16.);
 if(length((d-piv)*V(1.,1.6))<8.5){
  float pr=length((d-piv)*V(1.,1.6));
  ci=pr>7.3?0:(pr>4.?4:7);
 }
 // Tonearm rod from pivot (48,-16) to headshell (24,10)
 V a0=V(48.,-16.),a1=V(24.,10.);
 V pa=d-a0,ba=a1-a0;
 float h=sat(dot(pa,ba)/dot(ba,ba));
 float td=length(pa-ba*h);
 if(td<2.4){ci=td>1.3?0:7;}
 // Headshell resting on record
 if(abs(d.x-22.5)<3.5&&abs(d.y-11.5)<2.4)ci=abs(d.x-22.5)>2.5?0:11;
}

// Hanging brass/amber pendant lamp with Bayer-dithered warm light cone.
void drawPendantLamp(float lx,float ly,float scale,float lt){
 // Cord from ceiling
 if(abs(x-lx)<1.5&&y<ly){ci=0;return;}
 // Lamp shade silhouette (flared bell dome)
 float dy=y-ly;
 if(dy>=0.&&dy<=28.*scale){
  float w=mix(9.,38.,pow(dy/(28.*scale),.72))*scale;
  float dx=abs(x-lx);
  if(dx<=w+1.2){
   if(dx>w-.8||dy<1.2){ci=0;}
   else{
    float nx=(x-lx)/w;
    ci=ditherRamp(8,9,10,11,sat(.68-nx*.55),ip);
    if(nx>-.45&&nx<-.25)ci=12;
   }
  }
 }
 // Glowing underside opening & incandescent bulb
 V bu=V((x-lx)/scale,(y-(ly+28.*scale))/scale);
 float br=length(bu*V(1.,3.6));
 if(br<38.){
  if(br>36.5)ci=0;
  else if(br<14.)ci=7;
  else if(br<26.)ci=dmix(11,12,sat(1.-(br-14.)/12.),ip);
  else ci=dmix(10,11,sat(1.-(br-26.)/12.),ip);
 }
}

// =========================================================================
// ACT I — RAINY SCRAMBLE (0-18s, frames 0..1079)
// =========================================================================
void actScramble(float lt){
 // 1. Twilight sky with rainy neon mist
 float skyV=sat(y/224.);
 ci=ditherRamp(1,2,3,4,skyV*.85,ip);
 // Soft neon horizon glow
 if(y>115.&&y<228.){
  float g=sat((y-115.)/113.)*.45;
  int gc=x<260.?13:(x<440.?5:13);
  if(g>bayer(ip))ci=gc;
 }

 // 2. Far Shibuya skyline silhouettes
 float colF=floor(x/32.);
 float bhF=65.+hash(colF*11.7)*110.;
 if(y>=224.-bhF&&y<224.){
  ci=dmix(1,2,.4,ip);
  int lx=int(mod(x,32.)),ly=int(y)-(224-int(bhF));
  if(lx>3&&lx<28&&(lx%6)<2&&(ly%8)<3&&ly>6){
   float wh=hash(colF*37.+floor(float(lx)/6.)*9.+floor(float(ly)/8.)*17.);
   if(wh>.70)ci=wh>.88?11:4;
  }
  if(bhF>150.&&abs(mod(x,32.)-16.)<1.5&&y<224.-bhF+3.)ci=sin(lt*3.2+colF)>0.?14:13;
 }

 // 3. Iconic cylindrical "109" Shibuya Tower (x: 216..292, y: 40..224)
 if(x>=216.&&x<=292.&&y>=40.&&y<224.){
  float nx=(x-254.)/38.;
  float arch=40.+nx*nx*9.;
  if(y>=arch){
   if(x==216.||x==292.||abs(y-arch)<1.2){ci=0;}
   else{
    ci=ditherRamp(1,2,3,4,sat(.58-nx*.52),ip);
    // Horizontal floor bands & vertical window ribs
    int fy=int(y-arch);
    if(fy%14==0)ci=1;
    if(fy>32&&fy<175&&(fy%14)>3&&(fy%14)<10&&(int(x)%9)<5){
     float wh=hash(floor(x/9.)*13.+floor(y/14.)*29.);
     ci=wh>.45?(wh>.8?12:5):2;
    }
    // Glowing neon crown ring
    if(fy>=4&&fy<=10)ci=dmix(13,14,sat(.8-abs(nx)),ip);
    // Crisp "109" sign on upper facade
    int s109[40];s109[0]=1;s109[1]=0;s109[2]=9;
    drawStr(ivec2(236,57),2,s109,3,7,0);
   }
  }
 }

 // 4. Flanking mid-ground skyscrapers
 // Left block (0..198)
 if(x<198.&&y>=78.&&y<224.){
  if(x==197.||y==78.)ci=0;
  else{
   ci=dmix(1,2,.3,ip);
   int wx=int(x),wy=int(y-78.);
   if(wx>8&&wx<188&&(wx%10)<5&&(wy%12)<5&&wy>8){
    float wh=hash(floor(x/10.)*23.+floor(y/12.)*17.);
    if(wh>.52)ci=wh>.82?11:(wh>.68?6:3);
   }
  }
 }
 // Center-right block (304..438)
 if(x>=304.&&x<=438.&&y>=74.&&y<224.){
  if(x==304.||x==438.||y==74.)ci=0;
  else{
   ci=dmix(1,2,.45,ip);
   int wx=int(x-304.),wy=int(y-74.);
   if(wx>8&&wx<126&&(wx%11)<5&&(wy%12)<5&&wy>8){
    float wh=hash(floor(x/11.)*19.+floor(y/12.)*31.);
    if(wh>.55)ci=wh>.84?12:(wh>.7?11:4);
   }
  }
 }
 // Right Shibuya crossing building with giant video billboard (446..640)
 if(x>=446.&&y>=48.&&y<224.){
  if(x==446.||y==48.)ci=0;
  else{
   ci=dmix(1,2,.35,ip);
   // Giant animated corner screen (x: 458..572, y: 74..144)
   if(x>=458.&&x<=572.&&y>=74.&&y<=144.){
    if(x==458.||x==572.||y==74.||y==144.)ci=0;
    else if(x==459.||x==571.||y==75.||y==143.)ci=6;
    else{
     float sx=(x-460.)/110.,sy=(y-76.)/66.;
     float wave=sin(sx*9.+lt*2.5)*.22+.5;
     ci=sy>wave?dmix(5,6,sat((sy-wave)*3.),ip):dmix(13,14,sat(1.-sy*1.4),ip);
     if(abs(sy-wave)<.06)ci=12;
     if((ip.y&1)==0&&ci==6)ci=5; // subtle CRT billboard scanlines
    }
   }else{
    int wx=int(x-446.),wy=int(y-48.);
    if(wx>8&&(wx%12)<6&&(wy%14)<6&&wy>108){
     float wh=hash(floor(x/12.)*7.+floor(y/14.)*41.);
     if(wh>.48)ci=wh>.78?11:5;
    }
   }
  }
 }

 // 5. Glowing vertical neon kanji/katakana signboards!
 drawNeonSign(16,86,26,118,13,14,7,1.1,lt);
 drawNeonSign(64,98,24,106,5,6,7,2.7,lt);
 drawNeonSign(148,88,28,116,10,11,12,4.3,lt);
 drawNeonSign(314,90,26,114,5,6,7,6.2,lt);
 drawNeonSign(356,106,24,98,13,14,12,8.5,lt);
 drawNeonSign(402,86,28,118,2,15,7,11.3,lt);
 drawNeonSign(584,66,30,136,13,14,7,14.1,lt);

 // 6. Wet Shibuya Scramble Asphalt (y: 224..400)
 if(y>=224.){
  float gy=(y-224.)/176.; // 0 at horizon, 1 at bottom foreground
  // Wet asphalt base
  ci=dmix(1,2,sat(.25+gy*.45),ip);
  // Perspective horizontal & diagonal Shibuya zebra crosswalk stripes
  float px=(x-320.)/(gy+.18);
  // Diagonal scramble stripes
  float d1=px*.72+gy*420.;
  float d2=px*.72-gy*420.;
  bool inScramble=gy>.14&&gy<.92&&abs(px)<460.;
  if(inScramble){
   float band1=abs(fract(d1/36.)-.5);
   float band2=abs(fract(d2/36.)-.5);
   bool zebra1=abs(px*.68-gy*165.+30.)<52.&&band1<.22;
   bool zebra2=abs(px*.68+gy*165.-35.)<52.&&band2<.22;
   bool zebraH=gy>.22&&gy<.36&&abs(fract(px/44.)-.5)<.22;
   if(zebra1||zebra2||zebraH){
    float wetBreak=hash(floor(x/6.)*7.+floor(y/4.)*13.);
    ci=wetBreak>.22?dmix(3,4,.75,ip):2;
    if(wetBreak>.62)ci=7;
   }
  }
  // Shimmering vertical neon reflections mirrored into wet asphalt (soft edge falloff)!
  float rip=sin(y*.38+lt*5.2)*2.4+sin(y*.17-lt*3.1)*1.4;
  float rx=x+rip;
  float refA=sat(1.-gy*.78);
  float w1=sat(1.-abs(rx-29.)/18.)*refA;
  float w2=sat(1.-abs(rx-76.)/16.)*refA;
  float w3=sat(1.-abs(rx-162.)/18.)*refA;
  float w4=sat(1.-abs(rx-327.)/17.)*refA;
  float w5=sat(1.-abs(rx-368.)/16.)*refA;
  float w6=sat(1.-abs(rx-416.)/17.)*refA;
  float w7=sat(1.-abs(rx-515.)/54.)*refA*.65;
  float w8=sat(1.-abs(rx-599.)/20.)*refA;
  if(w1*.68>bayer(ip))ci=dmix(13,14,w1*.85,ip);
  if(w2*.62>bayer(ip))ci=dmix(5,6,w2*.85,ip);
  if(w3*.65>bayer(ip))ci=dmix(10,11,w3*.85,ip);
  if(w4*.62>bayer(ip))ci=dmix(5,6,w4*.8,ip);
  if(w5*.58>bayer(ip))ci=dmix(13,14,w5*.8,ip);
  if(w6*.58>bayer(ip))ci=dmix(2,15,w6*.8,ip);
  if(w7*.58>bayer(ip))ci=dmix(5,13,sat(.5+.5*sin(rx*.05+lt)),ip);
  if(w8*.68>bayer(ip))ci=dmix(13,14,w8*.85,ip);

  // Far avenue car headlights & red tail lights
  if(y>=226.&&y<=242.){
   for(int i=0;i<5;i++){
    float fi=float(i);
    float cx=mod(fi*145.+lt*(i%2==0?34.:-28.)+640.,680.)-20.;
    float cy=231.+float(i%2)*6.;
    if(abs(x-cx)<8.&&abs(y-cy)<2.5){
     ci=(i%2==0)?14:12;
     if(abs(x-cx)<3.&&abs(y-cy)<1.2)ci=7;
    }
   }
  }

  // Animated pedestrians carrying colorful umbrellas across the scramble!
  int uCols[6]=int[6](14,6,11,7,15,13);
  int uShad[6]=int[6](13,5,10,4,3,8);
  for(int i=0;i<14;i++){
   float fi=float(i);
   float dir=(i%2==0)?1.:-1.;
   float lane=hash(fi*19.7);
   float uProg=fract(hash(fi*7.3)+lt*(.028+hash(fi*13.1)*.018)*dir);
   float uy=244.+lane*128.;
   float sc=mix(.48,1.18,(uy-244.)/128.);
   float ux=mix(-30.,670.,uProg);
   V du=(p-V(ux,uy))/sc;
   // Wet reflection under pedestrian
   if(du.y>14.&&du.y<32.&&abs(du.x)<10.){
    if(sat(1.-(du.y-14.)/18.)*.35>bayer(ip))ci=uShad[i%6];
   }
   // Coat silhouette below umbrella
   if(du.y>0.&&du.y<16.&&abs(du.x)<5.2){
    ci=(abs(du.x)>4.2)?0:1;
   }
   // Dome umbrella with 1px dark outline and rib highlight
   if(du.y<=2.&&du.y>=-12.&&abs(du.x)<=15.5){
    float dome=-sqrt(max(0.,1.-pow(du.x/15.,2.)))*11.;
    if(du.y>=dome-1.2&&du.y<=1.5){
     if(du.y<dome+.2||du.y>.3||abs(du.x)>14.2){ci=0;}
     else{
      int uc=uCols[i%6],us=uShad[i%6];
      ci=dmix(us,uc,sat(.72-du.x/22.-du.y/18.),ip);
      if(abs(du.x+4.)<2.2&&du.y<dome+3.5)ci=7;
     }
    }
   }
  }

  // Rain splash ripples on wet asphalt
  for(int i=0;i<8;i++){
   float fi=float(i);
   float ph=fract(lt*1.6+hash(fi*23.1));
   float sx=40.+hash(fi*11.3+floor(lt*1.6+hash(fi*23.1)))*560.;
   float sy=260.+hash(fi*31.7+floor(lt*1.6+hash(fi*23.1)))*125.;
   float rr=length((p-V(sx,sy))*V(1.,2.6));
   if(abs(rr-ph*10.)<.8&&ph<.85)ci=4;
  }
 }

 // 7. Diagonal atmospheric rain
 drawRain(lt,.78,4,6);

 // 8. Crisp PC-9801 "SHIBUYA 1994" title plate (clear of the 109 tower!)
 if(lt>.45){
  drawPC98Box(16,12,188,52);
  int title[40];
  title[0]=28;title[1]=17;title[2]=18;title[3]=11;title[4]=30;title[5]=34;title[6]=10;title[7]=36;
  title[8]=1;title[9]=9;title[10]=9;title[11]=4;
  drawStr(ivec2(30,22),2,title,12,7,0);
  int sub[40];
  sub[0]=29;sub[1]=24;sub[2]=20;sub[3]=34;sub[4]=24;sub[5]=36;sub[6]=39;sub[7]=36;
  sub[8]=2;sub[9]=1;sub[10]=37;sub[11]=4;sub[12]=0;
  drawStr(ivec2(32,45),1,sub,13,12,0);
 }
}

// =========================================================================
// ACT II — THE 5TH-FLOOR CAFE (18-38s, frames 1080..2279)
// =========================================================================
void actCafe(float lt){
 // 1. Rainy Shibuya skyline through the tall kissaten window
 drawNightSkyline(252,lt,1.15);

 // Large glowing neon signs outside the window
 drawNeonSign(54,82,28,128,13,14,7,3.3,lt);
 drawNeonSign(252,72,26,118,5,6,7,7.9,lt);
 drawNeonSign(474,88,30,126,10,11,12,12.4,lt);
 drawNeonSign(554,104,24,106,13,14,12,16.1,lt);

 // Diagonal rain outside the glass
 drawRain(lt,.72,3,5);

 // Warm amber interior reflection on the window glass under the lamp
 float lampGlow=sat(1.-length((p-V(198.,116.))*V(.0085,.0065)));
 if(y>18.&&y<252.&&lampGlow*lampGlow*.38>bayer(ip))ci=dmix(10,11,lampGlow,ip);

 // Raindrops & glistening vertical water trails sliding down the window glass!
 if(y>18.&&y<250.&&x>26.&&x<614.){
  for(int i=0;i<26;i++){
   float fi=float(i);
   float dx=36.+hash(fi*17.1)*568.;
   float spd=9.+hash(fi*29.3)*16.;
   float dy=22.+mod(hash(fi*41.7)*220.+lt*spd,226.);
   float dr=length(p-V(dx,dy));
   // Subtle vertical water trail above drop
   if(abs(x-dx)<.85&&y<dy&&y>dy-26.){
    if(sat(1.-(dy-y)/26.)*.45>bayer(ip))ci=4;
   }
   if(dr<2.8){
    ci=dr>2.1?1:(p.x<dx?6:7);
    if(abs(dx-198.)<115.&&dr<1.8)ci=12;
   }
  }
 }

 // 2. Dark mahogany kissaten window frame & mullions (with 1px dark linework)
 bool frameX=(x<26.||x>=614.||abs(x-218.)<7.||abs(x-422.)<7.);
 bool frameY=(y<18.||abs(y-96.)<5.||abs(y-252.)<7.);
 if(y<258.&&(frameX||frameY)){
  bool edge=(x==26.||x==613.||abs(x-218.)==6.||abs(x-422.)==6.||y==18.||abs(y-96.)==4.||abs(y-252.)==6.);
  ci=edge?0:dmix(8,9,sat(.55-abs(x-218.)/320.),ip);
  // Warm lamp highlight along window inner bevel
  if(y>=246.&&y<=248.&&x>26.&&x<614.)ci=dmix(9,10,sat(1.-abs(x-210.)/240.),ip);
 }

 // 3. Mahogany kissaten countertop (y: 256..400)
 if(y>=256.){
  float gy=(y-256.)/144.;
  // Warm Bayer-dithered light pool from the pendant lamp centered around x=205
  float lpool=sat(1.-length(V((x-205.)/195.,(y-295.)/115.)));
  float grain=sin(y*.55+sin(x*.04)*2.5)*.08;
  float woodV=sat(.12+lpool*.88+grain);
  ci=ditherRamp(8,9,10,11,woodV,ip);
  if(lpool>.78&&(lpool-.78)*2.2>bayer(ip))ci=12;
  // Cool neon blue bounce along the far right windowsill edge
  if(y<276.&&x>390.&&sat((x-390.)/200.)*(1.-(y-256.)/20.)*.45>bayer(ip))ci=3;
  // Counter front edge bevel
  if(y==256.||y==257.)ci=0;
  if(y>384.)ci=y==385.?0:8;
 }

 // 4. Hanging warm pendant lamp + soft atmospheric light cone
 float coneW=32.+(y-96.)*.68;
 if(y>96.&&y<290.&&abs(x-198.)<coneW){
  float cf=(1.-abs(x-198.)/coneW)*sat(1.-(y-96.)/210.)*.28;
  if(cf>bayer(ip))ci=cf>.18?12:11;
 }
 drawPendantLamp(198.,64.,1.08,lt);

 // 5. Steaming porcelain coffee cup & saucer (center-left)
 drawCoffeeCup(V(212.,314.),1.18,lt,1.15,.55);

 // 6. Vintage turntable with spinning vinyl record (right)
 drawTurntable(V(468.,316.),1.22,lt);
}

// =========================================================================
// ACT III — YAMANOTE LINE PASSING (38-56s, frames 2280..3359)
// =========================================================================
void actYamanote(float lt){
 // Continuous passing JR Yamanote Line train offset
 float trainX=mod(lt*195.,1180.)-480.;

 // 1. Distant Shibuya night skyline behind the elevated viaduct
 drawNightSkyline(292,lt,1.25);
 drawNeonSign(44,44,26,108,13,14,7,5.1,lt);
 drawNeonSign(148,58,24,96,5,6,7,9.2,lt);
 drawNeonSign(492,48,28,112,10,11,12,13.7,lt);
 drawNeonSign(564,62,24,100,13,14,7,18.4,lt);

 // Overhead catenary masts & power wires above the viaduct
 if(y>=124.&&y<170.){
  // Catenary wires
  float sag=sin(x*.0314)*3.5;
  if(abs(y-(142.+sag))<.8||abs(y-152.)<.8)ci=2;
  // Steel masts every 160px
  float mx=mod(x+40.,160.);
  if(mx<5.){ci=(mx<1.||mx>3.5)?0:3;}
  if(y>=136.&&y<=140.&&mx<26.)ci=3;
 }

 // 2. Elevated JR Yamanote Line Commuter Train (y: 168..224)
 if(y>=166.&&y<=224.){
  float rx=x-trainX;
  int car=int(floor(rx/144.));
  float cx=mod(rx,144.);
  if(car>=0&&car<5){
   if(cx<138.){
    // Pantograph on roof of car 1 and 3
    if(y<169.&&((car==1||car==3)&&abs(cx-68.)<14.))ci=3;
    if(y>=169.&&y<=224.){
     // 1px dark silhouette frame
     bool border=(cx<1.||cx>136.||y==169.||y==224.);
     if(border){ci=0;}
     else{
      // Stainless steel silver body with subtle horizontal corrugations
      float cy=(y-169.)/55.;
      ci=ditherRamp(2,3,4,7,sat(.68-abs(cy-.38)*1.1),ip);
      if((int(y)%5)==0&&cy>.55)ci=3;
      // Iconic JR Yamanote Line chartreuse-green stripes (color 15!)
      if((y>=173.&&y<=176.)||(y>=206.&&y<=213.)){
       ci=(y==206.||y==213.)?0:15;
      }
      // Roof curvature highlight
      if(y>=170.&&y<=172.)ci=4;
      // Sliding double doors & warm glowing passenger windows!
      int sec=int(cx/34.);
      float sx=mod(cx,34.);
      bool isDoor=(sx>=2.&&sx<=12.)&&(y>=178.&&y<=222.);
      bool isWin=(sx>=15.&&sx<=31.)&&(y>=180.&&y<=201.);
      if(isDoor){
       if(sx<3.||sx>11.||abs(sx-7.)<.6||y==178.)ci=0;
       else if(y>=181.&&y<=199.){
        // Door window glowing warm amber
        ci=dmix(11,12,sat(1.-(y-181.)/18.),ip);
       }
      }else if(isWin){
       if(sx<16.||sx>30.||y==180.||y==201.)ci=0;
       else{
        // Warm lit interior + commuter silhouettes!
        ci=dmix(11,12,sat(1.1-(y-180.)/20.),ip);
        if(y<185.)ci=7; // overhead fluorescent strip
        float ph=hash(float(car)*17.+float(sec)*7.3);
        if(ph>.35){
         float px=20.+ph*6.;
         if(length(V(sx-px,y-191.))<2.8||(abs(sx-px)<3.5&&y>193.))ci=8;
        }
       }
      }
      // Lead cab front headlight / tail cab red light
      if(car==4&&cx>129.&&y>=214.&&y<=219.)ci=12;
      if(car==0&&cx<8.&&y>=214.&&y<=219.)ci=14;
     }
    }
   }else if(y>=176.&&y<=220.){
    ci=0; // dark coupler gap between cars
   }
  }
 }

 // 3. Elevated Concrete Viaduct Deck & Support Pillars (y: 224..310)
 if(y>=224.&&y<260.){
  if(y==224.||y==259.)ci=0;
  else if(y<230.)ci=dmix(3,4,.6,ip); // parapet lip
  else{
   ci=ditherRamp(1,2,3,4,sat(.55-(y-230.)/40.),ip);
   // Vertical concrete panel joints
   if(mod(x,48.)<1.5)ci=1;
  }
 }
 // Viaduct concrete pillars below deck
 if(y>=260.&&y<310.){
  float px=mod(x+24.,160.);
  if(px<28.){
   if(px<1.||px>26.5)ci=0;
   else ci=dmix(1,2,sat(1.-px/26.),ip);
  }
 }

 // 4. Dynamic moving warm reflection cast by the passing train's lit windows!
 float rx=x-trainX;
 float trainSweep=0.;
 if(rx>=0.&&rx<720.){
  float cx=mod(rx,144.);
  if(cx<138.){
   float sx=mod(cx,34.);
   float winBand=sat(1.-abs(sx-22.)/13.);
   trainSweep=sat(.18+winBand*winBand*.82);
  }
 }

 // 5. Rain streaks outside catching train glow
 drawRain(lt,.75,trainSweep>.4?10:3,trainSweep>.5?12:6);

 // 6. Raindrops on the cafe window glass (glistening with sweeping train amber!)
 if(y>14.&&y<308.&&x>20.&&x<620.){
  for(int i=0;i<22;i++){
   float fi=float(i);
   float dx=30.+hash(fi*21.3)*580.;
   float dy=18.+mod(hash(fi*37.1)*280.+lt*(11.+hash(fi*11.)*14.),286.);
   float dr=length(p-V(dx,dy));
   if(dr<2.6){
    ci=dr>1.9?1:(trainSweep>.45?12:6);
   }
  }
 }

 // 7. Foreground cafe window mullions & mahogany windowsill (y: 308..400)
 if(x<20.||x>=620.||y<14.||abs(x-320.)<6.){
  bool edge=(x==20.||x==619.||y==14.||abs(x-320.)==5.);
  ci=edge?0:dmix(8,9,trainSweep*.5,ip);
 }
 if(y>=308.){
  if(y==308.||y==309.)ci=0;
  else{
   float gy=(y-308.)/92.;
   // Moving warm amber light bands sweeping across the mahogany sill!
   float sillGlow=trainSweep*sat(1.-gy*.85)*.82;
   ci=ditherRamp(8,9,10,11,sat(.16+sillGlow),ip);
   if(sillGlow>.62&&(sillGlow-.62)*2.>bayer(ip))ci=12;
  }
 }

 // 8. Coffee cup on the left of the windowsill catching the train's sweeping light!
 drawCoffeeCup(V(138.,348.),1.05,lt,.65+trainSweep*.65,.5);
}

// =========================================================================
// ACT IV — LAST CUP & MIDNIGHT RAIN (56-72s, frames 3360..4319)
// =========================================================================
void actMidnight(float lt){
 // Clearing fine rain (density gently tapers off over the final 16s)
 float clearP=sat(lt/15.);

 // 1. Panoramic midnight Tokyo skyline through the wide cafe window (y: 12..214)
 drawNightSkyline(214,lt,.85);

 // Iconic distant Tokyo Tower glowing red-amber on the right skyline (x: 492, y: 58..214)
 float tx=abs(x-492.);
 if(y>=58.&&y<214.){
  float ty=(y-58.)/156.;
  float tw=1.5+pow(ty,1.85)*26.;
  if(tx<=tw){
   bool lattice=abs(tx-tw)<1.6||abs(ty-.42)<.025||abs(ty-.68)<.03||((int(x+y)%6)==0&&tx<tw*.85);
   if(lattice)ci=ty<.12?14:(ty<.5?dmix(13,14,.7,ip):dmix(10,11,.75,ip));
   if(abs(ty-.42)<.022&&tx<tw)ci=12; // main observation deck glow
  }
  // Blinking spire tip
  if(y<62.&&tx<2.2)ci=sin(lt*3.0)>0.?7:14;
 }

 // Subtle quiet neon sign on the left horizon
 drawNeonSign(54,84,22,96,5,6,7,21.3,lt);

 // Clearing fine midnight rain outside the window
 if(y<214.)drawRain(lt,mix(.55,.16,clearP),3,4);

 // Window frame & sill trim
 if(x<18.||x>=622.||y<12.||abs(y-214.)<5.){
  bool edge=(x==18.||x==621.||y==12.||abs(y-214.)==4.);
  ci=edge?0:dmix(8,9,.4,ip);
 }

 // 2. Close-up warm mahogany kissaten counter (y: 218..400)
 if(y>=218.){
  float lpool=sat(1.-length(V((x-165.)/245.,(y-258.)/135.)));
  float grain=sin(y*.48+sin(x*.035)*2.)*.06;
  ci=ditherRamp(8,9,10,11,sat(.14+lpool*.85+grain),ip);
  if(lpool>.76&&(lpool-.76)*2.1>bayer(ip))ci=12;
  if(y==218.)ci=0;
 }

 // 3. Close-up warm pendant lamp (upper-left)
 float coneW=36.+(y-68.)*.78;
 if(y>68.&&y<260.&&abs(x-158.)<coneW){
  float cf=(1.-abs(x-158.)/coneW)*sat(1.-(y-68.)/210.)*.25;
  if(cf>bayer(ip))ci=cf>.16?12:11;
 }
 drawPendantLamp(158.,36.,1.12,lt);

 // 4. Close-up spinning vinyl turntable (left) & steaming last coffee cup (right)
 drawTurntable(V(168.,278.),1.38,lt);
 drawCoffeeCup(V(474.,274.),1.32,lt,1.1,.45);

 // 5. Classic PC-9801 visual-novel status frame at bottom
 drawPC98Box(34,340,572,48);
 int hdr[40];
 // "SHIBUYA 1994 · LAST CUP"
 hdr[0]=28;hdr[1]=17;hdr[2]=18;hdr[3]=11;hdr[4]=30;hdr[5]=34;hdr[6]=10;hdr[7]=36;
 hdr[8]=1;hdr[9]=9;hdr[10]=9;hdr[11]=4;hdr[12]=36;hdr[13]=39;hdr[14]=36;
 hdr[15]=21;hdr[16]=10;hdr[17]=28;hdr[18]=29;hdr[19]=36;hdr[20]=12;hdr[21]=30;hdr[22]=25;
 drawStr(ivec2(251,349),1,hdr,23,12,0);

 int spec[40];
 // "PC-9801 · 640X400 · 16 COLORS · YM2608" (38 chars * 6 = 228px, 2x = 456px)
 spec[0]=25;spec[1]=12;spec[2]=38;spec[3]=9;spec[4]=8;spec[5]=0;spec[6]=1;spec[7]=36;
 spec[8]=39;spec[9]=36;spec[10]=6;spec[11]=4;spec[12]=0;spec[13]=33;spec[14]=4;spec[15]=0;spec[16]=0;spec[17]=36;
 spec[18]=39;spec[19]=36;spec[20]=1;spec[21]=6;spec[22]=36;spec[23]=12;spec[24]=24;spec[25]=21;spec[26]=24;spec[27]=27;spec[28]=28;spec[29]=36;
 spec[30]=39;spec[31]=36;spec[32]=34;spec[33]=22;spec[34]=2;spec[35]=6;spec[36]=0;spec[37]=8;
 drawStr(ivec2(92,363),2,spec,38,7,0);
}

void main(){
 // Act dispatch & smooth 12-bit stepped palette fade (authentic PC-9801 $A8-$AE fades).
 float fade=1.;
 if(frame<1080){
  actScramble(t);
  fade=min(float(frame)/24.,float(1079-frame)/16.);
 }else if(frame<2280){
  actCafe(t-18.);
  fade=min(float(frame-1080)/16.,float(2279-frame)/16.);
 }else if(frame<3360){
  actYamanote(t-38.);
  fade=min(float(frame-2280)/16.,float(3359-frame)/16.);
 }else{
  actMidnight(t-56.);
  fade=min(float(frame-3360)/16.,float(4319-frame)/84.);
 }

 int fade4=clamp(int(floor(sat(fade)*15.+.5)),0,15);
 if(frame<=0||frame>=4319)fade4=0;

 int w=PAL[clamp(ci,0,15)];
 ivec3 c4=ivec3((w>>8)&15,(w>>4)&15,w&15);
 c4=(c4*fade4+7)/15;
 color=vec4(vec3(c4)/15.,1.);
}
