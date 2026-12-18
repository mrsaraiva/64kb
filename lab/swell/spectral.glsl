    float m=p.z==0?5.:8.;
    float w=max(0.,dot(d,vec2(-.51,-.86)));
    float a=(p.z==0?.119:p.z==1?.012:.00038)*(.2+.8*w*w)/(r*r);
    a*=exp(-.5*pow(m/r,4.)-.00013*r*r)*(1.+.7*exp(-pow(abs(r-m)*.9,2.)));
