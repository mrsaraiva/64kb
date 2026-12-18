// Layers 3..10 contain the same long-wave field at eight earlier times.
// Estimate local area change in material coordinates, before waves move
// the foam into world space. Backtrace a small wind drift in texel units.
vec2 drift(ivec2 p,int z){
    return imageLoad(sea,ivec3(p&255,z)).zw;
}
void history(ivec2 p){
    float wake=0.;
    for(int i=0;i<=8;i++){
        int z=i==0?0:i+2;
        ivec2 q=p+ivec2(i/5,i/4);
        vec2 a=drift(q+ivec2(1,0),z)-drift(q-ivec2(1,0),z);
        vec2 b=drift(q+ivec2(0,1),z)-drift(q-ivec2(0,1),z);
        float area=determinant(mat2(1.)+33.6*mat2(a,b));
        wake+=smoothstep(.145,.425,1.-area)*exp(-.265*float(i));
    }
    imageStore(sea,ivec3(p,11),vec4(wake*.36));
}
