out vec2 uv;
void main(){
 int i=int[](0,1,2,2,1,3)[gl_VertexID%6];
 uv=vec2(i&1,i>>1);
 gl_Position=vec4(uv*2.-1.,0.,1.);
 if(res.y>1280)uv+=vec2[](vec2(-.29,-.26),vec2(.29,-.21),vec2(0,.32))[tap]/vec2(res.yz);
}
