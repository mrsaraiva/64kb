in vec2 uv;
layout(binding=1)uniform sampler2D img;
out vec4 rgb;
vec3 film(vec3 c){return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
vec3 drops(vec2 p,float scale,float t){
 vec2 q=p*scale;
 float x=floor(q.x);
 q.y+=hash(x)*6.;
 float fall=t*(.079+.32*hash(x+.37));
 q.y+=fall;
 vec2 j=floor(q);
 vec2 f=fract(q)-.5;
 float h=rnd(j);
 f-=.56*(vec2(h,rnd(j+.6))-.5);
 f.x+=.033*sin(f.y*6.+j.y*5.);
 float w=.042+.164*pow(h,3.);
 float r=length(f*vec2(1.,.81));
 float lens=1.-S(w*.79,w,r);
 float trail=S(.015,.12,f.y)*(1.-S(.14,.45,f.y))*(1.-S(.0,.031,abs(f.x)));
 return vec3(f/w*lens,lens+.23*trail);
}
void main(){
 vec2 p=uv-.5;
 vec3 c=textureLod(img,uv,0).rgb;
 vec2 q=camera(uv);
 if(pane(q)<-.009&&!(abs(q.x)>.716&&q.y<-.394)){
  float t=min(36.,T)+max(0.,T-39.);
  vec3 drop=drops(q,9.,t)+drops(q+4.,21.,t*.7)+drops(q+1.,43.,t*.21);
  float fade=1.-S(42.,51.,T);
  drop*=fade;
  vec2 d=(q-vec2(.117,.08-.054*S(50.,60.,T)))/.034;
  float last=(1.-S(.91,1.,length(d)))*S(47.,53.,T);
  drop+=last*vec3(d,1.);
  float m=sat(drop.z);
  vec3 glass=textureLod(img,uv-.17*drop.xy*vec2(.56,1),1.).rgb;
  vec3 light=textureLod(img,uv,4.).rgb;
  glass=mix(glass,vec3(2.14,.021,.174)*(.55+.45*sin(T*6.))*step(.41,fract(d.y*3.5)),last);
  float rim=pow(sat(length(drop.xy)),3.);
  c=mix(c,glass*(.51+.6*rim)+rim*max(0.,-drop.y)*vec3(.55,.77,.92),m);
  c+=light*fade*.083;
 }
 for(int i=2;i<8;i++)c+=max(textureLod(img,uv,float(i)+log2(res.y/1280.)).rgb-.16,vec3(0))*.054;
 c=pow(film(c*max(.24,1.-dot(p,p)*1.52)),vec3(.4545));
 c+=(rnd(gl_FragCoord.xy+float(res.x%127))-.5)*.02;
 c*=S(0.,1.1,T)*(1.-S(58.0,59.97,T));
 if(abs(p.y)>.43)c=vec3(0);
 rgb=vec4(c,1);
}
