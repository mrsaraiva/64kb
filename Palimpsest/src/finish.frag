void main(){
 vec2 p=(uv-.5)*vec2(1.777778,1);
 float t=S(56.,61.4,T);
 float zoom=exp2(2.152003*t);
 vec2 h=(p-vec2(.386,-.084)*t)*zoom*.225;
 vec2 q=h/vec2(.4,.225)+.5;
 vec3 c=paper;
 if(t>0.)c=engraving(h);
 if(max(abs(q.x-.5),abs(q.y-.5))<.5){
  float mask=1.;
  if(t>0.){
   float e=length((q-.5)*vec2(1.,.97));
   mask=1.-S(.416,.505,e-.38*(1.-S(.0,.42,t))+.023*(fb(q*14.)-.5));
   mask*=1.-S(.49,.5,max(abs(q.x-.5),abs(q.y-.5))) * S(.001,.12,t);
   mask*=1.-S(-.012,0.,hand(h)-.19*(1.-t));
  }
  c=mix(c,town(q,zoom),mask);
 }
 if(T>5.6&&T<56.){
  float progress=S(5.6,6.,T)-S(55.,55.8,T);
  vec2 wall=vec2(.852,.463)-abs(p);
  float band=min(wall.x,wall.y);
  vec3 framed=c;
  if(band<-.012)framed=paper;
  if(abs(band+.017)<.0024||abs(band+.026)<.0011||abs(band)<.002)framed=blue;
  if(abs(wall.x-wall.y)<.005&&abs(band+.005)<.014)framed=cinnabar;
  c=mix(c,yearMark(framed,p),progress);
 }
 if(T>58.8)c=mix(c,title(c,p),S(58.8,60.3,T));
 float speck=rnd(floor(uv*vec2(2400,1350)));
 float fibre=noise2(p*vec2(510.,655.));
 float stain=fb(p*7.);
 c=mix(c,paper,.12*S(.83,.99,speck));
 c*=.86+.15*stain+.084*fibre+.054*(speck-.5);
 c*=1.-.154*dot(p,p);
 color=vec4(c*S(0.,.42,T)*(1.-S(63.2,64.,T)),1.);
}
