#version 450 core
layout(location=0) out vec4 fragColor;
uniform int uFrame;
uniform vec2 uRes;
#define V vec2
#define P 3.141593
#define B .045
#define W .94
float c,t,aa,lit;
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
 float blink=1.-.96*max(pop(7.4,.085),pow(max(0.,cos(t*1.91+sh*2.+1.7)),130.));
 for(int j=1;j>=0;j--){
 float x=float(j)*32.+1.;
 V q=p-V(x,11.+float(j)*3.+fear*6.);
 q.x-=.08*q.y;
 float h=(25.+fear*5.-smug*8.)*blink;
 ink(el(q,16.,h),.99);
 V lid=q;
 q-=V(look*5.,(idea*9.-2.+fear*3.+joy*5.)*blink);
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
 ink(E(1,-22,29,23),skin);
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
 // squashy felt bowler and silk band
 p=rot(p-V(-15,58.+lift),.18+.004*lift);
 d=min(E(0,23,51,46),box(p-V(0,13),50.,12.));
 I(d-2.);
 paint(max(d,abs(p.y-15.+.002*p.x*p.x)-7.),mix(.72,B,sh));
 paint(A(-39,42,-15,60,4)-2.,mix(.7,B,sh));
 ink(A(-73,6,74,7,-9)-6.,B);
 paint(A(-65,7,68,7,-6)-1.3,mix(.49,B,sh));
}
void actor(V p,float sh,float walk,float phase,float reach,float fear,float puff,float idea,float climb,float offer,float look){
 if(abs(p.x)>330.||p.y< -22.||p.y>660.)return;
 float bounce=abs(sin(phase))*walk;
 float sulk=(1.-sh)*hold(22.85,26.8,.3);
 float think=(1.-sh)*hold(24.,26.83,.24);
 float pull=(1.-sh)*hold(31.35,35.2,.65);
 float chuckle=sh*hold(20.7,30.4,.34)*abs(sin(t*9.));
 float bow=hold(60.85,61.65,.41);
 float recoil=(1.-sh)*(pop(9.25,.14)+pop(14.65,.19)+pop(20.5,.16)+pop(26.83,.15));
 float jump=(1.-sh)*(pop(9.58,.16)*37.+pop(20.83,.2)*28.+pop(27.16,.18)*22.);
 p.y-=jump;
 float squash=recoil*.12-jump*.002;
 p*=V(1.-squash*.42,1.+squash);
 float lean=reach*22.+puff*33.-fear*20.+offer*16.+sulk*14.+bow*49.-pull*16.;
 V hip=V(lean*.22,153.+bounce*12.+sin(t*4.)*2.+fear*9.);
 V neck=hip+V(lean,103.+fear*11.-puff*11.+reach*14.-sulk*14.+chuckle*11.-bow*27.);
 float f=mix(W,B,sh);
 for(int i=0;i<2;i++){
 float s=float(i)*2.-1.,stepX=cos(phase)*s;
 float up=max(0.,-s*sin(phase));
 V foot=V(s*39.+walk*(asin(clamp(stepX,-1.,1.))*31.-s*39.),20.+walk*up*44.);
 foot=mix(foot,V(36.+up*16.,20.+(1.+stepX)*39.),climb);
 V k=hip+V(11.*s,0.);
 I(arc(p,k,foot,12.*s+up*walk*31.+climb*40.)-11.);
 V q=p-foot;
 ink(box(q-V(0,24),13.,10.)-2.,f);
 I(box(q-V(0,23),14.,2.));
 boot(q,-.48*walk*up+.14*s,sh);
 }
 // far sleeve and lighting hand
 V hand=V(125.+walk*cos(phase)*54.,185.+bounce*17.);
 hand=mix(hand,V(102,109),sulk);
 hand=mix(hand,V(171,363),reach);
 hand=mix(hand,V(90,196.+128.*go(32.,34.)),pull);
 hand=mix(hand,V(106,330.+46.*sin(phase)),climb);
 hand=mix(hand,V(202,284),offer);
 V shoulder=neck-V(0,20);
 I(arc(p,shoulder,hand,-38.-reach*14.)-12.);
 // cutaway coat
 V q=p-hip;
 q.x-=lean*sat(q.y/105.);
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
 float lift=pop(9.55+sh*.3,.24)*35.+pop(16.3,.24)*24.+idea*12.+bounce*6.+jump*.5+chuckle*8.;
 head(rot(p-neck-V(4,56),.08*sin(t*3.)-.29*reach+.12*puff-.24*idea+.24*sulk+.44*bow-.18*pull-.16*climb),sh,fear,puff,look,idea,lift);
 glove(p-hand,mix(.1,1.18,max(reach,climb)),sh);
 // match
 if(sh<.5 && t>10. && t<52.){
 V m=p-hand;
 I(seg(m,V(14,7),V(51,82))-4.);F(seg(m,V(14,7),V(51,82))-1.7);
 m-=V(51,82);I(length(m)-7.);
 m.x+=sin(m.y*.12+t*13.)*3.;
 if(t<21.||t>48.){
 c+=.29*exp(-length(m)*.025);
 ink(el(m-V(0,14),11.,21.+sin(t*13.)*4.),1.);
 paint(el(m-V(0,6),5.,10.),.57);
 }
 }
 V back=hip+V(-54.-cos(phase)*walk*62.,26.+bounce*17.);
 back=mix(back,hip+V(-101,75),fear);
 back=mix(back,hip+V(-107,154),idea);
 back=mix(back,neck+V(10.,-13.+5.*sin(t*10.)),think);
 back=mix(back,V(43.,132.+go(32.,34.)*87.),pull);
 back=mix(back,V(105,232.-sin(phase)*46.),climb);
 I(arc(p,shoulder-V(22,0),back,-49.+climb*22.+idea*81.)-13.);
 if(idea>.12){
 // Replacement drawing with the index finger extended
 V g=rot(p-back,.17);
 float pointing=min(el(g,18.,18.),seg(g,V(-9,4),V(-9,49))-6.5);
 pointing=min(pointing,seg(g,V(3,5),V(21,14))-6.);
 ink(pointing,W);
 I(seg(g,V(-5,8),V(-3,0))-1.3);
 I(seg(g,V(3,8),V(5,0))-1.3);
 ink(el(g+V(0,17),17.,6.),W);
 }else glove(p-back,-.55+think*1.3+pull*1.4+climb*1.7-fear*1.6,sh);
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
 V id=floor(p/83.);
 V s=mod(p,83.)-41.+V(hash(id),hash(id+6.)) *45.-22.;
 float z=hash(id+2.);
 float kick=52.5+floor(z*17.)*.5;float on=go(kick,kick+.2)*stars;
 if(z>.52||on>0.){
 float r=(1.+z+on*9.)*(1.+.3*sin(7.*t+z*30.));
 sparkle(s,r,1.);
 c+=on*.29*exp(-length(s)*.06);
 }
}
void street(V p){
 town(p+V(37,0),0.);
 town(p,1.);
 float y=p.y-156.;
 if(y>0.&&y<141.){
 V q=V(mod(p.x,42.)-21.,y);
 paint(abs(q.x)-3.,.165);
 paint(abs(y-89.)-5.,.14);
 paint(abs(y-80.)-1.,.12);
 paint(abs(length(q-V(21,53))-21.)-2.3,.15);
 paint(abs(length(q-V(-21,53))-21.)-2.3,.15);
 paint(abs(q.x)+abs(q.y-117.)*.46-8.,.11);
 }
 paint(y,.34);paint(y+7.,.68);paint(y+17.,.56);
 float ground=.42+.14*noise(p*.015)+.13*noise(p*.005)+.22*lit*exp(-abs(p.x-640.)*.007);
 paint(y+23.,ground);
 if(y< -23.){
 float r=floor(p.y/29.);
 V tile=V(mod(p.x+hash(V(r))*113.,133.)-66.5,mod(p.y,29.)-14.5);
 float d=box(tile,59.,7.5)-6.;
 paint(max(d+2.,tile.y),c-.07);
 paint(max(abs(d)-1.,tile.y),c-.15);
 paint(max(abs(d+2.)-1.,-tile.y),c+.12);
 }
}
void lamp(V p,float a){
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
 if(a>.01){
 V q=p-V(0,435);
 float l=length(q);
 c+=a*(.49*exp(-l*.009)+.13*exp(-l*.003));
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
 float d=abs(p.x-591.)-52.;
 if(p.y>94.&&p.y<top){
 float h=mod(p.y-109.,78.);
 I(min(abs(d)-9.,max(d,abs(h-39.)-6.)));
 paint(abs(d+4.)-1.2,.45);
 }
}
void scene(V p){
 float rise=go(39.,48.);
 sky(p,rise);
 for(int i=0;i<18;i++){
 float idx=float(i);
 float birth=52.5+idx*.5;
 if(t<birth)break;
 V dest=V(192.+hash(V(71,idx))*258.,905.+hash(V(37,idx))*510.);
 sparkle(p-dest,13.+30.*pop(birth,.2),1.);
 }
 if(p.y<690.)street(p);
 V luna=V(1055,1338);
 moon(p-luna,131.,1.);
 float x=126.+292.*sat((t-4.)/3.);
 float sx=1154.-292.*sat((t-4.)/3.)-86.*go(7.3,8.1)+86.*go(10.,11.);
 float a=hold(11.7,14.6,.22)+hold(16.3,18.5,.2)+hold(19.7,20.42,.16);
 float blow=hold(13.3,14.3,.26)+hold(17.36,18.2,.23)+hold(19.95,20.25,.13);
 float gasp=hold(9.35,10.3,.1)+hold(14.74,15.7,.16)+hold(20.55,23.,.15);
 float reach=hold(10.7,12.6,.63)+hold(15.6,17.,.58)+hold(19.,20.2,.49);
 float idea=hold(27.,30.,.2);
 float climb=hold(37.6,47.6,.65);
 float fold=go(31.,36.);
 float phase=(t-4.)*P*(t<30.?1.:1.42);
 float walk=hold(3.65,6.85,.38);
 x+=go(30.,32.)*68.+go(36.,38.)*21.+rise*74.;
 float y=92.+rise*753.;
 float offer=hold(48.6,52.4,.66);

 if(p.y<724.){
 paint(el(p-V(x,89),117.,12.),.17);
 paint(el(p-V(sx,89),110.*(1.-fold)+.01,11.),.17);
 if(fold<.01){
 float shade=arc(p,V(x+38.,96.),V(sx-38.,96.),-21.);
 paint(shade-7.,mix(.29,.19,a));
 }
 lamp(p-V(640,0),a);
 }
 float crown=90.+fold*914.;
 ladder(p,crown);
 if(fold>.01&&fold<.99){
 // Stretch the shadow into an ink ribbon before splitting it into rails.
 V foot=V(sx+(591.-sx)*fold,92.+fold*870.);
 for(int j=-1;j<=1;j+=2){
 V peg=V(591.+float(j)*52.,crown-3.);
 I(arc(p,peg,foot,24.*sin(t*6.))-(10.+13.*(1.-fold)));
 }
 }
 // The shadow unwinds into the ladder. Its head peels off at the top.
 float emerge=go(45.,48.);
 float fly=go(52.,53.);
 sx=mix(sx,591.,fold)+emerge*317.;
 float sy=92.+fold*870.+emerge*19.;
 if(fold<1.||emerge>0.){
 sx+=fly*(115.*sin((t-52.)*1.14)+66.);
 sy+=fly*(42.*sin((t-52.)*3.)+38.);
 if(emerge>0.){
 V st=p-V(sx,sy);
 sparkle(st,44.*emerge,1.);
 c+=.49*exp(-length(st)*.025);
 }
 V q=rot((p-V(sx,sy))*V(-1,1),fly*.18*sin(t*3.));
 float scale=mix(1.-.96*fold,.61,emerge);
 q/=V(scale,max(scale,1.-fold));
 float old=c;
 actor(q,1.,walk+hold(7.2,8.,.13)+hold(10.,10.87,.12),phase+hold(7.2,8.2,.15)*P*.75,0.,0.,blow,0.,0.,max(offer,fly),1.);
 c=mix(old,c,sat((scale-.05)*8.));
 }
 if(t>13.&&t<21.){
 float wind=pop(14.46,.38)+pop(18.33,.34)+pop(20.33,.23);
 V q=p-V(sx-132.,381.);
 float w=sat(wind);
 if(w>.03){
 for(int i=-1;i<=1;i++){
 float j=float(i);
 float d=arc(q,V(0,j*6.),V((774.-sx)*w,(124.+j*27.)*w),14.*j);
 paint(d-2.,.96);
 }
 }
 }
 float legphase=mix(phase,(y-92.)*P/78.,climb);
 actor(p-V(x,y),0.,walk+hold(30.,31.7,.28),legphase,reach,gasp,0.,idea,climb,offer,1.-2.*hold(22.,24.,.19));
 if(gasp>.05){
 V q=p-V(x-80.,y+353.);
 for(int i=-1;i<=1;i++){
 V ray=rot(q,float(i)*.57);
 paint(seg(ray,V(-27,0),V(-26.-gasp*34.,0))-3.,W);
 }
 }
 if(t>14.63&&t<15.65||t>18.56&&t<19.34||t>20.5&&t<21.5){
 float age=t-(t<16.?14.63:t<20.?18.56:20.5);
 V u=p-V(640.,534.+age*86.);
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
 if(t>51.96){
 V grip=V(sx,sy)+V(-1,1)*rot(V(202,284)*.61,-fly*.18*sin(t*3.));
 V source=grip+V(-42,46);
 I(seg(p,grip,source)-3.);
 F(seg(p,grip,source)-1.2);
 sparkle(p-source,12.,1.);
 V tip;
 float dt=t<61.?fract((t-52.)*2.):0.;
 float idx=floor((t-52.)*2.);
 V dest=V(192.+hash(V(71,idx))*258.,905.+hash(V(37,idx))*510.);
 tip=mix(source,dest,dt);
 tip.y+=sin(P*dt)*99.;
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
 t=floor(sec*12.)/12.;
 V uv=gl_FragCoord.xy/uRes;
 V frame=(uv-.5)*V(1280,720);
 float zoom=1.+.62*hold(8.2,10.,.63)+.32*hold(11.,19.,1.)+1.05*hold(21.,28.5,.64)+.17*hold(39.,55.,2.);
 float rise=go(39.,48.);
 V center=V(640,360)+V(-202,54)*hold(21.,28.5,.64)+V(0,52)*hold(26.5,27.45,.34)+V(104,766)*rise;
 center.y+=117.*hold(8.2,10.,.63);
 V p=frame/zoom+center;
 aa=820./uRes.x/zoom;
 float seed=floor(sec*24.);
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
 frame-=V(248.,-14.)*go(61.5,63.);
 c*=1.-S(779.-go(61.6,63.8)*805.,792.-go(61.6,63.8)*805.,length(frame));
 vec3 col=vec3(c*1.05+.012,c*1.006+.008,c*.885+.019)*fadeIn*fadeOut;
 fragColor=vec4(clamp(col,0.0,1.0),1.0);
}
