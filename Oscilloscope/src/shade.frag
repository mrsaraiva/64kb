layout(location=0)uniform int frame;
out vec4 color;

const float PI=3.14159265;
const float TAU=6.28318530;

// Distance from point p to vector line segment a-b.
float segDist(vec2 p,vec2 a,vec2 b){
 vec2 pa=p-a,ba=b-a;
 float d2=dot(ba,ba);
 float h=d2>1e-5?clamp(dot(pa,ba)/d2,0.,1.):0.;
 return length(pa-ba*h);
}

// Phosphor electron-beam profile: crisp white-hot core + soft luminous halo.
float beam(float d,float w,float inten){
 float c=exp(-(d*d)/(w*w));
 float h=exp(-d/(w*2.6))*.30;
 return (c+h)*inten;
}

// 3D rotation helpers.
vec3 rotX(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
vec3 rotY(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}
vec3 rotZ(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}

// Perspective projection with depth-cued brightness (brighter near, dimmer far).
vec3 proj3(vec3 v,float fov){
 float iz=1./max(v.z,.35);
 return vec3(v.x*fov*iz,v.y*fov*iz,v.z);
}

float drawSeg3(vec2 p,vec3 a3,vec3 b3,float fov,float w,float baseInten){
 if(a3.z<.35||b3.z<.35)return 0.;
 vec3 pa=proj3(a3,fov),pb=proj3(b3,fov);
 float zm=.5*(a3.z+b3.z);
 float depthCue=clamp(2.2/(0.55+zm*0.26),0.14,1.25);
 return beam(segDist(p,pa.xy,pb.xy),w,baseInten*depthCue);
}

// Stroke-vector Hershey/Vectrex typography on a 3x5 vertex grid (vertices 0..14).
// Each stroke is 8 bits: (a<<4)|b; up to 8 strokes packed in uvec2(w0,w1).
#define S1(a,b) (uint((a)<<4)|uint(b))
#define P4(a,b,c,d) (uint(a)|(uint(b)<<8)|(uint(c)<<16)|(uint(d)<<24))

uvec2 glyphData(int ch){
 // Digits 0-9 (48..57)
 if(ch==48)return uvec2(P4(S1(1,3),S1(3,9),S1(9,13),S1(13,11)),P4(S1(11,5),S1(5,1),S1(3,11),0)); // 0
 if(ch==49)return uvec2(P4(S1(3,1),S1(1,13),S1(12,14),0),0u); // 1
 if(ch==50)return uvec2(P4(S1(3,1),S1(1,5),S1(5,12),S1(12,14)),0u); // 2
 if(ch==51)return uvec2(P4(S1(0,2),S1(2,7),S1(7,11),S1(11,13)),P4(S1(13,9),0,0,0)); // 3
 if(ch==52)return uvec2(P4(S1(0,6),S1(6,8),S1(2,14),0),0u); // 4
 if(ch==53)return uvec2(P4(S1(2,0),S1(0,6),S1(6,7),S1(7,11)),P4(S1(11,13),S1(13,12),0,0)); // 5
 if(ch==54)return uvec2(P4(S1(2,1),S1(1,3),S1(3,9),S1(9,13)),P4(S1(13,11),S1(11,8),S1(8,6),0)); // 6
 if(ch==55)return uvec2(P4(S1(0,2),S1(2,13),0,0),0u); // 7
 if(ch==56)return uvec2(P4(S1(1,3),S1(3,8),S1(8,11),S1(11,13)),P4(S1(13,9),S1(9,6),S1(6,5),S1(5,1))); // 8
 if(ch==57)return uvec2(P4(S1(12,13),S1(13,11),S1(11,5),S1(5,1)),P4(S1(1,3),S1(3,6),S1(6,8),0)); // 9
 // Punctuation
 if(ch==58)return uvec2(P4(S1(4,4),S1(10,10),0,0),0u); // :
 if(ch==45)return uvec2(P4(S1(6,8),0,0,0),0u); // -
 if(ch==46)return uvec2(P4(S1(7,7),0,0,0),0u); // middle dot (.)
 // Uppercase letters
 if(ch==65)return uvec2(P4(S1(12,1),S1(1,14),S1(9,11),0),0u); // A
 if(ch==66)return uvec2(P4(S1(0,12),S1(0,1),S1(1,5),S1(5,7)),P4(S1(7,6),S1(7,11),S1(11,13),S1(13,12))); // B
 if(ch==67)return uvec2(P4(S1(5,1),S1(1,3),S1(3,9),S1(9,13)),P4(S1(13,11),0,0,0)); // C
 if(ch==68)return uvec2(P4(S1(0,12),S1(0,1),S1(1,5),S1(5,11)),P4(S1(11,13),S1(13,12),0,0)); // D
 if(ch==69)return uvec2(P4(S1(2,0),S1(0,12),S1(12,14),S1(6,7)),0u); // E
 if(ch==70)return uvec2(P4(S1(2,0),S1(0,12),S1(6,7),0),0u); // F
 if(ch==71)return uvec2(P4(S1(5,1),S1(1,3),S1(3,9),S1(9,13)),P4(S1(13,11),S1(11,8),S1(8,7),0)); // G
 if(ch==72)return uvec2(P4(S1(0,12),S1(2,14),S1(6,8),0),0u); // H
 if(ch==73)return uvec2(P4(S1(0,2),S1(1,13),S1(12,14),0),0u); // I
 if(ch==75)return uvec2(P4(S1(0,12),S1(2,6),S1(6,14),0),0u); // K
 if(ch==76)return uvec2(P4(S1(0,12),S1(12,14),0,0),0u); // L
 if(ch==77)return uvec2(P4(S1(12,0),S1(0,7),S1(7,2),S1(2,14)),0u); // M
 if(ch==78)return uvec2(P4(S1(12,0),S1(0,14),S1(14,2),0),0u); // N
 if(ch==79)return uvec2(P4(S1(1,3),S1(3,9),S1(9,13),S1(13,11)),P4(S1(11,5),S1(5,1),0,0)); // O
 if(ch==80)return uvec2(P4(S1(12,0),S1(0,1),S1(1,5),S1(5,7)),P4(S1(7,6),0,0,0)); // P
 if(ch==82)return uvec2(P4(S1(12,0),S1(0,1),S1(1,5),S1(5,7)),P4(S1(7,6),S1(7,14),0,0)); // R
 if(ch==83)return uvec2(P4(S1(2,1),S1(1,3),S1(3,6),S1(6,8)),P4(S1(8,11),S1(11,13),S1(13,12),0)); // S
 if(ch==84)return uvec2(P4(S1(0,2),S1(1,13),0,0),0u); // T
 if(ch==85)return uvec2(P4(S1(0,9),S1(9,13),S1(13,11),S1(11,2)),0u); // U
 if(ch==86)return uvec2(P4(S1(0,13),S1(13,2),0,0),0u); // V
 if(ch==87)return uvec2(P4(S1(0,12),S1(12,7),S1(7,14),S1(14,2)),0u); // W
 if(ch==88)return uvec2(P4(S1(0,14),S1(2,12),0,0),0u); // X
 if(ch==89)return uvec2(P4(S1(0,7),S1(2,7),S1(7,13),0),0u); // Y
 return uvec2(0u);
}

vec2 gv(uint idx){
 return vec2(float(idx%3u)-1.,1.-float(idx/3u)*.5);
}

float drawGlyph(vec2 lp,int ch,vec2 halfSz,float w){
 uvec2 d=glyphData(ch);
 if(d.x==0u)return 0.;
 float md=1e4;
 for(int i=0;i<8;i++){
  uint word=i<4?d.x:d.y;
  uint s=(word>>uint((i&3)*8))&255u;
  if(s==0u)break;
  vec2 a=gv(s>>4)*halfSz;
  vec2 b=gv(s&15u)*halfSz;
  md=min(md,segDist(lp,a,b));
 }
 return beam(md,w,1.0);
}

// Fast O(1)-per-pixel centered vector string renderer.
float drawStr(vec2 p,vec2 center,float stepX,vec2 halfSz,float w,int len,int chars[28]){
 float totalW=float(len)*stepX;
 float x0=center.x-totalW*.5;
 if(abs(p.y-center.y)>halfSz.y+3.5||p.x<x0-2.||p.x>x0+totalW+2.)return 0.;
 int idx=int(floor((p.x-x0)/stepX));
 if(idx<0||idx>=len)return 0.;
 vec2 lp=vec2(p.x-(x0+(float(idx)+.5)*stepX),p.y-center.y);
 return drawGlyph(lp,chars[idx],halfSz,w);
}

// Etched oscilloscope graticule (pure vector lines & center tick marks).
float graticule(vec2 p,float reveal){
 float v=0.;
 vec2 ap=abs(p);
 // Outer scope bezel frame (+/- 148, +/- 108)
 float fx=148.*reveal,fy=108.*reveal;
 if(reveal>.05){
  float dBox=min(
   min(segDist(p,vec2(-fx,-fy),vec2(fx,-fy)),segDist(p,vec2(-fx,fy),vec2(fx,fy))),
   min(segDist(p,vec2(-fx,-fy),vec2(-fx,fy)),segDist(p,vec2(fx,-fy),vec2(fx,fy)))
  );
  v+=beam(dBox,.65,.20*reveal);
  // Corner calibration ticks
  float cLen=10.*reveal;
  float dCor=min(
   segDist(ap,vec2(fx-cLen,fy),vec2(fx,fy)),
   segDist(ap,vec2(fx,fy-cLen),vec2(fx,fy))
  );
  v+=beam(dCor,.65,.32*reveal);
 }
 // Major division grid lines (spacing 32 px) inside scope bounds
 if(ap.x<fx&&ap.y<fy){
  float gx=abs(mod(p.x+16.,32.)-16.);
  float gy=abs(mod(p.y+16.,32.)-16.);
  v+=beam(gx,.55,.065*reveal)+beam(gy,.55,.065*reveal);
  // Center X/Y axes slightly brighter
  v+=beam(ap.x,.6,.09*reveal)+beam(ap.y,.6,.09*reveal);
  // Fine subdivision ticks along central axes (every 8 px)
  float tx=abs(mod(p.x+4.,8.)-4.);
  float ty=abs(mod(p.y+4.,8.)-4.);
  if(ap.y<3.2)v+=beam(tx,.5,.15*reveal);
  if(ap.x<3.2)v+=beam(ty,.5,.15*reveal);
 }
 return v;
}

// Parametric Lissajous point for ratio (fx, fy) and phase delta.
vec2 lissPt(float s,float fx,float fy,float delta,vec2 rad){
 return vec2(sin(fx*s+delta),sin(fy*s))*rad;
}

// Act I: Calibration & Lissajous (0..16s)
void act1(vec2 p,float lt,inout float gB,inout float aB){
 float wake=smoothstep(0.05,1.8,lt);
 float grat=smoothstep(0.4,2.4,lt);
 gB+=graticule(p,grat);

 // Initial beam wake dot & expanding calibration crosshairs (0..2.6s)
 if(lt<2.8){
  float dotEnv=smoothstep(0.02,0.35,lt)*(1.-smoothstep(2.0,2.75,lt));
  gB+=beam(length(p),1.6+1.2*sin(lt*9.)*.2,2.4*dotEnv);
  float crossLen=140.*smoothstep(0.3,2.0,lt);
  float cFade=1.-smoothstep(1.9,2.7,lt);
  gB+=beam(segDist(p,vec2(-crossLen,0.),vec2(crossLen,0.)),.7,.7*cFade);
  gB+=beam(segDist(p,vec2(0.,-crossLen*.72),vec2(0.,crossLen*.72)),.7,.7*cFade);
 }

 // Lissajous harmonic morphing (1:1 -> 3:2 -> 5:4 -> 7:5)
 float lissIn=smoothstep(1.9,3.1,lt);
 if(lissIn>0.001){
  float segT=clamp((lt-2.4)/3.3,0.,3.99);
  int st=int(floor(segT));
  float frac=smoothstep(0.65,0.98,fract(segT));
  vec2 ratios[5]=vec2[5](vec2(1.,1.),vec2(3.,2.),vec2(5.,4.),vec2(7.,5.),vec2(7.,5.));
  vec2 r0=ratios[st];
  vec2 r1=ratios[min(st+1,3)];
  float delta=lt*0.85+0.4*sin(lt*0.5);
  vec2 rad=vec2(102.,66.)*lissIn;
  vec2 center=vec2(0.,-3.);

  // Primary luminous Lissajous trace with physics-accurate dwell brightness
  const int STEPS=128;
  vec2 prev=center+mix(lissPt(0.,r0.x,r0.y,delta,rad),lissPt(0.,r1.x,r1.y,delta,rad),frac);
  for(int i=1;i<=STEPS;i++){
   float s=TAU*float(i)/float(STEPS);
   vec2 cur=center+mix(lissPt(s,r0.x,r0.y,delta,rad),lissPt(s,r1.x,r1.y,delta,rad),frac);
   float d=segDist(p,prev,cur);
   if(d<5.5){
    float speed=max(length(cur-prev),0.9);
    float dwell=clamp(5.6/speed,0.75,2.25);
    float b=beam(d,.78,dwell*lissIn);
    float j=i>1?beam(length(p-prev),.78,dwell*lissIn):0.;
    gB+=max(0.,b-j*.92);
   }
   prev=cur;
  }

  // Secondary harmonic ghost trace (subtle phase offset)
  vec2 gRad=rad*0.72;
  vec2 gPrev=center+lissPt(0.,r0.x,r0.y,delta+0.55,gRad);
  for(int i=1;i<=80;i++){
   float s=TAU*float(i)/80.;
   vec2 cur=center+lissPt(s,r0.x,r0.y,delta+0.55,gRad);
   float d=segDist(p,gPrev,cur);
   if(d<4.0){
    float b=beam(d,.70,.30*lissIn);
    float j=i>1?beam(length(p-gPrev),.70,.30*lissIn):0.;
    gB+=max(0.,b-j*.92);
   }
   gPrev=cur;
  }

  // Live corner CH1 (left) & CH2 (right) mini-waveform traces
  if(p.x<-88.&&p.y>46.){
   vec2 mPrev=vec2(-140.,72.+10.*sin(delta));
   for(int i=1;i<=16;i++){
    float u=float(i)/16.;
    vec2 cur=vec2(-140.+u*44.,72.+10.*sin(r0.x*TAU*u+delta));
    gB+=beam(segDist(p,mPrev,cur),.62,.65*lissIn);
    mPrev=cur;
   }
  }
  if(p.x>88.&&p.y>46.){
   vec2 mPrev=vec2(96.,72.+10.*sin(0.));
   for(int i=1;i<=16;i++){
    float u=float(i)/16.;
    vec2 cur=vec2(96.+u*44.,72.+10.*sin(r0.y*TAU*u));
    gB+=beam(segDist(p,mPrev,cur),.62,.65*lissIn);
    mPrev=cur;
   }
  }
 }

 // Stroke-vector typography: "OSCILLOSCOPE . XY"
 float txtEnv=smoothstep(1.2,2.4,lt);
 if(txtEnv>0.01){
  int title[28]=int[28](79,83,67,73,76,76,79,83,67,79,80,69,32,46,32,88,89,0,0,0,0,0,0,0,0,0,0,0);
  gB+=drawStr(p,vec2(0.,93.),7.5,vec2(2.4,4.2),.68,17,title)*txtEnv*1.15;

  // Bottom ratio readout: "CH1  X:Y  CH2"
  int segI=clamp(int(floor(max(lt-2.4,0.)/3.3)),0,3);
  int num=segI==0?49:(segI==1?51:(segI==2?53:55));
  int den=segI==0?49:(segI==1?50:(segI==2?52:53));
  int sub[28]=int[28](67,72,49,32,32,num,58,den,32,32,67,72,50,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);
  gB+=drawStr(p,vec2(0.,-93.),7.2,vec2(2.2,3.8),.65,13,sub)*txtEnv*0.95;
 }
}

// Helper: wireframe 3D octahedron
float drawOctahedron(vec2 p,vec3 pos,float sz,vec3 ang,float fov,float inten){
 vec3 v[6]=vec3[6](
  vec3(sz,0,0),vec3(-sz,0,0),vec3(0,sz,0),vec3(0,-sz,0),vec3(0,0,sz),vec3(0,0,-sz)
 );
 for(int i=0;i<6;i++){
  vec3 r=rotZ(rotY(rotX(v[i],ang.x),ang.y),ang.z);
  v[i]=r+pos;
 }
 int eA[12]=int[12](0,0,0,0,1,1,1,1,2,2,3,3);
 int eB[12]=int[12](2,3,4,5,2,3,4,5,4,5,4,5);
 float b=0.;
 for(int i=0;i<12;i++)b+=drawSeg3(p,v[eA[i]],v[eB[i]],fov,.68,inten);
 return b;
}

// Act II: Wireframe Vector Starfighter & Trench (16..32s)
void act2(vec2 p,float lt,inout float gB,inout float aB){
 gB+=graticule(p,0.65)*0.45;
 float fov=165.;

 // 1. Receding 3D wireframe vector trench corridor (octagonal ribs + guide rails)
 float speed=lt*4.8;
 float rw=2.6,rh=1.85,ch=0.55;
 vec2 ribPts[8]=vec2[8](
  vec2(-rw+ch,-rh),vec2(rw-ch,-rh),vec2(rw,-rh+ch),vec2(rw,rh-ch),
  vec2(rw-ch,rh),vec2(-rw+ch,rh),vec2(-rw,rh-ch),vec2(-rw,-rh+ch)
 );
 // Longitudinal guide rails from z=1.4 to z=16.0
 for(int k=0;k<8;k++){
  gB+=drawSeg3(p,vec3(ribPts[k],1.4),vec3(ribPts[k],16.0),fov,.62,.42);
 }
 // 8 scrolling wireframe corridor ribs
 for(int r=0;r<8;r++){
  float z=1.5+mod(float(r)*1.8-speed,14.4);
  for(int k=0;k<8;k++){
   vec2 a=ribPts[k],b=ribPts[(k+1)&7];
   gB+=drawSeg3(p,vec3(a,z),vec3(b,z),fov,.68,.80);
  }
 }

 // 2. Center targeting reticle (pure vector brackets)
 float retR=10.+2.*sin(lt*4.);
 float dRet=min(
  min(segDist(abs(p),vec2(retR,retR*.4),vec2(retR,retR)),segDist(abs(p),vec2(retR*.4,retR),vec2(retR,retR))),
  min(segDist(p,vec2(-3.,0.),vec2(3.,0.)),segDist(p,vec2(0.,-3.),vec2(0.,3.)))
 );
 gB+=beam(dRet,.58,.48);

 // 3. Flanking rotating 3D wireframe asteroid polyhedra (octahedra)
 for(int i=0;i<2;i++){
  float sgn=i==0?-1.:1.;
  float az=2.2+mod(float(i)*6.5-lt*3.6,12.5);
  vec3 apos=vec3(sgn*(1.35+0.25*sin(lt+float(i)*2.)),0.45*cos(lt*1.1+float(i)*3.),az);
  vec3 aang=vec3(lt*1.5+float(i),lt*2.1,lt*0.9);
  gB+=drawOctahedron(p,apos,0.44,aang,fov,0.95);
 }

 // 4. Hero 3D Wireframe Vectrex Starfighter
 vec3 shipPos=vec3(0.55*sin(lt*1.15),-0.28+0.18*cos(lt*1.6),3.15);
 float roll=-0.42*cos(lt*1.15);
 float pitch=0.14*sin(lt*1.6);
 float yaw=0.18*sin(lt*0.8);
 // 10 starfighter vertices:
 // 0:nose, 1:L-wingtip, 2:R-wingtip, 3:L-fuselage-rear, 4:R-fuselage-rear,
 // 5:canopy-top, 6:dorsal-fin-top, 7:tail-center, 8:L-cannon-tip, 9:R-cannon-tip
 vec3 sv[10]=vec3[10](
  vec3( 0.00, 0.00, 1.05), // 0 nose (pointing away into trench +Z)
  vec3(-1.05,-0.08,-0.55), // 1 L wingtip
  vec3( 1.05,-0.08,-0.55), // 2 R wingtip
  vec3(-0.24,-0.06,-0.65), // 3 L rear
  vec3( 0.24,-0.06,-0.65), // 4 R rear
  vec3( 0.00, 0.28, 0.05), // 5 canopy top
  vec3( 0.00, 0.44,-0.62), // 6 dorsal fin top
  vec3( 0.00,-0.06,-0.78), // 7 engine center
  vec3(-0.82,-0.06, 0.15), // 8 L cannon
  vec3( 0.82,-0.06, 0.15)  // 9 R cannon
 );
 for(int i=0;i<10;i++){
  vec3 v=rotY(rotX(rotZ(sv[i],roll),pitch),yaw);
  sv[i]=v+shipPos;
 }
 int seA[18]=int[18](0,0,0,0,1,2,3,1,2,5,5,5,5,6,6,1,2,3);
 int seB[18]=int[18](1,2,5,7,3,4,4,8,9,3,4,6,0,7,3,7,7,4);
 for(int i=0;i<18;i++){
  gB+=drawSeg3(p,sv[seA[i]],sv[seB[i]],fov,.78,1.35);
 }

 // Twin vector laser pulses firing into the trench
 float lz=mod(lt*14.,10.)+3.8;
 gB+=drawSeg3(p,vec3(shipPos.x-0.62,shipPos.y-0.06,lz),vec3(shipPos.x-0.62,shipPos.y-0.06,lz+1.3),fov,.82,1.55);
 gB+=drawSeg3(p,vec3(shipPos.x+0.62,shipPos.y-0.06,lz),vec3(shipPos.x+0.62,shipPos.y-0.06,lz+1.3),fov,.82,1.55);

 // Stroke-vector HUD
 int topT[28]=int[28](86,69,67,84,79,82,32,84,82,69,78,67,72,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);
 int botT[28]=int[28](83,84,65,82,70,73,71,72,84,69,82,32,32,88,89,45,51,68,0,0,0,0,0,0,0,0,0,0);
 gB+=drawStr(p,vec2(0.,106.),7.5,vec2(2.3,4.0),.66,13,topT)*1.15;
 gB+=drawStr(p,vec2(0.,-106.),7.0,vec2(2.1,3.6),.64,18,botT)*1.0;
}

// Act III: Amber Harmonograph & Torus (32..48s)
void act3(vec2 p,float lt,inout float gB,inout float aB){
 // Phosphor shifts cleanly to Tektronix P3 Amber
 aB+=graticule(p,1.0)*0.75;

 // 1. Concentric damped harmonograph rings weaving around the torus
 float hR1=96.,hR2=78.;
 vec2 prev1=vec2(0.),prev2=vec2(0.);
 const int HSTEPS=80;
 for(int i=0;i<=HSTEPS;i++){
  float th=TAU*float(i)/float(HSTEPS);
  float r1=hR1+11.*sin(3.*th+lt*1.1)+6.*cos(5.*th-lt*1.7);
  float r2=hR2+9.*cos(4.*th-lt*1.3)+5.*sin(7.*th+lt*0.9);
  vec2 c1=vec2(cos(th)*r1*1.12,sin(th)*r1*0.76);
  vec2 c2=vec2(cos(th)*r2*1.12,sin(th)*r2*0.76);
  if(i>0){
   float d1=segDist(p,prev1,c1);
   float d2=segDist(p,prev2,c2);
   if(d1<5.){
    float b1=beam(d1,.72,.78);
    float j1=i>1?beam(length(p-prev1),.72,.78):0.;
    aB+=max(0.,b1-j1*.92);
   }
   if(d2<5.){
    float b2=beam(d2,.68,.50);
    float j2=i>1?beam(length(p-prev2),.68,.50):0.;
    aB+=max(0.,b2-j2*.92);
   }
  }
  prev1=c1;prev2=c2;
 }

 // 2. Rotating 3D wireframe Torus (meridian + latitude rings, depth-cued)
 if(length(p)<108.){
  float fov=175.;
  float R=1.55,r=0.64;
  float ax=0.68+lt*0.55,ay=lt*0.72,az=0.35*sin(lt*0.4);
  vec3 center=vec3(0.,0.,4.8);

  // 12 meridian rings (8 segments each)
  for(int i=0;i<12;i++){
   float u=TAU*float(i)/12.;
   float cu=cos(u),su=sin(u);
   vec3 prev3=vec3(0.);
   for(int j=0;j<=8;j++){
    float v=TAU*float(j)/8.;
    float rr=R+r*cos(v);
    vec3 pt=vec3(rr*cu,rr*su,r*sin(v));
    pt=rotZ(rotY(rotX(pt,ax),ay),az)+center;
    if(j>0)aB+=drawSeg3(p,prev3,pt,fov,.68,.88);
    prev3=pt;
   }
  }
  // 6 latitude rings (16 segments each)
  for(int j=0;j<6;j++){
   float v=TAU*float(j)/6.;
   float rr=R+r*cos(v);
   float zz=r*sin(v);
   vec3 prev3=vec3(0.);
   for(int i=0;i<=16;i++){
    float u=TAU*float(i)/16.;
    vec3 pt=vec3(rr*cos(u),rr*sin(u),zz);
    pt=rotZ(rotY(rotX(pt,ax),ay),az)+center;
    if(i>0)aB+=drawSeg3(p,prev3,pt,fov,.68,.82);
    prev3=pt;
   }
  }
 }

 // 3. Stroke-vector Tektronix P3 telemetry: "AMBER HARMONOGRAPH" & "X:CH1  Y:CH2  PHASE:90"
 int topT[28]=int[28](65,77,66,69,82,32,72,65,82,77,79,78,79,71,82,65,80,72,0,0,0,0,0,0,0,0,0,0);
 int botT[28]=int[28](88,58,67,72,49,32,32,89,58,67,72,50,32,32,80,72,65,83,69,58,57,48,0,0,0,0,0,0);
 aB+=drawStr(p,vec2(0.,95.),7.4,vec2(2.3,4.0),.66,18,topT)*1.12;
 aB+=drawStr(p,vec2(0.,-95.),6.8,vec2(2.0,3.6),.64,22,botT)*1.05;
}

// Act IV: Dual-Trace Symphony (48..64s)
void act4(vec2 p,float lt,inout float gB,inout float aB){
 // Collapse into a single glowing phosphor dot over final 2.5s (lt 13.5..16.0)
 float collapse=smoothstep(13.2,15.4,lt);
 float scale=max(1.-collapse,0.001);
 float fadeOut=1.-smoothstep(15.2,15.95,lt);
 vec2 sp=p/scale;

 if(collapse<0.98){
  float env=(1.-collapse);
  gB+=graticule(p,env)*0.55;

  // 1. Dual-trace tilted 3D orbital waveform rings (CH1 P31 green + CH2 P3 amber)
  float fov=175.;
  vec3 center=vec3(0.,0.,4.9);
  const int RSTEPS=64;
  vec3 pG=vec3(0.),pA=vec3(0.);
  for(int i=0;i<=RSTEPS;i++){
   float th=TAU*float(i)/float(RSTEPS);
   // Green CH1 orbital ring with 5-lobe harmonic wave
   float rg=2.15+0.26*sin(5.*th+lt*2.6);
   vec3 vG=vec3(cos(th)*rg,0.22*cos(3.*th-lt*2.1),sin(th)*rg);
   vG=rotZ(rotX(vG,0.52),0.32+0.15*sin(lt*0.7))+center;
   // Amber CH2 counter-tilted orbital ring with 4-lobe harmonic wave
   float ra=1.95+0.24*cos(4.*th-lt*2.2);
   vec3 vA=vec3(cos(th)*ra,0.20*sin(4.*th+lt*1.8),sin(th)*ra);
   vA=rotZ(rotX(vA,-0.58),-0.38-0.14*cos(lt*0.6))+center;
   if(i>0){
    vec3 ppG=proj3(pG,fov),ppA=proj3(pA,fov);
    float bg=drawSeg3(sp,pG,vG,fov,.72,1.02);
    float jg=i>1?beam(length(sp-ppG.xy),.72,1.02*clamp(2.2/(0.55+pG.z*0.26),0.14,1.25)):0.;
    gB+=max(0.,bg-jg*.92)*env;
    float ba=drawSeg3(sp,pA,vA,fov,.72,1.02);
    float ja=i>1?beam(length(sp-ppA.xy),.72,1.02*clamp(2.2/(0.55+pA.z*0.26),0.14,1.25)):0.;
    aB+=max(0.,ba-ja*.92)*env;
   }
   pG=vG;pA=vA;
  }

  // 2. Morphing 3D Wireframe Geodesic Icosahedron (P31 Green)
  if(length(sp)<92.){
   float phi=1.61803399;
   float breathe=0.72+0.10*sin(lt*2.2);
   vec3 iv[12]=vec3[12](
    vec3(-1, phi,0),vec3( 1, phi,0),vec3(-1,-phi,0),vec3( 1,-phi,0),
    vec3(0,-1, phi),vec3(0, 1, phi),vec3(0,-1,-phi),vec3(0, 1,-phi),
    vec3( phi,0,-1),vec3( phi,0, 1),vec3(-phi,0,-1),vec3(-phi,0, 1)
   );
   float ax=lt*0.62,ay=lt*0.85,az=lt*0.31;
   for(int i=0;i<12;i++){
    float w=breathe*(1.+0.08*sin(lt*3.+float(i)*1.3));
    iv[i]=rotZ(rotY(rotX(normalize(iv[i])*w*1.65,ax),ay),az)+center;
   }
   // 30 icosahedron edges
   int eA[30]=int[30](0,0,0,0,0, 1,1,1,1, 2,2,2,2, 3,3,3, 4,4,4, 5,5, 6,6, 7,7, 8,8, 9, 10,11);
   int eB[30]=int[30](1,5,7,10,11, 5,7,8,9, 3,4,6,10, 4,6,8, 5,9,11, 9,11, 7,8, 8,10, 9,3, 3, 11,2);
   for(int i=0;i<30;i++){
    gB+=drawSeg3(sp,iv[eA[i]],iv[eB[i]],fov,.72,1.05)*env;
   }

   // 3. Inner counter-rotating Wireframe Octahedron (P3 Amber)
   aB+=drawOctahedron(sp,center,0.78,vec3(-lt*1.1,-lt*1.4,lt*0.7),fov,1.15)*env;
  }

  // 4. Stroke-vector lockup: "VECTREX . XY PHOSPHOR . 64KB"
  int lockT[28]=int[28](86,69,67,84,82,69,88,32,46,32,88,89,32,80,72,79,83,80,72,79,82,32,46,32,54,52,75,66);
  int dualT[28]=int[28](67,72,49,58,80,51,49,32,32,67,72,50,58,80,51,32,32,68,85,65,76,45,66,69,65,77,0,0);
  gB+=drawStr(p,vec2(0.,95.),6.8,vec2(2.0,3.8),.64,28,lockT)*1.15*env;
  aB+=drawStr(p,vec2(0.,-95.),6.8,vec2(2.0,3.5),.62,26,dualT)*1.05*env;
 }

 // Final beam collapse to a single white-hot phosphor dot fading to pure black
 if(collapse>0.01){
  float dotInt=smoothstep(0.05,0.65,collapse)*fadeOut;
  float r=mix(4.5,1.2,collapse);
  gB+=beam(length(p),r,2.6*dotInt);
  aB+=beam(length(p),r*1.15,1.1*dotInt);
 }
}

// Phosphor tone-mapper: P31 Green + Tektronix P3 Amber with white-hot core saturation.
vec3 phosphorMap(float g,float a){
 vec3 colG=vec3(0.05,0.92,0.34)*(1.-exp(-g*1.18))
          +vec3(0.84,1.00,0.90)*smoothstep(0.92,2.25,g)*0.86;
 vec3 colA=vec3(1.00,0.56,0.06)*(1.-exp(-a*1.18))
          +vec3(1.00,0.93,0.74)*smoothstep(0.92,2.25,a)*0.86;
 return clamp(colG+colA,0.,1.);
}

void main(){
 if(frame<=0||frame>=3839){
  color=vec4(0.,0.,0.,1.);
  return;
 }
 float t=float(frame)/60.;
 // Centered coordinates: x in [-160, 160], y in [-120, 120] (+Y is UP in output image).
 vec2 p=vec2(gl_FragCoord.x-160.,120.-gl_FragCoord.y);

 float gB=0.,aB=0.;
 if(t<16.)act1(p,t,gB,aB);
 else if(t<32.)act2(p,t-16.,gB,aB);
 else if(t<48.)act3(p,t-32.,gB,aB);
 else act4(p,t-48.,gB,aB);

 // Brief clean act-transition beam flash/dip (0.2s)
 float actT=mod(t,16.);
 float actFade=smoothstep(0.,0.18,actT)*smoothstep(16.,15.82,actT);
 if(t<0.25)actFade=smoothstep(0.,0.22,t);
 if(t>63.6)actFade=1.;

 color=vec4(phosphorMap(gB*actFade,aB*actFade),1.);
}
