out vec2 uv;out vec3 fromEye,ray;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 camera();fromEye=cam;ray=F+(2.*uv.x-1.)*R/(.5625*zoom)+(2.*uv.y-1.)*U/zoom;
 gl_Position=vec4(2.*p-1.,0,1);
}
