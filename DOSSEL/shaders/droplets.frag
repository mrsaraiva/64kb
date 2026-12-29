// Pass 2 (FS): Depth-tested soft optical bokeh / raindrop streak blended over t_scene.
layout(location=0) out vec4 o;

void main(){
  float scene_d=texelFetch(t_dist,ivec2(gl_FragCoord.xy),0).x;
  if(v.z>=scene_d||v.w<=0.)discard;
  float r2=dot(v.xy,v.xy);
  if(r2>1.)discard;
  // Soft Gaussian airy profile so sunbeam motes & falling raindrop glints glow delicately without opaque sticker edges:
  float glow=exp(-r2*3.2)*(1.-r2);
  float a=sat(glow*v.w*.55*smoothstep(0.,.10,scene_d-v.z));
  o=vec4(k.rgb*a,a*.35);
}
