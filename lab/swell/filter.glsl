            // Project a pixel onto the tangent plane. Its longest axis is
            // along the view ray. Use two off-centre slope samples on it.
            float foot=maxDist*2.*tanHalfFov/(u_res.y*max(.11,abs(dot(n,rd))));
            vec3 lost=smoothstep(vec3(.024,.0035,.00044),vec3(.145,.023,.0028),vec3(foot));
            float variance=0.;
            if(foot>.0004 && maxDist<18.){
                vec2 e=rd.xz*min(foot*.32,.045);
                float f0,h0;
                vec2 p0;
                vec3 a0=slope(oceanPos.xz+e,maxDist,f0,h0,p0);
                vec3 b0=slope(oceanPos.xz-e,maxDist,f0,h0,p0);
                vec3 mean=mix(n,.5*(a0+b0),.52*smoothstep(.0004,.003,foot));
                variance=min(.045,max(0.,1.-dot(mean,mean)));
                n=normalize(mean);
            }
            variance+=dot(lost,vec3(.008,.003,.0008));
