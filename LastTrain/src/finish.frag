in vec2 uv;
layout(binding=1)uniform sampler2D img;
out vec4 rgb;
vec3 film(vec3 c){return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
// Local normal, coverage, wet trail
vec4 drops(vec2 p,float scale,float t){
 vec2 q=p*scale;
 float x=floor(q.x);
 q.y+=hash(x)*6.;
 float speed=.094+1.62*pow(hash(x+.37),3.);
 float fall=t*speed;
 q.y+=fall+.081*sin(fall*6.);
 vec2 j=floor(q);
 vec2 f=fract(q)-.5;
 float h=rnd(j);
 f-=.44*(vec2(h,rnd(j+.6))-.5);
 f.x+=.047*sin(f.y*5.+j.y*8.);
 float w=.043+.157*pow(h,3.);
 f.y*=.84+.11*sin(t+j.x);
 float r=length(f);
 float lens=1.-S(w*.82,w,r);
 float trail=S(.0,.14,f.y)*(1.-S(.14,.39,f.y))*(1.-S(.0,.039,abs(f.x)));
 return vec4(f/w*lens,lens,trail);
}
vec3 focus(vec2 st,float blur){
 vec3 c=textureLod(img,st,0).rgb;
 if(blur<.08)return c;
 vec3 sum=vec3(0);
 float weight=.0;
 for(int i=0;i<16;i++){
  float a=float(i)*2.4;
  vec2 r=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/16.);
  vec3 hit=textureLod(img,st+blur*r*vec2(.007,.01244),max(.0,log2(blur*res.y*.0031))).rgb;
  float f=1.+dot(hit,vec3(.6,1.,.52));
  sum+=hit*f;weight+=f;
 }
 return mix(c,sum/weight,S(.08,.47,blur));
}
void main(){
 vec2 p=uv-.5,q=camera(uv);
 vec3 c=textureLod(img,uv,0).rgb;
 float t=min(36.,T)+max(0.,T-39.);
 if(pane(q)<-.009&&grip(q)>.0&&!(abs(q.x)>.692&&q.y<-.341)){
  vec4 rain=drops(q,6.5,t)+drops(q+4.,17.,t*.7)+drops(q+1.,41.,t*.13);
  float fade=1.-S(42.,51.,T);
  rain*=fade;
  vec2 d=(q-vec2(.117,.08-.054*S(50.,60.,T)))/.041;
  d.y*=.78;
  float last=(1.-S(.92,1.,length(d)))*S(47.,53.,T);
  rain+=last*vec4(d,1.,0.);
  float lens=sat(rain.z);
  float bokeh=.21+.96*(S(6.,10.,T)-S(12.,17.,T))+.33*(S(24.,26.,T)-S(30.,33.,T))+.64*S(54.,58.,T);
  vec2 drip=rain.xy;
  float mist=ns(vec2(q.x*66.,q.y*2.)+ns(q*12.));
  float frost=fade*(.2*mist+.41*sq(1.-S(.0,.21,-pane(q))));
  vec2 st=uv+vec2(.0023*frost*mist,0);
  c=focus(st,bokeh*(1.-.73*rain.w)+frost);
  vec3 glass=textureLod(img,uv-.194*drip*vec2(.56,1),.72).rgb;
  vec3 light=textureLod(img,uv,4.7).rgb;
  float icon=abs(length(d)-.48);
  float line=abs(d.y+.11);
  vec3 neon=vec3(2.49,.007,.147)*(.61+.39*sin(T*6.))*(.18+exp(-26.*icon)+exp(-36.*line));
  glass=mix(glass,neon,last);
  float rim=pow(sat(length(drip)),3.);
  vec2 hl=drip-vec2(-.264,.56);
  float spec=exp(-44.*dot(hl,hl));
  vec3 water=glass*(.59+.41*rim)+rim*max(0.,-drip.y)*vec3(.51,.69,1.);
  water+=vec3(1.37,1.41,1.48)*spec;
  c=mix(c,water,lens);
  c+=light*fade*(.09+frost);
  float stream=ns(vec2(91.*q.x-7.*q.y,q.y*7.+t*3.8));
  c+=vec3(.119,.167,.208)*fade*(.22+light)*S(.82,1.,stream);
 }
 for(int i=2;i<8;i++)c+=max(textureLod(img,uv,float(i)+log2(res.y/1280.)).rgb-.118,vec3(0))*.096;
 c=pow(film(c*max(.24,1.-dot(p,p)*1.66)),vec3(.4545));
 c+=(rnd(gl_FragCoord.xy+float(res.x%127))-.5)*.023;
 c*=S(0.,1.1,T)*(1.-S(58.0,59.97,T));
 if(abs(p.y)>.43)c=vec3(0);
 rgb=vec4(c,1);
}
