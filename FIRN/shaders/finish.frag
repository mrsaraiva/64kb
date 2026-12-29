// Final display pass: 12-tap golden-spiral HDR bloom, AgX display transform,
// glacial color balance, anamorphic vignette, master fade and PCG dither.
out vec4 o;
void main(){
  vec2 uv=v.xy;
  if(U.w>.5)uv.y=1.-uv.y;
  vec3 c=textureLod(t_comp,uv,0.).rgb;
  vec3 b=vec3(0);float w=0.;
  float base=log2(U.y/720.);
  for(int i=0;i<12;i++){
    float a=float(i)*2.39996,r=.0055*exp2(float(i)*.42);
    vec3 s=textureLod(t_comp,uv+r*vec2(cos(a)*U.y/U.x,sin(a)),min(2.+float(i)*.4+base,7.)).rgb;
    float g=exp(-float(i)*.16)/(1.+.22*dot(s,vec3(.21,.72,.07)));
    b+=s*g;w+=exp(-float(i)*.16);
  }
  c=mix(c,b/w,.065);
  // AgX: inset, log2 domain, 6th-order curve, outset (already display-encoded).
  c=mat3(.842479062253094,.0423282422610123,.0423756549057051,
         .0784335999999992,.878468636469772,.0784336,
         .0792237451477643,.0791661274605434,.879142973793104)*c;
  c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);
  vec3 x=c*c,y=x*x;
  c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;
  c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,
         -.0980208811401368,1.15190312990417,-.0980434501171241,
         -.0990297440797205,-.0989611768448433,1.15107367264116)*c;
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=max(l+(c-l)*1.14,0.);
  c=pow(c,vec3(1.04));
  vec2 e=(v.xy-.5)*vec2(1,.78);
  c*=1.-.46*dot(e,e);
  // Strict pure-black endpoints at frame 0 (time=0) and frame 4199 (time=4199/60=69.9833s).
  float fade=smoother(time/.9)*smoother((69.983-time)/1.45);
  if(time<=.001||time>=69.98)fade=0.;
  c*=fade;
  c+=(rnd(cell(ivec2(gl_FragCoord.xy)))-.5)/255.*step(.001,fade);
  o=vec4(clamp(c,0.,1.),1);
}
