// Soft motion-blurred droplet / diamond-dust crystal fragment shader, depth-tested against t_dist.
out vec4 o;
void main(){
  float d_scene=texelFetch(t_dist,ivec2(gl_FragCoord.xy),0).x;
  float visible=smoothstep(-.035,.055,d_scene-v.z);
  float r2=dot(v.xy,v.xy);
  if(r2>1.)discard;
  float w=exp(-r2*3.2)*(1.-r2);
  // Premultiplied additive emission (o.a = 0 keeps pure additive HDR glint energy under GL_ONE, GL_ONE_MINUS_SRC_ALPHA).
  o=vec4(k.rgb*w*visible,0.);
}
