in vec3 world,norm,shadow;
in vec2 uv;
flat in vec3 eye,sun,moon,L;
flat in float focus,seed;
flat in int mat;

layout(binding=0) uniform sampler2DShadow shade;
out vec4 hdr;

float fb(vec2 p){
 float s=0.,w=.52;
 for(int i=0;i<6;i++){s+=w*ns(p);p=mat2(1.52,1.33,-1.33,1.52)*p;w*=.49;}
 return s;
}
float visibility(){
 vec3 q=shadow*.5+.5;
 if(max(abs(shadow.x),abs(shadow.y))>.997||abs(shadow.z)>1.)return 1.;
 q.z-=.00054;
 return .25*(texture(shade,q+vec3(.00043,0,0))+texture(shade,q-vec3(.00043,0,0))+texture(shade,q+vec3(0,.00043,0))+texture(shade,q-vec3(0,.00043,0)));
}
float day=S(-.16,.07,sun.y),night=1.-S(-.25,-.102,sun.y);
float rise=S(41.,45.,T);
float stars(vec2 p,float scale){
 p*=scale;
 float f=rnd(floor(p)),g=rnd(floor(p)+34.);
 vec2 xy=fract(p)-.16-vec2(f,g)*.68;
 float w=.039+.022*f+.031*scale/float(res.y);
 return exp(-dot(xy,xy)/(w*w))*(.16+1.9*pow(g,19.))*S(.34,.42,f);
}
vec3 galaxy(vec3 q){
 q.yz=rot(-.087)*q.yz;
 q.xy=rot(-.0003-(T-31.)*.152)*q.xy;
 vec2 p=q.xy/(1.+q.z);
 float t=.66;
 vec2 l=rot(t)*p;
 float noise=fb(l*16.);
 float core=exp(-sq(5.2*(l.y-.12+.16*(noise-.5)))-sq(1.51*l.x));
 float dust=fb(l*vec2(16.,59.)+4.);
 float cloud=core*(.14+1.87*noise)*(.3+1.31*dust);
 cloud*=1.-.95*exp(-sq((l.y-.11+.118*(dust-.52))*36.));
 vec3 c=mix(vec3(.094,.124,.267),vec3(.418,.231,.132),noise)*cloud*.72;
 float s=stars(p,74.)+stars(p+2.,159.)*.55+stars(p,327.)*(.14+cloud*.38);
 return c+vec3(.71,.85,1.)*s;
}
vec3 sky(vec3 q){
 float h=max(.001,q.y),d=distance(q,sun);
 float west=S(.0,1.,-q.x);
 float warm=S(-.19,-.008,sun.y);
 float phase=max(0.,dot(q,sun));
 vec3 zen=mix(vec3(.025,.073,.219),vec3(.138,.369,.71),day);
 vec3 low=mix(vec3(.97,.261,.145),vec3(1.83,.841,.38),day);
 if(T>64.)low=mix(vec3(.73,.198,.26),vec3(1.39,.89,.548),day);
 vec3 c=mix(zen,low,exp(-h*(6.1-3.*phase)));
 c=mix(c,vec3(.123,.093,.226)+vec3(.41,.143,.109)*exp(-9.*h),1.-warm);
 c+=vec3(1.67,.471,.063)*exp(-d*5.7)*warm;
 vec2 plane=q.xz/(h+.045);
 float t=min(31.,T)*.012+max(0.,T-65.)*.014;
 vec2 s=plane*.37+vec2(8.+t,3.);
 float g=fb(s);
 float a=fb(s*3.9+g*1.26);
 float cl=S(.415,.652,g*.63+.37*a)*S(.012,.154,h);
 float edge=(1.-S(.405,.581,g))*.68+.26*a;
 vec3 lit=mix(vec3(.061,.047,.096),vec3(2.53,.71,.15),edge*warm);
 c=mix(c,lit*(.7+phase),cl);
 vec3 deep=vec3(.003,.008,.024)+vec3(.036,.043,.054)*exp(-7.*h);
 if(night>.0&&T<45.)deep+=galaxy(q)*S(.031,.23,h)*(1.-.54*rise);
 c=mix(c,deep+rise*vec3(.007,.022,.042),night);
 float atten=S(-.012,.03,sun.y)*(1.-cl*.93);
 c*=mix(vec3(1.),vec3(.38,.169,.105),west*S(.015,.06,sun.y)*(1.-S(12.,19.,T)));
 c+=atten*vec3(1.,.632,.24)*(12.*exp(-d*90.)+.019/(d+.001)+18.*(1.-S(.011,.0125,d)));
 return c;
}
vec3 rock(vec2 q){
 float f=fb(q*.6);
 float streak=fb(q*vec2(2.,.225)+.68*f);
 return mix(vec3(.194,.094,.061),vec3(.89,.728,.54),f)*(.26+streak);
}
void main(){
 if(pass==0)return;
 vec3 p=world;
 if(mat==80){hdr=T>=45.&&T<65.?vec4(.002,.011,.023,2):vec4(sky(normalize(world)),T>=9.&&T<19.?1.:0.);return;}
 vec3 v=normalize(eye-p),n=length(norm)>.01?normalize(norm):normalize(cross(dFdx(p),dFdy(p)));
 if(dot(v,n)<0.)n=-n;
 float dist=distance(eye,p);
 float occ=visibility();
 vec2 m=p.xy+p.z*vec2(.887,.51);
 vec3 c=vec3(0);
 float f=dot(n,L),rim=pow(sat(1.-dot(n,v)),3.);
 float spec=pow(sat(dot(normalize(v+L),n)),45.);
 if(mat>=41){
  vec3 base=vec3(.096,.172,.081);
  if(mat==41){
   float vein=sin(238.*uv.x+1.72*sin(uv.y*8.));
   float glint=.94+.049*vein+.07*ns(uv*389.);
   base=mix(vec3(.94,.68,.44),vec3(1.,.994,.98),S(0.,.58,uv.y))*glint;
   if(seed<18.)base*=vec3(.87,.63,.55);
   base*=.046+.88*S(0.,1.05,uv.y);
  }
  if(mat==42||mat==44||mat==45)base=vec3(1,.86,.58);
  if(mat==43||mat==57)base=vec3(1,.54,.116);
  if(mat==46){
   float areole=length(fract(vec2(uv.x*8.,p.y/.182)+.5)-.5);
   base*=.19+.35*fb(m*9.);
   base+=vec3(.31,.17,.071)*(1.-S(.06,.154,areole));
  }
  if(mat==47)base=vec3(.74,.51,.21);
  if(mat==49)base=vec3(.39,.19,.128);
  if(mat>=50&&mat<57){
   base=mix(vec3(.19,.071,.042),vec3(.78,.52,.29),ns(m*74.));
   if(mat==50&&seed==2.)base*=.51+.43*sin(uv.x*49.);
   if(mat==51){
    float q=uv.y+.062*sin(uv.x*4.+.32*sin(uv.y*28.))+.028*ns(uv*34.);
    float bands=S(.041,.068,abs(q-.62))*.72+.28;
    base=mix(vec3(.18,.086,.067),vec3(.88,.69,.48),.49+.38*cos(q*33.))*bands;
    float vein=.37+.63*S(.013,.045,abs(fract(uv.y*9.+.58*sin(uv.x*3.9))-.5));
    base*=vein*(.48+.52*ns(uv*190.));
    base*=1.-.61*S(.89,.98,uv.x);
    if(seed>1.)base*=vec3(1.,.45,.33);
   }
   if(mat==52){base=vec3(.028,.019,.014);spec*=12.;}
  }
  float dif=max(.0,f)+.54*max(.0,-f);
  c=base*(vec3(.086,.134,.21)+occ*dif*vec3(.53,.72,.93));
  c+=vec3(.73,.85,1.)*occ*(.24*rim+.16*spec);
  if(mat==41){
   float thin=S(.012,.181,abs(uv.x));
   float trans=.083+.24*thin;
   float light=.4+.6*S(.31,.95,uv.y)+.096*cos(seed);
   c=c*light+base*vec3(.37,.439,.565)*trans;
   c*=1.-.18*exp(-sq((p.x+1.17)*7.)-sq((p.y-.5)*7.));
  }
  if(mat==55)c+=vec3(.068,.05,.023);
  if(mat==58||mat==59)c=vec3(1.,.69,.22)*(.026+hash(seed)*.96);
 }else{
  vec3 base=vec3(.23,.117,.053);
  float seed2=hash(seed*.465);
  float ao=1.;
  if(mat==0){
   m=p.xz;
   float g=fb(m*1.4),b=fb(m*29.);
   base=mix(vec3(.123,.055,.025),vec3(.92,.56,.277),g*.84+.18*b);
   float band=1.-S(.018,.134,abs(p.y-.41+.061*b));
   base=mix(base,vec3(1.,.876,.66),band*.68);
   if(p.y<.54){
    vec2 q=m*7.+.38*ns(m*19.);
    float a=5.,b=5.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     vec2 z=vec2(i,j);
     vec2 d=fract(q)-z-vec2(rnd(floor(q)+z),rnd(floor(q)+z+12.));
     float f=dot(d,d);
     b=min(b,max(a,f));a=min(a,f);
    }
    base*=.36+.64*S(.0,.046,b-a);
   }
   base*=.38+.58*S(.02,.32,p.y)+.42*(b-.5);
   n=normalize(n+(vec3(ns(m*26.),ns(m*32.),ns(m*29.))-.5)*.61);
   f=dot(n,L);
   ao=.49+.56*g;
  }
  if(mat==1){
   base=.34*rock(vec2(p.x*.56+p.z,p.y));
   base*=.6+.72*S(1.,13.,p.y);
  }
  if(mat==3)base=rock(m*28.)*(seed<18.?1.37:.66);
  if(mat==4||mat==25)base=vec3(.62,.38,.119)*(.6+seed2*.75);
  if(mat>=5&&mat<=9)base=mat==9?vec3(.16,.18,.041):vec3(.18,.107,.073)*(.64+ns(m*8.));
  if(mat==10){
   base=mix(vec3(.028,.077,.021),vec3(.16,.31,.061),fb(m*8.));
   base*=.78+.19*cos(uv.x*8.*TAU);
   float cell=length(fract(vec2(uv.x*8.,uv.y*89.72)+.5)-.5);
   base+=vec3(.48,.275,.138)*(1.-S(.074,.166,cell));
   base*=.8+.27*ns(m*131.);
  }
  if(mat==11){
   float grain=fb(vec2(uv.x*32.,p.y*2.4));
   base=vec3(.33,.187,.093)*(.14+grain)*(.62+.51*ns(vec2(uv.x*163.,p.y*11.)));
  }
  if(mat==12||mat==35)base=vec3(.56,.443,.29);
  if(mat==13||mat==14){
   vec2 q=vec2(p.z+p.x,p.y);
   float s=fb(q*2.1),grit=ns(q*61.);
   float cal=S(.666,.715,s+.11*grit+.103*(p.y-2.));
   base=mix(vec3(.84,.304,.139),vec3(1.04,.95,.79),cal);
   base*=.49+.55*s+.42*grit;
   float band=fract((p.y+.118*ns(q*3.))*5.74);
   base*=.79+.21*S(.01,.21,abs(band-.5)+.23*grit);
   base*=.65+.55*fb(q*16.+grit*.42)+.25*grit;
   ao=(.39+.61*S(.92,1.33,p.y))*(1.-.63*S(3.05,3.59,p.y));
  }
  if(mat==14&&abs(n.y)>.3)base=vec3(.29,.093,.039);
  if(mat==17)base=vec3(.93,.273,.099)*(.45+seed2*.63)*(.66+.36*ns(m*29.))*(.5+.65*sin(PI*uv.x))*(.44+.56*S(.12,.42,uv.y));
  if(mat==16||mat==19){
   float wood=ns(p.zy*vec2(65.,4.));
   base=mix(vec3(.054,.359,.311),vec3(.286,.112,.04),S(.53,.72,wood*.56+.44*fb(p.zy*4.)));
   base*=(.52+wood)*(.16+.84*S(.01,.12,fract(p.z*6.)));
   if(mat==16&&seed==0.)base=vec3(.012);
  }
  if(mat==18||mat==15||mat==36||mat==37||mat==38)base=vec3(.176,.068,.026)*(.57+ns(m*23.));
  if(mat==23||mat==24)base=vec3(.132,.09,.019)*(.67+seed2);
  if(mat==29)base=vec3(.52,.33,.144);
  if(mat==28)base=vec3(.034,.022,.019);
  if(mat==31)base=rock(m*35.)*.81;
  if(mat==33||mat==20)base=vec3(.76,.6,.31);
  if(mat==34)base=mix(vec3(.159,.032,.013),vec3(.54,.16,.068),uv.y);
  if(mat==21){
   float v=uv.y+.32*S(41.,55.,T)-.23*mod(seed,3.);
   base=mix(vec3(.25,.033,.019),vec3(.98,.879,.681),S(-.02,.61,v));
   base*=.88+.06*sin(uv.x*32.)+.13*ns(uv*25.);
  }
  float side=sat(n.y*.52+.48);
  vec3 ambient=mix(vec3(.078,.068,.079),vec3(.26,.289,.417),side)*(.41+.65*day);
  vec3 direct=mix(vec3(1.9,.36,.068),vec3(2.4,1.49,.79),S(.0,.14,sun.y))*S(-.017,.032,sun.y);
  ambient=mix(ambient,vec3(.009,.017,.029)*(side+.22+rise),night);
  direct+=vec3(.09,.141,.242)*night*rise*(1.-S(-.16,-.12,sun.y));
  float wrap=mat==1?.086:mat==4||mat==25||mat==21?.55:.012;
  c=base*(ambient*ao+direct*occ*(max(.0,f)+wrap*abs(f)));
  c+=direct*occ*(.058*spec+rim*.039);
  if(mat==16&&seed==0.)c+=vec3(2.31,.646,.081)*(.64+.32*ns(p.yz*2.)+.12*sin(p.z*18.))*S(22.,22.31,T)*(1.-S(70.,70.23,T));
  if(mat==26)c=vec3(.82,.52,.146)*(.25+occ)*day;
  float lamp=S(22.,22.31,T)*(1.-S(70.,70.23,T));
  c+=vec3(.51,.105,.019)*lamp*exp(-1.69*distance(p,vec3(13.22,2.51,-.61)));
  float fog=1.-exp(-dist*(.0031+.0046*night)*exp(-max(0.,p.y)*.024));
  if((mat==1||mat==28)&&T<19.)c*=.21;
  vec3 haze=mix(vec3(.652,.368,.29),vec3(.31,.167,.29),1.-day);
  haze=mix(haze,vec3(.021,.031,.063),night);
  if(T<19.)haze*=vec3(.63,.359,.222);
  if(mat==28)fog*=.52;
  c=mix(c,haze,fog);
  c+=vec3(1.,.32,.036)*exp(-9.*distance(-v,sun))*S(-.023,.041,sun.y)*S(1.4,32.,dist)*.53;
  if(mat==2){
   vec2 q=p.xz*vec2(5.,.87);
   float ripple=ns(q+T*.72)+.41*ns(q*3.42-T*.68)-.71;
   vec3 ray=reflect(-v,normalize(vec3(.041*ripple,1.,.026*(ns(q*2.)-.5))));
   c=mix(vec3(.065,.084,.082),sky(ray),.67+.17*ripple);
   float shore=.051+.028*sin(ray.z*18.)+.08*S(.09,.38,abs(ray.z))+.017*ripple;
   c*=.34+.54*S(shore-.012,shore+.013,ray.y);
   c+=vec3(1.,.49,.075)*S(.033,.088,sun.y)*exp(-39.*abs(ray.z-sun.z))*pow(sat(1.48*ripple),3.);
  }
 }
 float coc=mat>=41?.81:T>=9.&&T<19.?.83:T>=65.&&T<74.?.134:.0;
 hdr=vec4(c,coc*(dist-focus)/dist);
}
