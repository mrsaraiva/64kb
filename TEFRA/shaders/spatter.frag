layout(location=0) out vec4 o;
void main(){
  float d=texelFetch(t_dist,ivec2(gl_FragCoord.xy),0).x;
  float a=v.w*sat(1.6*(1.-dot(v.xy,v.xy)))*step(v.z,d);
  o=vec4(k.rgb*a,a);
}
