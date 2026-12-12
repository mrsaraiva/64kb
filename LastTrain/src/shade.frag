in vec2 uv;
out vec4 hdr;
vec3 ink=vec3(.004,.007,.017),gold=vec3(1.,.44,.106),neon=vec3(1.9,.022,.184),cyan=vec3(.004,.83,1.21);
float grain(vec2 p){return ns(p)*.55+ns(p*2.16)*.27+ns(p*4.7)*.18;}
vec3 city(vec2 p,float h){
 float x=p.x,y=p.y;
 float mist=grain(p*vec2(2.4,8.)+vec2(.034*T,0));
 float glow=exp(-sq((x+.54)*1.58)-sq((y-.31)*2.));
 vec3 sky=mix(vec3(.076,.093,.204)+vec3(.27,.043,.096)*glow,vec3(.23,.731,1.13)+vec3(1.6,.81,.33)*glow,h);
 sky+=mix(vec3(.044,.016,.063),vec3(.77,.67,.59),h)*S(.37,.67,mist);
 sky*=1.1-.67*y;
 vec3 c=sky;
 if(h>.5)c+=4.*gold*mask(length(p-vec2(-.58,.43))-.071);
 for(int i=0;i<5;i++){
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
   if(roof<-.145&&mast)face=neon*(.56+.44*sin(4.*T+j));
   if(h<.5&&seed>.66&&roof>.034&&roof<.193&&u>.11&&u<.31){
    float sign=band(fract(roof*49.)-.5,.33)*band(u-.21,.072);
    face=mix(vec3(.029,.006,.02),mix(neon*1.81,cyan,step(.84,seed)),sign);
   }
   if(h>.5&&shrub>.4&&roof>-.02-leaf&&(roof<leaf+.024||u<shrub*.4||i==4)){
    face=mix(vec3(.006,.052,.022),vec3(.49,.85,.082),S(.34,.77,shrub));
    face*=.49+.63*ns(vec2(r,y)*187.);
   }
   c=mix(face,sky,(.24-.055*l)*(.75+.3*h));
  }
 }
 if(h>.5){
  float r=x+time*.61,j=floor(r/1.17),u=mod(r,1.17)-.585;
  vec2 q=vec2(u,y-.017-.27*hash(j));
  float leaf=grain(vec2(r,y)*vec2(21.,33.));
  float tree=length(q*vec2(.79,1.))-.176-.14*hash(j)-.19*(leaf-.5);
  if(abs(u+.029*sin(y*8.))<.024-.036*y&&q.y<0.)c=vec3(.086,.062,.022);
  if(tree<0.){
   float sun=S(-.27,.29,q.y-.33*q.x+leaf*.32-.15);
   c=mix(vec3(.006,.068,.038),vec3(.396,.78,.078),sun)*(.32+1.16*leaf);
   c*=.64+.61*ns(vec2(r*105.,y*184.));
  }
  c*=.6;
 }else c*=vec3(.58,.73,.97);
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
 if((T<44.?x:-x)-edge<.056)return ink;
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
 if(glass<.025)body=ink;
 if(glass<0.){
  body=city(vec2(x+.059*(1.-lock),y),1.-day);
  if(abs(y0-.22)<.009||abs(u)>.329)body*=.3;
  body+=vec3(.043,.071,.079)*S(.56,.59,fract((u+y*.43)*2.));
  if(y0<-.252)body=ink;
 }
 if(abs(u)<.058&&abs(y0-.375)<.012)body=(.22+.76*hash(j))*gold;
 return body;
}
vec3 seat(vec2 p,float h,vec3 c){
 float d=box(p,vec2(.664,.284),.096);
 if(d>.018)return c;
 if(d>0.)return vec3(.046,.026,.024);
 float stitch=abs(fract(p.x*6.)-.5);
 float grain=ns(p*215.);
 float spec=exp(-sq((p.y-.23)*32.));
 vec3 vinyl=mix(vec3(.106,.036,.022),vec3(.217,.075,.029),h);
 c=vinyl*(.7+.32*grain+.26*sin(p.y*21.))*(.56+.44*S(.015,.074,stitch));
 c+=vec3(.193,.09,.054)*spec*grain;
 c+=vec3(.16,.056,.025)*band(d+.023,.003)*step(.48,fract(p.x*73.));
 return c;
}
void main(){
 vec2 p=camera(uv);
 float d=pane(p),x=p.x,y=p.y;
 vec3 c;
 float shine=.49+.51*cos(x*3.+T*3.);
 if(d<0.){
  c=passing(p);
  float pole=abs(x-13.*(T-44.));
  c=mix(ink,c,S(1.41,1.52,pole));
  c+=vec3(.074,.063,.034)*exp(-sq((y-.592)*29.))*(.36+.64*step(.32,fract(x*1.31)));
  c+=vec3(.015,.026,.036);
 }else{
  float tex=ns(p*vec2(147.,32.));
  c=mix(vec3(.061,.094,.102),vec3(.36,.49,.417),day)*(.56+.37*tex);
  if(d<.087)c=vec3(.056,.075,.079)*(.5+.5*cos(121.*d))+.016;
  if(d<.031)c=ink;
  if(y>.762||y<-.64)c*=.33;
  if(abs(y-.803)<.029&&abs(x)<1.29)c=gold*(1.17+shine);
  if(abs(y+.589)<.025)c=vec3(.169,.131,.092)*(1.+.64*cos(y*192.));
  if(abs(x)>1.451&&abs(x)<1.504)c=vec3(.23,.21,.196)*(.5+.47*sin(abs(x)*121.));
  c*=.5+.56*shine;
 }
 c=seat(vec2(abs(x)-1.376,y+.667),day,c);
 c=seat(vec2(x*.41,y+1.034),day,c);
 vec2 q=rot(.16+.013*sin(16.*T))*(p-vec2(-.83,-.744));
 if(box(q,vec2(.163,.073),.005)<0.){
  c=vec3(.82,.54,.246)*(.53+.22*shine);
  if(abs(q.x+.085)<.026||abs(q.y)<.003||abs(q.x-.111)<.002)c*=.39;
  if(q.x>-.03&&q.y>.014&&fract(q.x*91.)>.45)c*=.13;
 }
 hdr=vec4(c,1);
}
