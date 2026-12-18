    // Deep-water frequency scales with sqrt(|k|). Narrow the lower side
    // of the JONSWAP-style peak and apply its square root to amplitude.
    float x = sqrt(r / 4.3);
    float s = (x - 1.) / (x<1.?.07:.09);
    float peak = exp(-.5 * s * s);
    float wind = dot(d, normalize(vec2(-.51, -.86)));
    float w = max(0., wind);
    float spread = mix(w*w*w*w, w*w, smoothstep(5., 26., r));
    float a = .079 * (.09 + .91 * spread) * exp(-.625 * pow(4.3 / r, 2.))
              * pow(3.3, .5 * peak);

    // The two fine bands carry wind ripples across the longer swell.
    if (p.z > 0) {
        float lobe = .16 + .84 * max(0., dot(d, vec2(-.16, -.987)));
        a = (p.z==1?.0058:.00054) * lobe * exp(-.55 * pow(6. / r, 2.));
    }
    a *= exp(-.00022 * r * r) / (r * r);
