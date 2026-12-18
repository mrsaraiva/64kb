            // Sample in the inverse displacement coordinates used for the normal.
            float trail=textureLod(sea,vec3(material*.25,11.),0.).x;
            vec2 q=material*vec2(76.,113.)+vec2(1.32,2.45)*t;
            float detail=1.-smoothstep(.0008,.005,maxDist/u_res.y);
            float lace=.5+detail*(fbm2(q)-.5+.32*(noise2(q*4.7)-.5));
            float foam=smoothstep(.37,.79,max(trail*1.52,fold+.18*crest)+.68*(lace-.5));
            vec2 cell=q*5.;
            vec2 r=fract(cell)-.5+.28*(hash22(floor(cell))-.5);
            float bubble=1.-smoothstep(.1,.3,length(r));
            foam*=1.-.28*bubble*(1.-smoothstep(.00025,.0015,maxDist/u_res.y));
            foam*=1.-smoothstep(2.,8.,maxDist);
