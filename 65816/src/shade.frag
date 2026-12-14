layout(location=0)uniform int frame;
out vec4 color;
#define S smoothstep
#define V vec2
float t=float(frame)/60.;
V p;
float x,y;
vec3 c,sub;
float sat(float v){return clamp(v,0.,1.);}
mat2 rot(float a){float cs=cos(a),sn=sin(a);return mat2(cs,sn,-sn,cs);}
float hash(float n){n=fract(n*.1031);n*=n+33.33;return fract(n*(n+n));}
float rnd(V q){vec3 r=fract(q.xyx*.1031);r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}
float ns(V q){
 V f=fract(q),i=floor(q);f=f*f*(3.-2.*f);
 return mix(mix(rnd(i),rnd(i+V(1,0)),f.x),mix(rnd(i+V(0,1)),rnd(i+1.),f.x),f.y);
}
float fb(V q){return ns(q)+.5*ns(q*2.13)+.25*ns(q*4.37)+.125*ns(q*8.7);}
vec3 col(int h){return vec3((h>>16)&255,(h>>8)&255,h&255)/255.;}
void ink(int h){c=col(h);}
bool box(V q,float w,float h){return abs(q.x)<=w&&abs(q.y)<=h;}
bool oval(V q,float rx,float ry){V u=q/V(rx,ry);return dot(u,u)<=1.;}
float seg(V a,V b,V d){V u=d-b;return length(a-b-u*sat(dot(a-b,u)/dot(u,u)));}
float bayer(){return (mod(x,2.)*2.+mod(x+y,2.))*.25-.375;}

// HDMA per-scanline multi-stop gradient helper.
vec3 hdma4(float sy,int c0,int c1,int c2,int c3,float s1,float s2){
 float d=bayer()*.022;
 float f=sat(sy+d);
 if(f<s1)return mix(col(c0),col(c1),f/s1);
 if(f<s2)return mix(col(c1),col(c2),(f-s1)/(s2-s1));
 return mix(col(c2),col(c3),(f-s2)/(1.-s2));
}

// Twinkling SNES starfield on BG3.
void stars(float maxY,float density,float scrollX){
 if(y>=maxY)return;
 V sp=V(floor(x+scrollX),y);
 float r=rnd(sp);
 if(r>density){
  float tw=.55+.45*sin(t*3.2+r*91.7);
  vec3 sc=mix(col(0x98c8ff),col(0xfff4c8),fract(r*41.3));
  c=mix(c,sc,tw*sat(1.-y/maxY));
  if(r>density+(1.-density)*.65&&tw>.78)sub+=sc*.25;
 }
}

// Mode 7 affine cloud sea below horizon (Act 1 & Act 4).
void mode7Clouds(float hor,float speed,float bankAmt,bool dawn){
 if(y<hor)return;
 float dy=y-hor+4.0;
 float scale=160./dy;
 float bank=bankAmt*sin(t*.42);
 // True isotropic Mode 7 perspective: X = (x-128)*H/dy, Z = H*F/dy.
 V plane=V((x-128.)*scale*.015,scale*.015*128.);
 V w=rot(bank)*plane+V(sin(t*.22)*2.4,-t*speed);
 float n=fb(w*.48)+.24*ns(w*1.35+V(t*.12,0.));
 float n2=fb((w+V(.28,.22))*.48);
 float lit=sat((n-n2)*2.1+.55);
 // Quantized 4-step SNES cumulus shading on the Mode 7 plane.
 float band=floor(sat(n*.52+bayer()*.06)*4.)/3.;
 vec3 deepC=dawn?col(0x181848):col(0x302060);
 vec3 midC=dawn?col(0x483078):col(0x884888);
 vec3 warmC=dawn?col(0xa86890):col(0xe88868);
 vec3 topC=dawn?col(0xffd8b0):col(0xfff0b0);
 vec3 cc=mix(deepC,midC,sat(band*1.5));
 cc=mix(cc,warmC,S(.32,.72,band)*lit);
 cc=mix(cc,topC,S(.64,.95,band)*S(.45,.85,lit));
 // Solar reflection path down the center of the cloud sea.
 float sunTrack=exp(-abs(x-128.)/(26.+dy*.65))*S(.42,.88,n);
 cc+=col(dawn?0xffb890:0xffe088)*sunTrack*(dawn?.22:.38);
 // Horizon atmospheric fog blend.
 float fog=exp(-dy*.052);
 vec3 horC=dawn?col(0xe89088):col(0xffd888);
 c=mix(cc,horC,fog*.84);
}

// Floating Celestial Observatory with Color Math translucent Crystal Dome (Act 1).
void observatory(float clock){
 float prog=S(0.,15.5,clock);
 float sc=mix(.60,1.16,prog);
 float bob=floor(sin(clock*1.4)*2.5);
 V ctr=V(128.,mix(94.,126.,prog)+bob);
 V q=(p-ctr)/sc;
 float open=S(8.8,15.2,clock);

 // Distant golden solar aura behind the observatory.
 float aura=length(q-V(0,-14))/74.;
 sub+=col(0xffc058)*max(0.,1.-aura)*max(0.,1.-aura)*.34;

 // Additive Color Math crepuscular light shafts rising as the dome opens.
 if(open>.02&&q.y<8.){
  for(int i=-1;i<=1;i++){
   float fi=float(i);
   float beamX=q.x-fi*(7.+max(0.,-q.y)*.20);
   float bw=5.5+max(0.,-q.y)*.12;
   float ray=sat(1.-abs(beamX)/bw)*S(10.,-18.,q.y)*open;
   float pulse=.78+.22*sin(clock*4.+fi*2.1-q.y*.06);
   sub+=col(i==0?0xfff0a8:0x88e8ff)*ray*pulse*(i==0?.48:.30);
  }
  // Rising star-motes from the open observatory core.
  for(int i=0;i<10;i++){
   float fi=float(i);
   float my=8.-mod(clock*18.+fi*13.7,78.);
   float mx=sin(clock*1.8+fi*2.3)*(6.+abs(my)*.22);
   float md=length(q-V(mx,my));
   if(md<2.2)sub+=col(0xfff4b8)*(1.-md/2.2)*open*.75;
  }
 }

 if(abs(q.x)>72.||q.y<-66.||q.y>58.)return;

 // Floating rock island underside with glowing cyan mana-crystal stalactites.
 if(q.y>=12.){
  float rockW=52.*(1.-S(12.,48.,q.y))+.5+6.*sin(q.x*.22+1.2);
  float rockEdge=46.-abs(q.x)*.78+5.*sin(q.x*.18)+3.*cos(q.x*.43);
  if(abs(q.x)<52.&&q.y<rockEdge){
   float shade=q.x*.015+(q.y-12.)*.025+ns(q*.18)*.35;
   ink(shade<.28?0x584880:shade<.58?0x382860:0x201840);
   if(mod(floor(q.x+q.y*.5),7.)<1.&&q.y<26.)ink(0x705898);
  }
  // Three glowing cyan mana crystals beneath the floating island.
  for(int i=-1;i<=1;i++){
   float cx=float(i)*19.;
   float cy=i==0?42.:32.;
   V cq=q-V(cx,cy);
   float cw=max(0.,4.5-abs(cq.y)*.38);
   if(abs(cq.x)<cw&&cq.y>-5.&&cq.y<12.){
    ink(cq.x<0.?0xa0f8ff:0x38b8e0);
    if(abs(cq.x)<1.2)ink(0xf0ffff);
   }
   float cd=length(cq-V(0,2))/14.;
   if(cd<1.)sub+=col(0x40e8ff)*(1.-cd)*(1.-cd)*.36;
  }
 }

 // Stepped marble foundation terrace & balustrade.
 if(box(q-V(0,11),54.,4.)){
  ink(q.y<9.?0xfff0c8:q.y<12.?0xc8a898:0x685078);
  if(mod(floor(q.x),6.)<1.)ink(0x503860);
 }
 if(box(q-V(0,5),48.,3.)){
  ink(q.y<4.?0xf8d878:0xa87848);
 }

 // Main observatory marble rotunda & arched colonnade.
 if(box(q-V(0,-6),42.,9.)){
  float ax=mod(q.x+42.,12.)-6.;
  bool pillar=abs(ax)<2.1||abs(q.x)>38.;
  if(pillar){
   ink(ax<-.5?0xfff0d0:ax<.9?0xd0b8a8:0x786080);
  }else if(q.y>-11.&&q.y<2.){
   // Warm amber glowing arched windows.
   float arch=q.y+7.5+ax*ax*.35;
   if(arch>0.){
    ink(0xffb848);
    if(abs(ax)<1.5&&q.y>-5.)ink(0xfff4b0);
    sub+=col(0xffa030)*.18;
   }else{
    ink(0x483058);
   }
  }else{
   ink(0x584068);
  }
 }
 // Upper gold cornice & parapet.
 if(box(q-V(0,-16),45.,2.5)){
  ink(q.y<-17.?0xffe880:q.y<-15.?0xd09038:0x784820);
 }

 // Twin flanking brass spires with crescent finials.
 for(int s=-1;s<=1;s+=2){
  float sx=float(s)*40.;
  V sq=q-V(sx,-26.);
  if(abs(sq.x)<4.5&&sq.y>-6.&&sq.y<10.){
   ink(sq.x<0.?0xe8d0b8:0x887090);
   if(abs(sq.x)<1.5&&sq.y>-2.&&sq.y<5.)ink(0xffc858);
  }
  // Spire roof cone.
  if(sq.y<=-6.&&sq.y>-22.){
   float rw=(sq.y+22.)*.34;
   if(abs(sq.x)<rw)ink(sq.x<0.?0xffe078:0xb06828);
  }
  // Tiny spire finial beacon.
  float fd=length(sq-V(0,-24.));
  if(fd<2.2)ink(0xfff8c0);
  if(fd<9.)sub+=col(0xffd068)*sat(1.-fd/9.)*.32;
 }

 // Interior celestial beacon core visible inside the dome.
 V coreQ=q-V(0,-24.);
 float coreR=length(coreQ);
 if(coreR<12.+open*8.){
  float g=sat(1.-coreR/(12.+open*8.));
  sub+=col(0xffe888)*g*g*(.45+.65*open);
 }
 if(coreR<4.5+open*2.){
  ink(0xfffce0);
  // Mini spinning brass ring inside the dome.
  if(abs(coreR-3.8)<1.1)ink(0xf0b030);
 }

 // Translucent Crystal Dome halves (SNES Hardware Color Math!).
 float split=open*14.;
 for(int side=-1;side<=1;side+=2){
  float fs=float(side);
  V dq=q-V(fs*split,-17.);
  bool inHalf=(side<0?dq.x<=0.:dq.x>=0.);
  float dr=length(dq/V(31.,28.));
  if(inHalf&&dq.y<=0.&&dr<=1.){
   // Subscreen translucent sapphire-cyan glass (Color Math blend).
   float rim=S(.72,1.,dr);
   vec3 glass=mix(col(0x2878c0),col(0x98f0ff),rim*.8+.2*sat(-dq.y/28.));
   c=mix(c,glass,.44);
   // Specular curved meridian ribs on the crystal dome.
   float rib=abs(mod(abs(dq.x)/(sqrt(max(.05,1.-dq.y*dq.y/784.))),10.)-5.);
   if(rib<1.15||dr>.92||abs(dq.x)<1.4){
    c=mix(c,col(dq.x*fs<12.?0xfff0a0:0xc89840),.78);
    sub+=col(0x88e8ff)*.16;
   }else{
    // Soft translucent glass sheen.
    float spec=exp(-length(dq-V(fs*10.,-16.))*.14);
    sub+=col(0xc8f8ff)*spec*.38+col(0x40a8f0)*rim*.22;
   }
  }
 }
}

// Act 2: Celestial Astrolabe Hall (Mode 7 Spinning Floor + 3D Armillary Sphere).
void actAstrolabe(float clock){
 float hor=116.;
 // HDMA twilight-to-indigo aurora sky.
 c=hdma4(y/hor,0x080c30,0x141c58,0x2c2470,0x385890,.35,.72);
 stars(hor-6.,.990,clock*1.5);

 // Twin moons in the night sky.
 V m1=p-V(62.,34.);
 if(length(m1)<11.){
  ink(length(m1-V(3,-2))<10.?0xd8e8ff:0x88a0d0);
  if(length(m1-V(-4,-2))<9.)ink(0x101848); // crescent shadow
 }
 V m2=p-V(194.,46.);
 if(length(m2)<5.5)ink(0xffc8a8);
 sub+=col(0x80b8ff)*sat(1.-length(m1)/28.)*.22;

 // Flowing Color Math Aurora Curtains across the sky.
 if(y<hor){
  float aw=sin(x*.042+clock*.9)+.5*sin(x*.095-clock*1.3);
  float bandY=46.+16.*aw;
  float dy=y-bandY;
  if(dy>-18.&&dy<34.){
   float curtain=exp(-abs(dy)/(dy>0.?14.:6.))*(.55+.45*sin(x*.18+clock*2.2));
   vec3 ac=mix(col(0x30f0c8),col(0xb058ff),sat((y-28.)/55.));
   sub+=ac*curtain*.42*sat(1.-y/hor);
  }
 }

 // Mode 7 Spinning Inlaid Celestial Astrolabe Floor (y >= hor).
 if(y>=hor){
  float dy=y-hor+5.0;
  float hScale=210./dy;
  float ang=clock*.38;
  // True isotropic Mode 7 perspective plane centered slightly ahead of camera.
  V plane=V((x-128.)*hScale*.016,hScale*.016*118.-6.2);
  V w=rot(ang)*plane;
  float r=length(w);
  float a=atan(w.y,w.x);
  // Lapis-lazuli marble checkerboard tiles.
  float tile=mod(floor(w.x*1.2)+floor(w.y*1.2),2.);
  c=tile<.5?col(0x101844):col(0x18265c);
  if(ns(w*2.6)>.72)c+=col(0x102048);
  // Concentric Mode 7 golden brass astrolabe rings (perfect circles in perspective!).
  float ringDist=min(min(abs(r-1.8),abs(r-3.4)),min(abs(r-5.0),abs(r-6.8)));
  if(ringDist<.14){
   ink(ringDist<.055?0xfff098:0xc88828);
   sub+=col(0xffc848)*.18;
  }
  // Degree ticks between rings.
  float tick=abs(mod(a+3.14159,.2618)-.1309)*r;
  if(tick<.045&&r>1.8&&r<6.8&&(abs(r-2.6)<.24||abs(r-4.2)<.24))ink(0xd8a038);
  // 12 radial zodiac/compass spokes.
  float spoke=abs(mod(a+3.14159,.5236)-.2618)*r;
  if(spoke<.065&&r>.8&&r<6.8)ink(0xd09830);
  // Glowing cyan-gold inlaid medallions at 8 cardinal points.
  float medA=floor((a+3.14159)/.7854+.5)*.7854-3.14159;
  V medP=V(cos(medA),sin(medA))*4.2;
  float md=length(w-medP);
  if(md<.38){
   ink(md<.18?0xe0ffff:0x48d8f8);
   sub+=col(0x48e0ff)*(1.-md/.38)*.55;
  }
  // Central brass floor seal directly beneath the armillary sphere.
  if(r<.95){
   ink(r<.48?0x48c8f0:0xe8b038);
   sub+=col(0x80e0ff)*(1.-r/.95)*.40;
  }
  // Perspective horizon atmospheric blend.
  float fog=exp(-dy*.052);
  c=mix(c,col(0x284078),fog*.82);
 }

 // Foreground framing marble observatory columns + flickering braziers.
 for(int side=-1;side<=1;side+=2){
  float bx=side<0?14.:242.;
  float dx=x-bx;
  if(abs(dx)<15.){
   float fl=sin(dx*.85);
   ink(dx*float(side)>5.?0x282450:fl>.25?0x9890b8:0x605888);
   // Capital & base trim.
   if(y<28.||y>196.)ink(y<20.||y>206.?0xd8a848:0xb09898);
  }
  // Glowing warm brazier mounted on inner pillar edge.
  V bp=p-V(side<0?28.:228.,104.);
  if(box(bp-V(0,4),5.,3.))ink(0xa87030);
  float flH=9.+3.*sin(clock*11.+float(side)*2.);
  float flD=length(V(bp.x*1.3,bp.y+3.));
  if(bp.y<2.&&bp.y>-flH&&flD<4.8){
   ink(bp.y>-3.?0xfff8b0:0xff8828);
  }
  sub+=col(0xff9830)*sat(1.-length(bp+V(0,2))/26.)*.36;
 }

 // Floating 3D-Projected Golden Armillary Sphere above the Mode 7 floor.
 V ctr=V(128.,86.+floor(sin(clock*1.9)*3.5));
 V ap=p-ctr;
 // Vertical energy tether connecting floor seal to sphere.
 if(abs(ap.x)<12.&&y>ctr.y&&y<166.){
  float beam=exp(-abs(ap.x)*.28)*S(166.,ctr.y,y);
  sub+=col(0x60e0ff)*beam*.32;
 }
 // Back-to-front 3 interlocking 3D brass rings.
 float bestZ=-99.;
 int bestCol=0;
 for(int pass=0;pass<2;pass++){
  // Pass 0 = back half (z<0), then draw sun core, then Pass 1 = front half (z>=0).
  if(pass==1){
   // Pulsing Sun Core at the center of the Armillary Sphere.
   float cr=length(ap);
   float pulse=1.+.12*sin(clock*4.5);
   if(cr<10.*pulse){
    ink(cr<5.5?0xffffe8:cr<8.?0xffe878:0xff9828);
   }
   // Rotating 4-point star flare (Color Math).
   V sr=rot(clock*.7)*ap;
   float flare=exp(-abs(sr.x)*.45)*exp(-abs(sr.y)*.06)+exp(-abs(sr.y)*.45)*exp(-abs(sr.x)*.06);
   sub+=col(0xffe890)*sat(flare*.55)+col(0xffa838)*sat(1.-cr/34.)*sat(1.-cr/34.)*.52;
  }
  for(int ri=0;ri<3;ri++){
   float rad=ri==0?38.:ri==1?30.:22.;
   float ax=clock*(ri==0?.65:ri==1?-.95:1.25)+float(ri)*1.05;
   float ay=clock*(ri==0?.42:ri==1?.78:-.55)+float(ri)*0.8;
   float tilt=ri==0?.35:ri==1?1.15:2.1;
   // Solid continuous 3D-projected brass ring via 48 connected segments.
   vec3 prev3=vec3(0);
   for(int k=0;k<=48;k++){
    float th=float(k)*.1309+ax;
    vec3 q3=vec3(cos(th)*rad,sin(th)*rad,0.);
    V ry=rot(tilt+sin(ay)*.45)*q3.yz;
    q3.y=ry.x;q3.z=ry.y;
    V rx=rot(ay)*q3.xz;
    q3.x=rx.x;q3.z=rx.y;
    if(k>0){
     float mz=(prev3.z+q3.z)*.5;
     if((pass==0&&mz<0.)||(pass==1&&mz>=0.)){
      float d=seg(ap,prev3.xy,q3.xy);
      if(d<1.85&&mz>bestZ){
       bestZ=mz;
       bool hi=(k%4==0)||q3.y<-rad*.25;
       bestCol=mz>0.?(d<.85&&hi?0xffffc0:hi?0xffe878:0xd89028):(hi?0x986828:0x583418);
      }
     }
    }
    prev3=q3;
   }
   // Orbiting planetary gem on each ring.
   float pth=clock*(1.4+float(ri)*.55)+float(ri)*2.1;
   vec3 g3=vec3(cos(pth)*rad,sin(pth)*rad,0.);
   V gry=rot(tilt+sin(ay)*.45)*g3.yz;g3.y=gry.x;g3.z=gry.y;
   V grx=rot(ay)*g3.xz;g3.x=grx.x;g3.z=grx.y;
   if((pass==0&&g3.z<0.)||(pass==1&&g3.z>=0.)){
    float gd=length(ap-g3.xy);
    if(gd<4.2){
     int gc=ri==0?0xff4868:ri==1?0x38f0c0:0xe8f0ff;
     ink(gd<1.8?0xffffff:gc);
     sub+=col(gc)*.28;
    }
   }
  }
  if(bestZ>-90.){ink(bestCol);bestZ=-99.;}
 }
}

// Act 3: Sunken Celestial Temple (HDMA Underwater Wave + Mode 7 Caustics + Crystal Altar).
void actTemple(float clock){
 float hor=146.;
 // Classic SNES per-scanline HDMA underwater sine ripple for background layers.
 float wave=floor(sin(y*.13+clock*2.5)*1.8);
 float wx=x+wave;

 // HDMA underwater depth gradient.
 c=hdma4(y/224.,0x58e8e0,0x1888b0,0x083868,0x082048,.12,.58);

 // Undulating sunlit water surface at top (y < 20).
 float surfY=14.+3.*sin(x*.08+clock*2.2)+2.*cos(x*.15-clock*1.6);
 if(y<surfY){
  float sf=ns(V(x*.09+clock*1.2,y*.25));
  c=mix(col(0x48d8d8),col(0xd8fff8),S(.35,.85,sf));
  sub+=col(0x88fff0)*.28;
 }

 // Background parallax sunken colonnade (with HDMA wave distortion).
 if(y>26.&&y<hor+4.){
  float bx=mod(wx+16.,44.)-22.;
  if(abs(bx)<6.&&y>42.){
   c=mix(c,col(bx<0.?0x185880:0x0c3050),.68);
  }
  // Broken background lintel beam.
  if(y>38.&&y<46.&&(wx<104.||wx>156.)){
   c=mix(c,col(0x185078),.72);
  }
 }

 // Mode 7 Submerged Temple Stone Floor with Color Math Water Caustics (y >= hor).
 if(y>=hor){
  float dy=y-hor+5.0;
  float hScale=165./dy;
  // True isotropic Mode 7 perspective temple flagstones.
  V w=V((x-128.)*hScale*.018,hScale*.018*112.-clock*.8);
  V tf=fract(w*1.1);
  bool grout=tf.x<.08||tf.y<.08;
  bool runner=abs(w.x)<1.55;
  c=grout?col(0x082038):runner?col(0x185870):col(0x104058);
  // Golden inlaid temple pathway border.
  if(abs(abs(w.x)-1.55)<.14)ink(0xd8a840);
  if(abs(abs(w.x)-1.15)<.08&&mod(floor(w.y*1.6),2.)<1.)ink(0x48d8e8);
  // Animated Hardware Color Math water caustics dancing on the Mode 7 floor!
  float c1=sin(w.x*2.4+clock*2.1+sin(w.y*1.9-clock*1.4));
  float c2=cos(w.y*2.6-clock*1.8+cos(w.x*2.1+clock*1.6));
  float caust=pow(sat(c1*c2+.35),3.0);
  sub+=col(0x58f8f0)*caust*.55;
  c=mix(c,col(0x104868),exp(-dy*.055)*.68);
 }

 // Additive Color Math Sunbeams piercing from the water surface.
 for(int i=0;i<4;i++){
  float fi=float(i);
  float sx=46.+fi*54.+sin(clock*.7+fi)*10.;
  float beamX=(x-sx)-(y-12.)*.24;
  float bw=10.+y*.075;
  float ray=sat(1.-abs(beamX)/bw)*sat(1.-y/215.)*(.65+.35*sin(clock*1.8+fi*1.7));
  sub+=col(0x60f0e8)*ray*.24;
 }

 // Midground Fluted Sunken Temple Columns + Glowing Runes + Swaying Sea-Kelp.
 for(int side=-1;side<=1;side+=2){
  float cx=side<0?40.:216.;
  float dx=x-cx;
  if(abs(dx)<14.&&y>16.&&y<186.){
   float fl=sin(dx*.8);
   ink(dx*float(side)>4.?0x103850:fl>.2?0x68b8b8:0x307888);
   // Glowing cyan rune bands carved into the columns.
   if(abs(dx)<6.&&mod(y+8.,26.)<3.&&y>44.&&y<162.){
    ink(0x98fff8);
    sub+=col(0x48f0f0)*.28;
   }
   // Lotus capital & plinth.
   if(y<28.||y>174.)ink(y<22.||y>180.?0xc8a848:0x509898);
  }
  // Swaying pixel-art sea-kelp ribbons along the column base.
  for(int k=0;k<2;k++){
   float kx=cx+float(side)*13.+float(k)*7.*float(side)+sin(y*.09-clock*2.2+float(k)*1.5)*4.5;
   if(abs(x-kx)<2.2&&y>105.+float(k)*24.&&y<186.){
    ink(k==0?0x187858:0x28a870);
   }
  }
 }

 // Central Stepped Stone Altar.
 V aq=p-V(128.,156.);
 if(box(aq-V(0,8),42.,6.))ink(aq.y<4.?0x70a8a8:0x285868);
 if(box(aq-V(0,0),32.,5.))ink(aq.y<-3.?0x88c0b8:0x306878);
 if(box(aq-V(0,-8),20.,4.)){
  ink(aq.y<-10.?0xe8c058:0x387888);
  if(abs(aq.x)<8.&&abs(aq.y+7.)<2.)ink(0x88fff8);
 }

 // Levitating Sacred Octahedral Crystal above the altar.
 float awaken=S(9.,18.,clock);
 V cq=p-V(128.,104.+floor(sin(clock*2.3)*3.5));
 float oct=abs(cq.x)*1.35+abs(cq.y);
 if(oct<24.){
  // Faceted pixel-art crystal shading.
  bool leftF=cq.x<0.;
  bool topF=cq.y<0.;
  ink(topF?(leftF?0xe8ffff:0x78f0f8):(leftF?0x38b8d8:0x1870a0));
  if(abs(cq.x)<3.&&abs(cq.y)<12.)ink(0xffffff);
  if(oct>21.5)ink(0xfff098);
 }
 // Rotating golden-cyan rune halo behind/around the crystal.
 float hr=length(cq/V(1.45,.55));
 if(abs(hr-22.)<1.6){
  float ha=atan(cq.y/.55,cq.x/1.45)+clock*1.5;
  if(mod(ha,0.52)<.28){
   ink(0xffe880);
   sub+=col(0x88f8ff)*.32;
  }
 }
 // Crystal Color Math glow + awakening harmonic light rings!
 float cr=length(cq);
 sub+=mix(col(0x48e8ff),col(0xffe890),awaken*.45)*exp(-cr*.045)*(.58+.35*awaken);
 if(awaken>.02){
  float ringR=mod(clock*32.,88.);
  float ring=exp(-abs(cr-ringR)*.45)*sat(1.-ringR/88.)*awaken;
  sub+=col(0xa0fff8)*ring*.52;
 }

 // Rising translucent air bubbles & bioluminescent motes.
 for(int i=0;i<14;i++){
  float fi=float(i);
  float bx=18.+mod(fi*53.7,220.)+sin(clock*1.8+fi)*4.;
  float by=224.-mod(clock*(14.+mod(fi*7.3,12.))+fi*31.,216.);
  float br=1.4+mod(fi,2.2);
  float bd=length(p-V(bx,by));
  if(bd<br){
   sub+=col(0xc8ffff)*(bd>br-.9?.55:.22);
  }
 }
}

// Crisp 5x7 bitmap glyphs for "65816" (column-major 5 columns per digit, bit 0 = top).
int digit5x7(int d,int colIdx){
 // 0='6', 1='5', 2='8', 3='1'
 int g[20]=int[](
  62,73,73,73,50,   // 6
  39,69,69,69,57,   // 5
  54,73,73,73,54,   // 8
  0,66,127,64,0     // 1
 );
 int idx=d==6?0:d==5?1:d==8?2:3;
 return g[idx*5+colIdx];
}

// Crisp 4x5 pixel font for subtitle "S-PPU · SPC700 · MODE 7".
bool char4x5(int ch,int cx,int cy){
 if(cx<0||cx>3||cy<0||cy>4)return false;
 int bits=0;
 if(ch==0)bits=0x7861e;      // S
 else if(ch==1)bits=0x00600; // -
 else if(ch==2)bits=0xe9e88; // P
 else if(ch==3)bits=0x99996; // U
 else if(ch==4)bits=0x00600; // dot (center)
 else if(ch==5)bits=0x78887; // C
 else if(ch==6)bits=0xf1244; // 7
 else if(ch==7)bits=0x69996; // 0
 else if(ch==8)bits=0x9ff99; // M
 else if(ch==9)bits=0x69996; // O
 else if(ch==10)bits=0xe999e;// D
 else if(ch==11)bits=0xf8e8f;// E
 else return false;
 if(ch==4)return cx==1&&cy==2;
 int row=(bits>>((4-cy)*4))&15;
 return ((row>>(3-cx))&1)==1;
}

// Act 4: Serene SNES Title Plate "65816" above the starlit Mode 7 cloud sea.
void actTitle(float clock){
 float hor=148.;
 c=hdma4(y/hor,0x0c0c34,0x241858,0x783868,0xe89088,.35,.74);
 stars(hor-10.,.991,clock*.8);
 mode7Clouds(hor,1.0,.03,true);

 // Distant glowing observatory silhouette on the horizon.
 V oq=p-V(128.,136.);
 if(oval(oq-V(0,-6),11.,8.)&&oq.y<-5.){ink(0x4878b8);sub+=col(0x88d8ff)*.32;}
 // Tiny flanking spires on distant observatory.
 for(int s=-1;s<=1;s+=2){
  V sq=oq-V(float(s)*14.,-8.);
  if(abs(sq.x)<2.&&sq.y>-6.&&sq.y<6.)ink(0x302858);
  if(length(sq-V(0,-7.))<1.5)ink(0xffe890);
 }
 if(box(oq-V(0,-1),16.,4.)){
  ink(0x282048);
  if(abs(oq.y+1.)<2.&&mod(floor(oq.x+16.),4.)<2.&&abs(oq.x)<12.)ink(0xffc860);
 }
 if(box(oq-V(0,4),12.,3.))ink(0x1c1438);
 sub+=col(0xffc878)*exp(-length(oq)*.07)*.32;

 // Classic SNES RPG translucent Color Math window box with double silver border.
 float rev=S(.4,1.6,clock);
 if(rev>.01){
  V wq=p-V(128.,70.);
  if(box(wq,94.,40.)){
   c=mix(c,c*.36+col(0x0c1438)*.64,rev);
   bool outer=abs(wq.x)>=92.||abs(wq.y)>=38.;
   bool inner=(abs(wq.x)>=89.&&abs(wq.x)<=90.)||(abs(wq.y)>=35.&&abs(wq.y)<=36.);
   if(outer)ink(0x203060);
   else if(inner)ink(wq.y<-30.?0xe8f4ff:0x88b0e0);
   if(abs(wq.x)>=88.&&abs(wq.y)>=34.)ink(0xffe070);
  }
 }

 // Large gleaming metallic pixel-art "65816" logo (5x7 glyphs @ 4x scale).
 int digits[5]=int[](6,5,8,1,6);
 float sheenX=mod(clock*68.,220.)-40.;
 for(int layer=0;layer<2;layer++){
  V base=V(68.,44.)+(layer==0?V(2.,2.):V(0.,0.));
  V lp=p-base;
  if(lp.x>=0.&&lp.x<120.&&lp.y>=0.&&lp.y<28.){
   int di=int(lp.x)/24;
   int lx=int(lp.x)%24;
   int gx=lx/4;
   int gy=int(lp.y)/4;
   if(gx<5&&clock>.6+float(di)*.14){
    if(((digit5x7(digits[di],gx)>>gy)&1)==1){
     if(layer==0){
      ink(0x101030);
     }else{
      vec3 gcol=gy<2?col(0xfffce0):gy<4?col(0xffe068):gy<5?col(0xd89028):col(0x985820);
      if(int(lp.y)%4==0&&gy==0)gcol=col(0xffffff);
      c=gcol;
      float sh=exp(-abs((lp.x-lp.y*.6)-sheenX)*.16);
      sub+=col(0xffffe0)*sh*.65;
     }
    }
   }
  }
 }

 // Subtitle "S-PPU · SPC700 · MODE 7" (23 chars * 5px = 115px wide, centered at x=71, y=88).
 int subTxt[23]=int[](0,1,2,2,3,99,4,99,0,2,5,6,7,7,99,4,99,8,9,10,11,99,6);
 if(clock>1.8){
  for(int layer=0;layer<2;layer++){
   V sp=p-V(71.,88.)-(layer==0?V(1.,1.):V(0.,0.));
   if(sp.x>=0.&&sp.x<115.&&sp.y>=0.&&sp.y<5.){
    int ci=int(sp.x)/5;
    int cx=int(sp.x)%5;
    int cy=int(sp.y);
    if(cx<4&&char4x5(subTxt[ci],cx,cy)){
     if(layer==0)ink(0x081028);
     else{ink(0xb0ecff);sub+=col(0x40b8ff)*.18;}
    }
   }
  }
 }

 // Gentle floating golden star-motes.
 for(int i=0;i<12;i++){
  float fi=float(i);
  float mx=16.+mod(fi*43.1+clock*(5.+mod(fi,4.)),224.);
  float my=16.+mod(fi*29.7-clock*(3.+mod(fi,3.)),196.);
  float md=length(p-V(mx,my));
  if(md<1.8)sub+=col(0xffe898)*(1.-md/1.8)*.55;
 }
}

void main(){
 V raw=floor(gl_FragCoord.xy);
 // Authentic SNES $2106 Hardware Mosaic transitions between acts (18s, 36s, 58s).
 float mPhase=0.;
 float cuts[3]=float[](18.,36.,58.);
 for(int i=0;i<3;i++){
  float d=abs(t-cuts[i]);
  if(d<.75)mPhase=max(mPhase,1.-d/.75);
 }
 int mSize=1+int(floor(mPhase*15.));
 p=floor(raw/float(mSize))*float(mSize);
 x=p.x;y=p.y;
 c=vec3(0);sub=vec3(0);

 if(t<18.){
  float hor=mix(116.,134.,S(0.,16.,t));
  c=hdma4(y/hor,0x101048,0x382078,0xb83870,0xffd888,.34,.72);
  stars(hor-24.,.991,t*1.2);
  // Crisp crescent moon in upper left sky.
  V moon=p-V(44.,32.);
  if(length(moon)<9.5){
   ink(length(moon-V(3,-1))<8.5?0xfff8d8:0xd8c8a0);
   if(length(moon-V(-3,-2))<8.)c=hdma4(y/hor,0x101048,0x382078,0xb83870,0xffd888,.34,.72);
  }
  sub+=col(0xffe8a0)*sat(1.-length(moon)/22.)*.20;
  mode7Clouds(hor,2.2,.08,false);
  observatory(t);
 }else if(t<36.){
  actAstrolabe(t-18.);
 }else if(t<58.){
  actTemple(t-36.);
 }else{
  actTitle(t-58.);
 }

 // SNES Hardware Color Math: combine Main Screen + Subscreen additive layer.
 c=c+sub;
 // Authentic SNES INIDISP ($2100) 16-step master brightness fade-in/fade-out.
 float fade=S(0.,1.2,t)*(1.-S(69.8,71.85,t));
 if(frame<=0||frame>=4319)fade=0.;
 float bright=floor(sat(fade)*15.+.5)/15.;
 // Strict 15-bit BGR palette quantization (5 bits per channel with hardware bit replication).
 uvec3 q5=uvec3(floor(clamp(c*bright,0.,1.)*31.+.5));
 color=vec4(vec3((q5<<3u)|(q5>>2u))/255.,1);
}
