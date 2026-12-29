// Subtract the plateau datum before half-float storage to preserve relief.
out vec4 o;
void main(){
  vec2 q=v.xy*vec2(46.,56.)-vec2(23.,38.);
  vec2 b=v.xy*vec2(36.,100.)-vec2(18.,6.);
  o=vec4(firnHeight(q)-20.,bedHeight(b),channelHeight(vec3(q.x,0.,q.y))-20.,0.);
}
