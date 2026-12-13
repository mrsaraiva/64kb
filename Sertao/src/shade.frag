in vec3 world,norm,shadow;
flat in vec3 lampEye;
in vec2 uv;
flat in vec3 eye,sun,moon,L;
flat in float focus,seed;
flat in int mat;

layout(binding=0) uniform sampler2DShadow shade;
out vec4 hdr;
layout(binding=4)uniform sampler2D indirect;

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
 float cl=0.;
 if(night<1.&&h>.008){
  // A high veil above a thin layer sampled from its base upward.
  float veil=fb(s*vec2(2.8,10.)+.64*fb(s+4.));
  c=mix(c,vec3(1.,.63,.41)*(.23+warm),.35*S(.42,.78,veil));
  vec3 scatter=vec3(0);
  for(int i=0;i<6;i++){
   float z=float(i)/5.;
   vec2 x=s+plane*z*.076+vec2(z*.084,0.);
   float g=fb(x);
   float a=fb(x*4.4+1.39*g);
   float rho=.63*g+.37*a-.078*sq(z*2.-1.);
   float opacity=.58*S(.395,.635,rho)*S(.012,.175,h);
   float shade=fb(x+sun.xz*(.16-.115*z));
   float light=exp(-max(0.,shade-.38)*6.8-(1.-z)*.81);
   vec3 lit=mix(vec3(.069,.058,.109),vec3(2.29,.688,.21),light*warm);
   lit+=vec3(.54,.33,.21)*warm*pow(phase,8.)*(1.-S(.44,.56,rho));
   scatter+=(1.-cl)*opacity*lit*(.61+phase);
   cl+=(1.-cl)*opacity;
  }
  c=c*(1.-cl)+scatter;
  float wisp=fb(s*vec2(5.,12.)+fb(s*3.)*1.7);
  c*=1.+.72*cl*(wisp-.5);
  c+=vec3(.89,.39,.13)*warm*S(.51,.71,wisp)*(1.-cl)*S(.04,.18,h);
 }
 vec3 deep=vec3(.003,.008,.024)+vec3(.036,.043,.054)*exp(-7.*h);
 if(night>.0&&T<45.)deep+=galaxy(q)*S(.031,.23,h)*(1.-.54*rise);
 c=mix(c,deep+rise*vec3(.007,.022,.042),night);
 float atten=S(-.012,.03,sun.y)*(1.-cl*.93);
 c*=mix(vec3(1.),vec3(.38,.169,.105),west*S(.015,.06,sun.y)*(1.-S(12.,19.,T)));
 c+=atten*vec3(1.,.632,.24)*(12.*exp(-d*90.)+.019/(d+.001)+18.*(1.-S(.011,.0125,d)));
 return c;
}
// Project from all three axes to avoid stretching on the vertical faces.
vec4 fieldAt(vec3 q,vec3 n){
 vec3 w=n*n;w*=w;w/=dot(w,vec3(1));
 return texture(matter,q.zy)*w.x+texture(matter,q.xz)*w.y+texture(matter,q.xy)*w.z;
}
// Surface gradient in world units, including mirrored triangles.
vec3 relief(vec3 p,vec3 n,float h){
 vec3 x=dFdx(p),y=dFdy(p),a=cross(y,n),b=cross(n,x);
 float det=dot(x,a);
 return normalize(n-sign(det)*(a*dFdx(h)+b*dFdy(h))/max(abs(det),1e-10));
}
vec3 pond(vec3 p,vec3 v,float dist){
 vec2 x=p.xz;
 float depth=max(0.,-elev(x));
 float wind=(.34+.81*ns(x*.41+vec2(.21*T,0)))*(.22+.78*S(.01,.14,depth));
 vec2 slope=vec2(0);
 for(int i=0;i<5;i++){
  float j=float(i);
  vec2 d=rot(.64*sin(7.9*j))*vec2(1,0);
  float k=6.*exp2(j);
  float phase=dot(d,x)*k+sqrt(9.81*k)*T+3.*ns(x*.81+j);
  slope+=d*cos(phase)*(.014+.002*j)*(1.-S(46.,128.,k*dist/13.));
 }
 // Small expanding wave packets interrupt the wind pattern.
 for(int i=0;i<3;i++){
  vec2 delta=x-vec2(-12.-2.1*i,1.6*sin(4.*i+.8));
  float t=mod(T+i*1.9,5.);
  float radius=length(delta);
  float phase=radius-.58*t;
  slope+=delta/max(.01,radius)*.039*sin(43.*phase)*exp(-sq(phase*4.)-t*.71)*S(0.,.34,t)*(1.-S(3.,4.9,t));
 }
 vec3 n=normalize(vec3(slope.x*wind,1.,slope.y*wind));
 vec3 ray=reflect(-v,n);
 float fr=.022+.978*pow(1.-sat(dot(v,n)),5.);
 // Test the reflected ray against the oblique light map. Keep the
 // height field for the far bank past the edge of that map.
 float horizon=0.;
 vec3 shore=vec3(.081,.046,.029)*(.27+day);
 vec3 start=atlas(p),stepRay=atlas(ray);
 for(int i=1;i<=22;i++){
  float t=.063*sq(float(i));
  vec3 point=start+stepRay*t;
  float height;
  vec4 sampleGI=vec4(shore,0.);
  if(max(abs(point.x),abs(point.y))<spanGI-.15){
   sampleGI=textureLod(indirect,.5+.5*point.xy/spanGI,min(2.,t*.13));
   height=ray.y+.8*(sampleGI.a-point.z-.04)/t;
  }else height=elev(x+ray.xz*t)/t;
  if(height>horizon){
   horizon=height;
   shore=mix(sampleGI.rgb,vec3(.09,.048,.023),.28);
  }
  if(horizon>ray.y+.012)break;
 }
 float hills=.035+.024*ns(ray.xz*32.)+.123*S(.134,.4,abs(ray.z));
 float clear=S(-.007,.007,ray.y-max(hills,horizon));
 vec3 mirror=mix(shore,sky(ray),clear);
 vec3 mud=vec3(.139,.069,.032)*(.54+fb(x*6.));
 vec3 bed=mix(mud,vec3(.025,.046,.043),1.-exp(-14.*depth));
 vec3 c=mix(bed*(.31+.55*day),mirror,fr);
 float glint=exp(-sq((ray.z-sun.z)*53.)-sq((ray.y-sun.y)*23.));
 return c+vec3(2.,.96,.19)*glint*sat(dot(ray,sun))*S(.021,.07,sun.y)*clear;
}
// Shadowed dust, sampled along the first metres of each sunward ray.
vec3 dust(vec3 d,float dist){
 float beam=S(-.018,.057,sun.y)*S(.71,.99,dot(d,sun));
 if(beam<.002)return vec3(0);
 vec3 x=normalize(cross(L,vec3(0,1,0)));
 vec3 delta=vec3(dot(d,x),dot(d,cross(L,x)),-dot(d,L)*.45)/14.;
 float extent=min(16.,dist),sum=0.;
 float jitter=rnd(gl_FragCoord.xy);
 for(int i=0;i<14;i++){
  float t=extent*(float(i)+jitter)/14.;
  vec3 q=lampEye+t*delta;
  vec3 w=eye+d*t;
  float light=max(abs(q.x),abs(q.y))>.99?1.:texture(shade,.5+.5*q);
  float g=ns(w.xz*.42+w.y*.7+vec2(T*.18,0));
  sum+=light*sq(g)*exp(-.97*max(0.,w.y-1.1));
 }
 return vec3(1.,.51,.19)*(beam*sum*extent*.00113);
}
vec3 gatherLight(vec3 p,vec3 n,vec3 base,vec3 c){
 vec3 q=atlas(p),axis=atlas(n);
 vec2 pos=.5+.5*q.xy/spanGI;
 float edge=max(abs(q.x),abs(q.y))/spanGI;
 if(edge>=1.)return c;
 vec3 sum=vec3(0);
 float block=0.;
 // Keep the sample pattern anchored in the world as the camera moves.
 vec2 dir=vec2(1,0);
 for(int i=0;i<32;i++){
  float r=.004+.15*sq((float(i)+.5)/32.);
  vec2 d=r*dir;
  dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
  vec4 hit=textureLod(indirect,pos+d*.5,log2(1.+r*79.));
  vec3 delta=vec3(d,(hit.a-q.z)/spanGI);
  float l=length(delta);
  float a=sat((dot(axis,delta)-.0018)/l);
  float cover=a*sq(r/l)*(1.-S(.12,.23,l));
  block+=cover;
  // Reject emitters behind a ridge or the roof along the projected segment.
  float mid=textureLod(indirect,pos+.25*d,1.).a;
  float blocked=(mid-.5*(q.z+hit.a))/spanGI;
  float visible=1.-.86*S(.002+.12*r,.006+.37*r,blocked);
  sum+=hit.rgb*cover*visible;
 }
 float fade=1.-S(.78,1.,edge);
 return c*(1.-fade*min(.49,.066*block))+base*sum*(.21*fade);
}
vec3 cuticle(vec3 p,inout vec3 n,bool macroShot){
 float unit=macroShot?6.5:1.;
 vec3 q=p/unit;
 vec4 fine=fieldAt(q*3.2,n);
 vec4 spots=fieldAt(q*1.33,n);
 vec4 grain=fieldAt(q*vec3(2.61,.49,2.61),n);
 float fold=cos(TAU*uv.x);
 vec2 point=fract(uv+.5)-.5;
 float dist=length(point*vec2(2.2,1.));
 float young=S(1.45,3.42,p.y);
 float wax=.62*grain.r+.38*spots.r;
 vec3 green=mix(vec3(.035,.122,.058),vec3(.175,.321,.123),S(.23,.7,wax));
 green=mix(green,vec3(.177,.345,.239),.57*young+.25*S(.42,.81,spots.r));
 green*=.71+.29*fold+.22*grain.a;
 green+=vec3(.088,.102,.019)*S(.67,.98,fold)*(.35+.65*grain.r);
 float scar=ns(q.xy*18.+q.z*11.)*.37+spots.r*.41+grain.a*.22;
 float bark=S(.674,.79,scar+.034*fine.b-.043*young);
 vec3 cork=mix(vec3(.113,.073,.034),vec3(.48,.32,.161),fine.b);
 green=mix(green,cork,bark*.88);
 green*=.76+.29*fine.b+.17*fine.a;
 green+=vec3(.038,.041,.019)*S(.61,.92,fine.g);
 green*=.77+.23*S(.0,.064,abs(fract(uv.x+.5)-.5)+.048*grain.r);
 green*=.54+.46*S(.091,.24,dist);
 green=mix(green,cork,1.-S(.088,.16,dist+.043*fine.g));
 n=relief(p,n,unit*(.00025*fine.b+.0018*grain.r+.00076*bark-.002*(1.-S(.04,.24,dist))));
 return green;
}
vec3 needles(vec3 q){
 float fuzz=texture(matter,q.xy*4.7+q.z).g;
 if(uv.x< -1.5)return vec3(.79,.689,.425)*(.67+.59*fuzz);
 if(uv.x<0.)return mix(vec3(.281,.152,.055),vec3(.90,.781,.51),fuzz);
 vec3 root=mix(vec3(.287,.111,.024),vec3(.42,.316,.227),uv.y);
 vec3 tip=mix(vec3(.94,.81,.43),vec3(.61,.5,.36),uv.y);
 return mix(root,tip,S(.03,.41,uv.x))*(.51+.58*hash(seed));
}
vec3 sheen(vec3 n,vec3 v,vec3 light,vec3 base,float occ){
 float edge=pow(1.-sat(dot(n,v)),3.);
 float wrap=sat(.23-dot(n,L));
 float lobe=pow(sat(dot(n,normalize(L+v))),22.);
 vec3 trans=vec3(.62,.81,.29)*(.021+.36*base)*wrap*pow(sat(dot(-v,L)),3.);
 return light*(trans*(.31+.69*occ)+occ*(.107*lobe+.038*edge));
}
void main(){
 if(pass==0)return;
 vec3 p=world;
 if(mat==80){
  vec3 q=normalize(world);
  if(T>=45.&&T<65.){
   vec2 x=q.xy*vec2(8.,4.);
   float veil=fb(x+vec2(1.,.07*T));
   float leaves=fb(x*vec2(4.,2.)+veil*1.9);
   vec3 c=mix(vec3(.001,.004,.009),vec3(.009,.039,.058),S(.22,.81,veil));
   hdr=vec4(c*(.36+leaves)+vec3(.033,.027,.009)*S(.48,.8,leaves),2);
  }else hdr=vec4(sky(q)+dust(q,16.),T>=9.&&T<19.?1.:0.);
  return;
 }
 vec3 v=normalize(eye-p),n=length(norm)>.01?normalize(norm):normalize(cross(dFdx(p),dFdy(p)));
 if(pass==1)v=vec3(-.6,.8,0);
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
   float vein=sin(242.*uv.x/(.6+.45*sin(uv.y*PI))+1.72*sin(uv.y*8.)+ns(uv*17.));
   float fold=cos(58.*uv.x+1.7*sin(uv.y*5.+seed));
   f+=.117*fold+.055*vein;
   spec*=.19;
   float glint=.8+.076*vein+.08*fold+.128*ns(uv*389.);
   base=mix(vec3(.94,.68,.44),vec3(1.,.994,.98),S(0.,.58,uv.y))*glint;
   if(seed<18.)base*=vec3(.87,.63,.55);
   base*=.046+.88*S(0.,1.05,uv.y);
  }
  if(mat==42||mat==44||mat==45)base=vec3(1,.86,.58);
  if(mat==43||mat==57)base=vec3(1,.54,.116);
  if(mat==46){
   base=cuticle(p,n,true)*.51;
   f=dot(n,L);
   rim*=.28;
  }
  if(mat==47)base=needles(p);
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
   if(mat==51){
    vec2 spot=(uv-vec2(.67,.42))*vec2(8.,12.);
    float eye=length(spot);
    base=mix(base,vec3(.072,.038,.016)+vec3(.47,.29,.117)*exp(-sq((eye-.67)*9.)),1.-S(.8,1.,eye));
   }
  }
  float dif=max(.0,f)+.54*max(.0,-f);
  c=base*(vec3(.086,.134,.21)+occ*dif*vec3(.53,.72,.93));
  c+=vec3(.73,.85,1.)*occ*(.24*rim+.16*spec);
  if(mat==41){
   float thin=S(.012,.181,abs(uv.x));
   float trans=.14+.18*thin+.074*sin(seed);
   float line=uv.x/(.09+sin(PI*uv.y));
   float midrib=exp(-abs(line)*98.);
   float fibre=fb(vec2(line*143.,uv.y*4.));
   base*=.79+.36*fibre+.14*midrib;
   c*=.75+.39*fibre+.19*midrib;
   c+=vec3(.12,.088,.051)*pow(sat(dot(-v,L)),4.)*(1.-occ)*uv.y;
   float light=.4+.6*S(.31,.95,uv.y)+.096*cos(seed);
   c=c*light+base*vec3(.52,.51,.495)*trans;
   c*=1.-.18*exp(-sq((p.x+1.17)*7.)-sq((p.y-.5)*7.));
  }
  if(pass==1){hdr=vec4(c,atlas(p).z);return;}
  if(mat<=56)c=gatherLight(p,n,base,c);
  if(mat==41){
   // Approximate the dense pollen-bearing tips by a small diffuse source.
   vec3 tip=vec3(-1.17,.45,1.14)-p;
   float facing=sat(dot(n,normalize(tip)));
   c+=base*vec3(.19,.104,.024)*S(49.,56.,T)*(.24+.76*facing)/(1.+5.*dot(tip,tip));
  }
  if(mat==46)c+=sheen(n,v,vec3(.34,.43,.54),base,occ);
  if(mat==55)c+=vec3(.068,.05,.023);
  if(mat==58)c=vec3(1.,.69,.22)*(.026+hash(seed)*.82);
  if(mat==59)c=mix(vec3(.013,.048,.053),vec3(.36,.205,.067),pow(hash(seed),7.));
 }else{
  vec3 base=vec3(.23,.117,.053);
  float seed2=hash(seed*.465);
  float ao=1.;
  if(mat==0){
   m=p.xz;
   float g=fb(m*1.4),b=fb(m*29.);
   base=mix(vec3(.123,.055,.025),vec3(.92,.56,.277),g*.84+.18*b);
   float damp=1.-S(.0,.19,p.y+.056*(g-.5));
   float band=1.-S(.012,.093,abs(p.y-.38+.054*b+.052*g));
   base=mix(base,vec3(1.,.876,.66),band*.44);
   if(p.y<.54){
    vec2 q=m*7.+.38*ns(m*19.);
    float a=5.,b=5.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     vec2 z=vec2(i,j);
     vec2 d=fract(q)-z-vec2(rnd(floor(q)+z),rnd(floor(q)+z+12.));
     float f=dot(d,d);
     b=min(b,max(a,f));a=min(a,f);
    }
    base*=1.-.66*(1.-S(.0,.062,b-a))*(1.-S(.09,.48,fwidth(q.x)));
   }
   base*=.38+.58*S(.02,.32,p.y)+.42*(b-.5);
   n=relief(p,n,.041*g+.012*b+.002*ns(m*135.));
   base*=1.-.42*damp;
   vec2 wall=max(abs(m-vec2(16.,1.85))-vec2(2.74,4.),0.);
   base*=1.-.77*exp(-length(wall)*2.6);
   f=dot(n,L);
   float worn=1.-S(.25,.74,path(m)+.24*(b-.5));
   base=mix(base,vec3(.74,.39,.162)*(.64+.81*b),.71*worn);
   ao=.49+.56*g;
  }
  float mineralSpec=0.;
  if(mat==1||mat==3||mat==31){
   bool hill=mat==1;
   vec3 q=p*(hill?.109:1.64);
   {
    vec3 face=normalize(cross(dFdx(p),dFdy(p)));
    if(dot(face,n)<0.)face=-face;
    n=normalize(mix(n,face,hill?.24:.13));
   }
   vec4 surface=fieldAt(q*.71,n);
   vec4 grit=fieldAt(q*1.64+3.,n);
   vec2 joint=joints(q);
   float fault=min(joint.x,joint.y);
   float scale=max(fwidth(fault),.002);
   float fissure=1.-S(.002,.014+scale*.48,fault+.008*(surface.b-.5));
   float split=S(.27,.67,ns(q.xy+q.z)+.14*grit.r);
   float rind=mix(1.,S(.01,.061,fault),split);
   fissure*=split;
   float mica=1.-S(.06,.235,surface.g);
   float quartz=S(.72,.95,surface.g);
   float oxide=.73*surface.r+.27*grit.r;
   base=mix(vec3(.159,.159,.163),vec3(.55,.347,.218),S(.28,.75,oxide));
   base=mix(base,vec3(.81,.74,.645),quartz*.83);
   base*=1.-.83*mica;
   base*=.16+1.13*surface.b+.49*grit.b;
   float crystal=abs(grit.a-.44);
   base*=.75+.53*surface.a;
   base+=vec3(.23,.198,.169)*(1.-S(.0,.052,crystal))*S(.41,.69,oxide);
   float ribs=fieldAt(q*vec3(.57,.062,.57),n).r;
   float height=.029*surface.r+.0031*surface.b+.0018*grit.b+.002*quartz;
   if(hill){
    float channel=fieldAt(q*vec3(1.56,.093,1.56)+.9*ribs,n).r;
    float wet=S(.46,.71,.48*channel+.52*ribs);
    height+=.076*ribs+.043*channel-.0045*fissure;
    vec3 ochre=mix(vec3(.164,.142,.116),vec3(.514,.306,.14),S(.28,.68,ribs));
    base=mix(base,ochre,.59)*(.17+.57*S(.8,9.,p.y))*(1.-.82*wet);
    float varnish=S(.47,.68,.82*ribs+.18*channel);
    base*=mix(vec3(1.),vec3(.36,.46,.55),varnish);
    base*=.83+.38*fieldAt(q*vec3(3.1,.25,3.1),n).a;
    base=mix(base,vec3(.078,.067,.056),.55*(1.-S(0.,6.,p.y)));
   }else{
    float clearance=p.y-elev(p.xz);
    float lichen=S(.68,.806,.58*surface.r+.32*grit.a+.1*grit.b+.12*n.y);
    vec3 crust=mix(vec3(.081,.088,.031),vec3(.47,.414,.182),surface.b);
    base=mix(base,crust,lichen*.82);
    base=mix(base,vec3(.44,.249,.122),.31*sat(n.y)*rind);
    float wet=1.-S(.01,.195,p.y+.071*grit.r);
    float vein=abs(dot(q,vec3(.52,.41,.63))+.13*surface.r+.04*grit.r+2.93);
    base=mix(base,vec3(.762,.694,.61)*(.51+surface.b),.63*(1.-S(.002,.019,vein)));
    height+=.002*lichen-.003*fissure+.001*grit.a;
    base*=.67+.41*S(.21,.78,surface.r);
    base*=mix(1.,.45,wet);
    ao=.28+.72*S(-.015,.14,clearance);
    mineralSpec=(.035+.22*mica+.11*quartz+.41*wet)*(.55+.66*surface.b);
   }
   ao*=.59+.41*rind;
   base*=1.-.69*fissure*S(.21,.59,grit.r);
   n=relief(p,n,height*(hill?6.4:.47));
  }
  if(mat==4||mat==25)base=vec3(.62,.38,.119)*(.6+seed2*.75);
  if(mat>=5&&mat<=9)base=mat==9?vec3(.16,.18,.041):vec3(.18,.107,.073)*(.64+ns(m*8.));
  if(mat==10){
   base=cuticle(p,n,false);
   // The collar at the base of each arm darkens as it enters the trunk.
   if(seed>0.&&seed<7.&&uv.y<10.){
    float z=p.y-elev(vec2(-3.32,2.11))-1.45;
    vec2 offset=p.xz-vec2(-3.32,2.11)-.024*sin(vec2(4.2,3.1)*z);
    float collar=1.-S(.104,.192,length(offset));
    n=normalize(mix(n,normalize(vec3(offset.x,.015,offset.y)),.49*collar));
    ao*=1.-.56*collar;
    base*=1.-.43*collar;
   }
  }
  if(mat==11){
   float grain=fb(vec2(uv.x*32.,p.y*2.4));
   base=vec3(.33,.187,.093)*(.14+grain)*(.62+.51*ns(vec2(uv.x*163.,p.y*11.)));
  }
  if(mat==12||mat==35)base=vec3(.56,.443,.29);
  if(mat==13||mat==14){
   vec2 q=vec2(p.z+p.x,p.y);
   float s=fb(q*2.1),grit=ns(q*61.);
   float runoff=fb(q*vec2(12.,1.3)+.13*s);
   float cal=S(.624,.701,s+.11*grit+.103*(p.y-2.)+.14*(runoff-.5));
   base=mix(vec3(.84,.304,.139),vec3(1.04,.95,.79),cal);
   base*=.49+.55*s+.42*grit;
   float band=fract((p.y+.118*ns(q*3.))*5.74);
   base*=.79+.21*S(.01,.21,abs(band-.5)+.23*grit);
   base*=.65+.55*fb(q*16.+grit*.42)+.25*grit;
   base*=.49+.85*runoff+.17*grit;
   float split=abs(ns(q*vec2(3.,1.)+.147*fb(q*9.))-.5);
   base*=1.-.53*(1.-S(.002,.024,split))*(1.-cal);
   n=relief(p,n,.011*grit+.017*cal+.043*runoff);
   float z=abs(p.z-1.85);
   float frame=min(max(abs(z-2.46)-.53,abs(p.y-2.515)-.53),max(z-.53,p.y-3.13));
   ao=(.24+.76*S(.93,1.51,p.y))*(1.-.78*S(2.89,3.54,p.y));
   if(p.x<13.5)ao*=.23+.77*S(-.018,.14,frame);
  }
  if(mat==14&&abs(n.y)>.3)base=vec3(.29,.093,.039);
  if(mat==17)base=vec3(.93,.273,.099)*(.45+seed2*.63)*(.66+.36*ns(m*29.))*(.5+.65*sin(PI*uv.x))*(.44+.56*S(.12,.42,uv.y));
  if(mat==17){
   float moss=fb(m*6.+seed);
   base*=mix(vec3(.43,.54,.48),vec3(1.21,1.08,.98),S(.23,.64,moss));
   base*=.48+.52*S(.04,.19,uv.y);
   n=relief(p,n,.006*ns(m*42.));
  }
  if(mat==16||mat==19){
   float wood=ns(p.zy*vec2(65.,4.));
   base=mix(vec3(.054,.359,.311),vec3(.286,.112,.04),S(.53,.72,wood*.56+.44*fb(p.zy*4.)));
   base*=(.52+wood)*(.16+.84*S(.01,.12,fract(p.z*6.)));
   base*=.43+.57*S(.0,.16,abs(p.y-2.07));
   base+=vec3(.21,.156,.08)*S(.66,.82,fb(p.zy*vec2(14.,3.)));
   if(mat==16&&seed==0.)base=vec3(.012);
  }
  if(mat==18||mat==15||mat==36||mat==37||mat==38)base=vec3(.176,.068,.026)*(.57+ns(m*23.));
  if(mat==23||mat==24)base=vec3(.132,.09,.019)*(.67+seed2);
  if(mat==29||mat==39)base=vec3(.54,.32,.094)*(.5+.88*seed2);
  if(mat==39)base*=.91+.31*sin(uv.y*31.+seed);
  if(mat==24||mat==9)base=vec3(.29,.204,.056)*(.42+.84*seed2);
  if(mat>=5&&mat<=8)base*=.4+.93*ns(uv*vec2(13.,3.));
  if(mat==40){
   float age=mod(seed,27.)/27.;
   float dry=S(.56,.96,age+.36*uv.y+.14*ns(m*29.));
   base=mix(vec3(.147,.207,.104),vec3(.471,.233,.057),dry);
   base*=.57+.46*uv.x+.22*seed2+.22*ns(m*93.);
   base+=vec3(.3,.23,.11)*S(.88,1.,uv.x);
   ao=.15+.85*S(.04,.7,uv.y);
  }
  if(mat==28)base=vec3(.034,.022,.019);

  if(mat==33||mat==20)base=needles(p);
  if(mat==34)base=mix(vec3(.159,.032,.013),vec3(.54,.16,.068),uv.y);
  if(mat==21){
   float v=uv.y+.43*S(41.,55.,T)-.18*mod(seed,3.);
   float rib=sin(53.*uv.x+.6*sin(11.*uv.y+seed));
   base=mix(vec3(.25,.033,.019),vec3(.98,.879,.681),S(-.02,.61,v));
   base*=.78+.08*rib+.12*ns(uv*25.)+.1*cos(uv.x*6.);
   base=mix(base,vec3(.61,.179,.081),.56*S(.49,.94,uv.x)*S(.1,.72,uv.y));
   n=relief(p,n,.000046*rib);
  }
  f=dot(n,L);
  spec=pow(sat(dot(normalize(v+L),n)),45.);
  float side=sat(n.y*.52+.48);
  vec3 ambient=mix(vec3(.078,.068,.079),vec3(.26,.289,.417),side)*(.41+.65*day);
  vec3 direct=mix(vec3(1.9,.36,.068),vec3(2.4,1.49,.79),S(.0,.14,sun.y))*S(-.017,.032,sun.y);
  ambient=mix(ambient,vec3(.009,.017,.029)*(side+.22+rise),night);
  direct+=vec3(.09,.141,.242)*night*rise*(1.-S(-.16,-.12,sun.y));
  // Sky light cools the shaded side. Lit ground returns warm diffuse light.
  ambient*=mix(vec3(.75,.86,1.03),vec3(1.),side*.78);
  ambient*=mix(vec3(1.),vec3(.68,.79,1.13),S(19.,26.,T)*(1.-S(28.,31.,T)));
  float wrap=mat==1?.086:mat==4||mat==25||mat==21||mat==40?.55:.012;

  c=base*(ambient*ao+direct*occ*(max(.0,f)+wrap*abs(f)));
  c+=direct*occ*((.058+mineralSpec)*spec+rim*.039);
  if(mat==26)c=vec3(.82,.52,.146)*(.25+occ)*day;
  if(mat==10)c+=sheen(n,v,direct,base,occ);
  if(mat==33||mat==20){
   float back=pow(sat(dot(sun,-v)),6.);
   c+=vec3(.93,.48,.12)*occ*back*day*(.33+.57*sat(uv.x));
  }
  float lamp=S(22.,22.31,T)*(1.-S(70.,70.23,T));
  vec3 local=p-vec3(13.18,2.48,-.61);
  lamp*=.965+.026*sin(11.*T)+.069*ns(vec2(6.*T,2.));
  if(mat==39||mat==4||mat==25||mat==29){
   c*=.47+.55*uv.y;
   c+=base*vec3(1.,.58,.19)*occ*pow(sat(dot(-v,sun)),7.)*day*(mat==39?.79:.41);
  }
  if(mat==16&&seed==0.){
   float edge=1.-S(.31,.47,max(abs(local.z),abs(local.y-.035)));
   float glow=exp(-4.8*length(local.yz+vec2(.19,.13)));
   float drape=abs(local.z)+.104*sq(local.y)-.033*sin(9.*local.y+.64*sin(T*2.));
   float folds=.36+.18*sin(drape*81.+2.*local.y);
   edge*=mix(1.,folds,S(.19,.23,drape));
   c+=lamp*edge*(vec3(.59,.104,.012)+vec3(4.,1.57,.24)*glow)*(.71+.32*ns(p.yz*4.));
  }
  if(local.x<.15&&lamp>0.&&dot(local,local)<100.){
   // Trace from the receiver to a small flame inside the house.
   vec3 flame=vec3(.66,.272,-.105);
   vec3 to=flame-local;
   vec2 aperture=local.yz+to.yz*(-local.x/to.x);
   float w=.015+.061*sat(-local.x/to.x);
   float light=1.-S(.445-w,.445+w,max(abs(aperture.y),abs(aperture.x-.035)));
   float bar=abs(fract(aperture.y/.22+.5)-.5)*.22;
   light*=mix(.25,1.,S(.004,.018+w,bar));
   light*=mix(1.,.52,S(.17,.29,abs(aperture.y)));
   float cosIn=max(.0,dot(n,normalize(to)));
   vec3 flux=vec3(1.,.309,.061)*lamp;
   c+=flux*base*light*(.15+cosIn)*14./(1.+dot(to,to));
   c+=flux*exp(-2.38*length(local))*(.55+.56*base);
  }
  if(pass==1){hdr=vec4(mat==2?vec3(.08,.07,.05)*day:c,atlas(p).z);return;}
  if(mat!=2&&night<1.)c=gatherLight(p,n,base,c);
  float fog=1.-exp(-dist*(.0031+.0046*night)*exp(-max(0.,p.y)*.024));
  if((mat==1||mat==28)&&T<19.)c*=.21;
  vec3 haze=mix(vec3(.652,.368,.29),vec3(.31,.167,.29),1.-day);
  haze=mix(haze,vec3(.021,.031,.063),night);
  if(T<19.)haze*=vec3(.63,.359,.222);
  if(mat==28)fog*=.52;
  c=mix(c,haze,fog);
  c+=vec3(1.,.32,.036)*exp(-9.*distance(-v,sun))*S(-.023,.041,sun.y)*S(1.4,32.,dist)*.53;
  if(mat==2)c=pond(p,v,dist);
  if(lamp>0.&&local.x<.25&&local.x> -5.&&abs(local.z)<3.){
   // Light suspended in the cone emerging from the open window.
   float amount=0.;
   for(int j=0;j<12;j++){
    vec3 w=local+v*(float(j)+.5)*.31;
    vec2 aperture=(w.yz*.66-w.x*vec2(.272,-.105))/(.66-w.x);
    float cone=1.-S(.29,.5,max(abs(aperture.y),abs(aperture.x-.035)));
    amount+=cone*S(0.,.33,-w.x)/(1.+dot(w,w));
   }
   c+=lamp*vec3(.036,.011,.002)*amount;
  }
  c+=dust(-v,dist);
 }
 float coc=T>=19.&&T<31.?.042:mat>=41?.81:T>=9.&&T<19.?.83:T>=65.&&T<74.?.134:.0;
 hdr=vec4(c,coc*(dist-focus)/dist);
}
