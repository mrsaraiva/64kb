    if(t<16.){
        float u=smoothstep(5.,16.,t);
        vec3 p=vec3(2.6-.09*t,.088+.009*sin(1.8*t),-18.+.26*t);
        p.y-=dot(p.xz,p.xz)/1040.;
        float yaw=1.18-.022*t;
        vec3 v=normalize(mix(vec3(sin(yaw),-.16+.018*sin(t*.8),cos(yaw)),normalize(camTarget-camPos),u));
        camPos=mix(p,camPos,u);
        camTarget=camPos+v;
        camRoll=mix(.019*sin(.82*t),camRoll,u);
        fovDeg=mix(53.,fovDeg,u);
    }
