// Plume over scene, hot-air shimmer, and mirror images in the ponds.
layout(location=0) out vec4 o;

vec4 plume(vec2 uv,float d){
  vec2 s=vec2(textureSize(t_plume,0)),p=uv*s-.5;
  ivec2 i=ivec2(floor(p));p-=vec2(i);
  vec4 c=vec4(0);float w=0.;
  // A 4 x 4 tent hides the dither of the march. Depth keeps rocks sharp.
  for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){
    ivec2 q=clamp(i+ivec2(x,y),ivec2(0),ivec2(s)-1);
    vec2 b=max(1.-abs(vec2(x,y)-p)*.5,0.);
    float full=texelFetch(t_dist,q*2,0).x;
    float a=b.x*b.y*exp(-min(abs(full-d)/(.05*d),30.))+1e-6;
    c+=a*texelFetch(t_plume,q,0);w+=a;
  }
  return c/w;
}
void main(){
  vec3 ro;mat3 m;camera(ro,m);
  vec2 uv=v.xy;
  vec3 rd=ray(m,uv);
  vec2 d=textureLod(t_dist,uv,0.).xy;
  // Air above the fissure bends the light behind it.
  float a=(fissure(0.)-ro.x)/rd.x,y=ro.y+rd.y*a,z=ro.z+rd.z*a;
  float heat_on=smoothstep(11.,15.,time)*(1.-.75*smoothstep(52.,58.,time));
  float heat=heat_on*step(0.,a)*step(a,d.x)*smoothstep(100.,80.,abs(z))*smoothstep(5.,9.,y)*exp(-max(y-9.,0.)/26.);
  vec3 n=vec3(z*.021,y*.021-time*.16,a*.01);
  vec2 off=(vec2(textureLod(t_noise,n*2.,0.).a,textureLod(t_noise,n*2.+.5,0.).a)-.5)*heat*.0042;
  if(textureLod(t_dist,uv+off,0.).x>a)uv+=off;
  vec4 p=plume(v.xy,d.x);
  vec3 c=textureLod(t_scene,uv,0.).rgb*p.a+p.rgb;
  if(d.y>.5){
    vec3 w=ro+rd*d.x;
    vec2 r=vec2(vn(w.xz*2.3+time*.35),vn(w.xz*2.3-time*.31+40.))-.5
          +.5*vec2(vn(w.xz*7.1-time*.7),vn(w.xz*7.1+time*.8+90.))-.25;
    vec3 nn=normalize(vec3(r.x*.022,1,r.y*.022));
    vec3 h=reflect(rd,nn);
    float fr=.02+.98*pow(1.-sat(dot(nn,-rd)),5.);
    vec2 s=project(m,w+h*130.-ro);
    vec4 q=plume(s,1e3);
    c+=fr*(textureLod(t_scene,s,0.).rgb*q.a+q.rgb);
  }
  o=vec4(c,1);
}
