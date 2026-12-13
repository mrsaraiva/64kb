// Tileable surface fields, generated once before the first shot.
out vec4 field;
float tile(vec2 uv,float period){
 vec2 p=uv*period,f=fract(p),c=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(rnd(mod(c,period)),rnd(mod(c+vec2(1,0),period)),f.x),
            mix(rnd(mod(c+vec2(0,1),period)),rnd(mod(c+1.,period)),f.x),f.y);
}
void main(){
 vec2 uv=gl_FragCoord.xy/2048.;
 float bed=0.,weight=.46;
 for(int i=0;i<9;i++){
  bed+=weight*tile(uv,4.*exp2(float(i)));
  weight*=.55;
 }
 vec2 q=uv*196.+vec2(tile(uv,57.),tile(uv.yx,47.))*1.7+.34*tile(uv,721.);
 float a=4.,b=4.,mineral=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 k=vec2(x,y),key=mod(floor(q)+k,196.);
  vec2 d=fract(q)-k-vec2(rnd(key),rnd(key+33.));
  float r=dot(d,d);
  if(r<a){b=a;a=r;mineral=rnd(key+11.);}
  else b=min(b,r);
 }
 float grit=tile(uv,927.);
 float ridge=S(.0,.19,b-a);
 float flake=tile(uv+bed*.027,41.);
 field=vec4(bed, mineral, .37*grit+.28*ridge+.35*flake,flake);
}
