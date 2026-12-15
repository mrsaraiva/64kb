layout(location=0)uniform ivec3 res;
layout(binding=0)uniform sampler2D cel;
layout(binding=1)uniform sampler2D past;
out vec4 color;
void main(){
 vec2 dim=res.yz,size=vec2(320,240);
 vec2 p=(gl_FragCoord.xy-dim*.5)/floor(min(dim.x/size.x,dim.y/size.y));
 color=vec4(0,0,0,1);
 if(res.x==0){
  ivec2 a=ivec2(floor(p+size*.5));
  if(all(greaterThanEqual(a,ivec2(0)))&&all(lessThan(a,ivec2(size))))color=texelFetch(cel,a,0);
  return;
 }
 // Oscilloscope curved glass CRT with phosphor persistence, bloom halo & etched graticule.
 vec2 q=p*2./size;
 q*=.950+.052*q.yx*q.yx;
 float edge=max(abs(q.x),abs(q.y))+.022*pow(abs(q.x*q.y),8.);
 if(edge>=1.)return;
 vec2 s=(q*.5+.5)*size;
 vec2 uv=s/size;
 // Long-persistence P31/P3 phosphor afterimage from previous frame.
 vec3 cur=texture(cel,uv).rgb;
 vec3 prev=texture(past,uv).rgb;
 vec3 c=max(cur,prev*.52)+prev*.14;
 // Multi-radius continuous phosphor halo bloom (no RGB shadow mask on mono CRT).
 vec3 glow=vec3(0);
 for(int i=0;i<12;i++){
  float a=.523599*float(i);
  float r=1.3+float(i%3)*1.6;
  vec3 l=texture(cel,(s+vec2(cos(a),sin(a))*r)/size).rgb;
  glow+=l*l;
 }
 // Subtle etched physical glass graticule divisions (8x6) lit by ambient tube glow.
 vec2 gPos=abs(fract((q*.5+.5)*vec2(8.,6.)+.5)-.5);
 float gLine=smoothstep(.022,.0,min(gPos.x,gPos.y))*.035;
 float lum=dot(c+glow*.04,vec3(.25,.60,.15));
 vec3 gratCol=vec3(.04,.16,.08)*(0.4+lum*1.6)*gLine;
 float vig=1.-.18*dot(q,q);
 float bezel=1.-smoothstep(.978,1.,edge);
 color.rgb=clamp((c+.045*glow+gratCol)*vig*bezel,0.,1.);
}
