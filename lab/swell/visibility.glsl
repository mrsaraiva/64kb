// Signed water clearance along the direction to the sun. The local
// tangent accounts for Earth's curvature at the camera's position.
float clearance(vec2 p,vec2 dir,float y,float dz,float s){
    vec2 q=p+s*dir;
    return y+dz*s-band(q-band(q,0.).yz,0.).x;
}
