layout(location=0)uniform ivec3 res;
layout(binding=0)uniform sampler2D cel;
layout(binding=1)uniform sampler2D past;
out vec4 color;
void main(){
 vec2 dim=res.yz, size=vec2(160.,144.);
 float scale=floor(min(dim.x/size.x,dim.y/size.y));
 vec2 p=(gl_FragCoord.xy-dim*.5)/scale;
 color=vec4(0.,0.,0.,1.);
 if(res.x==0){
  ivec2 a=ivec2(floor(p+size*.5));
  if(all(greaterThanEqual(a,ivec2(0)))&&all(lessThan(a,ivec2(size))))color=texelFetch(cel,a,0);
  return;
 }
 // Authentic 1989 Game Boy DMG-01 supertwist nematic (STN) dot-matrix LCD pass
 vec2 s=p+size*.5;
 vec2 q=p*2./size;
 // Subtle DMG gray-olive plastic bezel frame outside active 160x144 matrix
 if(s.x<0.||s.x>=size.x||s.y<0.||s.y>=size.y){
  vec2 b=max(abs(q)-1.,vec2(0.));
  float bd=max(b.x,b.y);
  if(bd<.14){
   // Recessed olive-gray bezel with inner bevel shadow
   float bevel=smoothstep(0.,.022,bd);
   vec3 bezel=mix(vec3(.24,.27,.20),vec3(.34,.36,.32),bevel);
   bezel*=1.-.18*dot(q,q);
   // Subtle battery LED glow on far left bezel
   float led=length((q-vec2(-1.07,-.32))*vec2(1.,1.1));
   bezel+=vec3(.75,.12,.06)*exp(-led*led*900.);
   color.rgb=bezel*(1.-smoothstep(.125,.14,bd));
  }
  return;
 }
 ivec2 cell=clamp(ivec2(floor(s)),ivec2(0),ivec2(159,143));
 vec2 f=fract(s);
 // Slow-response STN LCD ghosting/persistence between current and previous frame
 vec3 c0=texelFetch(cel,cell,0).rgb;
 vec3 c1=texelFetch(past,cell,0).rgb;
 vec3 pix=mix(c0,c1,.28);
 // Sub-pixel dot-matrix gap (crisp square liquid-crystal cell with bright olive reflector gap)
 float gx=smoothstep(.05,.12,f.x)*(1.-smoothstep(.88,.95,f.x));
 float gy=smoothstep(.05,.12,f.y)*(1.-smoothstep(.88,.95,f.y));
 float dotMask=gx*gy;
 // Subtle drop-shadow cast by active dark liquid crystal onto the reflective olive backing
 ivec2 scell=clamp(ivec2(floor(s-vec2(.22,.26))),ivec2(0),ivec2(159,143));
 vec3 shadC=mix(texelFetch(cel,scell,0).rgb,texelFetch(past,scell,0).rgb,.28);
 float darkness=clamp(1.-dot(shadC,vec3(.299,.587,.114))/.72,0.,1.);
 vec3 backing=vec3(.59,.71,.08)*(1.-.14*darkness);
 vec3 lcd=mix(backing,pix,dotMask*.92+.08);
 // Subtle ambient glass reflection & soft olive bezel inner shadow
 float sheen=.035*exp(-pow((q.x*.65+q.y*.85+.35)*2.4,2.));
 float vig=(1.-.08*dot(q,q))*smoothstep(1.01,.96,max(abs(q.x),abs(q.y)));
 color.rgb=clamp(lcd*vig+vec3(.08,.10,.03)*sheen,0.,1.);
}
