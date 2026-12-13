in vec2 uv;
layout(binding=1)uniform sampler2D img;
layout(binding=2)uniform sampler2D depth;
out vec4 rgb;
float rangeAt(vec2 q){
 return .0045/max(.99999-textureLod(depth,q,0).r,.000001);
}
// Opposite slopes cancel on a plane. Reject large depth jumps at silhouettes.
vec3 contact(vec3 c){
 float z=rangeAt(uv);
 if(z>42.)return c;
 float cavity=0.;
 vec3 bounce=vec3(0);
 float a=TAU*rnd(gl_FragCoord.xy);
 for(int i=0;i<8;i++){
  float r=.002+.023*sq(float(i)/7.);
  vec2 d=r*vec2(.5625*cos(a),sin(a));
  a+=2.4;
  float front=0.;
  for(int j=0;j<2;j++){
   vec2 q=uv+d;
   float dz=(z-rangeAt(q))/z;
   float w=1.-S(r*3.,r*9.,abs(dz));
   front+=w*dz*inversesqrt(dz*dz+r*r);
   bounce+=w*sat(dz/r)*min(vec3(2.),textureLod(img,q,1.).rgb);
   d=-d;
  }
  cavity+=max(0.,front-.12);
 }
 return c*(1.-min(.52,.107*cavity))+.028*bounce*sqrt(max(c,vec3(0)));
}
vec3 film(vec3 c){return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
void main(){
 vec2 p=uv-.5;
 vec4 s=textureLod(img,uv,0);
 float blur=S(.057,.35,abs(s.a));
 vec3 c=contact(s.rgb);
 float scale=float(res.y)/1280.;
 if(blur>.005){
  vec3 sum=vec3(0);
  for(int i=0;i<16;i++){
   float a=float(i)*2.4;
   vec2 r=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/16.);
   sum+=textureLod(img,uv+blur*r*vec2(.011,.01956),max(0.,log2(5.6*scale*blur))).rgb;
  }
  c=mix(c,sum/16.,S(.0,.23,blur));
 }
 for(int i=3;i<8;i++)c+=max(textureLod(img,uv,float(i)+log2(scale)).rgb-.29,vec3(0))*.044;
 c=pow(film(c*max(.19,1.-dot(p,p)*1.57)),vec3(.4545));
 if(T>=74.){
  float fade=S(74.32,75.8,T);
  c*=1.-fade*.52*S(.58,.812,uv.y);
  c=mix(c,vec3(1.,.956,.863),fade*title(uv));
 }
 c+=(rnd(gl_FragCoord.xy+float(res.x%127))-.5)*.021;
 c*=S(0.,.82,T)*(1.-S(78.04,79.9,T));
 if(abs(p.y)>.422)c=vec3(0);
 rgb=vec4(c,1);
}
