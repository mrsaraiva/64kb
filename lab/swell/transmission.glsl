            // Optical path through the crest: a short chord transmits more light.
            float path=0.;
            for(int j=0;j<6;j++){
                float s=.018+.036*float(j);
                path+=.036*(1.-smoothstep(-.004,.004,clearance(oceanPos.xz,sunDir.xz,h-.003,dz,s)));
            }
            float back=clamp(dot(rd,sunDir),0.,1.);
            vec3 scatter=exp(-vec3(26.,11.,8.)*path);
            float through=crest*back*back*(1.-smoothstep(1.5,6.,maxDist));
            waterCol+=vec3(.026,.168,.17)*through*(scatter-.16);
