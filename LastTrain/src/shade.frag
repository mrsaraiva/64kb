in vec2 uv;
out vec4 hdr;
vec3 ink=vec3(.004,.007,.017),gold=vec3(1.,.44,.106),neon=vec3(1.9,.022,.184),cyan=vec3(.004,1.11,1.55);
float grain(vec2 p){return ns(p)*.55+ns(p*2.16)*.27+ns(p*4.7)*.18;}
// An elevated clock mast on the far side of the tracks.
vec3 tower(vec2 p,float h,vec3 sky){
 float x=mod(p.x+.126*T+1.85,3.7)-1.85;
 float y=p.y;
 float w=.037+.18*sq(y-.38);
 float edge=abs(x);
 vec3 dark=mix(vec3(.017,.008,.036),vec3(.225,.164,.157),h);
 vec3 light=mix(vec3(2.74,.07,.117),vec3(.51,.146,.063),h);
 if(y<.55&&edge<w){
  if(abs(edge-w)<.007||abs(edge-w*abs(fract(y*8.)*2.-1.))<.004||fract(27.*y)<.13)sky=dark;
  if(edge<.006)sky=light;
 }
 if(y<.79&&y>.49&&edge<.005+(1.-y)*.023)sky=dark;
 if(y>.62&&y<.79&&edge<.011&&fract(y*39.)>.52)sky+=light;
 vec2 q=vec2(x,y-.507);
 float r=length(q);
 if(r<.084){
  sky=dark;
  if(r<.062)sky=mix(gold*.42,vec3(.83,.74,.533),h);
  if(abs(r-.069)<.003)sky=light;
  if(r>.049&&r<.061&&abs(sin(atan(q.y,q.x)*6.))<.18)sky=dark;
  if(segment(q,vec2(0),vec2(-.018,.033))<.003||segment(q,vec2(0),rot(T*.105)*vec2(.0,.047))<.002)sky=ink;
 }
 if(abs(y-.41)<.025&&edge<.112)sky=abs(y-.409)<.011?light:dark;
 sky+=light*(1.-h)*exp(-23.*r)*.12;
 return sky;
}
// Individually lit rows and reflections on the adjacent roofs.
vec3 facade(vec2 q,float j,float h,float seed,vec3 c){
 float shop=fract(q.y*3.);
 float ledge=band(shop-.85,.04);
 float glare=exp(-sq((q.x-.73)*7.));
 float b=ns(q*vec2(42.,11.));
 c*=.74+.27*b+.17*glare;
 c+=ledge*mix(vec3(.004,.012,.026),vec3(.138,.123,.091),h);
 if(q.y>.16&&q.y<.51&&seed>.81&&q.x>.58&&q.x<.91){
  vec2 p=(q-vec2(.745,.335))*3.;
  float f=length(p);
  float orbit=band(f-.324,.031)+band(length(p*vec2(.8,2.1))-.328,.021);
  float glyph=band(p.y+.43,.019)*step(.38,fract(p.x*7.));
  vec3 hue=mix(neon,cyan,step(.72,seed));
  c=mix(hue*(.063+orbit+glyph)*(.88+.12*sin(4.*T+j)),vec3(.176,.306,.244)*(orbit+.5),h);
 }
 return c;
}
vec3 green(vec2 p,vec3 c){
 float r=p.x+T*.63;
 float j=floor(r/1.74);
 float x=mod(r,1.74)-.87;
 float h=p.y-.125-.21*hash(j);
 float slope=.085*sin(j*3.4);
 float bark=x+.023*sin(9.*h)+slope*h;
 if(abs(bark)<.021-.024*h&&h<.0)c=vec3(.068,.036,.024)*(.72+ns(vec2(r*142.,p.y*19.)));
 vec2 q=vec2(x,h);
 vec2 s=vec2(r,p.y);
 float leaf=grain(s*vec2(28.,39.)+.123*sin(T*2.));
 float bits=ns(s*vec2(171.,236.));
 float d=5.;
 for(int i=0;i<9;i++){
  vec2 tip=vec2(.38*sin(i*3.84+j),.28*hash(i+j*1.19)-.19);
  if(segment(q,vec2(.012,-.31),tip)<.008)c=vec3(.092,.053,.021);
  vec2 delta=q-tip;
  float f=length(delta*vec2(.81,1.))-.093-.099*hash(i*1.31+j);
  d=min(d,f);
 }
 float field=d+.163*(.57-leaf)+.051*(.36-bits);
 if(field<0.){
  float sun=sat(.43+h*1.43-.39*x+leaf-.53+3.1*d);
  vec3 base=mix(vec3(.009,.077,.067),vec3(.445,.871,.154),sun);
  c=base*(.37+.68*leaf+.69*bits);
  if(field>-.026)c+=vec3(1.12,.76,.18)*sat(2.*bits-.63)*sun;
 }
 return c;
}
vec3 city(vec2 p,float h){
 float x=p.x,y=p.y;
 float mist=grain(p*vec2(2.4,8.)+vec2(.034*T,0));
 float glow=exp(-sq((x+.54)*1.58)-sq((y-.31)*2.));
 vec3 sky=mix(vec3(.036,.066,.172)+vec3(.39,.045,.108)*glow,vec3(.23,.731,1.13)+vec3(1.6,.81,.33)*glow,h);
 sky+=mix(vec3(.044,.016,.063),vec3(.77,.67,.59),h)*S(.37,.67,mist);
 sky*=1.1-.67*y;
 vec3 c=sky;
 if(h>.5)c+=4.*gold*mask(length(p-vec2(-.58,.43))-.071);
 for(int i=0;i<5;i++){
  if(i==2)c=tower(p,h,c);
  float l=float(i);
  float w=.084+.017*l+.013*l*l;
  float r=x+time*(.037+.017*l+.014*l*l)+l*38.;
  float j=floor(r/w),u=fract(r/w);
  float seed=hash(j+51.4*l);
  float H=.018+(.58-.085*l)*seed+.123*hash(j-.74)-.08*l;
  float roof=H-y;
  float edge=abs(u-.5);
  vec2 q=vec2(u,roof/w);
  float shrub=grain(vec2(r*21.,y*33.));
  float leaf=h*(.23*shrub-.078);
  bool mast=edge<.017&&roof>-.16&&seed>.69;
  bool hut=abs(u-.34)<.21&&roof>-.036;
  if((edge<.479&&roof>0.)||mast||hut||roof>-.02-leaf){
   vec3 stone=mix(vec3(.006,.011,.038),vec3(.46,.304,.17),h);
   vec3 face=stone*(.6+.51*seed)*(u<.236?.42:1.);
   vec2 win=q*vec2(9.,8.);
   float a=hash(j+floor(win.x)*3.4+floor(win.y)*13.41);
   float on=step(.62,a);
   float light=mask(box(fract(win)-.5,vec2(.28,.29),.02)*w/8.);
   if(roof>.011&&edge<.446){
    face+=light*mix(mix(cyan,gold,hash(j+1.))*(.013+on*sq(a)*.48),vec3(.044,.115,.134),h);
    if(h>.5)face*=.86+.14*sin(q.y*32.);
   }
   if(roof>.0)face=facade(q,j,h,seed,face);
   if(roof<-.145&&mast)face=neon*(.56+.44*sin(4.*T+j));
   if(h<.5&&seed>.66&&roof>.034&&roof<.193&&u>.11&&u<.31){
    float sign=band(fract(roof*49.)-.5,.33)*band(u-.21,.072);
    face=mix(vec3(.029,.006,.02),mix(neon*1.81,cyan,step(.84,seed)),sign);
   }
   if(h>.5&&shrub>.4&&roof>-.02-leaf&&(roof<leaf+.024||u<shrub*.4||i==4)){
    face=mix(vec3(.006,.052,.022),vec3(.49,.85,.082),S(.34,.77,shrub));
    face*=.49+.63*ns(vec2(r,y)*187.);
   }
   c=mix(face,sky,(.185-.044*l)*(.75+.3*h));
  }
 }
 if(h>.5)c=green(p,c)*.52;
 else c*=vec3(.39,.53,.73);
 // Trackside poles and suspended cables
 float near=mod(x+time*1.9,3.)-1.5;
 float wire=.394+.105*near*near;
 if(abs(near)<.019||abs(near)<.09&&abs(y-.56)<.013||abs(y-wire)<.003||abs(y-wire+.047)<.002)c=ink+.028*h;
 if(y<-.284){
  float lane=fract((x+time*2.3)*2.7);
  c*=.47;
  if(lane<.064)c=ink;
  if(abs(y+.307)<.013||abs(y+.42)<.009)c=mix(vec3(.054,.083,.112),vec3(.27,.24,.135),h);
 }
 return c;
}
vec3 passing(vec2 p){
 float x=p.x,y=p.y;
 float sweep=3.38*sq(1.-S(19.,35.,T))+4.33*sq(S(39.,54.,T));
 float offset=1.04*max(0.,31.-T)*max(0.,31.-T)*.088;
 float r=x+offset+sweep+.16*max(0.,T-43.)*max(0.,T-43.);
 float edge=1.76-3.64*S(19.,24.,T)+3.68*S(49.,54.,T);
 if((T<44.?x:-x)<edge)return city(p,day);
 float endcap=(T<44.?x:-x)-edge;
 if(endcap<.084)return ink+gold*.26*band(endcap-.044,.006);
 float u=mod(r+.428,.856)-.428;
 float j=floor((r+.428)/.856);
 float y0=y-.102-.007*sin(T*6.)*(1.-lock);
 float glass=box(vec2(u,y0),vec2(.362,.338),.057);
 float pat=ns(vec2(r*26.,y*8.));
 vec3 body=mix(vec3(.088,.153,.167),vec3(.42,.64,.61),day)*(.58+.31*pat+.18*sin(y*52.));
 if(y0>.391)body*=.6;
 if(abs(y0+.414)<.074)body=mix(vec3(.6,.036,.031),vec3(.039,.268,.203),day);
 if(abs(y0+.506)<.011)body=gold;
 if(abs(u)>.414)body*=.25;
 body*=.77+.23*ns(vec2(r*62.,y*246.));
 if(glass<.046)body*=.51+.44*sin(glass*191.);
 if(glass<.024)body=ink;
 if(abs(y0-.434)<.017&&abs(u)<.237)body=gold*.51;
 if(abs(u)>.413)body=ink;
 if(abs(y0+.353)<.005)body=gold*.46;
 if(glass<0.&&endcap>.16){
  body=city(vec2(x+.059*(1.-lock),y),1.-day);
  if(abs(y0-.22)<.009||abs(u)>.329)body*=.3;
  body+=vec3(.043,.071,.079)*S(.56,.59,fract((u+y*.43)*2.));
  if(y0<-.252)body=ink;
 }
 if(abs(u)<.058&&abs(y0-.375)<.012)body=(.22+.76*hash(j))*gold;
 return body;
}
float lampSweep(float x){
 float a=mod(T*2.36+x+3.7,7.4)-3.7;
 return exp(-sq(a*1.97))+.63*exp(-sq((a-.49)*9.));
}
vec3 seat(vec2 p,float h,vec3 c){
 float d=box(p,vec2(.664,.284),.096);
 if(d>.032)return c;
 float noise=ns(p*256.);
 float side=abs(p.x);
 float top=exp(-sq((p.y-.281)*59.));
 if(d>0.){
  vec3 chrome=mix(vec3(.139,.095,.064),vec3(.43,.394,.289),h);
  float edge=.08+.81*sq(sin(d*92.))+.91*top;
  return chrome*edge*(.81+.17*noise);
 }
 vec2 v=p+vec2(.0,.002*sin(151.*p.x));
 float channel=abs(fract(v.x*6.)-.5);
 float seam=exp(-sq(48.*channel));
 float pin=abs(fract(v.y*76.)-.5);
 float fade=exp(-sq((v.y-.208)*18.));
 float dent=1.-.46*exp(-sq(8.*channel))-.24*seam;
 float grain=ns(v*vec2(111.,392.));
 float spec=exp(-sq((v.y-.251+.012*sin(37.*v.x))*42.));
 vec3 vinyl=mix(vec3(.116,.026,.015),vec3(.29,.069,.027),h);
 c=vinyl*(.31+.29*noise+.26*grain+.35*S(-.17,.219,v.y))*dent;
 c+=vec3(.187,.084,.039)*(spec+.36*fade)*(.5+.68*grain)*dent;
 c+=vec3(.137,.078,.047)*band(d+.024,.002)*step(.43,fract(p.x*69.));
 c+=vec3(.067,.046,.032)*band(channel-.041,.009)*step(.24,pin);
 c+=vec3(.006,.023,.039)*exp(-sq((side-.63)*27.));
 return c;
}
vec3 ticket(vec2 p,vec3 c){
 vec2 q=rot(.17+.015*sin(16.*T))*(p-vec2(-.876,-.708+.004*sin(15.4*T)));
 q.y+=.013*sin(21.*q.x+T*2.3);
 float d=box(q,vec2(.181,.079),.006);
 d=max(d,.011-length(vec2(q.x+.111,abs(q.y)-.078)));
 c*=1.-.61*exp(-67.*abs(d+.008));
 if(d>0.)return c;
 vec3 stock=vec3(.98,.63,.308)*(.62+.21*ns(q*376.));
 if(abs(q.x+.111)<.002&&fract(q.y*131.)<.58)stock*=.28;
 if(abs(q.y-.049)<.01)stock*=vec3(.83,.19,.12);
 if(abs(q.x-.132)<.024&&fract(q.x*271.)>.41&&abs(q.y+.013)<.044)stock*=.14;
 if(q.x<.084&&q.x>-.1&&q.y<.022&&fract(q.y*49.)<.32&&fract(q.x*57.)>.15)stock*=.22;
 vec2 stamp=q+vec2(.039,.006);
 if(abs(length(stamp)-.051)<.004||abs(stamp.y+.48*stamp.x)<.007&&length(stamp)<.052)stock*=vec3(.81,.112,.073);
 return stock*(.65+.32*cos(q.x*31.+T*2.3));
}
void main(){
 vec2 p=camera(uv);
 float d=pane(p),x=p.x,y=p.y;
 vec3 c;
 float flash=lampSweep(x);
 float shine=.49+.31*cos(x*3.+T*3.)+.72*flash;
 float wall=abs(x);
 if(d<0.){
  c=passing(p);
  float pole=x-13.*(T-44.);
  vec3 pillar=vec3(.021,.034,.041)*(.51+.58*ns(vec2(pole*24.,y*12.)));
  if(fract(pole*1.8)<.043)pillar*=.27;
  if(abs(y)<.058)pillar+=vec3(.26,.088,.025);
  c=mix(pillar,c,S(1.41,1.52,abs(pole)));
  c+=gold*.049*exp(-sq((y-.572)*34.))*(.36+.64*step(.32,fract(x*1.31)));
  c+=vec3(.005,.009,.016);
  c+=vec3(.074,.038,.023)*mask(box(p-vec2(.081,-.44),vec2(.82,.159),.076))*.3;
  c*=.58+.42*S(.0,.067,-d);
 }else{
  float tex=ns(p*vec2(147.,32.));
  c=mix(vec3(.045,.079,.092),vec3(.36,.49,.417),day)*(.56+.37*tex);
  if(d<.096)c=vec3(.061,.078,.091)*(.5+.5*cos(119.*d))+.016;
  if(d<.031)c=ink;
  if(abs(d-.051)<.002)c=vec3(.52,.373,.174);
  if(y>.752||y<-.64)c*=.33;
  if(abs(y-.803)<.027&&wall<1.29)c=gold*(1.09+shine);
  c+=gold*exp(-31.*abs(y-.803))*.19;
  if(abs(y+.589)<.025)c=vec3(.169,.131,.092)*(1.+.64*cos(y*192.));
  if(wall>1.451&&wall<1.519)c=vec3(.23,.21,.196)*(.5+.47*sin(wall*121.));
  if(abs(wall-1.388)<.009&&abs(fract(y*4.)-.5)<.035)c=ink;
  // Route strip along the carriage wall
  if(abs(y+.62)<.043&&wall<.584){
   c=vec3(.13,.142,.119);
   float f=mod(x+.047,.094)-.047;
   if(abs(y+.62)<.004)c=gold*.6;
   if(length(vec2(f,y+.62))<.011)c=step(x,sin(T*.21)*.52)>.5?cyan:neon;
  }
  c*=.5+.56*shine;
 }
 float handle=max(grip(p),wall-1.36);
 if(handle<0.){
  c=vec3(.247,.163,.087)*(.34+.72*S(-.014,-.0,handle));
  if(y>.643)c=vec3(.048,.025,.021);
  if(y>.716)c=vec3(.189,.136,.094);
  c+=gold*.132*exp(-sq((handle+.007)*311.));
 }
 c=seat(vec2(wall-1.376,y+.643),day,c);
 c=seat(vec2(x*.41,y+1.027),day,c);
 c=ticket(p,c);
 if(y<-.388||d>0.)c*=1.+.69*flash;
 hdr=vec4(c,1);
}
