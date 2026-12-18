#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D source;
uniform int stage;
uniform float clockTime;
out vec4 field;
// SPECTRUM
int rev(int x){
    int y=0;
    for(int k=0;k<8;k++){ y=2*y+(x&1); x>>=1; }
    return y;
}
vec2 drift(ivec2 p,int z){
    return texelFetch(source,(p&255)+ivec2(0,z*256),0).zw;
}
// HISTORY
void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    if(stage==16){history(p);return;}
    int b=1<<(stage%8);
    bool col=stage>=8;
    int i=(col?p.y:p.x)&255,j=i&(b-1),l=i&~b;
    int z=p.y>>8;
    vec4 u,v;
    if(stage==0){
        u=spectrum(ivec3(rev(l),p.y&255,z));
        v=spectrum(ivec3(rev(l+b),p.y&255,z));
    }else{
        int m=stage==8?rev(l):l,n=stage==8?rev(l+b):l+b;
        u=texelFetch(source,col?ivec2(p.x,m+256*z):ivec2(m,p.y),0);
        v=texelFetch(source,col?ivec2(p.x,n+256*z):ivec2(n,p.y),0);
    }
    vec2 w=cis(3.14159265*float(j)/float(b));
    field=u+vec4(mul(w,v.xy),mul(w,v.zw))*(i==l?1.:-1.);
}
