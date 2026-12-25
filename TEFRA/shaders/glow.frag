// Light in the air over the lava: 64 x 64 columns by 16 heights, laid out as
// 8 x 2 tiles. rgb: mean radiance from below, a: the fountains' fluence.
out vec4 o;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy),t=c/64;
  vec3 D=domain();
  vec2 q=D.xy+((vec2(c%64)+.5)/64.-.5)*D.z;
  float h=4.*exp2(float(t.x+t.y*8)*GLOW),n=96.,tx=D.z/512.;
  // Taps at equal shares of the fluence kernel h / (2 pi (r^2 + h^2)^1.5). Each
  // reads the mip that covers its share of the ground.
  vec3 s=vec3(0);
  for(float i=.5;i<n;i++){
    float u=1.-i/n,a=i*2.39996,l=max(log2(2.*h*sqrt(2.*PI/n/(u*u*u))/tx*.375),0.);
    vec2 p=(q-D.xy+h*sqrt(1./(u*u)-1.)*vec2(cos(a),sin(a)))/D.z;
    vec2 w=clamp(.5+(.5-abs(p))*512./exp2(l),0.,1.);     // dark outside the field
    s+=w.x*w.y*textureLod(t_light,p+.5,l).rgb;
  }
  o=vec4(s/n,fountain_fluence(vec3(q.x,h,q.y),6.));
}
