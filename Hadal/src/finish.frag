in vec2 uv;
layout(binding=1)uniform sampler2D img;
out vec4 rgb;
vec3 film(vec3 c){return clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);}
void main(){
 vec2 p=uv-.5;
 vec3 c=textureLod(img,uv,0).rgb;
 for(int i=2;i<8;i++)c+=max(textureLod(img,uv,float(i)+log2(res.y/1280.)).rgb-.061,vec3(0))*.149;
 c=pow(film(c*max(.24,1.-dot(p,p)*1.52)),vec3(.4545));
 c+=(rnd(gl_FragCoord.xy+float(res.x%127))-.5)*.02;
 c*=S(0.,1.1,T)*(1.-S(54.0,55.97,T));
 if(abs(p.y)>.43)c=vec3(0);
 rgb=vec4(c,1);
}
