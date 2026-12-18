            // Approximate the horizon angle over a growing footprint.
            float occ=0.;
            if(maxDist<8.){
                float s=.028;
                for(int i=0;i<11;i++){
                    occ=max(occ,(-clearance(oceanPos.xz,sunDir.xz,h,dz,s)-.0012)/s);
                    s*=1.48;
                }
            }
            visibility=1.-.91*smoothstep(.002,.09,occ)*(1.-smoothstep(3.,8.,maxDist));
            sunRefl*=visibility;
