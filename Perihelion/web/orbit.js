// Keep GLSL compressed until the page opens. The synth and controls remain
// available without fetching modules, textures or audio.
let pending;
function ready() {
  return !pending || g.getSyncParameter(pending, g.SYNC_STATUS) === g.SIGNALED;
}
let renderFrame;
async function loadOrbit() {
  play.disabled = seek.disabled = crt.disabled = true;
  stats.textContent = "Preparing…";
  try {
    await prepare();
    play.disabled = seek.disabled = crt.disabled = false;
    stats.textContent = "";
    showCover();
  } catch (err) {
    stats.textContent = "";
    errorText.textContent = err.message;
  }
}
async function prepare() {
  const bytes = Uint8Array.from(atob("PACKED"), (c) => c.charCodeAt(0));
  const raw = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const [scene, shots, ship] = await new Response(raw).json();
  const vert = `#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}`;
  const hdr =
    g.getExtension("EXT_color_buffer_float") ||
    g.getExtension("EXT_color_buffer_half_float");
  const tex = g.TEXTURE_2D,
    fb = g.FRAMEBUFFER;
  function texture(unit, width, height, type, filter = g.LINEAR) {
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(tex, g.createTexture());
    g.texStorage2D(tex, 1, type, width, height);
    for (let p of [g.TEXTURE_MAG_FILTER, g.TEXTURE_MIN_FILTER])
      g.texParameteri(tex, p, filter);
    for (let p of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
      g.texParameteri(tex, p, g.CLAMP_TO_EDGE);
    return g.getParameter(g.TEXTURE_BINDING_2D);
  }
  let seed = 937;
  const lattice = Float32Array.from(
    { length: 513 * 513 },
    () =>
      1 +
      ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 9) / 8388608,
  );
  for (let i = 0; i < 512; i++) lattice[i * 513 + 512] = lattice[i * 513];
  lattice.copyWithin(513 * 512, 0, 513);
  // Store all four corners of a noise cell in one texel. Explicit
  // interpolation preserves the original cubic weights on every GPU.
  const cells = new Float32Array(4 * lattice.length);
  for (let i = 0; i < lattice.length; i++) {
    cells[4 * i] = lattice[i];
    cells[4 * i + 1] = lattice[i + 1] ?? 0;
    cells[4 * i + 2] = lattice[i + 513] ?? 0;
    cells[4 * i + 3] = lattice[i + 514] ?? 0;
  }
  texture(0, 513, 513, g.RGBA32F, g.NEAREST);
  g.texSubImage2D(tex, 0, 0, 0, 513, 513, g.RGBA, g.FLOAT, cells);
  const targets = [null];
  // Above 1080p, keep the ship at native resolution to bound VRAM.
  let samples;
  resizeTargets = () => {
    for (const target of targets) if (target) release(target);
    samples = h > 1080 ? 1 : 2;
    for (let i = 1; i <= 7; i++) {
      let x = i <= 2 ? w : w / 4,
        y = i <= 2 ? h : h / 4;
      g.bindFramebuffer(fb, (targets[i] = g.createFramebuffer()));
      g.framebufferTexture2D(
        fb,
        g.COLOR_ATTACHMENT0,
        tex,
        texture(i, x, y, hdr ? g.RGBA16F : g.RGBA8),
        0,
      );
    }
    g.bindFramebuffer(fb, (targets[8] = g.createFramebuffer()));
    g.framebufferTexture2D(
      fb,
      g.COLOR_ATTACHMENT0,
      tex,
      texture(
        8,
        samples * w,
        samples * h,
        hdr ? g.RGBA16F : g.RGBA8,
        g.NEAREST,
      ),
      0,
    );
    g.framebufferTexture2D(
      fb,
      g.DEPTH_ATTACHMENT,
      tex,
      texture(9, samples * w, samples * h, g.DEPTH_COMPONENT24, g.NEAREST),
      0,
    );

    for (const target of targets.slice(1)) {
      g.bindFramebuffer(fb, target);
      if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
        throw Error("Framebuffer unavailable");
    }
  };
  resizeTargets();
  const header = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D img,nearGlow,midGlow,farGlow,atlas;
uniform int frame;
uniform vec4 cam;
uniform float zoom;
uniform vec2 stepUV;
uniform bool bloom;
out vec4 frag;
`;
  function program(fragment, samplers = {}, vertex = vert) {
    const p = prog(fragment, vertex);
    g.useProgram(p);
    for (let [name, id] of Object.entries(samplers))
      g.uniform1i(g.getUniformLocation(p, name), id);
    return p;
  }
  const sky = program(scene);
  const rays = program(
    header +
      `
void main(){
 vec2 p=gl_FragCoord.xy;
 vec4 a=texelFetch(img,ivec2(p),0);
 vec2 center=(vec2(640.5,359.5)+cam.xy*360.)*zoom;
 float r=length(p-center)/(360.*cam.z*zoom);
 if(r>.46&&a.a<0.){
  float u=.43/r,du=(1.-u)*.046;
  u+=du*(texelFetch(atlas,ivec2(p)%513,0).r-1.);
  float blockers=0.;
  for(int i=0;i<20;i++,u+=du)if(texelFetch(img,ivec2(mix(center,p,u)),0).a>0.)blockers++;
  r-=.452;
  a.rgb+=vec3(.118,.038,.008)*clamp(17.*r,0.,1.)/((1.+3.16*r*r)*(1.+.88*blockers));
 }
 frag=a;
}`,
    { img: 1 },
  );
  const reduce = program(
    header +
      `
void main(){
 vec3 x=vec3(0);
 for(int j=0;j<4;j++)for(int i=0;i<4;i++)x+=texelFetch(img,ivec2(gl_FragCoord.xy)*4+ivec2(i,j),0).rgb;
 x=min(x/16.,vec3(7.5));
 frag=vec4(x*x/(x+.6),1);
}`,
  );
  const blur = program(
    header +
      `
void main(){
 vec2 uv=gl_FragCoord.xy/vec2(textureSize(img,0));
 frag=.375*texture(img,uv)+.25*(texture(img,uv-stepUV)+texture(img,uv+stepUV))+.0625*(texture(img,uv-2.*stepUV)+texture(img,uv+2.*stepUV));
}`,
  );
  const finish = program(
    header +
      `
void main(){
 vec2 uv=gl_FragCoord.xy/vec2(textureSize(img,0));
 vec3 x=texture(img,uv).rgb;
 if(bloom)x+=.078*texture(nearGlow,uv).rgb+.071*texture(midGlow,uv).rgb+.098*texture(farGlow,uv).rgb;
 x=1.34*max(x-.0024,vec3(0));
 ivec2 p=ivec2(gl_FragCoord.xy);
 int i=((frame*29831+4*((719-p.y)*1280+(p.x&~15)))&262143)+(p.x&15);
 float grain=texelFetch(atlas,ivec2(i%513,i/513),0).r-1.5;
 frag=vec4((256.*sqrt(x*(x+.29)/(x*(x+.76)+.29))+grain*2.7)/255.,1);
}`,
    { nearGlow: 4, midGlow: 5, farGlow: 6 },
  );
  function use(p, target, n, cam) {
    g.bindFramebuffer(fb, targets[target]);
    const scale = target >= 3 ? 4 : 1;
    g.viewport(0, 0, w / scale, h / scale);
    g.useProgram(p);
    g.uniform1i(g.getUniformLocation(p, "frame"), n);
    g.uniform4fv(g.getUniformLocation(p, "cam"), cam);
    g.uniform1f(g.getUniformLocation(p, "zoom"), h / 720);
  }
  // Share the original noise and wave functions across the object passes.
  const math = scene.slice(
    scene.indexOf("float rnd("),
    scene.indexOf("const float orbits"),
  );
  const boxes = Uint8Array.from(atob(ship), (c) => c.charCodeAt(0)).buffer;
  const paint = new Float32Array(boxes, 0, 144),
    parts = new Int16Array(boxes, 576);
  const hull = program(
    header +
      `
in vec3 pos;
flat in int face;
flat in vec3 color;
flat in int id;
` +
      math +
      `
void main(){
 vec2 p=(face==0?pos.zy:face==1?pos.xz:pos.xy)*vec2(.129,.251);
 ivec2 cell=ivec2(roundEven(p));
 int i=(cell.x+512*cell.y)&262143;
 vec2 edge=abs(p-vec2(cell));
 float e=max(edge.x,edge.y),v=rnd(i)-1.;
 float k=(.25+.74*v*v)*(1.-.73*clamp((e-.44)*19.,0.,1.));
 k+=max(rnd(i+1)-1.63,0.)/(1.+1100.*(e-.39)*(e-.39));
 k*=face==0?.51:face==1?1.:.38;
 bool light=((0xce0>>id)&1)!=0;
 frag=vec4(color*(light?1.:k),light?1.:0.);
}`,
    {},
    header.replace("out vec4 frag;", "") +
      `
layout(location=0) in vec3 center;
layout(location=1) in vec3 extent;
layout(location=2) in float material;
uniform vec3 paint[48];
out vec3 pos;
flat out int face;
flat out vec3 color;
flat out int id;
` +
      math +
      `
void main(){
 float t=float(frame-240)/240.,a=.092+t*.078,b=.079-.042*t;
 float s=wave(a),c=wave(a+.25),u=wave(b),v=wave(b+.25);
 face=gl_VertexID/6;
 int j=(gl_VertexID%6);
 int i=j<3?j:j==3?2:j==4?1:3;
 vec2 corner=vec2(i&1,i>>1)*2.-1.;
 vec3 normal=face==0?vec3(1,corner):face==1?vec3(corner.x,1,corner.y):vec3(corner,1);
 pos=.25*(center+extent*normal);
 vec3 q=mat3(c,s*u,s*v,0.,-v,u,-s,c*u,c*v)*pos*4.31/(1.+1.93*t);
 vec2 p=q.xy+vec2(2060.-1460.*t,1110.-526.*t);
 gl_Position=vec4((p+.5)/vec2(1280,-720)+vec2(-1,1),-q.z/2048.,1);
 id=int(material);
 color=paint[id+16*face];
}`,
  );
  const colors = new Float32Array(144);
  for (let i = 0; i < 144; i++)
    colors[i] = paint[(i % 3) * 48 + Math.floor(i / 3)];
  g.uniform3fv(g.getUniformLocation(hull, "paint[0]"), colors);
  const vao = g.createVertexArray();
  g.bindVertexArray(vao);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, parts, g.STATIC_DRAW);
  for (let i = 0; i < 3; i++) {
    g.enableVertexAttribArray(i);
    g.vertexAttribPointer(i, i === 2 ? 1 : 3, g.SHORT, false, 16, i * 6);
    g.vertexAttribDivisor(i, 1);
  }
  g.bindVertexArray(null);
  const resolve = program(
    header +
      `
uniform highp sampler2D hull,depth;
float contact(ivec2 p,float z,ivec2 direction,float weight){
 return clamp((z-texelFetch(depth,p+direction,0).r)*4096.*weight-.55,0.,1.);
}
void main(){
 ivec2 pixel=ivec2(gl_FragCoord.xy);
 vec3 sky=texelFetch(img,pixel,0).rgb,result=vec3(0);
 int ss=textureSize(hull,0).x/textureSize(img,0).x;
 for(int i=0;i<ss*ss;i++){
  ivec2 p=pixel*ss+ivec2(i&1,i>>1);
  float z=texelFetch(depth,p,0).r;
  if(z==1.){result+=sky;continue;}
  vec4 a=texelFetch(hull,p,0);
  float shadow=contact(p,z,ivec2(4,0),.22)+contact(p,z,ivec2(-4,0),.22)
   +contact(p,z,ivec2(0,4),.22)+contact(p,z,ivec2(0,-4),.22)
   +contact(p,z,ivec2(9,-15),.053)+contact(p,z,ivec2(-9,15),.053);
  result+=a.rgb/(1.+.94*shadow*(1.-a.a));
 }
 frag=vec4(result/float(ss*ss),1.);
}`,
    { img: 1, hull: 8, depth: 9 },
  );
  const vertexHeader = header.replace("out vec4 frag;", "") + math;
  const rocks = program(
    header +
      math +
      `
flat in vec4 rock;
void main(){
 vec2 d=(gl_FragCoord.xy/zoom-vec2(.5,719.5))*vec2(1,-1);
 d=(d-rock.xy)/rock.z;
 float t=float(frame)/240.,z=float(int(rock.w))*.006;
 z*=z;
 float a=fract(rock.w);
 vec2 p;rot(d.x,d.y,a+(a*.42-.21)*t,p.x,p.y);
 p.y*=1.44;
 float r=dot(p,p);
 if(r>1.96)discard;
 p=p*1.93+vec2(z*180.,0.);
 float v=cloud(p,false),h=.87+.51*v-r;
 if(h<=0.)discard;
 float diff=(v-cloud(p+vec2(.081,.027),false))*1.72;
 float l=clamp(dot(d,vec2(-.61,-.94))+diff-.64*sqrt(h),0.,1.);
 float b=clamp(dot(d,vec2(.56,.68))-sqrt(h),0.,1.);
 float fade=min(1.,t*5.4);
 frag=vec4(((l*l*vec3(2.71,1.51,.83)+b*vec3(.026,.104,.174))*(v+.86)+vec3(.006,.009,.019))*fade*fade,min(1.,h*rock.z));
}`,
    {},
    vertexHeader +
      `
uniform highp sampler2D belt;
flat out vec4 rock;
void main(){
 int i=gl_VertexID;
 vec4 a=texelFetch(belt,ivec2(i,0),0);
 float z=float(i)*.006,t=float(frame)/240.;
 z*=z;
 float x=fract(a.x-t*(.28+1.36*z))*1760.-240.;
 float y=(a.y-.5)*(43.+182.*z)-.224*x+369.+64.*t+119.*z;
 float r=pow(a.z,4.)*(3.6+42.*z*z)+1.45;
 rock=vec4(x,y,r,float(i)+a.w);
 gl_Position=vec4((vec2(x,y)+.5)/vec2(640,-360)+vec2(-1,1),0,1);
 gl_PointSize=ceil(3.04*r*zoom);
}`,
  );
  seed = 41757;
  texture(10, 167, 1, g.RGBA32F, g.NEAREST);
  g.texSubImage2D(
    tex,
    0,
    0,
    0,
    167,
    1,
    g.RGBA,
    g.FLOAT,
    Float32Array.from(
      { length: 167 * 4 },
      () => (seed = (seed * 16807) % 2147483647) / 2147483648,
    ),
  );
  g.uniform1i(g.getUniformLocation(rocks, "belt"), 10);
  const embers = program(
    header +
      `
flat in float light;
void main(){
 ivec2 p=ivec2(gl_PointCoord*3.);
 vec3 c=p.y==1?(p.x==1?vec3(117,57,25):p.x==0?vec3(22,7,0):vec3(36,16,4)):
 (p.x==1?vec3(25,8,0):p.x==0?vec3(5,2,0):vec3(9,4,0));
 frag=vec4(c*light/255.,1.);
}`,
    { img: 1 },
    vertexHeader +
      `
flat out float light;
void main(){
 int j=gl_VertexID/16,i=j*64+(gl_VertexID%16);
 float t=float(frame)/60.,u=rnd(i+48)-1.5;
 float r=1.155+.59*u*u,a=rnd(i)+rnd(i+16)*.05*t*((j&1)==0?1.:-1.);
 float b=rnd(i+32)-1.5,x,y,z,q;
 rot(wave(a)*r,b*b*b*1.84,.15+.065*wave(t*.043),q,z);
 rot(wave(a+.25)*r,q,((j&1)==0?.065:-.085)-cam.w,x,y);
 vec2 p=roundEven((vec2(x,y)*cam.z+cam.xy)*360.)+vec2(640,359);
 light=z<texelFetch(img,ivec2((p+.5)*zoom),0).a?0.:(j&4)==0?1.:.5;
 gl_Position=vec4((p+.5)/vec2(640,360)-1.,0,1);
 gl_PointSize=3.*zoom;
}`,
  );
  renderFrame = (n) => {
    const shot = Math.floor(n / 240),
      row = shots[shot],
      cam = row.slice(0, 4).map((x, i) => x + (row[i + 4] * (n % 240)) / 240);
    function pass(p, target, src = 0, x = 0, y = 0) {
      use(p, target, n, cam);
      g.uniform1i(g.getUniformLocation(p, "img"), src);
      g.uniform2f(g.getUniformLocation(p, "stepUV"), x / 320, y / 180);
      g.uniform1i(g.getUniformLocation(p, "bloom"), +!tube);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    pass(sky, 1);
    let src = 1;
    if (shot === 0) {
      use(rocks, 1, n, cam);
      g.enable(g.BLEND);
      g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
      g.drawArrays(g.POINTS, 0, 167);
      g.disable(g.BLEND);
    }
    if (shot === 1) {
      use(hull, 8, n, cam);
      g.viewport(0, 0, samples * w, samples * h);
      g.clear(g.DEPTH_BUFFER_BIT);
      g.enable(g.DEPTH_TEST);
      g.bindVertexArray(vao);
      g.drawArraysInstanced(g.TRIANGLES, 0, 18, parts.length / 8);
      g.bindVertexArray(null);
      g.disable(g.DEPTH_TEST);
      pass(resolve, 2, 1);
      src = 2;
    }
    if (shot === 3 || shot === 4) {
      pass(rays, 2, 1);
      src = 2;
    }
    if (!tube) {
      pass(reduce, 3, src);
      for (let [i, r] of [1, 3, 7].entries()) {
        pass(blur, 7, 3 + i, r);
        pass(blur, 4 + i, 7, 0, r);
      }
    }
    pass(finish, 0, src);
    if (shot === 3 || shot === 4) {
      use(embers, 0, n, cam);
      g.enable(g.BLEND);
      g.blendFunc(g.ONE, g.ONE);
      g.drawArrays(g.POINTS, 0, 3840);
      g.disable(g.BLEND);
    }
    if (pending) g.deleteSync(pending);
    pending = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    g.flush();
  };
  crt.onclick = () => {
    tube = !tube;
    crt.textContent = tube ? "Bloom off" : "Bloom on";
    crt.setAttribute("aria-pressed", !tube);
    draw(current);
  };
}
