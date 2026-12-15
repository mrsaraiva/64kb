layout(location=0)uniform ivec3 res;
layout(binding=0)uniform sampler2D cel;
layout(binding=1)uniform sampler2D past;
out vec4 color;
void main(){
 vec2 dim=res.yz,size=vec2(640,400);
 vec2 p=(gl_FragCoord.xy-dim*.5)/floor(min(dim.x/size.x,dim.y/size.y));
 color=vec4(0,0,0,1);
 if(res.x==0){
  ivec2 a=ivec2(floor(p+size*.5));
  if(all(greaterThanEqual(a,ivec2(0)))&&all(lessThan(a,ivec2(size))))color=texelFetch(cel,a,0);
  return;
 }
 // PC-9801 24.8 kHz high-res CRT monitor (fine 400-line scanlines, phosphor, persistence)
 vec2 q=p*2./size;
 q*=.962+.038*q.yx*q.yx;
 float edge=max(abs(q.x),abs(q.y))+.014*pow(abs(q.x*q.y),10.);
 if(edge>=1.)return;
 vec2 s=(q*.5+.5)*size;
 vec2 uv=(floor(s)+.5+pow(abs(fract(s)-.5)*2.,vec2(2.6))*sign(fract(s)-.5)*.5)/size;
 vec3 c=mix(texture(cel,uv).rgb,texture(past,uv).rgb,.15);
 vec3 glow=vec3(0);
 for(int i=0;i<8;i++){
  float a=.785398*float(i);
  vec3 l=texture(cel,(s+vec2(cos(a),sin(a))*(1.2+float(i%2)*2.0))/size).rgb;
  glow+=l*l;
 }
 vec3 mask=1.+.09*cos(gl_FragCoord.x*2.094+vec3(0,2.094,4.189));
 color.rgb=(c*(1.-.14*cos(s.y*6.283185))*mask+.019*glow)*(1.-.11*dot(q,q))*(1.-smoothstep(.985,1.,edge));
}
