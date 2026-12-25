// The ground from above: state for the other passes, and radiance for the pyramid.
layout(location=0) out vec4 o_state;
layout(location=1) out vec4 o_light;
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy);
  vec3 D=domain();
  float tx=D.z/512.;
  vec2 q=D.xy+(v.xy-.5)*D.z;
  vec4 f=flow(q);
  vec3 e=vec3(0);
  float hot=0.;
  for(int i=0;i<4;i++){
    vec2 s=q+(vec2(i&1,i>>1)-.5)*tx*.5;
    float T=melt(s,flow(s),tx*.5);
    if(T>800.){e+=lava(T);hot+=1.;}
  }
  // Snow and meltwater boil strictly along the active flow perimeter, early fissure and TEFRA channels.
  float rim=f.x-f.y,gy=base(q,f);
  float water_boost=1.+1.4*smoothstep(.95,.40,gy);
  float band=time>=12.?exp(-(rim-.6)*(rim-.6)/(rim<.6?3.2:22.))*(1.-smoothstep(53.,58.5,time))
                      :exp(-f.x*f.x/.30)*smoothstep(2.6,4.5,time)*(.45+.35*smoothstep(7.8,9.5,time));
  float steam=f.z>0.?band*water_boost*(.25+.75*smoothstep(.18,.68,vn(q/5.5+3.))):0.;
  if(time>=54.){
    float td=title_sdf(q);
    float ts=.55*exp(-(td-.35)*(td-.35)/.7)*smoothstep(54.5,58.,time)*exp(-max(time-58.,0.)/3.2);
    steam=max(steam,ts*(.35+.65*vn(q*.8+5.)));
  }
  vec2 b=abs(v.xy-.5);
  float inside=step(max(b.x,b.y),.496);
  float rock=0.;                            // is any boulder within a texel?
  for(int i=0;i<9;i++)rock+=rocks(q+(vec2(i%3,i/3)-1.)*tx*.5);
  float dry=time>=12.?smoothstep(2.2,-.4,f.y-f.x):smoothstep(-.1,.4,f.x);
  if(time>=54.)dry*=smoothstep(-.2,.8,title_sdf(q));
  o_state=vec4(min(rock*1e3,1.),gy,min(steam,2.4)*inside,c.y<1&&c.x<7?vent_height(c.x,time):dry);
  o_light=vec4(e*.25*exposure(),hot*.25)*inside;
}
