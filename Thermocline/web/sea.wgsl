// One workgroup per row, then per column. Keep the intermediate transform
// in full precision. Only the three surface bands and wake need sampling.
struct Frame { size: vec2f, time: f32, axis: i32 }
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<storage,read_write> field: array<vec4f>;
@group(0) @binding(2) var ocean: texture_storage_2d_array<rgba16float,write>;
var<workgroup> row: array<vec4f,256>;

fn cis(a:f32)->vec2f {return vec2f(cos(a),sin(a));}
fn mul(a:vec2f,b:vec2f)->vec2f {return a.x*b+a.y*vec2f(-b.y,b.x);}
fn spectrum(p:vec2u,layer:u32)->vec4f {
    let age=.18*f32(max(0,i32(layer)-2));
    let z=select(layer,0u,layer>2u);
    let k=vec2f((p+128u)%256u)-128.;
    let r=length(k);
    if r<1. {return vec4f(0.);}
    let d=k/r;
    let x=sqrt(r/4.3);
    let s=(x-1.)/select(.09,.07,x<1.);
    let w=max(0.,dot(d,normalize(vec2f(-.51,-.86))));
    let spread=mix(w*w*w*w,w*w,smoothstep(5.,26.,r));
    var a=.079*(.09+.91*spread)*exp(-.625*pow(4.3/r,2.))*pow(3.3,.5*exp(-.5*s*s));
    if z>0u {
        let lobe=.16+.84*max(0.,dot(d,vec2f(-.16,-.987)));
        a=select(.00054,.0058,z==1u)*lobe*exp(-.55*pow(6./r,2.));
    }
    a*=exp(-.00022*r*r)/(r*r);
    var h=p.x+p.y*256u+z*65536u;
    h=(h^(h>>16u))*2246822519u;
    h=(h^(h>>13u))*3266489917u;
    let f=select(select(19.84,2.48,z==1u),.31,z==0u);
    let c=a*cis(f32(h)*1.462918e-9-(frame.time-age)*sqrt(r*f));
    return vec4f(c,mul(c,vec2f(-d.y,d.x)));
}
fn drift(p:vec2u,z:u32)->vec2f {
    return field[(p.x&255u)+(p.y&255u)*256u+z*65536u].zw;
}
@compute @workgroup_size(256)
fn main(@builtin(local_invocation_index) i:u32,@builtin(workgroup_id) g:vec3u) {
    var p=vec2u(i,g.x);
    if frame.axis==2 {
        var wake=0.;
        for(var j=0u;j<=8u;j++){
            let z=select(j+2u,0u,j==0u);
            let q=p+vec2u(j/5u,j/4u);
            let dx=vec2u(1,0);
            let a=drift(q+dx,z)-drift(q-dx,z);
            let b=drift(q+dx.yx,z)-drift(q-dx.yx,z);
            let area=determinant(mat2x2f(1.,0.,0.,1.)+33.6*mat2x2f(a,b));
            wake+=smoothstep(.145,.425,1.-area)*exp(-.265*f32(j));
        }
        textureStore(ocean,p,3,vec4f(wake*.36));
        return;
    }
    if frame.axis==1 {p=p.yx;}
    let idx=p.x+p.y*256u+g.y*65536u;
    let rev=reverseBits(i)>>24u;
    if frame.axis==0 {row[rev]=spectrum(p,g.y);} else {row[rev]=field[idx];}
    workgroupBarrier();
    for(var b=1u;b<256u;b*=2u){
        let j=i&(b-1u);
        let l=i&(~b);
        let u=row[l];
        let v=row[l+b];
        let w=cis(3.14159265*f32(j)/f32(b));
        let y=u+vec4f(mul(w,v.xy),mul(w,v.zw))*select(-1.,1.,i==l);
        workgroupBarrier();
        row[i]=y;
        workgroupBarrier();
    }
    field[idx]=row[i];
    if frame.axis==1 && g.y<3u {textureStore(ocean,p,g.y,row[i]);}
}
