in vec3 world;
in vec2 uv;
flat in int mat;
flat in float seed;
layout(binding=0) uniform sampler2DShadow shadows;
out vec4 plate;

// Coverage of the indigo, vermilion and ochre blocks.
const vec3 black=vec3(1,0,0),red=vec3(.03,1,0),white=vec3(0),gold=vec3(.025,0,.85);
float hatch(float d,float coverage){
 float aa=min(.5,fwidth(d)*.58);
 float w=.5*sat(coverage);
 return mix(1.-S(w-aa-.005,w+aa+.005,abs(fract(d)-.5)),sat(coverage),S(.29,.5,aa));
}
float edge(float x,float w){return 1.-S(w,w+max(.0001,fwidth(x)),abs(x));}
float fb(vec2 p){
 float s=0.,d=.53;
 for(int i=0;i<6;i++){s+=noise2(p)*d;p=mat2(1.7,1.23,-1.23,1.7)*p+.86;d*=.51;}
 return s;
}
vec3 sky(vec2 q){
 float x=q.x,y=q.y;
 float darkness=S(28.,43.,T)-S(47.,55.,T);
 vec2 sun=vec2(.277-.067*T/64.,.311+.047*sin(T*.094));
 float d=length(q-sun);
 float ray=atan(q.y-sun.y,q.x-sun.x);
 vec3 c=mix(white,gold,.15+.54*S(.18,.62,y));
 float lines=hatch(y*191.+.3*sin(x*15.),.08+.18*S(.2,.6,y));
 c.x+=lines*.52;
 c+=gold*edge(fract((ray/TAU+.5)*88.)-.5,.048)*(.73-S(.13,.33,d)*.73);
 if(d<.108)c=red*(1.-.21*hatch(y*108.,.16));
 if(abs(d-.111)<.0009)c=red;
 // Tapered bands of cloud.
 for(int j=0;j<8;j++){
  vec2 p=q-vec2(fract(.45*float(j)+T*(.003+.0005*j))*2.4-1.2,.284+hash(float(j)*4.4)*.186);
  float h=abs(p.y+.004*sin(p.x*24.+j))+.19*p.x*p.x;
  if(h<.012)c=mix(white,gold,.21);
  if(h<.015&&h>.012)c=black*.56;
 }
 c=mix(c,vec3(.84,0,0),darkness*(.6+.28*fb(q*7.-T*.079)));
 // Four carved mountain silhouettes. The hatch follows each ridgeline.
 for(int j=0;j<4;j++){
  float w=float(j);
  float h=.187-w*.022+.11*fb(vec2(x*6.1,2.+w*9.));
  h+=(.06+.055*w)*abs(x)+.024*sin(x*14.+w);
  float v=h-y;
  if(v>0.){
   float r=hatch((y*.53-.32*v+.55*x)*133.,.27+w*.1);
   c=mix(vec3(.08+.13*w,0,.16),black,r*.68);
   if(v<.0023)c=black;
   if(v>.003&&v<.008)c=white;
  }
 }
 // Flight in loose chevrons.
 for(int j=0;j<13;j++){
  float f=float(j);
  float v=mod(T+.33*f,24.)/24.;
  vec2 bird=q-vec2(-1.2+2.5*v,.334+.041*sin(T*.47)+.052*sin(f*7.));
  float x=abs(bird.x)*65.;
  if(x<1.&&abs(bird.y-.006*x*(sin(4.*T+f)+1.1-x))<.0022*(1.-.75*x))c=black;
 }
 return c;
}
vec3 water(vec3 p){
 float f=flood();
 float g=p.x+sin(2.6*p.z)*.08;
 vec2 w=vec2(p.x*.52,p.z*3.);
 float flow=noise2(w-vec2(.14,.46)*T);
 float q=p.z+.089*sin(3.*p.x+T)+.156*flow;
 q+=f*(.125*sin(.89*p.x+T*2.+p.z)+.17*noise2(p.xz+T*.66));
 float ripple=hatch(q*4.63,.12+.33*flow);
 vec3 c=mix(vec3(.45,0,.01),vec3(.99,0,.21),.66*flow+.45*f);
 c=mix(c,white,ripple*(.11+.93*S(.31,.81,flow)));
 float glint=abs(g-.97-.65*sin(.22*p.z+1.));
 c=mix(c,gold,.81*(1.-S(.1,1.7,glint))*ripple*(1.-f));
 float foam=noise2(w*.91+T*.23);
 c=mix(c,white,f*S(.58,.86,foam)*hatch(q*8.,.77));
 if(T<16.||T>52.){
  float z=-1.21+.23*sin(T*.91)-1.87*S(51.,56.,T);
  float bx=2.75*sin(.23*z+.85)+1.04*sin(.432*z-.66)+.42+1.95*(-1.+2.*S(5.,15.,T)-2.*S(53.,63.,T));
  float wake=abs(p.x-bx);
  if(p.z<z&&p.z>z-1.7&&wake<.34+flow*.64)c=mix(c,red*(.76+.23*ripple),ripple*.8);
 }
 return c;
}
void main(){
 if(pass==0)return;
 vec3 p=world;
 if(mat==80){plate=vec4(sky((p.xy-.5)*vec2(1.77778,1)),0);return;}
 if(mat==1){plate=vec4(water(p),1);return;}
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 vec3 l=light(p);
 float shadow=texture(shadows,.5*l+.5-vec3(0,0,.002));
 float lit=sat(dot(n,normalize(vec3(.74,.61,-.27))));
 float tone=.87-(.28+.59*shadow)*lit;
 vec2 f=vec2(abs(n.x)>.72?p.z:p.x,p.y);
 float cut=hatch((f.x*.49+f.y+.076*p.z)*10.,tone*.68);
 float scratch=hatch((f.x*.61-f.y)*12.,sat(tone-.6));
 float paint=hash(seed*2.1);
 vec3 c=mix(white,black,.045*tone+.54*cut+.17*scratch);
 if(mat==0){
  float vine=sin(.75*p.z+.72*sin(.43*p.x)+p.x*.36);
  float plots=noise2(floor(p.xz*vec2(.33,.43)));
  float blade=hatch((.922*p.z+.27*p.x+.36*vine)*4.7,.37*tone+.16);
  c=mix(white,gold,.35+.6*plots);
  c=mix(c,black,sat(.12*tone+.64*blade+.47*(1.-shadow)));
  float path=min(abs(p.z-2.),abs(p.x+.97*sin(.32*p.z)+3.));
  if(path<.17+.3*age())c=mix(white,gold,.36);
  else if(path<.25+.3*age())c=black;
  if(p.y<.22)c=mix(c,black,.36);
  if(T>47.&&p.y<.97)c=mix(c,white,.68*(1.-S(50.,63.,T)));
 }else if(mat==2||mat==5||mat==6||mat==10||mat==9||mat==18){
  bool chapel=mat==5||mat==6;
  vec2 tile=vec2(uv.x*(mat==6?16.:12.),f.y*(chapel?1.13:1.84));
  vec2 w=fract(tile)-.5;
  float roundTop=abs(w.x)+max(0.,w.y-.13);
  if(roundTop<.186&&abs(w.y)<.345&&uv.y<.89&&uv.y>.18){
   c=paint>.55&&tone>.55?gold:black;
   if(chapel&&abs(w.x)<.024)c=white;
  }
  if(uv.y>.91||uv.y<.035)c=black;
  if(paint>.75&&mat==2)c+=gold*.35;
  if(mat==6&&abs(fract(p.y*1.3)-.5)<.055)c=black;
 }else if(mat==3||mat==7||mat==11||mat==8){
  float slate=hatch((p.y+.02*step(.5,fract(f.x*8.)))*9.,.22);
  c=mix(mat==7||paint>.74?vec3(.68,.02,.19):red,black,.38*tone+.41*slate);
  if(uv.y<.09||uv.y>.96)c=black;
  if(mat==7)c=mix(c,gold,edge(fract(uv.x*8.)-.5,.03));
 }else if(mat==13||mat==14||mat==15||mat==32){
  float bark=hatch((p.x*.87+p.y*.61)*13.,.34+.21*tone);
  c=mix(mix(gold,red,step(.79,paint)),black,.52*tone+.28+.45*bark);
  if(mat==13||mat==32)c=black; if(mat==14)c=mix(c,white,.24*S(.48,.91,uv.y));
 }else if(mat==17||mat==16){
  if(mat==17){
   c=mix(white,black,.26+.38*cut);
   if(uv.y<.18)c=fract(uv.x*15.)<.12?white:black;
  }else c=black;
 }else if(mat==20){
  c=red;
  if(uv.y>.28&&uv.y<.84&&fract(uv.x*16.)<.64)c=gold;
  if(uv.y<.13||uv.y>.89)c=black;
 }else if(mat==23||mat==25){
  c=mix(gold*.17,black,(.32+cut*.66)*(mat==23?.32:1.));
 }else if(mat==24){
  c=mix(red,black,.42+.49*cut);
  if(uv.y>.89)c=uv.y<.924?white:black;
 }else if(mat==28)c=uv.x<.09||uv.y<.078?black:red;
 else if(mat==35)c=fract(uv.x*8.)<.35?gold:black;
 else if(mat==42)c=vec3(.08,0,.25);
 else if(mat!=33)c=black;
 plate=vec4(c*(1.-.46*S(14.,51.,p.z)),0);
}
