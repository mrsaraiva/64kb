#version 450 core
layout(location=0) out vec4 fragColor;
uniform int uFrame;
uniform vec2 uRes;
#define V vec2
#define P 3.141593
#define B .045
#define W .94
float c,t,aa,lit;
V lips;
float sat(float x){return clamp(x,0.,1.);}
float S(float a,float b,float x){return smoothstep(a,b,x);}
float go(float a,float b){return S(a,b,t);}
float hold(float a,float b,float d){return go(a,a+d)-go(b,b+d);}
float pop(float u,float d){return exp(-pow(abs(t-u)/d,2.));}
float hash(V p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(V p){
 V i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+V(1,0)),f.x),mix(hash(i+V(0,1)),hash(i+1.),f.x),f.y);
}
V rot(V p,float a){float s=sin(a),k=cos(a);return mat2(k,-s,s,k)*p;}
float el(V p,float x,float y){return (length(p/V(x,y))-1.)*min(x,y);}
float box(V p,float x,float y){V q=abs(p)-V(x,y);return min(max(q.x,q.y),0.)+length(max(q,0.));}
float seg(V p,V a,V b){
 V v=b-a;return length(p-a-v*sat(dot(p-a,v)/max(.001,dot(v,v))));
}
// Local coordinates along a bowed stroke.
float arc(V p,V a,V b,float bend){
 V d=b-a;float l=length(d);if(l<.1)return length(p-a);d/=l;
 V q=V(dot(p-a,d),dot(p-a,V(-d.y,d.x)));
 float h=sat(q.x/l);q.y-=4.*bend*h*(1.-h);
 return length(V(q.x-h*l,q.y));
}
void paint(float d,float k){c=mix(c,k,1.-S(-aa,aa,d));}
void ink(float d,float k){paint(d-2.5,B);paint(d,k);}
#define E(x,y,w,h) el(p-V(x,y),float(w),float(h))
#define L(x,y,z,w) seg(p,V(x,y),V(z,w))
#define A(x,y,z,w,h) arc(p,V(x,y),V(z,w),float(h))
#define I(d) paint(d,B)
#define F(d) paint(d,W)
void sparkle(V p,float r,float k){
 p=abs(p)/r;float d=sqrt(p.x)+sqrt(p.y*.69);
 paint((d-1.)*r*.58,k);
}
void glove(V p,float ang,float sh){
 p=rot(p,ang);
 float f=mix(W,B,sh);
 ink(el(p+V(14,0),6.,16.),f);
 float d=min(E(3,0,17,16),L(-2,9,6,21)-6.);
 for(int i=-1;i<=1;i++){
 float y=float(i);
 d=min(d,seg(p,V(10,y*8.),V(26.-abs(y)*5.,y*11.+2.))-5.8);
 }
 ink(d,f);
 I(min(A(10,4,22,7,1),A(10,-5,22,-4,1))-1.1);
 I(A(-4,9,6,6,2)-1.2);
}
void boot(V p,float a,float sh){
 p=rot(p,a);
 float d=min(E(1,3,19,18),E(22,2,29,18));
 d=min(d,E(16,-7,34,10));
 ink(d,B);
 paint(max(d+2.,abs(p.y+10.+.003*p.x*p.x)-1.8),mix(.73,B,sh));
 paint(E(32,12,8,3),mix(W,B,sh));
 for(int j=0;j<3;j++)paint(seg(p,V(j*5,13),V(j*5+4,18))-1.5,mix(W,B,sh));
}
void bowler(V p,float sh){
 float d=min(E(0,23,51,46),box(p-V(0,13),50.,12.));
 I(d-2.);
 paint(max(d,abs(p.y-15.+.002*p.x*p.x)-7.),mix(.72,B,sh));
 paint(A(-39,42,-15,60,4)-2.,mix(.7,B,sh));
 ink(A(-73,6,74,7,-9)-6.,B);
 paint(A(-65,7,68,7,-6)-1.3,mix(.49,B,sh));
}
// Brim travels from the left hand to the light and back by way of the rafters.
V brim(){
 float sweep=go(19.08,19.86);
 V q=mix(V(-12,373),V(244,473),sweep);
 q.y+=sin(P*sweep)*114.;
 float flight=sat((t-20.33)/2.);
 return mix(q,V(-28,365),flight)+V(40.,379.)*sin(flight*P);
}
float gust(){
 return pop(14.38,.22)+pop(18.31,.21)+pop(20.32,.18);
}
// A front-view replacement for the double take. The two cheeks, nose,
// ears and the brim have their own outlines here.
void takeFace(V p,float lift){
 float bonk=hold(22.32,23.39,.1);
 float down=hold(8.4,9.08,.15);
 float open=go(9.15,9.42);
 float lid=pop(22.45,.19)+pop(9.12,.08);
 I(E(0,7,65,69));
 for(int i=-1;i<=1;i+=2){
 V q=p*V(i,1);
 ink(el(q-V(58,-4),17.,20.),W);
 I(arc(q,V(59,3),V(66,-10),6.)-2.);
 }
 float chin=min(E(0,-16,56,45),E(0,5,53,58));
 ink(chin,W);
 I(A(-43,37,-12,52,5)-5.);
 I(A(-10,50,13,40,-6)-5.);
 for(int i=-1;i<=1;i+=2){
 V q=p-V(18*i,9);
 float h=24.+open*5.;
 ink(el(q,17.,h),.995);
 float cut=q.y-h*(1.-lid*1.9-bonk*.83);
 q-=V(8.*down-6.*bonk,-8.*down+4.*open);
 I(max(el(q,7.,13.-open*4.),min(q.x+q.y+1.,q.x-q.y+1.)));
 V lidSpace=p-V(18*i,9);
 paint(max(el(lidSpace,17.,h),-cut),.7);
 I(max(el(lidSpace,17.,h),abs(cut)-1.5));
 float y=39.+open*6.;
 I(arc(p,V(i*31,y),V(i*8,y-3.),-float(i)*6.)-2.);
 }
 ink(E(0,-9,17,12),B);
 F(E(5,-4,6,2));
 if(bonk>.1){
 I(A(-17,-39,17,-39,7)-2.);
 I(L(-20,-39,-14,-34)-1.5);
 }else{
 I(el(p+V(0,36),7.+open*5.,6.+open*10.));
 paint(el(p+V(0,40.+open*5.),5.,3.),.57);
 }
 bowler(rot(p-V(0,56.+lift-bonk*15.),-.04-bonk*.24),0.);
}
void head(V p,float sh,float fear,float puff,float look,float idea,float lift){
 // Curls, ear and profile
 float skin=mix(W,B,sh);
 float sad=(1.-sh)*hold(22.9,26.7,.27);
 float smug=sh*hold(14.8,16.,.28)+sh*hold(20.7,30.4,.34);
 float laugh=smug*abs(sin(t*9.));
 float weary=sad+smug;
 float joy=hold(53.,61.5,.5)*(1.-sh);
 I(E(-9,9,64,68));
 for(int j=0;j<5;j++){
 float a=float(j)*.47;
 I(length(p+V(9,-10)+V(cos(a),sin(a))*58.)-12.);
 }
 float d=min(E(5,0,55,58),E(19,-23,47,34));
 d=min(d,E(-18,-22,31,30));
 ink(d,skin);
 I(min(E(-44,26,21,39),A(-52,3,-21,54,-12)-10.));
 ink(E(-53,-9,17,19),skin);
 I(A(-61,-8,-48,-12,8)-2.);
 I(E(-53,-12,4,4));
 // A curl under the brim and the lower edge of the jaw
 paint(A(-32,39,-13,51,9)-4.,B);
 paint(A(-40,-33,7,-53,-3)-1.7,mix(.56,B,sh));
 float skyLook=(1.-sh)*(hold(20.47,22.31,.15)+hold(33.,37.,.44));
 float blink=1.-.96*max(pop(7.4,.085),pow(max(0.,cos(t*1.91+sh*2.+1.7)),130.));
 for(int j=1;j>=0;j--){
 float x=float(j)*32.+1.;
 V q=p-V(x,11.+float(j)*3.+fear*6.);
 q.x-=.08*q.y;
 float h=(25.+fear*5.-smug*8.)*blink;
 ink(el(q,16.,h),.99);
 V lid=q;
 q-=V(look*5.,(idea*9.-2.+fear*3.+joy*5.+skyLook*9.)*blink);
 q.x+=joy*(6.+6.*sin(P*t));
 float eye=el(q,9.1-fear*2.,(15.-fear*4.)*blink);
 I(max(eye,min(q.x-q.y+1.,q.x+q.y+1.)));
 if(blink>.5)F(length(q-V(2,7))-2.7);
 if(weary>.1){
 float cut=lid.y-h*(1.-weary*.91)-lid.x*(float(j)-.5)*.51;
 float e=el(lid,16.,h);
 paint(max(e,-cut),mix(.68,B,sh));
 paint(max(e,abs(cut)-1.9),B);
 }
 float y=44.+float(j)*2.+fear*13.+idea*5.+float(j)*sad*6.;
 paint(arc(p,V(x-13.,y+sh*7.),V(x+10.,y-sh*3.),5.)-3.,mix(B,W,sh));
 }
 // Bean nose, cheek and mouth replacements
 ink(E(57,-5,18,12),B);
 F(E(61,0,6,2));
 if(sad>.32){
 I(A(16,-39,45,-41,8)-2.8);
 I(A(12,-41,18,-35,1)-1.7);
 paint(A(18,-45,36,-44,2)-1.,.47);
 }else if(smug>.2||joy>.4){
 V jaw=p-V(20,-28);
 float smile=max(el(jaw,25.,13.+laugh*9.),jaw.y+2.-.012*jaw.x*jaw.x);
 ink(smile,sh>.5?W:B);
 if(sh<.5)paint(max(smile+1.,-jaw.y-4.),W);
 paint(A(-6,-18,46,-18,-7)-2.,mix(B,W,sh));
 }else if(puff>.15){
 ink(el(p-V(1,-22),19.+13.*puff,15.+14.*puff),skin);
 ink(E(62,-28,13,8),skin);F(E(72,-28,5,4));I(E(72,-28,3,2));
 }else if(fear>.45){
 paint(E(30,-35,10,14),mix(B,W,sh));
 paint(E(30,-42,6,4),.52);
 }else{
 float smile=E(23,-22,21,15);
 paint(max(smile,p.y+30.-.016*(p.x-22.)*(p.x-22.)),mix(B,W,sh));
 paint(A(-1,-21,46,-22,-9)-2.3,mix(B,W,sh));
 paint(A(-6,-25,5,-17,3)-2.,mix(B,W,sh));
 paint(E(23,-34,9,2),mix(.55,B,sh));
 }
 if(sh>.5||t<19.083||t>=22.333){
 bowler(rot(p-V(-15,58.+lift),.18+.004*lift),sh);
 }else{
 // A few stubborn hairs remain when the hat blows off.
 I(A(-22,64,-26,88,10)-3.);
 I(A(-22,64,-42,79,-5)-2.);
 I(A(-22,64,-9,85,-5)-2.);
 }
}
// The walk is drawn around the stationary heel. Each crossing of a
// step boundary exchanges the planted and passing feet.
float march(float sh){
 return clamp((t-4.5)*2.,0.,5.)+sh*go(7.25,8.+2./24.);
}
float stepTime(){return clamp((t*24.-930.)/20.,0.,10.);}
float hoist(){
 float u=stepTime(),h=fract(u);
 return floor(u)+S(.21,.94,h)-.07*S(.02,.19,h)*(1.-S(.19,.36,h));
}
// Each hand reaches before the corresponding foot. Subtract the moving
// hip position to keep the fingers planted in world space between grabs.
V gripPoint(float side){
 float u=stepTime(),n=floor(u),h=fract(u);
 float lead=1.-abs(mod(n,2.)-side);
 float change=S(.02,.55,h);
 float rung=n+2.+lead+2.*(1.-lead)*change;
 return V(115.+side*21.-sin(P*change)*(1.-lead)*20.,
          72.+78.*(rung-hoist()));
}
void fist(V p,float a,float sh){
 p=rot(p,a);
 float fill=mix(W,B,sh);
 ink(el(p+V(16,0),7.,15.),fill);
 ink(E(1,1,18,16),fill);
 for(int j=-1;j<2;j++){
 V q=p-V(11,j*10);
 ink(el(q,11.,6.2),fill);
 }
 ink(A(-6,9,9,5,6)-6.,fill);
}
// Interpolate a quadratic through the shoulder, elbow and wrist.
 // Subdivide its centreline, keeping the ink thickness constant at bends.
void hose(V p,V a,V mid,V b,float width){
 V offset=mid-.5*(a+b);
 V last=a;
 float d=1e4;
 for(int j=1;j<=7;j++){
   float u=float(j)/7.;
   V cur=mix(a,b,u)+4.*u*(1.-u)*offset;
   d=min(d,seg(p,last,cur));
   last=cur;
 }
 I(d-width);
}
void actor(V p,float sh,float walk,float reach,float fear,float puff,float idea,float climb,float offer,float look){
 if((abs(p.x)>400.||p.y< -165.||p.y>1010.)&&!(sh>.5&&t>13.&&t<21.))return;
 float u=march(sh),h=fract(u);
 float shuffle=(1.-sh)*hold(30.,31.97,.1);
 if(shuffle>.0){u=t-30.;h=fract(u);walk=shuffle;}
 float take=sh*(pop(13.26,.24)+pop(17.4,.16)+pop(19.87,.13));
 float inhale=sh*(hold(13.25,14.08,.26)+hold(17.38,18.05,.22)+hold(19.8,20.12,.17));
 float jet=sh*gust();
 float flop=sh*(pop(14.84,.2)+pop(18.7,.16)+pop(20.68,.18));
 float whack=(1.-sh)*pop(22.38,.11);
 float toss=(1.-sh)*hold(18.72,20.33,.31);

 // The wrist trails the shoulder by one drawing. Unlike a sine applied
 // to both axes, the return stroke passes low, describing an open loop.
 float arm=walk*cos(P*(u-.08));
 float follow=walk*sin(P*(u-.08));
 float high=walk*pop(7.73,.19)*sh;
 float bounce=walk*(-.68*cos(2.*P*(h-.10))+.11*sin(4.*P*h));
 float load=climb*sin(P*fract(stepTime()));
 float sulk=(1.-sh)*hold(22.85,26.8,.3);
 float think=(1.-sh)*hold(24.,26.83,.24);
 float pull=(1.-sh)*hold(31.35,34.65,.65);
 float chuckle=sh*hold(20.7,30.4,.34)*abs(sin(t*9.));
 float bow=hold(60.85,61.65,.41);
 // Two beats of amazement, then conduct the stars with both sleeves.
 float conduct=(1.-sh)*hold(54.5,60.28,.48);
 float beat=conduct*sin(P*(t-.18));
 float tap=conduct*abs(sin(P*t));
 float recoil=(1.-sh)*(pop(9.25,.14)+pop(14.65,.19)+pop(20.5,.16)+pop(26.83,.15));
 float jump=sh*pop(10.45,.21)*38.+(1.-sh)*(pop(9.58,.16)*37.+pop(20.83,.2)*28.+pop(27.16,.18)*22.);
 p.y-=jump;
 float squash=recoil*.12-jump*.002+whack*.18;
 p*=V(1.-squash*.42,1.+squash);
 float scoop=(1.-sh)*pop(32.05,.48);
 float lean=walk*9.+follow*8.+beat*22.+scoop*62.+jet*47.-inhale*49.+flop*45.-arm*11.+load*22.+reach*22.+puff*10.-fear*20.+offer*16.+sulk*14.+bow*49.-pull*16.;
 V hip=V(lean*.22+follow*6.,153.-scoop*63.+tap*10.+bounce*14.-load*15.-take*41.-flop*32.-jet*17.+sin(t*4.)*2.+fear*9.);
 V neck=hip+V(lean,103.+inhale*24.-flop*19.+fear*11.-puff*11.+reach*14.-sulk*14.+chuckle*11.-bow*27.);
 float f=mix(W,B,sh);
 for(int i=0;i<2;i++){
 float side=float(i),s=side*2.-1.;
 float pass=abs(mod(floor(u),2.)-side);
 // The supporting heel cancels the root translation. The free shoe
 // trails the hip, sails past the support and eases into its landing.
 float extra=sh*step(7.16,t)*walk;
 float stride=mix(58.,96.,extra);
 stride=mix(stride,34.,shuffle);
 float kick=S(.10,.80,h);
 float swing=pass*walk;
 float lift=sin(P*h);
 float heel=S(.0,.2,h)-S(.23,.52,h);
 float point=S(.36,.65,h)-S(.71,1.,h);
 float toe=-.88*heel+.42*point;
 float dx=stride*(.5-h)+pass*(2.*stride*kick-stride);
 dx+=pass*(22.*point-10.*heel)*(1.-shuffle);
 float up=lift*(49.+16.*sin(P*h)+high*16.)*(1.-.52*shuffle);
 V foot=V(dx,19.+pass*up);
 float reverse=sh*hold(8.08,10.32,.08);
 foot=mix(V((39.+9.*reverse)*s*(1.-2.*reverse),19.),foot,walk);
 if(t>=53.&&sh<.5)foot.y+=13.*tap*(1.-side);
 float angle=mix(.04*s,toe*pass,walk);
 float knee=swing*lift;
 if(climb>0.){
 float v=stepTime(),n=floor(v),f=fract(v);
 float swing=1.-abs(mod(n,2.)-side);
 float start=max(0.,n-swing);
 float finish=min(10.,n+swing);
 float change=S(.08,.8,f);
 float tuck=sin(P*change)*swing;
 float rung=mix(start,finish,change);
 foot=mix(foot,V(89.+s*13.-tuck*27.,19.+78.*(rung-hoist())+tuck*19.),climb);
 angle=mix(angle,-.76*tuck,climb);
 knee=tuck;
 }
 // Bend a single continuous centreline. Blending signed distances
 // between two different knees used to pinch the shins during a lift.
 float spread=mix(clamp(foot.x/28.,-1.,1.),s,climb);
 V k=hip+V(10.*spread,0.);
 knee+=.51*scoop+.61*take+.26*flop;
 if(i==0)foot+=V(-26,48)*jet;
 V bowLeg=V(mix(11.*spread,9.+9.*sin(P*h),walk),0.);
 V bend=mix(bowLeg,V(30.,-8.),climb)+V(48.,20.)*knee;
 bend+=V(12.,11.)*heel*swing;
 V mid=.5*(k+foot)+bend;
 hose(p,k,mid,foot,11.);
 // Follow the tangent at the ankle so the cuff always hugs the shin.
 V sock=foot+normalize(.5*(k-foot)+2.*bend+V(0,.01))*23.;
 ink(el(p-sock,14.,10.),f);
 I(box(p-sock,14.,1.7));
 boot(p-foot,angle,sh);
 }
 // far sleeve and lighting hand
 V hand=mix(V(125,185),V(24.+127.*arm+14.*follow,
             123.+94.*arm*arm+47.*arm-8.*follow),walk);
 hand=mix(hand,V(76,285),high);
 hand=mix(hand,V(102,109),sulk);
 hand+=V(37,-47)*take+V(-28,59)*inhale+V(-98,-86)*jet+V(-16,-125)*flop;
 hand=mix(hand,V(171,363)-V(23,59)*hold(19.45,20.13,.23),reach);
 hand=mix(hand,V(99,61.+277.*go(32.,34.)),pull);
 hand=mix(hand,gripPoint(1.),climb);
 hand=mix(hand,V(202,284),offer);
 hand=mix(hand,V(128.+43.*beat,259.+79.*beat),conduct);
 V shoulder=neck-V(0,20);
 V elbow=.5*(shoulder+hand)+V(3.+15.*reach,-37.-15.*reach);
 elbow=mix(elbow,shoulder+V(10.+70.*arm,-83.-9.*follow),walk);
 elbow=mix(elbow,.5*(shoulder+hand)+V(28.,-32.),climb);
 hose(p,shoulder,elbow,hand,12.);
 // Hide the far glove behind the coat during the backswing.
 bool farBack=walk>.4&&hand.x<38.;
 if(farBack)fist(p-hand,.42+arm*1.7-.27*follow,sh);
 V back=hip+mix(V(-54,26),V(-7.-119.*arm-16.*follow,
                   -24.+78.*arm*arm-32.*arm+9.*follow),walk);
 back=mix(back,hip+V(-101,75),fear);
 back=mix(back,hip+V(-107,154),idea);
 back=mix(back,neck+V(10.,-13.+5.*sin(t*10.)),think);
 back=mix(back,V(63.,74.+go(32.,34.)*171.),pull);
 back=mix(back,gripPoint(0.),climb);
 back+=V(-34,46)*inhale+V(-98,64)*jet+V(18,-124)*flop;
 back=mix(back,V(-97.+22.*beat,227.-87.*beat),conduct);
 V cap=brim();
 back=mix(back,cap-V(54,2),toss);
 V nearBase=shoulder-V(22,0);
 V nearElbow=.5*(nearBase+back)+V(-42.,-17.);
 nearElbow=mix(nearElbow,nearBase+V(-17.-59.*arm,-71.+11.*follow),walk);
 nearElbow=mix(nearElbow,.5*(nearBase+back)+V(26.,-31.),climb);
 nearElbow=mix(nearElbow,.5*(nearBase+back)+V(-49.,52.),toss);
 nearElbow=mix(nearElbow,.5*(nearBase+back)+V(-26.,-37.),conduct);
 nearElbow+=V(-13.,-12.)*idea;
 bool behind=climb>=.25||toss>=.12||conduct>.06;
 if(behind)hose(p,nearBase,nearElbow,back,13.);
 // cutaway coat
 V q=p-hip;
 q.x-=lean*sat(q.y/105.);
 q.x/=1.+.62*inhale-.15*jet+.18*take;
 q.y/=1.+inhale*.19-flop*.19;
 float coat=min(el(q-V(-4,36),54.,68.),el(q-V(0,78),40.,40.));
 I(min(coat,arc(q,V(-32,47),V(-84,-17),12.)-12.));
 paint(max(coat+3.,abs(q.y-6.)-5.),mix(.48,B,sh));
 paint(max(coat,abs(q.x-12.)-q.y*.32+12.),f);
 for(int j=0;j<3;j++)paint(length(q-V(21,19+17*j))-4.,f);
 q=p-neck;
 ink(el(rot(q-V(-10,-8),.4),15.,10.),f);
 ink(el(rot(q-V(19,-8),-.4),15.,10.),f);
 ink(length(q-V(5,-8))-6.,.32);
 // coat tails, buttonholes and a watch chain
 V vest=p-hip;
 float chain=arc(vest,V(-28,29),V(19,19),-16.);
 paint(chain-1.35,mix(.75,B,sh));
 paint(abs(length(vest-V(-29,29))-4.)-1.,f);
 float lift=jet*32.+whack*14.+pop(9.55+sh*.3,.24)*35.+pop(16.3,.24)*24.+idea*12.+bounce*6.+jump*.5+chuckle*8.;
 float tilt=.24*beat+.062*sin(t*3.)-.18*arm+.16*load+.14*reach+.12*puff+.16*idea-.14*sulk-.42*bow-.18*pull+.14*climb;
 tilt+=.36*flop+.23*jet-.27*inhale+.48*(1.-sh)*hold(20.52,22.2,.18);
 V face=neck+V(4,56);
 if(sh>.5)lips=face+rot(V(75,-28),-tilt);
 if(sh<.5&&((t>=8.42&&t<9.92)||(t>=22.333&&t<23.5)))
 takeFace(rot(p-face,.04*sin(6.*t)),lift);
 else head(rot(p-face,tilt),sh,fear,puff,look,idea,lift);
 if(!farBack){
 if(climb>.3||walk>.4)fist(p-hand,.42+arm*.78-.27*follow,sh);
 else glove(p-hand,mix(.1,1.18,reach)+beat*.85,sh);
 }
 // match
 if(sh<.5 && t>10. && t<52. && (t<30.94||t>47.9)){
 V m=p-hand;
 I(seg(m,V(14,7),V(51,82))-4.);F(seg(m,V(14,7),V(51,82))-1.7);
 m-=V(51,82);I(length(m)-7.);
 m.x+=sin(m.y*.12+t*13.)*3.;
 if(t<20.42||t>48.){
 c+=.29*exp(-length(m)*.025);
 ink(el(m-V(0,14),11.,21.+sin(t*13.)*4.),1.);
 paint(el(m-V(0,6),5.,10.),.57);
 }
 }
 if(sh<.5&&t>=19.083&&t<22.333){
 float spin=go(20.33,22.33)*P*4.;
 bowler(rot(p-cap,.15+spin-.34*hold(19.2,20.23,.31)),0.);
 }
 // Lay the reaching sleeve behind the face when grabbing a high rung.
 if(!behind)hose(p,nearBase,nearElbow,back,13.);
 if(idea>.12){
 // Replacement drawing with the index finger extended
 V g=rot(p-back,.17);
 float pointing=min(el(g,18.,18.),seg(g,V(-9,4),V(-9,49))-6.5);
 pointing=min(pointing,seg(g,V(3,5),V(21,14))-6.);
 ink(pointing,W);
 I(seg(g,V(-5,8),V(-3,0))-1.3);
 I(seg(g,V(3,8),V(5,0))-1.3);
 ink(el(g+V(0,17),17.,6.),W);
 }else if(toss>.2)fist(p-back,1.2,sh);
 else if(climb>.3||walk>.4)fist(p-back,-.65-arm*1.33+.28*follow,sh);
 else glove(p-back,-.55+conduct*3.4+beat*.77+think*1.3+pull*1.4+climb*1.7-fear*1.6,sh);
}
// Scenery painted in washes, then ruled with a slightly dry nib.
void town(V p,float layer){
 float w=134.+layer*59.;
 float id=floor(p.x/w);
 float k=hash(V(id,layer));
 p.x=mod(p.x,w)-w*.5;
 p.y-=206.+k*133.-layer*99.+abs(id-3.)*26.;
 p.x+=p.y*(k-.5)*.16;
 if(p.y>244.)return;
 float v=.49-layer*.145+.08*k;
 float roof=87.-abs(p.x)*1.38;
 if(k>.69){
 float spire=max(abs(p.x)-24.+max(p.y-118.,0.)*.26,p.y-225.);
 paint(spire-2.,v-.19);
 paint(spire,v-.05);
 paint(box(p-V(0,114),29.,4.),v-.22);
 paint(length(p-V(0,211))-6.,v-.11);
 paint(L(0,210,0,231)-1.5,v-.09);
 paint(length(p-V(0,93))-17.,v-.27);
 paint(length(p-V(0,93))-14.,.84);
 paint(min(L(0,93,8,99),L(0,93,-3,103))-1.4,v-.26);
 }
 float d=max(abs(p.x)-w*.47,p.y-roof);
 float chimney=box(p-V(35,51),10.,43.);
 paint(min(d,chimney)-3.,v-.16);
 paint(min(d,chimney),v);
 paint(box(p-V(35,91),14.,5.),v-.12);
 paint(max(d,-p.y),v-.09);
 float h=mod(p.y,13.)-6.;
 paint(max(max(d,abs(h)-1.),-p.y),v-.16);
 paint(max(abs(p.y-roof)-4.,abs(p.x)-w*.49),v-.19);
 if(d<0.){
 V tile=mod(p+V(0,8),V(39,59))-V(19.5,29.5);
 V n=floor((p+V(0,8))/V(39,59));
 float win=box(tile,10.,17.);
 if(p.y< -8.){
 paint(win-3.,v-.12);
 paint(max(win,1.4-min(abs(tile.x),abs(tile.y))),hash(n+id)>.69?.77:v-.075);
 paint(box(tile+V(0,19),14.,2.),v-.16);
 }else{
 paint(length(p-V(0,26))-16.,v-.2);
 paint(length(p-V(0,26))-11.,.72);
 }
 }
}
void sky(V p,float stars){
 c=.6-.43*sat((p.y-200.)/530.)-.07*sat((p.y-700.)/700.);
 c+=.13*noise(p*.004)+.05*noise(p*.019);
 // wisps cut with parallel scratch lines
 for(int i=0;i<3;i++){
 V q=p-V(t*(3.+float(i)),float(i)*407.);
 q.x=mod(q.x+float(i)*450.,1320.)-310.;
 q.y-=500.+sin(q.x*.017)*12.;
 float cloud=min(min(el(q,243.,21.),el(q+V(41,-24),91.,42.)),el(q-V(43,22),61.,29.));
 cloud=max(cloud,-q.y-9.);
 paint(cloud,mix(c,.85,.48));
 paint(max(abs(cloud)-1.1,-q.y),.84);
 paint(max(abs(mod(q.y,7.)-3.)-.7,cloud+3.),c*.84);
 }
 // Sample the four nearest cell centres. An omitted centre is at least
 // 83 units away along one axis. Jitter is at most 22.5, so a radius
 // below 60.5 lets every halo fade to zero before it leaves the set.
 V base=floor(p/83.-.5);
 float glow=0.;
 float core=1e4;
 for(int j=0;j<4;j++){
   V id=base+V(j%2,j/2);
   V offset=p-(id+.5)*83.+(V(hash(id),hash(id+6.))-.5)*45.;
   float z=hash(id+2.);
   float kick=52.5+floor(z*17.)*.5;
   float on=go(kick,kick+.2)*stars;
   if(z>.52||on>0.){
     float d=length(offset);
     float r=(1.+z+on*9.)*(1.+.3*sin(7.*t+z*30.));
     V q=abs(offset)/r;
     core=min(core,(sqrt(q.x)+sqrt(q.y*.69)-1.)*r*.58);
     glow+=on*.27*exp(-d*.061)*(1.-S(30.,59.,d));
   }
 }
 c+=glow;
 paint(core,1.);
}
void street(V p){
 town(p+V(37,0),0.);
 town(p,1.);
 float y=p.y-200.+.038*(p.x-640.);
 if(y>0.&&y<105.){
 V q=V(mod(p.x,42.)-21.,y*1.35);
 paint(abs(q.x)-3.,.165);
 paint(abs(y-89.)-5.,.14);
 paint(abs(y-80.)-1.,.12);
 paint(abs(length(q-V(21,53))-21.)-2.3,.15);
 paint(abs(length(q-V(-21,53))-21.)-2.3,.15);
 paint(abs(q.x)+abs(q.y-117.)*.46-8.,.11);
 }
 c=mix(c,.79,.27*(1.-S(398.,660.,p.y))+.4*(1.-S(210.,490.,p.y)));
 paint(y,.41);paint(y+7.,.76);paint(y+17.,.52);
 float ground=.56+.14*noise(p*.015)+.13*noise(p*.005)+.22*lit*exp(-abs(p.x-640.)*.007);
 paint(y+23.,ground);
 if(y< -23.){
 float r=floor(p.y/29.);
 V tile=V(mod(p.x+hash(V(r))*113.,133.)-66.5,mod(p.y,29.)-14.5);
 float d=box(tile,59.,7.5)-6.;
 paint(max(d+2.,tile.y),c-.035);
 paint(max(abs(d)-1.,tile.y),c-.08);
 paint(max(abs(d+2.)-1.,-tile.y),c+.055);
 }
}
// The post bends like a spring. Keep its foot sunk in the paving.
V dodge(){
 float flinch=pop(14.62,.17)-.38*pop(14.95,.15);
 float duck=hold(17.62,18.45,.32);
 float spring=pop(18.66,.19)-.35*pop(18.94,.11);
 float hide=hold(19.32,20.27,.32);
 return V(-26,-23)*flinch+V(-102,-105)*duck+V(50,34)*spring
       +V(-28,-59)*hide+V(-16,32)*pop(20.54,.2)
       +V(72,-23)*hold(31.,36.,1.4);
}
void lamp(V p,float a){
 V force=dodge();
 float bend=S(168.,461.,p.y);
 p-=force*bend;
 p=rot(p-V(0,525),-.003*force.x*bend)+V(0,525);
 p.y-=90.;
 I(box(p-V(0,181),9.,181.));
 paint(box(p-V(-4,180),1.7,174.),.58);
 I(E(0,19,27,58));I(E(0,6,50,11));
 paint(A(-17,28,-7,65,2)-2.,.55);
 for(int i=0;i<3;i++){
 float y=78.+float(i)*11.;
 I(el(p-V(0,y),23.-float(i)*4.,6.));
 }
 I(E(0,366,28,32));
 V iron=V(abs(p.x),p.y);
 I(arc(iron,V(5,302),V(58,366),20.)-3.);
 I(abs(length(iron-V(22,349))-14.)-2.6);
 I(length(iron-V(22,349))-4.);
 I(L(-68,366,68,366)-5.);
 I(min(E(68,366,8,8),E(-68,366,8,8)));
 float h=p.y-435.;
 float glass=max(abs(h)-49.,abs(p.x)-42.-h*.24);
 ink(glass,mix(.34,1.,a));
 paint(max(glass+3.,abs(p.x-h*.25+19.)-5.),mix(.55,W,a));
 I(max(glass,abs(abs(p.x)-18.-h*.1)-2.6));
 I(L(-57,484,57,484)-6.);
 I(E(0,491,54,15));I(E(0,502,29,17));I(E(0,524,9,12));
 I(E(0,384,38,8));
 paint(A(-36,498,-8,502,2)-1.5,.62);
 F(E(-3,528,2,3));
 // The crossbars wake up after the first gust.
 if(t>14.55){
 float eyes=hold(14.6,14.99,.1)+hold(16.75,18.42,.17)+hold(19.38,20.87,.14)+hold(60.85,63.88,.25);
 if(eyes>.05){
 V gaze=p-V(0,437);
 for(int i=-1;i<=1;i+=2){
 V e=gaze-V(13*i,0);
 float height=eyes*(20.-16.*hold(17.72,18.29,.15));
 ink(el(e,12.,height),.98);
 I(el(e-V(5.-5.*go(61.5,62.5),8.*hold(61.17,62.3,.21)),5.,height*.68));
 }
 if(t<61.5)I(arc(gaze,V(-7,-28),V(7,-28),4.)-2.);
 else I(arc(gaze,V(-12,-23),V(12,-23),-8.*go(62.52,62.83))-2.);
 }
 }
 if(a>.01){
 V q=p-V(0,435);
 float l=length(q);
 c+=a*(.38*exp(-l*.009)+.13*exp(-l*.003));
 for(int i=0;i<10;i++){
 V r=rot(q,float(i)*.62832+.06*sin(t*5.));
 paint(seg(r,V(87,0),V(111.+sin(t*5.+float(i))*12.,0))-2.,.99);
 }
 }
}
void moon(V p,float r,float face){
 p/=r;
 c+=.33*exp(-length(p));
 float d=length(p)-1.;
 paint(d*r-3.,.09);paint(d*r,.98);
 paint(max(d,-length(p-V(-.18,.15))+.98)*r,.79);
 for(int i=0;i<3;i++)paint((length(p-V(.62-float(i)*.14,.32+float(i)*.15))-.074+float(i)*.015)*r,.76);
 if(face>.01){
 p*=100.;
 if(t>53.&&t<60.){
 float dx=sin(t*4.)*3.;
 ink(E(-51,13,12,19),W);ink(E(2,14,12,19),W);
 I(el(p-V(-55.+dx,6),6.,11.));I(el(p-V(-2.+dx,6),6.,11.));
 }else{
 I(A(-66,10,-37,7,11)-3.);
 I(A(-13,9,17,9,11)-3.);}
 I(A(-30,3,-42,-14,-4)-2.);
 I(L(-42,-14,-26,-18)-2.);
 I(A(-50,-31,6,-22,-16)-3.);
 I(A(-2,-18,12,-28,3)-2.);
 }
}
void ladder(V p,float top){
 float d=abs(p.x-506.)-54.;
 if(p.y>94.&&p.y<top){
 float h=mod(p.y-125.,78.);
 I(min(abs(d)-9.,max(d,abs(h-39.)-6.)));
 paint(abs(d+4.)-1.2,.45);
 }
}
void scene(V p){
 float rise=go(39.,48.);
 if(t>=61.5){
 // Match cut from the falling star to the glass in the deserted street.
 sky(p,0.);
 if(p.y<690.)street(p);
 float catchLight=.84*go(62.44,62.62);
 lamp(p-V(640,0),catchLight);
 V q=p-mix(V(742.,752.),V(640.,525.),go(61.43,62.55));
 if(t<62.67)sparkle(q,18.+pop(62.52,.16)*43.,1.);
 c+=.5*exp(-length(q)*.035)*(1.-go(62.52,62.68));
 return;
 }
 sky(p,rise);
 for(int i=0;i<18;i++){
 float idx=float(i);
 float birth=52.5+idx*.5;
 if(t<birth)break;
 V dest=V(152.+hash(V(71,idx))*232.,905.+hash(V(37,idx))*510.);
 sparkle(p-dest,13.+30.*pop(birth,.2),1.);
 }
 if(p.y<690.)street(p);
 V luna=V(1055,1338);
 moon(p-luna,131.,1.);
 float x=128.+58.*march(0.);
 float sx=1177.-58.*march(1.)-38.*go(7.25,8.+2./24.)+96.*go(10.,10.83);
 float a=hold(11.7,14.6,.22)+hold(16.3,18.5,.2)+hold(19.7,20.42,.16);
 float blow=hold(13.44,14.55,.15)+hold(17.55,18.45,.13)+hold(20.,20.46,.09);
 float gasp=hold(9.35,10.3,.1)+hold(14.74,15.7,.16)+hold(20.55,22.48,.15);
 float reach=hold(10.7,12.6,.63)+hold(15.6,17.,.58)+hold(19.,20.2,.49);
 float idea=hold(27.,30.,.2);
 float climb=hold(37.6,47.25,.65);
 float flatten=go(31.,32.16);
 float fold=go(32.33,36.08);

 float walk=hold(4.15,7.,.31);
 x+=go(30.,32.)*34.-go(31.4,32.7)*89.+go(36.,38.)*35.+go(47.25,48.25)*113.;
 float y=92.+hoist()*78.;
 float offer=hold(48.6,52.4,.66);

 if(p.y<780.){
 paint(el(p-V(x,89),117.,12.),.17);
 if(flatten<1.)paint(el(p-V(sx,89),110.*(1.-flatten)+1.,11.),.17);
 if(flatten<1.){
 float shade=arc(p,V(x+38.,89.),V(sx-38.,89.),-15.);
 paint(shade-7.,mix(.25,.17,a));
 }
 lamp(p-V(640,0),a);
 }
 // Spilled ink runs along the curb, then grows into two rails.
 float crown=90.+fold*1100.;
 float pool=flatten*(1.-go(33.,35.));
 if(pool>.01){
 V blot=p-V(mix(sx,506.,go(31.83,32.77)),95.);
 I(el(blot,(122.+91.*sin(3.14*pool))*pool,23.*pool));
 for(int j=0;j<5;j++){
 float k=float(j);
 V drip=blot-V(cos(k*2.7)*142.*pool,abs(sin(t*6.+k))*45.*pool);
 I(el(drip,6.*pool,11.*pool));
 }
 }
 float wobble=hold(32.33,35.66,.64);
 V rail=p-V(17.*sin(p.y*.013-t*7.)*wobble,0.);
 ladder(rail,crown);
 if(wobble>.05&&crown<880.){
 V q=rail-V(506,crown);
 I(E(0,0,64,16));
 bowler(q-V(0,6),1.);
 }
 // At the upper end of the ladder the ink gathers on a star.
 float emerge=go(45.,48.);
 float fly=go(52.,53.);
 sx=mix(sx,506.,fold)+emerge*396.;
 float sy=92.+fold*870.+emerge*19.;
 if(flatten<1.||emerge>0.){
 sx+=fly*(115.*sin((t-52.)*1.14)+66.);
 sy+=fly*(42.*sin((t-52.)*3.)+38.);
 if(emerge>0.){
 V st=p-V(sx,sy);
 sparkle(st,44.*emerge,1.);
 c+=.49*exp(-length(st)*.025);
 }
 V q=rot((p-V(sx,sy))*V(-1,1),fly*.18*sin(t*3.));
 float scale=mix(1.-.96*flatten,.61,emerge);
 q/=V(mix(1.+.52*flatten,.61,fold),scale);
 float old=c;
 actor(q,1.,walk+hold(7.17,8.1,.13),0.,0.,blow,0.,0.,max(offer,fly),1.);
 c=mix(old,c,sat((scale-.05)*8.));
 }
 if(t>13.&&t<21.){
 float wind=gust();
 if(wind>.08){
 V source=V(sx-lips.x,92.+lips.y);
 V aim=V(640,525)+dodge();
 if(t>19.8)aim+=V(54,87);
 for(int i=-1;i<=1;i++){
 float j=float(i);
 V end=mix(source,aim+V(j*8.,j*27.),sat(wind*1.39));
 float d=arc(p,source+V(0,j*5.),end,17.*j+10.);
 paint(d-3.,.32);paint(d-1.8,.99);
 }
 }
 }

 actor(p-V(x,y),0.,walk,reach,gasp,0.,idea,climb,offer,1.-2.*hold(22.,24.,.19));
 if(gasp>.05){
 V q=p-V(x-80.,y+353.);
 for(int i=-1;i<=1;i++){
 V ray=rot(q,float(i)*.57);
 paint(seg(ray,V(-27,0),V(-26.-gasp*34.,0))-3.,W);
 }
 }
 if(t>14.63&&t<15.65||t>18.56&&t<19.34||t>20.5&&t<21.5){
 float age=t-(t<16.?14.63:t<20.?18.56:20.5);
 V u=p-V(640.,534.+age*86.)-dodge();
 u.x+=14.*sin(u.y*.059+age*9.);
 paint(el(u,3.+age*9.,24.+age*17.),mix(c,.9,.6*(1.-age)));
 }
 if(idea>.2){
 V q=p-V(x+115.,513.);
 sparkle(q,31.*idea,1.);
 for(int i=0;i<8;i++){
 V z=rot(q,float(i)*P*.25+.21*t);
 paint(seg(z,V(39,0),V(48.+8.*sin(t*10.),0))-2.,1.);
 }
 c+=.48*idea*exp(-length(q)*.027);
 }
 // Show the wake of the falling hat and a little impact burst.
 if(t>20.48&&t<22.3){
 V trail=p-V(x,y)-brim();
 float turn=sign(21.32-t);
 for(int j=-1;j<=1;j+=2){
 V q=trail*V(j,turn);
 paint(arc(q,V(74,-4),V(92,-57),5.)-1.6,.9);
 }
 }
 if(t>=22.33&&t<22.77){
 float u=sat((t-22.33)/.44);
 for(int j=0;j<5;j++){
 float a=.41+float(j)*.58;
 V q=p-V(x,454)-V(cos(a),sin(a))*(88.+u*56.);
 sparkle(q,14.*(1.-u)+.01,.97);
 }
 }
 if(t>51.96){
 V grip=V(sx,sy)+V(-1,1)*rot(V(202,284)*.61,-fly*.18*sin(t*3.));
 V source=grip+V(-42,46);
 I(seg(p,grip,source)-3.);
 F(seg(p,grip,source)-1.2);
 sparkle(p-source,12.,1.);
 V tip;
 float dt=t<61.?fract((t-52.)*2.):0.;
 float idx=floor((t-52.)*2.);
 V dest=V(152.+hash(V(71,idx))*232.,905.+hash(V(37,idx))*510.);
 tip=mix(source,dest,dt);
 tip.y+=sin(P*dt)*99.;
 if(t>=61.)tip=mix(source,V(663,690),go(61.,61.55));
 if(t>52.&&t<61.&&dt>.01)paint(arc(p,mix(source,tip,.84),tip,2.)-1.,.9);
 tip+=V(sin(t*9.)*6.,sin(t*5.)*3.);
 sparkle(p-tip,18.,1.);
 c+=.62*exp(-length(p-tip)*.024);
 }
}
// Brush lettering. Each glyph sits on its own tilted baseline.
float letter(V p,int j){
 float v=L(-31,-53,-31,54);
 float h=L(-31,54,32,54);
 float b=L(-31,-54,32,-54);
 float r=L(31,-53,31,54);
 if(j==0)return min(min(v,r),L(-30,54,31,-53));
 if(j==1||j==7)return min(min(h,b),L(0,-51,0,52));
 if(j==2){
 float d=abs(E(0,0,35,55));
 return min(max(d,min(p.y+3.,min(36.-p.y,p.x-4.))),min(L(4,-10,35,-10),L(34,-10,30,-32)));
 }
 if(j==3||j==6)return min(min(v,r),L(-31,1,31,1));
 if(j==4||j==9)return min(h,L(0,-54,0,54));
 if(j==8)return min(min(v,h),L(-31,4,20,4));
 return min(max(abs(E(0,27,33,28)),min(31.-p.y,p.x-2.)),max(abs(E(0,-27,33,28)),min(p.y+31.,-p.x-2.)));
}
void card(V p){
 float r=length(p*V(.64,1.));
 float a=atan(p.y,p.x);
 c=.085+.19*exp(-r*.003)+.03*cos(a*30.+r*.008)+.07*noise(p*.009);
 for(int i=0;i<3;i++){
 V d=abs(p)-V(590-8*i,309-8*i);
 float f=length(max(d+37.,0.))+min(max(d.x,d.y)+37.,0.)-37.;
 paint(abs(f)-(i==1?1.:2.5),.71);
 }
 V q=abs(p)-V(535,249);
 sparkle(q,25.,W);
 paint(abs(length(q)-39.)-1.,.8);
 paint(abs(length(q)-34.)-1.,.8);
 // paired ornamental rules
 q=abs(p)-V(0,208);
 paint(seg(q,V(44,0),V(302,0))-1.7,W);
 paint(seg(q,V(84,-8),V(250,-8))-1.,W);
 sparkle(q,19.,W);
 sparkle(q-V(322,0),7.,W);
 p.y-=42.-p.x*p.x*.00035;
 p.x-=p.y*.13;
 int j=int(clamp(floor((p.x+528.-step(0.,p.x)*36.)/102.),0.,9.));
 V g=p-V(float(j)*102.-459.+(j>=5?36.:0.)-18.,0.);
 g=rot(g,.05*sin(float(j)*6.74)+.035*sin(t*5.+float(j)));
 float width=11.+sin(g.y*.03)*1.7;
 float d=letter(g,j)-width;
 paint(letter(g+V(5,12),j)-width-4.,.04);
 paint(d-5.,B);
 paint(d,.94);
 paint(abs(d+4.)-1.,.78);
}

void main(){
 float sec=float(uFrame)/60.;
 // Expose action on ones, dialogue-like holds on twos. Use integer
 // frame arithmetic so native GL and WebGL change drawings together.
 int exposure=uFrame*2/5;
 bool action=(sec>=3.5&&sec<23.5)||(sec>=26.5&&sec<28.)||
             (sec>=29.&&sec<61.5);
 t=float(action?exposure:exposure-exposure%2)/24.;
 V uv=gl_FragCoord.xy/uRes;
 V frame=(uv-.5)*V(1280,720);
 float zoom=1.+.62*hold(8.2,10.,.63)+.24*hold(11.,19.,1.)+1.05*hold(21.,28.5,.64)+.17*hold(39.,55.,2.);
 float rise=go(39.,48.);
 V center=V(640,360)+V(-202,54)*hold(21.,28.5,.64)+V(0,52)*hold(26.5,27.45,.34)+V(62,758)*rise+V(-156,0)*hold(37.,45.,2.);
 center.y+=117.*hold(8.2,10.,.63);
 // Low two-shot: the audience sees the extra step before the reaction.
 if(t>=3.25&&t<5.75)zoom=1.-.135*(1.-go(4.5,5.75));
 if(t>=7.17&&t<8.42){zoom=1.84; center=V(633,187);}
 if(t>=40.5&&t<43.25){zoom=1.97;center=V(485,173.+rise*780.);}
 if(t>=13.&&t<14.25){zoom=1.98;center=V(855,409);}
 if(t>=16.88&&t<18.8){zoom=1.69;center=V(660,414);}
 if(t>=19.&&t<20.5){zoom=1.32;center=V(643,433);}
 if(t>=20.5&&t<22.33){
 zoom=1.2;
 center=V(486.,451.+235.*sin((t-20.5)*P/1.84));
 }
 if(t>=30.5&&t<32.75){zoom=1.16;center=V(621,309);}
 if(t>=33.25&&t<35.92){
 zoom=1.39;
 center=V(477,341.+52.*go(33.25,34.25));
 }
 if(t>=61.5){zoom=1.97;center=V(640,529);}
 V p=frame/zoom+center;
 aa=820./uRes.x/zoom;
 float seed=float(exposure);
 p+=V(hash(V(seed,8)),hash(V(seed,1)))-.5;
 p+=V(noise(p*.089+floor(t*6.)),noise(p*.11+floor(t*6.)))-.5;
 p+=1.83*(V(noise(p*.026),noise(p*.018))-.5);
 lit=hold(11.7,14.6,.22)+hold(16.3,18.5,.2);
 if(t<4.){
 V q=frame+V(noise(frame*.04+t),noise(frame*.06+t))*2.;
 card(q);
 if(t>3.25){
 float prev=c;
 scene(p);
 c=mix(prev,c,1.-S(760.*go(3.25,4.),760.*go(3.25,4.)+4.,length(frame)));
 }
 }else scene(p);
 // Uneven emulsion and graphite tooth
 c+=.035*(noise(frame*V(.81,.11)+floor(t*4.))-.5);
 float grain=hash(gl_FragCoord.xy+seed)-.5;
 c+=grain*.094+(noise(frame*.32+seed)-.5)*.05;
 c*=1.-.47*dot(uv-.5,uv-.5)*1.9;
 c+=.022*hash(V(seed));
 // Gate hairs and silver specks
 V dust=mod(frame,77.)-38.;
 float dirt=hash(floor(frame/77.)+seed);
 if(dirt>.983)paint(length(dust+V(8,-11)*sin(300.*dirt))-(dirt-.98)*120.,.82);
 if(hash(V(floor(seed/4.)))>.92){
 float hair=abs(frame.x-1110.*(hash(V(floor(seed/4.),4))-.5)+sin(frame.y*.019));
 c+=.12*(1.-S(0.,1.3,hair));
 }
 float fadeIn=S(0.,.55,sec);
 float fadeOut=1.-S(63.55,63.97,sec);

 c*=1.-S(779.-go(62.77,63.93)*805.,792.-go(62.77,63.93)*805.,length(frame));
 vec3 col=vec3(c*1.05+.012,c*1.006+.008,c*.885+.019)*fadeIn*fadeOut;
 fragColor=vec4(clamp(col,0.0,1.0),1.0);
}
